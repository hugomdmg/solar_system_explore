
import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

import useTerrainTiles from "../hooks/useTerrainTiles";
import { TerrainTile, SeaSurface } from "./GlobeSurfaces";

const LOD_SWITCH = 4;

const LOD = {
  1: { size: 10, maxX: 36, maxY: 12 },
  2: { size: 2, maxX: 180, maxY: 60 },
};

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
    if (!globe || clock.elapsedTime - lastUpdate.current < 0.15) return;

    globe.updateWorldMatrix(true, false);
    const localCamera = globe.worldToLocal(camera.getWorldPosition(new THREE.Vector3()));
    const distance = localCamera.length();
    const level = distance > LOD_SWITCH ? 1 : 2;
    const direction = localCamera.normalize();
    const old = previous.current;

    if (old && old.level === level && Math.abs(old.distance - distance) < 0.12 && old.direction.dot(direction) > 0.975) return;

    lastUpdate.current = clock.elapsedTime;
    previous.current = { level, distance, direction };
    const visible = getVisible(camera, globe, level);

    setKeys(oldKeys => {
      const oldSet = new Set(oldKeys);
      if (oldKeys.length === visible.length && visible.every(key => oldSet.has(key))) return oldKeys;
      return visible;
    });
  });

  const render = useMemo(() => {
    const result = new Set();
    const level2Groups = new Map();

    keys.forEach(key => {
      const [level, x, y] = key.split('_').map(Number);
      if (level === 1) {
        if (loadedTiles[key]) result.add(key);
        return;
      }
      if (level === 2) {
        const parent = parentKey(x, y);
        if (!level2Groups.has(parent)) level2Groups.set(parent, []);
        level2Groups.get(parent).push(key);
      }
    });

    level2Groups.forEach((children, parent) => {
      const allChildrenLoaded = children.every(key => Boolean(loadedTiles[key]));
      if (allChildrenLoaded) children.forEach(key => result.add(key));
      else if (loadedTiles[parent]) result.add(parent);
    });

    return [...result];
  }, [keys, loadedTiles]);

  return (
    <> 
      <ambientLight intensity={1.5} />
      <directionalLight position={[5, 3, 5]} intensity={2} />
      <mesh>
        <sphereGeometry args={[0.999, 180, 90]} />
        <meshStandardMaterial map={baseTexture || null} color="white" roughness={1} />
      </mesh>
      <SeaSurface seaLevel={seaLevel} explore={explore} />
      {render.map(key => (
        <TerrainTile key={key} tile={loadedTiles[key]} explore={explore} seaLevel={seaLevel} />
      ))}
      {!embedded && (
        <OrbitControls enablePan={false} enableDamping dampingFactor={0.06} rotateSpeed={0.7} minDistance={1.3} maxDistance={6} />
      )}
    </>
  );
}

export default function Globe({ seaLevel = 0, baseTexture, explore = false }) {
  const groupRef = useRef();

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <Canvas>
        <group ref={groupRef}>
          <GlobeScene globeGroupRef={groupRef} baseTexture={baseTexture} explore={explore} seaLevel={seaLevel} />
        </group>
      </Canvas>
    </div>
  );
}

export function GlobeEmbedded({ position, radius, rotation = 0, baseTexture, explore = false, seaLevel = 0 }) {
  const groupRef = useRef();

  useFrame(() => {
    if (groupRef.current && rotation) groupRef.current.rotation.y += rotation;
  });

  return (
    <group ref={groupRef} position={position} scale={radius}>
      <GlobeScene globeGroupRef={groupRef} embedded baseTexture={baseTexture} explore={explore} seaLevel={seaLevel} />
    </group>
  );
}
