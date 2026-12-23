import * as THREE from "three";

const LOD = {
  1: { size: 10, maxX: 36, maxY: 12 },
  2: { size: 2, maxX: 180, maxY: 60 },
};

const parentKey = (x, y) => `1_${Math.floor(x / 5)}_${Math.floor(y / 5)}`;

export function getVisible(camera, globe, level) {
  const { size, maxX, maxY } = LOD[level];
  camera.updateMatrixWorld(true);
  globe.updateWorldMatrix(true, false);

  const direction = globe.worldToLocal(camera.getWorldPosition(new THREE.Vector3())).normalize();
  const projection = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);
  const frustum = new THREE.Frustum().setFromProjectionMatrix(projection);
  const scale = globe.getWorldScale(new THREE.Vector3()).x;
  const angular = THREE.MathUtils.degToRad(size * Math.SQRT2 / 2);
  const visible = [];

  for (let y = 0; y < maxY; y++)
    for (let x = 0; x < maxX; x++) {
      const lon = THREE.MathUtils.degToRad(-180 + (x + 0.5) * size);
      const lat = THREE.MathUtils.degToRad(-60 + (y + 0.5) * size);
      const center = new THREE.Vector3(
        Math.cos(lat) * Math.cos(lon),
        Math.sin(lat),
        -Math.cos(lat) * Math.sin(lon)
      );
      const priority = direction.dot(center);
      if (priority < -Math.sin(angular)) continue;

      const worldCenter = globe.localToWorld(center.clone().multiplyScalar(1.04));
      const radius = (angular * 1.1 + 0.09) * scale;
      if (frustum.intersectsSphere(new THREE.Sphere(worldCenter, radius)))
        visible.push({ key: `${level}_${x}_${y}`, priority });
    }

  return visible
    .sort((a, b) => b.priority - a.priority)
    .map(tile => tile.key);
}

export function selectTiles(keys, loadedTiles) {
  const result = new Set();
  const level2Groups = new Map();

  keys.forEach(key => {
    const [level, x, y] = key.split('_').map(Number);
    if (level === 1) {
      if (loadedTiles[key]) result.add(key);
      return;
    }

    const parent = parentKey(x, y);
    if (!level2Groups.has(parent)) level2Groups.set(parent, []);
    level2Groups.get(parent).push(key);
  });

  level2Groups.forEach((children, parent) => {
    const allLoaded = children.every(key => loadedTiles[key]);
    (allLoaded ? children : [parent])
      .filter(key => loadedTiles[key])
      .forEach(key => result.add(key));
  });
  return [...result];
}
