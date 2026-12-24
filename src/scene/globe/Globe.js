
import { Suspense, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, useTexture } from "@react-three/drei";
import * as THREE from "three";

import useTerrainTiles from "../../hooks/useTerrainTiles";
import { TerrainTile } from "./GlobeSurfaces";
import { getVisible, selectTiles } from "./globeUtils";

const LOD_SWITCH = 4;
const EARTH_RADIUS = 6355;
const BASE_RADIUS = 1.00;
function GlobeScene({
  globeGroupRef,
  embedded = false,
  textureUrl,
  explore = false,
  seaLevel = 0,
}) {
  const [keys, setKeys] = useState([]);
  const previous = useRef(null);
  const lastUpdate = useRef(0);
  const { loadedTiles } = useTerrainTiles(keys);
  const texture = useTexture(textureUrl || "/earth.jpg");
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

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

  const render = useMemo(
    () => selectTiles(keys, loadedTiles),
    [keys, loadedTiles]
  );
  const exaggeration = explore ? 0.015 : 0.08;
  const oceanRadius =
    BASE_RADIUS + (seaLevel / EARTH_RADIUS) * exaggeration;

  return (
    <> 
      <ambientLight intensity={0.18} />
      <directionalLight position={[5, 3, 5]} intensity={2.2} />
      <mesh receiveShadow={false} castShadow={false}>
        <sphereGeometry
          args={[oceanRadius, 360, 180, 0, Math.PI * 2, 0, Math.PI]}
        />
        <meshStandardMaterial
          color="#0b5878"
          roughness={1}
          metalness={0}
          map={null}
          transparent={false}
          opacity={1}
          depthWrite
          side={THREE.FrontSide}
          envMap={null}
        />
      </mesh>
      {render.map(key => (
        <TerrainTile
          key={key}
          tile={loadedTiles[key]}
          explore={explore}
          seaLevel={seaLevel}
          texture={texture}
        />
      ))}
      {!embedded && (
        <OrbitControls enablePan={false} enableDamping dampingFactor={0.06} rotateSpeed={0.7} minDistance={1.3} maxDistance={6} />
      )}
    </>
  );
}

export default function Globe({ seaLevel = 0, baseTexture, explore = false }) {
  const groupRef = useRef();
  const textureUrl = "/earth.jpg";

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <Canvas>
        <Suspense fallback={null}>
          <group ref={groupRef}>
            <GlobeScene globeGroupRef={groupRef} textureUrl={textureUrl || "/earth.jpg"} explore={explore} seaLevel={seaLevel} />
          </group>
        </Suspense>
      </Canvas>
    </div>
  );
}

export function GlobeEmbedded({ position, radius, rotation = 0, baseTexture, textureUrl, explore = false, seaLevel = 0 }) {
  const groupRef = useRef();

  useFrame(() => {
    if (groupRef.current && rotation) groupRef.current.rotation.y += rotation;
  });

  return (
    <group ref={groupRef} position={position} scale={radius}>
      <Suspense fallback={null}>
        <GlobeScene
          globeGroupRef={groupRef}
          embedded
          textureUrl={textureUrl || "/earth.jpg"}
          explore={explore}
          seaLevel={seaLevel}
        />
      </Suspense>
    </group>
  );
}
