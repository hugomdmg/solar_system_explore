import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import useTerrainTiles from "../hooks/useTerrainTiles";
import { Clouds } from "./Clouds";
import { useLoader } from '@react-three/fiber';

const SEA = "#0878c9";
const LOD_SWITCH = 4;
const LOD = {
  1: { size: 10, maxX: 36, maxY: 12 },
  2: { size: 2, maxX: 180, maxY: 60 },
};


function getVisible(camera, globeGroup, level) {
  const { size, maxX, maxY } = LOD[level];

  camera.updateMatrixWorld(true);
  globeGroup.updateWorldMatrix(true, false);

  // La cámara pasa de coordenadas globales a coordenadas locales
  // de la Tierra. Así, la distancia se mide en radios terrestres.
  const localCamera = globeGroup.worldToLocal(
    camera.getWorldPosition(new THREE.Vector3())
  );

  const direction = localCamera.clone().normalize();

  const matrix = new THREE.Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse
  );

  const frustum = new THREE.Frustum().setFromProjectionMatrix(matrix);
  const worldScale = globeGroup.getWorldScale(new THREE.Vector3()).x;

  const visible = [];

  for (let y = 0; y < maxY; y++) {
    for (let x = 0; x < maxX; x++) {
      const lon = THREE.MathUtils.degToRad(-180 + (x + 0.5) * size);
      const lat = THREE.MathUtils.degToRad(-60 + (y + 0.5) * size);

      const center = new THREE.Vector3(
        Math.cos(lat) * Math.cos(lon),
        Math.sin(lat),
        -Math.cos(lat) * Math.sin(lon)
      );

      const dot = direction.dot(center);
      const angular = THREE.MathUtils.degToRad(size * Math.SQRT2 / 2);

      if (dot < -Math.sin(angular)) continue;

      // La esfera de comprobación se transforma a coordenadas globales
      // para compararla correctamente con el frustum de la cámara.
      const worldCenter = globeGroup.localToWorld(
        center.clone().multiplyScalar(1.04)
      );

      const sphere = new THREE.Sphere(
        worldCenter,
        (angular * 1.1 + 0.09) * worldScale
      );

      if (frustum.intersectsSphere(sphere)) {
        visible.push({
          key: `${level}_${x}_${y}`,
          priority: dot
        });
      }
    }
  }

  return visible
    .sort((a, b) => b.priority - a.priority)
    .map(tile => tile.key);
}


function parentKey(x, y) {
  return `1_${Math.floor(x / 5)}_${Math.floor(y / 5)}`;
}

const TerrainTile = memo(function TerrainTile({ tile }) {
  const geometry = useMemo(() => {
    const { elevations, width, height, bounds, level = 1, nodata = -32768 } = tile;
    const positions = new Float32Array((width + 1) * (height + 1) * 3);
    const colors = new Float32Array(positions.length);
    const land = new Uint8Array((width + 1) * (height + 1));
    const indices = [];
    const low = new THREE.Color("#398b45");
    const high = new THREE.Color("#b8a078");
    const snow = new THREE.Color("#ffffff");
    const color = new THREE.Color();

    for (let y = 0; y <= height; y++) {
      const lat = bounds.max_lat - y / height * (bounds.max_lat - bounds.min_lat);
      const phi = THREE.MathUtils.degToRad(90 - lat);
      for (let x = 0; x <= width; x++) {
        const sx = Math.min(x, width - 1);
        const sy = Math.min(y, height - 1);
        const i = y * (width + 1) + x;
        const h0 = elevations[sy * width + sx];
        const valid = Number.isFinite(h0) && h0 !== nodata && h0 > 0;
        land[i] = valid ? 1 : 0;
        const h = valid ? h0 : 0;
        const lon = bounds.min_lon + x / width * (bounds.max_lon - bounds.min_lon);
        const theta = THREE.MathUtils.degToRad(lon + 180);
        const r = 1 + h / 6355 * 0.08 + level * 0.00015;
        const o = i * 3;
        positions[o] = -r * Math.sin(phi) * Math.cos(theta);
        positions[o + 1] = r * Math.cos(phi);
        positions[o + 2] = r * Math.sin(phi) * Math.sin(theta);

        if (h < 1500) color.copy(low).lerp(high, h / 1500);
        else if (h < 3500) color.copy(high).lerp(snow, (h - 1500) / 2000);
        else color.copy(snow);
        colors[o] = color.r;
        colors[o + 1] = color.g;
        colors[o + 2] = color.b;
      }
    }

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const a = y * (width + 1) + x;
        const b = a + width + 1;
        if (land[a] && land[b] && land[a + 1]) indices.push(a, b, a + 1);
        if (land[b] && land[b + 1] && land[a + 1]) indices.push(b, b + 1, a + 1);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.setIndex(indices);
    if (indices.length) {
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
    }
    return geo;
  }, [tile]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  if (!geometry.getIndex()?.count) return null;

  return <mesh geometry={geometry}>
    <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={1}
      transparent
      opacity={0.95} />
  </mesh>;
});


function GlobeScene({
  setPercentage,
  globeGroupRef,
  embedded = false,
  baseTexture
}) {
  const [keys, setKeys] = useState([]);
  const previous = useRef(null);
  const lastUpdate = useRef(0);

  const { loadedTiles } = useTerrainTiles(keys);

  useFrame(({ camera, clock }) => {
    const globeGroup = globeGroupRef?.current;

    if (!globeGroup) return;
    if (clock.elapsedTime - lastUpdate.current < 0.15) return;

    globeGroup.updateWorldMatrix(true, false);

    const localCamera = globeGroup.worldToLocal(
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
      direction
    };

    const visible = getVisible(camera, globeGroup, level);

    setKeys(oldKeys => {
      const oldSet = new Set(oldKeys);

      return oldKeys.length === visible.length &&
        visible.every(key => oldSet.has(key))
        ? oldKeys
        : visible;
    });
  });

  const render = new Set();

  keys.forEach(key => {
    const [level, x, y] = key.split("_").map(Number);

    if (loadedTiles[key]) {
      render.add(key);
    } else if (level === 2) {
      const parent = parentKey(x, y);

      if (loadedTiles[parent]) {
        render.add(parent);
      }
    }
  });

  const percentage = keys.length
    ? Math.round(
      keys.filter(key => loadedTiles[key]).length /
      keys.length * 100
    )
    : 0;

  useEffect(() => {
    setPercentage?.(percentage);
  }, [percentage, setPercentage]);

  return (
    <>
      <ambientLight intensity={1.5} />
      <directionalLight position={[5, 3, 5]} intensity={2} />

      <mesh>
        <sphereGeometry args={[0.999, 180, 90]} />
        <meshStandardMaterial
          map={baseTexture}
          color="white"
          roughness={1}
        />
      </mesh>

      {[...render].map(key => (
        <TerrainTile key={key} tile={loadedTiles[key]} />
      ))}

      <Clouds />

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



export default function Globe() {
  const [percentage, setPercentage] = useState(0);

  return (
    <GlobeScene setPercentage={setPercentage} />
  );
}

export function GlobeEmbedded({
    position,
    radius,
    rotation = 0,
    baseTexture
}) {
    const groupRef = useRef();

    useFrame(() => {
        if (groupRef.current) {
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
            />
        </group>
    );
}

