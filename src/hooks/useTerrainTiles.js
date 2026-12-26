
import { useEffect, useRef, useState } from "react";
import { loadTile } from "../services/terrainService";

const MAX_CONCURRENT_REQUESTS = 4;

function getRequiredTiles(activeKeys) {
  const required = new Map();

  function add(key, priority) {
    if (!required.has(key)) {
      required.set(key, priority);
    }
  }

  activeKeys.forEach((key) => {
    const [level, x, y] = key.split("_").map(Number);

    if (level === 1) {
      add(key, 0);
      return;
    }

    // Teselas del nivel solicitado y niveles inferiores.
    for (let current = level; current >= 2; current--) {
      add(`${current}_${x}_${y}`, current);
    }

    // Tesela padre LOD 1.
    add(
      `1_${Math.floor(x / 5)}_${Math.floor(y / 5)}`,
      0
    );
  });

  return required;
}

export default function useTerrainTiles(activeKeys) {
  const [loadedTiles, setLoadedTiles] = useState({});
  const [error, setError] = useState(null);

  const cache = useRef(new Map());
  const requestId = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const currentId = ++requestId.current;

    const requiredMap = getRequiredTiles(activeKeys || []);
    const requiredKeys = new Set(requiredMap.keys());

    // Eliminar inmediatamente las teselas que ya no se necesitan.
    for (const key of cache.current.keys()) {
      if (!requiredKeys.has(key)) {
        cache.current.delete(key);
      }
    }

    // Mantener únicamente las teselas actuales que ya están cargadas.
    const available = {};

    for (const key of requiredKeys) {
      const tile = cache.current.get(key);

      if (tile) {
        available[key] = tile;
      }
    }

    setLoadedTiles(available);
    setError(null);

    if (requiredKeys.size === 0) {
      cache.current.clear();

      return () => {
        cancelled = true;
      };
    }

    // Los niveles inferiores se descargan primero como respaldo.
    const queue = [...requiredMap.entries()]
      .sort((a, b) => a[1] - b[1])
      .map(([key]) => key)
      .filter((key) => !cache.current.has(key));

    let queueIndex = 0;

    async function worker() {
      while (
        !cancelled &&
        requestId.current === currentId &&
        queueIndex < queue.length
      ) {
        const key = queue[queueIndex++];

        try {
          const [level, x, y] = key.split("_").map(Number);

          const tile = await loadTile(level, x, y);

          // No guardar resultados de una vista que ya ha cambiado.
          if (
            cancelled ||
            requestId.current !== currentId ||
            !requiredKeys.has(key)
          ) {
            continue;
          }

          cache.current.set(key, tile);

          setLoadedTiles((previous) => ({
            ...previous,
            [key]: tile,
          }));

        } catch (e) {
          if (
            !cancelled &&
            requestId.current === currentId
          ) {
            setError(`${key}: ${e.message}`);
          }
        }
      }
    }

    const workerCount = Math.min(
      MAX_CONCURRENT_REQUESTS,
      queue.length
    );

    Promise.all(
      Array.from({ length: workerCount }, () => worker())
    );

    return () => {
      cancelled = true;
    };
  }, [activeKeys]);

  return {
    loadedTiles,
    error,
  };
}
