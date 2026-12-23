import { memo, useEffect, useMemo } from 'react';
import * as THREE from 'three';

const EARTH_RADIUS = 6355;
const SURFACE_OFFSET = 0.000002;

export const TerrainTile = memo(function TerrainTile({
  tile,
  explore,
  seaLevel,
}) {
  const geometry = useMemo(() => {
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

    const exaggeration = explore ? 0.015 : 0.08;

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

        const h = valid ? h0 : 0;

        const lon =
          bounds.min_lon +
          (x / width) *
            (bounds.max_lon - bounds.min_lon);

        const theta = THREE.MathUtils.degToRad(lon + 180);

        const seaRadius =
          1 + (seaLevel / EARTH_RADIUS) * exaggeration;
        const terrainRadius =
          1 + (h / EARTH_RADIUS) * exaggeration;
        const r =
          valid && h > seaLevel
            ? Math.max(terrainRadius, seaRadius + SURFACE_OFFSET)
            : terrainRadius;

        const o = i * 3;

        positions[o] = -r * Math.sin(phi) * Math.cos(theta);
        positions[o + 1] = r * Math.cos(phi);
        positions[o + 2] = r * Math.sin(phi) * Math.sin(theta);

        // Colores del terreno.
        if (h < 1500) {
          color.copy(low).lerp(
            high,
            Math.max(0, h) / 1500
          );
        } else if (h < 3500) {
          color.copy(high).lerp(
            snow,
            (h - 1500) / 2000
          );
        } else {
          color.copy(snow);
        }

        colors[o] = color.r;
        colors[o + 1] = color.g;
        colors[o + 2] = color.b;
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
  }, [tile, explore, seaLevel]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  if (!geometry.getIndex()?.count) return null;

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        vertexColors
        side={THREE.DoubleSide}
        roughness={1}
        polygonOffset
        polygonOffsetFactor={-2}
        polygonOffsetUnits={-2}
      />
    </mesh>
  );
});

// --------------------------------------------------
// SUPERFICIE DEL MAR
export function SeaSurface({ seaLevel, explore }) {
  const geometry = useMemo(() => {
    const exaggeration = explore ? 0.015 : 0.08;

    const radius =
      1 + (seaLevel / EARTH_RADIUS) * exaggeration;

    return new THREE.SphereGeometry(
      radius,
      180,
      90
    );
  }, [seaLevel, explore]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  // El retorno condicional va después de los hooks.
  if (seaLevel <= 0) return null;

  return (
    <mesh geometry={geometry} renderOrder={1}>
      <meshStandardMaterial
        color="#168fc4"
        roughness={0.24}
        metalness={0.05}
        side={THREE.FrontSide}
        depthWrite={false}
      />
    </mesh>
  );
}
