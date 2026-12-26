import { memo, useEffect, useMemo } from 'react';
import * as THREE from 'three';

const EARTH_RADIUS = 6355;
const SURFACE_OFFSET = 0.00005;
const SEA_BASE_RADIUS = 1.001;
const OCEAN_COLOR = new THREE.Color("#168fc4");

const samplerCache = new WeakMap();

function textureSampler(texture) {
  if (!texture) return null;
  if (samplerCache.has(texture)) return samplerCache.get(texture);

  const image = texture?.image;
  if (!image?.width || !image?.height) return null;

  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;

  try {
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const sampler = (lon, lat) => {
      const u = ((lon + 180) % 360 + 360) % 360 / 360;
      const v = (90 - lat) / 180;
      const x = Math.min(canvas.width - 1, Math.max(0, Math.floor(u * canvas.width)));
      const y = Math.min(canvas.height - 1, Math.max(0, Math.floor(v * canvas.height)));
      const offset = (y * canvas.width + x) * 4;
      const srgbToLinear = value => {
        value /= 255;
        return value <= 0.04045
          ? value / 12.92
          : Math.pow((value + 0.055) / 1.055, 2.4);
      };
      return [
        srgbToLinear(pixels[offset]),
        srgbToLinear(pixels[offset + 1]),
        srgbToLinear(pixels[offset + 2])
      ];
    };
    samplerCache.set(texture, sampler);
    return sampler;
  } catch {
    return null;
  }
}

export function PolarOceanTiles({ seaLevel, explore, texture }) {
  const geometry = useMemo(() => {
    if (seaLevel <= 0) return null;

    const sample = textureSampler(texture);
    const exaggeration = explore ? 0.01 : 0.01;
    const radius =
      SEA_BASE_RADIUS + (seaLevel / EARTH_RADIUS) * exaggeration;
    const longitudes = 36;
    const latitudeBands = 3;
    const positions = [];
    const colors = [];
    const indices = [];

    const addCap = north => {
      const startIndex = positions.length / 3;
      for (let latIndex = 0; latIndex <= latitudeBands; latIndex++) {
        const lat = north
          ? 60 + latIndex * 10
          : -60 - latIndex * 10;
        const phi = THREE.MathUtils.degToRad(90 - lat);

        for (let lonIndex = 0; lonIndex <= longitudes; lonIndex++) {
          const lon = -180 + lonIndex * (360 / longitudes);
          const theta = THREE.MathUtils.degToRad(lon + 180);
          positions.push(
            -radius * Math.sin(phi) * Math.cos(theta),
            radius * Math.cos(phi),
            radius * Math.sin(phi) * Math.sin(theta)
          );
          const sampled = sample?.(lon, lat);
          if (sampled) colors.push(...sampled);
          else colors.push(OCEAN_COLOR.r, OCEAN_COLOR.g, OCEAN_COLOR.b);
        }
      }

      const rowSize = longitudes + 1;
      for (let latIndex = 0; latIndex < latitudeBands; latIndex++) {
        for (let lonIndex = 0; lonIndex < longitudes; lonIndex++) {
          const a = startIndex + latIndex * rowSize + lonIndex;
          const b = a + rowSize;
          indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    };

    addCap(true);
    addCap(false);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3)
    );
    geo.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(colors, 3)
    );
    geo.setIndex(indices);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }, [seaLevel, explore, texture]);

  useEffect(() => {
    return () => geometry?.dispose();
  }, [geometry]);

  if (!geometry || seaLevel <= 0) return null;

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        vertexColors
        roughness={1}
        metalness={0}
        side={THREE.DoubleSide}
        flatShading={false}
      />
    </mesh>
  );
}

export const TerrainTile = memo(function TerrainTile({
  tile,
  explore,
  seaLevel,
  texture,
}) {
  const geometry = useMemo(() => {
    const sample = textureSampler(texture);
    const {
      elevations,
      width,
      height,
      bounds,
      nodata = -32768,
    } = tile;

    const positions = new Float32Array(
      (width + 1) * (height + 1) * 3
    );

    const colors = new Float32Array(positions.length);

    const land = new Uint8Array(
      (width + 1) * (height + 1)
    );
    const ocean = new Uint8Array(
      (width + 1) * (height + 1)
    );
    const indices = [];

    const low = new THREE.Color("#398b45");
    const high = new THREE.Color("#b8a078");
    const snow = new THREE.Color("#ffffff");

    const color = new THREE.Color();

    const exaggeration = explore ? 0.01 : 0.01;

    for (let y = 0; y <= height; y++) {
      const lat =
        bounds.max_lat -
        (y / height) *
        (bounds.max_lat - bounds.min_lat);

      const phi = THREE.MathUtils.degToRad(90 - lat);

      for (let x = 0; x <= width; x++) {
        const sx = Math.min(x, width - 1);
        const sy = Math.min(y, height - 1);

        const i = y * (width + 1) + x;

        const h0 = elevations[sy * width + sx];

        const valid =
          Number.isFinite(h0) &&
          h0 !== nodata;

        // Un punto es tierra si está por encima
        // del nivel del mar.
        land[i] = valid && h0 > seaLevel ? 1 : 0;
        ocean[i] = seaLevel > 0 && (!valid || h0 <= seaLevel) ? 1 : 0;

        const h = valid ? h0 : 0;

        const lon =
          bounds.min_lon +
          (x / width) *
          (bounds.max_lon - bounds.min_lon);

        const theta = THREE.MathUtils.degToRad(lon + 180);

        const seaRadius =
          SEA_BASE_RADIUS + (seaLevel / EARTH_RADIUS) * exaggeration;
        const terrainRadius =
          SEA_BASE_RADIUS + (h / EARTH_RADIUS) * exaggeration;
        const r = land[i]
          ? Math.max(terrainRadius, seaRadius + SURFACE_OFFSET)
          : ocean[i]
            ? seaRadius
            : terrainRadius;

        const o = i * 3;

        positions[o] = -r * Math.sin(phi) * Math.cos(theta);
        positions[o + 1] = r * Math.cos(phi);
        positions[o + 2] = r * Math.sin(phi) * Math.sin(theta);

        // La textura base proporciona el color; las formas del relieve
        // siguen determinadas por las elevaciones.
        if (ocean[i]) {
          colors[o] = OCEAN_COLOR.r;
          colors[o + 1] = OCEAN_COLOR.g;
          colors[o + 2] = OCEAN_COLOR.b;
        } else {
          const sampled = sample?.(lon, lat);
          if (sampled) {
            colors[o] = sampled[0];
            colors[o + 1] = sampled[1];
            colors[o + 2] = sampled[2];
          } else if (h < 1500) {
            color.copy(low).lerp(high, Math.max(0, h) / 1500);
            colors[o] = color.r;
            colors[o + 1] = color.g;
            colors[o + 2] = color.b;
          } else if (h < 3500) {
            color.copy(high).lerp(snow, (h - 1500) / 2000);
            colors[o] = color.r;
            colors[o + 1] = color.g;
            colors[o + 2] = color.b;
          } else {
            color.copy(snow);
            colors[o] = color.r;
            colors[o + 1] = color.g;
            colors[o + 2] = color.b;
          }
        }
      }
    }

    // Construcción de triángulos.
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const a = y * (width + 1) + x;
        const b = a + width + 1;

        if (land[a] && land[b] && land[a + 1]) {
          indices.push(a, b, a + 1);
        }

        if (land[b] && land[b + 1] && land[a + 1]) {
          indices.push(b, b + 1, a + 1);
        }
      }
    }

    const geo = new THREE.BufferGeometry();

    geo.setAttribute(
      "position",
      new THREE.BufferAttribute(positions, 3)
    );

    geo.setAttribute(
      "color",
      new THREE.BufferAttribute(colors, 3)
    );

    geo.setIndex(indices);

    if (indices.length > 0) {
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
    }

    return geo;
  }, [tile, explore, seaLevel, texture]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  if (!geometry.getIndex()?.count) return null;

  return (
    <mesh geometry={geometry} castShadow={false} receiveShadow={false}>
      <meshStandardMaterial
        vertexColors
        side={THREE.DoubleSide}
        roughness={1}
        metalness={0}
        envMap={null}
      />
    </mesh>
  );
});

