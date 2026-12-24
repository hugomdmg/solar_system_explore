
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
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
  orbitTarget,
}) {
  const [keys, setKeys] = useState([]);
  const previous = useRef(null);
  const lastUpdate = useRef(0);
  const cameraLook = useRef({ active: false, x: 0, y: 0, yaw: 0, pitch: 0 });
  const { loadedTiles } = useTerrainTiles(keys);
  const { camera, gl } = useThree();
  const texture = useTexture(textureUrl || "/earth.jpg");
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  useEffect(() => {
    if (!embedded) return;

    const canvas = gl.domElement;
    const down = event => {
      if (event.button !== 1) return;
      event.preventDefault();
      cameraLook.current.active = true;
      cameraLook.current.x = event.clientX;
      cameraLook.current.y = event.clientY;
      cameraLook.current.yaw = camera.rotation.y;
      cameraLook.current.pitch = camera.rotation.x;
    };
    const move = event => {
      if (!cameraLook.current.active) return;

      cameraLook.current.yaw -=
        (event.clientX - cameraLook.current.x) * 0.004;
      cameraLook.current.pitch -=
        (event.clientY - cameraLook.current.y) * 0.004;
      cameraLook.current.pitch = THREE.MathUtils.clamp(
        cameraLook.current.pitch,
        -Math.PI / 2 + 0.02,
        Math.PI / 2 - 0.02
      );
      cameraLook.current.x = event.clientX;
      cameraLook.current.y = event.clientY;

      camera.quaternion.setFromEuler(
        new THREE.Euler(
          cameraLook.current.pitch,
          cameraLook.current.yaw,
          0,
          "YXZ"
        )
      );
    };
    const up = event => {
      if (event.button === 1) cameraLook.current.active = false;
    };
    const contextMenu = event => event.preventDefault();

    canvas.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    canvas.addEventListener("contextmenu", contextMenu);

    return () => {
      canvas.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      canvas.removeEventListener("contextmenu", contextMenu);
    };
  }, [embedded, gl, camera]);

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
  const drag = useRef({ active: false, x: 0, y: 0 });
  const { gl } = useThree();

  useFrame(() => {
    if (groupRef.current && rotation && !drag.current.active && !explore) {
      groupRef.current.rotation.y += rotation;
    }
  });

  useEffect(() => {
    const canvas = gl.domElement;
    const pointerDown = event => {
      if (event.button !== 2 || explore) return;
      drag.current = { active: true, x: event.clientX, y: event.clientY };
    };
    const pointerMove = event => {
      if (!drag.current.active || !groupRef.current) return;
      const dx = event.clientX - drag.current.x;
      const dy = event.clientY - drag.current.y;
      drag.current.x = event.clientX;
      drag.current.y = event.clientY;
      groupRef.current.rotation.y += dx * 0.005;
      groupRef.current.rotation.x += dy * 0.005;
    };
    const pointerUp = () => { drag.current.active = false; };
    const contextMenu = event => event.preventDefault();

    canvas.addEventListener("pointerdown", pointerDown);
    window.addEventListener("pointermove", pointerMove);
    window.addEventListener("pointerup", pointerUp);
    canvas.addEventListener("contextmenu", contextMenu);
    return () => {
      canvas.removeEventListener("pointerdown", pointerDown);
      window.removeEventListener("pointermove", pointerMove);
      window.removeEventListener("pointerup", pointerUp);
      canvas.removeEventListener("contextmenu", contextMenu);
    };
  }, [gl, explore]);

  return (
    <group ref={groupRef} position={position} scale={radius}>
      <Suspense fallback={null}>
        <GlobeScene
          globeGroupRef={groupRef}
          embedded
          textureUrl={textureUrl || "/earth.jpg"}
          explore={explore}
          seaLevel={seaLevel}
          orbitTarget={position}
        />
      </Suspense>
    </group>
  );
}
