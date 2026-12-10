// const API_URL = "https://gis-portfolio-api.vercel.app";

const API_URL = "http://localhost:8000";
const cache = new Map();
const pending = new Map();
let metadata;

export async function loadTerrainMetadata() {
  if (!metadata) {
    metadata = fetch(`${API_URL}/terrain/bin/metadata`)
      .then(r => {
        if (!r.ok) throw new Error(`Metadata: ${r.status}`);
        return r.json();
      })
      .catch(e => {
        metadata = null;
        throw e;
      });
  }
  return metadata;
}

export function loadTile(level, x, y) {
  const key = `${level}_${x}_${y}`;

  if (cache.has(key)) return Promise.resolve(cache.get(key));
  if (pending.has(key)) return pending.get(key);

  const request = Promise.all([
    fetch(`${API_URL}/terrain/bin/${level}/${x}/${y}`),
    loadTerrainMetadata()
  ]).then(async ([res, meta]) => {
    if (!res.ok) throw new Error(`Tesela ${key}: ${res.status}`);

    const c = meta.levels[String(level)];
    if (!c) throw new Error(`LOD ${level} no definido`);

    const buffer = await res.arrayBuffer();
    if (buffer.byteLength !== c.width * c.height * 2)
      throw new Error(`Tamaño incorrecto: ${key}`);

    const tile = {
      level,
      tile_x: x,
      tile_y: y,
      width: c.width,
      height: c.height,
      tile_size_degrees: c.tile_size_degrees,
      nodata: meta.nodata,
      elevations: new Int16Array(buffer),
      bounds: {
        min_lon: -180 + x * c.tile_size_degrees,
        min_lat: -60 + y * c.tile_size_degrees,
        max_lon: -180 + (x + 1) * c.tile_size_degrees,
        max_lat: -60 + (y + 1) * c.tile_size_degrees
      }
    };

    cache.set(key, tile);
    return tile;
  }).finally(() => pending.delete(key));

  pending.set(key, request);
  return request;
}

export function clearTerrainCache() {
  cache.clear();
  pending.clear();
  metadata = null;
}
