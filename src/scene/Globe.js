
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

import useTerrainTiles from "../hooks/useTerrainTiles";

const LOD_SWITCH = 4;

const LOD = {
  1: { size: 10, maxX: 36, maxY: 12 },
  2: { size: 2, maxX: 180, maxY: 60 },
};

// Radio terrestre utilizado por la geometría.
// Se conserva la escala de exageración del terreno.
const EARTH_RADIUS = 6355;
const SURFACE_OFFSET = 0.000002;

const parentKey = (x, y) =>
  `1_${Math.floor(x / 5)}_${Math.floor(y / 5)}`;

function getVisible(camera, globe, level) {
  const { size, maxX, maxY } = LOD[level];

  camera.updateMatrixWorld(true);
  globe.updateWorldMatrix(true, false);

  const localCamera = globe.worldToLocal(
    camera.getWorldPosition(new THREE.Vector3())
  );

  const direction = localCamera.clone().normalize();

  const frustum = new THREE.Frustum().setFromProjectionMatrix(
    new THREE.Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse
    )
  );

  const scale = globe.getWorldScale(new THREE.Vector3()).x;
  const angular = THREE.MathUtils.degToRad(size * Math.SQRT2 / 2);

  const visible = [];

  for (let y = 0; y < maxY; y++) {
    for (let x = 0; x < maxX; x++) {
      const lon = THREE.MathUtils.degToRad(
        -180 + (x + 0.5) * size
      );

      const lat = THREE.MathUtils.degToRad(
        -60 + (y + 0.5) * size
      );

      const center = new THREE.Vector3(
        Math.cos(lat) * Math.cos(lon),
        Math.sin(lat),
        -Math.cos(lat) * Math.sin(lon)
      );

      const priority = direction.dot(center);

      if (priority < -Math.sin(angular)) continue;

      const worldCenter = globe.localToWorld(
        center.clone().multiplyScalar(1.04)
      );

      const sphere = new THREE.Sphere(
        worldCenter,
        (angular * 1.1 + 0.09) * scale
      );

      if (frustum.intersectsSphere(sphere)) {
        visible.push({
          key: `${level}_${x}_${y}`,
          priority,
        });
      }
    }
  }

  return visible
    .sort((a, b) => b.priority - a.priority)
    .map(tile => tile.key);
}

// --------------------------------------------------
// TERRENO
// --------------------------------------------------

const TerrainTile = memo(function TerrainTile({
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
function SeaSurface({ seaLevel, explore }) {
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
// --------------------------------------------------
// ESCENA DEL GLOBO
// --------------------------------------------------

function GlobeScene({
  globeGroupRef,
  embedded = false,
  baseTexture,
  explore = false,
  seaLevel = 0,
}) {
  const [keys, setKeys] = useState([]);

  const previous = useRef(null);
  const lastUpdate = useRef(0);

  const { loadedTiles } = useTerrainTiles(keys);

  useFrame(({ camera, clock }) => {
    const globe = globeGroupRef?.current;

    if (
      !globe ||
      clock.elapsedTime - lastUpdate.current < 0.15
    ) {
      return;
    }

    globe.updateWorldMatrix(true, false);

    const localCamera = globe.worldToLocal(
      camera.getWorldPosition(new THREE.Vector3())
    );

    const distance = localCamera.length();
    const level = distance > LOD_SWITCH ? 1 : 2;

    const direction = localCamera.normalize();

    const old = previous.current;

    if (
      old &&
      old.level === level &&
      Math.abs(old.distance - distance) < 0.12 &&
      old.direction.dot(direction) > 0.975
    ) {
      return;
    }

    lastUpdate.current = clock.elapsedTime;

    previous.current = {
      level,
      distance,
      direction,
    };

    const visible = getVisible(camera, globe, level);

    setKeys(oldKeys => {
      const oldSet = new Set(oldKeys);

      if (
        oldKeys.length === visible.length &&
        visible.every(key => oldSet.has(key))
      ) {
        return oldKeys;
      }

      return visible;
    });
  });

  // Selección de teselas y fallback LOD.
const render = useMemo(() => {
  const result = new Set();
  const level2Groups = new Map();

  // Las teselas de nivel 1 se dibujan directamente.
  keys.forEach(key => {
    const [level, x, y] = key.split("_").map(Number);

    if (level === 1) {
      if (loadedTiles[key]) {
        result.add(key);
      }

      return;
    }

    // Agrupar las teselas de nivel 2 por su tesela padre.
    if (level === 2) {
      const parent = parentKey(x, y);

      if (!level2Groups.has(parent)) {
        level2Groups.set(parent, []);
      }

      level2Groups.get(parent).push(key);
    }
  });

  // Cada grupo dibuja el padre O los hijos, nunca ambos.
  level2Groups.forEach((children, parent) => {
    const allChildrenLoaded = children.every(
      key => Boolean(loadedTiles[key])
    );

    if (allChildrenLoaded) {
      children.forEach(key => result.add(key));
    } else if (loadedTiles[parent]) {
      result.add(parent);
    }
  });

  return [...result];
}, [keys, loadedTiles]);

  return (
    <>
      <ambientLight intensity={1.5} />

      <directionalLight
        position={[5, 3, 5]}
        intensity={2}
      />

      {/* Globo base */}
      <mesh>
        <sphereGeometry args={[0.999, 180, 90]} />

        <meshStandardMaterial
          map={baseTexture || null}
          color="white"
          roughness={1}
        />
      </mesh>

      {/* Agua: se dibuja antes que el terreno */}
      <SeaSurface
        seaLevel={seaLevel}
        explore={explore}
      />

      {/* Teselas del terreno */}
      {render.map(key => (
        <TerrainTile
          key={key}
          tile={loadedTiles[key]}
          explore={explore}
          seaLevel={seaLevel}
        />
      ))}

      {!embedded && (
        <OrbitControls
          enablePan={false}
          enableDamping
          dampingFactor={0.06}
          rotateSpeed={0.7}
          minDistance={1.3}
          maxDistance={6}
        />
      )}
    </>
  );
}

// --------------------------------------------------
// GLOBO INDEPENDIENTE
// --------------------------------------------------

export default function Globe({
  seaLevel = 0,
  baseTexture,
  explore = false,
}) {
  const groupRef = useRef();

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
      }}
    >
      <Canvas>
        <group ref={groupRef}>
          <GlobeScene
            globeGroupRef={groupRef}
            baseTexture={baseTexture}
            explore={explore}
            seaLevel={seaLevel}
          />
        </group>
      </Canvas>
    </div>
  );
}

// --------------------------------------------------
// GLOBO INTEGRADO EN PLANET
// --------------------------------------------------

export function GlobeEmbedded({
  position,
  radius,
  rotation = 0,
  baseTexture,
  explore = false,
  seaLevel = 0,
}) {
  const groupRef = useRef();

  useFrame(() => {
    if (groupRef.current && rotation) {
      groupRef.current.rotation.y += rotation;
    }
  });

  return (
    <group
      ref={groupRef}
      position={position}
      scale={radius}
    >
      <GlobeScene
        globeGroupRef={groupRef}
        embedded
        baseTexture={baseTexture}
        explore={explore}
        seaLevel={seaLevel}
      />
    </group>
  );
}
