
const API_URL = process.env.REACT_APP_API_URL;

const pending = new Map();

const LOD_CONFIG = {
  1: { size: 10, resolution: 24 },
  2: { size: 2, resolution: 24 },
  3: { size: 2, resolution: 48 },
  4: { size: 2, resolution: 96 },
  5: { size: 2, resolution: 192 },
  6: { size: 2, resolution: 384 },
};

let metadataPromise = null;

export async function loadTerrainMetadata() {
  if (!metadataPromise) {
    metadataPromise = fetch(`${API_URL}/terrain/bin/metadata`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Metadata: ${response.status}`);
        }

        return response.json();
      })
      .catch((error) => {
        metadataPromise = null;
        throw error;
      });
  }

  return metadataPromise;
}

export function loadTile(level, x, y, signal) {
  const config = LOD_CONFIG[level];

  if (!config) {
    return Promise.reject(
      new Error(`Nivel LOD ${level} no definido`)
    );
  }

  const key = `${level}_${x}_${y}`;

  // Reutilizar una petición si todavía está activa.
  const existing = pending.get(key);

  if (existing && !existing.controller.signal.aborted) {
    return existing.promise;
  }

  const controller = new AbortController();

  // Permitir que el hook cancele esta petición.
  const abortFromCaller = () => controller.abort();

  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      signal.addEventListener("abort", abortFromCaller, {
        once: true,
      });
    }
  }

  const request = (async () => {
    if (controller.signal.aborted) {
      throw new DOMException("Petición cancelada", "AbortError");
    }

    const size = config.size;
    const resolution = config.resolution;

    const bounds = {
      min_lon: -180 + x * size,
      min_lat: -60 + y * size,
      max_lon: -180 + (x + 1) * size,
      max_lat: -60 + (y + 1) * size,
    };

    const params = new URLSearchParams({
      west: String(bounds.min_lon),
      south: String(bounds.min_lat),
      east: String(bounds.max_lon),
      north: String(bounds.max_lat),
      width: String(resolution),
      height: String(resolution),
    });

    const response = await fetch(
      `${API_URL}/terrain/cog/grid?${params.toString()}`,
      {
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      const detail = await response.text();

      throw new Error(
        `Tesela ${key}: HTTP ${response.status} - ${detail}`
      );
    }

    const buffer = await response.arrayBuffer();

    if (controller.signal.aborted) {
      throw new DOMException("Petición cancelada", "AbortError");
    }

    const expectedBytes = resolution * resolution * 4;

    if (buffer.byteLength !== expectedBytes) {
      throw new Error(
        `Tesela ${key}: tamaño incorrecto. ` +
        `Recibidos ${buffer.byteLength}, esperados ${expectedBytes}`
      );
    }

    return {
      level,
      tile_x: x,
      tile_y: y,
      width: resolution,
      height: resolution,
      tile_size_degrees: size,
      nodata: -9999,
      elevations: new Float32Array(buffer),
      bounds,
    };
  })().finally(() => {
    if (signal) {
      signal.removeEventListener("abort", abortFromCaller);
    }

    // No borrar una petición nueva que haya sustituido a esta.
    if (pending.get(key)?.controller === controller) {
      pending.delete(key);
    }
  });

  pending.set(key, {
    promise: request,
    controller,
  });

  return request;
}

// Cancelar todas las peticiones pendientes.
export function clearTerrainCache() {
  for (const entry of pending.values()) {
    entry.controller.abort();
  }

  pending.clear();
  metadataPromise = null;
}
