
import * as THREE from "three";

export const LOD = {
  1: { size: 10, maxX: 36, maxY: 12, resolution: 24 },
  2: { size: 2, maxX: 180, maxY: 60, resolution: 24 },
  3: { size: 2, maxX: 180, maxY: 60, resolution: 48 },
  4: { size: 2, maxX: 180, maxY: 60, resolution: 96 },
  5: { size: 2, maxX: 180, maxY: 60, resolution: 192 },
  6: { size: 2, maxX: 180, maxY: 60, resolution: 384 },
};

function parentKey(level, x, y) {
  if (level === 2) {
    return `1_${Math.floor(x / 5)}_${Math.floor(y / 5)}`;
  }

  return `${level - 1}_${x}_${y}`;
}

// Selecciona la resolución según la distancia angular
// entre el centro de la cámara y el centro de cada tesela.

function getAdaptiveLOD(priority, maxLevel) {
  // priority = 1: centro de la cámara.
  // Cuanto menor sea el valor, más lejos de la cámara.

  let desiredLevel;

  if (priority >= 0.995) {
    desiredLevel = 6;
  } else if (priority >= 0.985) {
    desiredLevel = 5;
  } else if (priority >= 0.96) {
    desiredLevel = 4;
  } else if (priority >= 0.90) {
    desiredLevel = 3;
  } else {
    desiredLevel = 2;
  }

  return Math.min(desiredLevel, maxLevel);
}


export function getVisible(camera, globe, level) {
  const config = LOD[level];

  if (!config) return [];

  camera.updateMatrixWorld(true);
  globe.updateWorldMatrix(true, false);

  const cameraPosition = camera.getWorldPosition(
    new THREE.Vector3()
  );

  const direction = globe
    .worldToLocal(cameraPosition.clone())
    .normalize();

  const projection = camera.projectionMatrix
    .clone()
    .multiply(camera.matrixWorldInverse);

  const frustum = new THREE.Frustum()
    .setFromProjectionMatrix(projection);

  const scale = globe.getWorldScale(
    new THREE.Vector3()
  ).x;

  const angular = THREE.MathUtils.degToRad(
    config.size * Math.SQRT2 / 2
  );

  const visible = [];

  for (let y = 0; y < config.maxY; y++) {
    for (let x = 0; x < config.maxX; x++) {
      const lon = THREE.MathUtils.degToRad(
        -180 + (x + 0.5) * config.size
      );

      const lat = THREE.MathUtils.degToRad(
        -60 + (y + 0.5) * config.size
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

      const radius = (angular * 1.1 + 0.09) * scale;

      if (
        !frustum.intersectsSphere(
          new THREE.Sphere(worldCenter, radius)
        )
      ) {
        continue;
      }

      let tileLevel = level;

      // LOD 1 y 2 mantienen su distribución original.
      // A partir del LOD 3 usamos resolución adaptativa.
      if (level >= 3) {
        tileLevel = getAdaptiveLOD(priority, level);
      }

      visible.push({
        key: `${tileLevel}_${x}_${y}`,
        priority,
      });
    }
  }

  // Primero las teselas más próximas al centro de la vista.
  return visible
    .sort((a, b) => b.priority - a.priority)
    .map((tile) => tile.key);
}

// Escoge las teselas disponibles evitando mostrar
// simultáneamente un padre y sus hijos.
export function selectTiles(keys, loadedTiles) {
  const groups = new Map();
  const result = new Set();

  for (const key of keys) {
    const [level, x, y] = key.split("_").map(Number);

    if (level === 1) {
      if (loadedTiles[key]) {
        result.add(key);
      }

      continue;
    }

    const parent = `1_${Math.floor(x / 5)}_${Math.floor(y / 5)}`;

    if (!groups.has(parent)) {
      groups.set(parent, {
        requested: [],
        candidates: [],
        ready: true,
      });
    }

    const group = groups.get(parent);

    group.requested.push(key);

    let selected = null;

    // Buscar desde la resolución solicitada hacia abajo.
    for (let current = level; current >= 2; current--) {
      const candidate = `${current}_${x}_${y}`;

      if (loadedTiles[candidate]) {
        selected = candidate;
        break;
      }
    }

    if (selected) {
      group.candidates.push(selected);
    } else {
      group.ready = false;
    }
  }

  groups.forEach((group, parent) => {
    if (group.ready) {
      group.candidates.forEach((key) => result.add(key));
    } else if (loadedTiles[parent]) {
      // Si faltan teselas, utilizar el padre completo
      // hasta que estén disponibles todas las solicitadas.
      result.add(parent);
    }
  });

  return [...result];
}
