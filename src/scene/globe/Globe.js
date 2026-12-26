import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useTexture } from "@react-three/drei";
import * as THREE from "three";

import useTerrainTiles from "../../hooks/useTerrainTiles";
import { TerrainTile } from "./GlobeSurfaces";
import { getVisible, selectTiles } from "./globeUtils";

const EARTH_RADIUS_KM = 6371;
const BASE_RADIUS = 1.00;

const SURFACE_RADIUS = 1.001;
const MIN_ALTITUDE_KM = 10;
const ZOOM_BRAKING_KM = 30;

const MIN_CAMERA_DISTANCE =
  SURFACE_RADIUS + MIN_ALTITUDE_KM / EARTH_RADIUS_KM;

const MAX_DISTANCE = 6;

function getZoomSpeed(altitudeKm) {
  const altitude = Math.max(0, altitudeKm);

  return 1 - Math.exp(-altitude / ZOOM_BRAKING_KM);
}

function getLODLevel(distance) {
  if (distance > 4) return 1;
  if (distance > 3) return 2;
  if (distance > 2.4) return 3;
  if (distance > 1.9) return 4;
  if (distance > 1.55) return 5;
  return 6;
}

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

  const controlsRef = useRef(null);

  const cameraLook = useRef({
    active: false,
    x: 0,
    y: 0,
    yaw: 0,
    pitch: 0,
  });

  const { loadedTiles } = useTerrainTiles(keys);

  const { camera, gl } = useThree();

  const texture = useTexture(textureUrl || "/earth.jpg");

  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  // Control de cámara embebida con botón central.
  useEffect(() => {
    if (!embedded) return;

    const canvas = gl.domElement;

    const down = (event) => {
      if (event.button !== 1) return;

      event.preventDefault();

      cameraLook.current.active = true;
      cameraLook.current.x = event.clientX;
      cameraLook.current.y = event.clientY;
      cameraLook.current.yaw = camera.rotation.y;
      cameraLook.current.pitch = camera.rotation.x;
    };

    const move = (event) => {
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

    const up = (event) => {
      if (event.button === 1) {
        cameraLook.current.active = false;
      }
    };

    const contextMenu = (event) => event.preventDefault();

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

  // Actualización de teselas y frenado del zoom independiente.
  useFrame(({ camera: frameCamera, clock }) => {
    const globe = globeGroupRef?.current;

    if (!globe) return;

    globe.updateWorldMatrix(true, false);

    // Este OrbitControls solo existe en el globo independiente.
    if (!embedded && controlsRef.current) {
      const cameraWorldPosition = frameCamera.getWorldPosition(
        new THREE.Vector3()
      );

      const globeCenter = globe.getWorldPosition(
        new THREE.Vector3()
      );

      const distanceToCenter =
        cameraWorldPosition.distanceTo(globeCenter);

      const altitudeKm = Math.max(
        0,
        (distanceToCenter - SURFACE_RADIUS) * EARTH_RADIUS_KM
      );

      controlsRef.current.zoomSpeed = getZoomSpeed(altitudeKm);
    }

    if (clock.elapsedTime - lastUpdate.current < 0.15) {
      return;
    }

    const cameraWorldPosition = frameCamera.getWorldPosition(
      new THREE.Vector3()
    );

    const localCamera = globe.worldToLocal(
      cameraWorldPosition.clone()
    );

    const distance = localCamera.length();
    const level = getLODLevel(distance);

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
      direction: direction.clone(),
    };

    const visible = getVisible(frameCamera, globe, level);

    setKeys((oldKeys) => {
      const oldSet = new Set(oldKeys);

      if (
        oldKeys.length === visible.length &&
        visible.every((key) => oldSet.has(key))
      ) {
        return oldKeys;
      }

      return visible;
    });
  });

  const render = useMemo(
    () => selectTiles(keys, loadedTiles),
    [keys, loadedTiles]
  );

  const exaggeration = explore ? 0.0002 : 0.002;

  const oceanRadius =
    BASE_RADIUS + (seaLevel / EARTH_RADIUS_KM) * exaggeration;

  return (
    <>
      <mesh receiveShadow={false} castShadow={false}>
        <sphereGeometry
          args={[
            oceanRadius,
            360,
            180,
            0,
            Math.PI * 2,
            0,
            Math.PI,
          ]}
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

      {render.map((key) => (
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
          ref={controlsRef}
          enablePan={false}
          enableDamping
          dampingFactor={0.06}
          rotateSpeed={0.7}
          minDistance={MIN_CAMERA_DISTANCE}
          maxDistance={MAX_DISTANCE}
          zoomSpeed={1}
        />
      )}
    </>
  );
}

// Globo principal.
export default function Globe({
  seaLevel = 0,
  baseTexture,
  explore = false,
}) {
  const groupRef = useRef();

  const textureUrl = "/earth.jpg";

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
      }}
    >
      <Canvas>
        <Suspense fallback={null}>
          <group ref={groupRef}>
            <GlobeScene
              globeGroupRef={groupRef}
              textureUrl={textureUrl}
              explore={explore}
              seaLevel={seaLevel}
            />
          </group>
        </Suspense>
      </Canvas>
    </div>
  );
}

// Globo integrado o embebido.
export function GlobeEmbedded({
  position,
  radius,
  rotation = 0,
  baseTexture,
  textureUrl,
  explore = false,
  seaLevel = 0,
  paused = false,
  timeScale = 1,
}) {
  const groupRef = useRef();

  const drag = useRef({
    active: false,
    x: 0,
    y: 0,
  });

  const { gl } = useThree();

  // Rotación automática sincronizada con el tiempo de simulación.
  useFrame((_, delta) => {
    if (
      groupRef.current &&
      !paused &&
      timeScale > 0 &&
      rotation &&
      !drag.current.active &&
      !explore
    ) {
      groupRef.current.rotation.y +=
        rotation * delta * 60 * timeScale;
    }
  });

  // Arrastre con botón derecho.
  useEffect(() => {
    const canvas = gl.domElement;

    const pointerDown = (event) => {
      if (event.button !== 2 || explore) return;

      drag.current = {
        active: true,
        x: event.clientX,
        y: event.clientY,
      };
    };

    const pointerMove = (event) => {
      if (!drag.current.active || !groupRef.current) return;

      const dx = event.clientX - drag.current.x;
      const dy = event.clientY - drag.current.y;

      drag.current.x = event.clientX;
      drag.current.y = event.clientY;

      groupRef.current.rotation.y += dx * 0.005;
      groupRef.current.rotation.x += dy * 0.005;
    };

    const pointerUp = () => {
      drag.current.active = false;
    };

    const contextMenu = (event) => event.preventDefault();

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
    <group
      ref={groupRef}
      position={position}
      scale={radius}
    >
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