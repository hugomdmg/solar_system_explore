
import { memo, useEffect, useMemo } from 'react';
import * as THREE from 'three';

const EARTH_RADIUS = 6355;
const SURFACE_OFFSET = 0.00005;


const samplerCache = new WeakMap();

function textureSampler(texture) {
  if (!texture) return null;
  if (samplerCache.has(texture)) return samplerCache.get(texture);

  const image = texture.image;
  if (!image?.width || !image?.height) return null;

  const canvas = document.createElement("canvas");

  // Conservamos la resolución original.
  canvas.width = image.width;
  canvas.height = image.height;

  const context = canvas.getContext("2d", {
    willReadFrequently: true
  });

  if (!context) return null;

  try {
    // No reducimos ni ampliamos la imagen.
    context.drawImage(image, 0, 0);

    const pixels = context.getImageData(
      0, 0, canvas.width, canvas.height
    ).data;

    const srgbToLinear = value => {
      value /= 255;
      return value <= 0.04045
        ? value / 12.92
        : Math.pow((value + 0.055) / 1.055, 2.4);
    };

    const sampler = (lon, lat) => {
      const u = ((lon + 180) % 360 + 360) % 360 / 360;
      const v = (90 - lat) / 180;

      const x = Math.min(
        canvas.width - 1,
        Math.max(0, Math.floor(u * canvas.width))
      );

      const y = Math.min(
        canvas.height - 1,
        Math.max(0, Math.floor(v * canvas.height))
      );

      const offset = (y * canvas.width + x) * 4;

      return [
        srgbToLinear(pixels[offset]),
        srgbToLinear(pixels[offset + 1]),
        srgbToLinear(pixels[offset + 2])
      ];
    };

    samplerCache.set(texture, sampler);
    return sampler;

  } catch (error) {
    console.error("Error leyendo la textura:", error);
    return null;
  }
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

    const indices = [];

    const low = new THREE.Color("#398b45");
    const high = new THREE.Color("#b8a078");
    const snow = new THREE.Color("#ffffff");

    const color = new THREE.Color();

    const exaggeration = 0.01;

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

        land[i] = valid && h0 > seaLevel ? 1 : 0;

        const h = valid ? h0 : 0;

        const lon =
          bounds.min_lon +
          (x / width) *
          (bounds.max_lon - bounds.min_lon);

        const theta = THREE.MathUtils.degToRad(lon + 180);

        const seaRadius =
          1.001 + (seaLevel / EARTH_RADIUS) * exaggeration;

        const terrainRadius =
          1.001 + (h / EARTH_RADIUS) * exaggeration;

        const r = land[i]
          ? Math.max(terrainRadius, seaRadius + SURFACE_OFFSET)
          : terrainRadius;

        const o = i * 3;

        positions[o] = -r * Math.sin(phi) * Math.cos(theta);
        positions[o + 1] = r * Math.cos(phi);
        positions[o + 2] = r * Math.sin(phi) * Math.sin(theta);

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

    // Construcción de triángulos de tierra.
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
  }, [tile, seaLevel, texture]);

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
