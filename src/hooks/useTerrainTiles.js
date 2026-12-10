import { useEffect, useRef, useState } from "react";
import { loadTile } from "../services/terrainService";

export default function useTerrainTiles(activeKeys) {
  const [loadedTiles, setLoadedTiles] = useState({});
  const [error, setError] = useState(null);
  const cache = useRef({});
  const requestId = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const id = ++requestId.current;
    const required = new Map();

    activeKeys.forEach(key => {
      const [l, x, y] = key.split("_").map(Number);
      if (l === 2) required.set(`1_${Math.floor(x / 5)}_${Math.floor(y / 5)}`, 0);
      required.set(key, l === 1 ? 0 : 1);
    });

    const queue = [...required].sort((a, b) => a[1] - b[1]).map(([k]) => k);
    let i = 0;
    setError(null);

    async function worker() {
      while (!cancelled && i < queue.length) {
        const key = queue[i++];

        try {
          const tile = cache.current[key] || await loadTile(...key.split("_").map(Number));
          cache.current[key] = tile;

          if (!cancelled && requestId.current === id)
            setLoadedTiles(prev => prev[key] ? prev : { ...prev, [key]: tile });
        } catch (e) {
          if (!cancelled && requestId.current === id) setError(`${key}: ${e.message}`);
        }
      }
    }

    Promise.all(Array.from({ length: Math.min(8, queue.length) }, worker));
    return () => { cancelled = true; };
  }, [activeKeys]);

  return { loadedTiles, error };
}
