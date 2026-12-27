// Keep the old distance key readable by earlier releases on the same origin.
export const BOARD_KEY = 'axbyz-racer-top10-v1';
const BEST_KEY = 'axbyz-racer-distance-best';
const fallbackName = 'Piloto';

function pilot(value) {
  return typeof value === 'string'
    ? value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 10) || fallbackName
    : fallbackName;
}

export function topTen(entries) {
  const unique = new Map();
  for (const row of entries) {
    if (typeof row?.id !== 'string' || !row.id || row.id.length > 64 ||
        !Number.isFinite(row.distance) || row.distance < 1 ||
        row.distance > Number.MAX_SAFE_INTEGER || unique.has(row.id)) continue;
    unique.set(row.id, {
      id: row.id, name: pilot(row.name), distance: row.distance,
      hits: Number.isSafeInteger(row.hits) && row.hits >= 0 ? row.hits : null,
      peak: Number.isSafeInteger(row.peak) && row.peak >= 0 ? row.peak : null
    });
  }
  return [...unique.values()].sort((a,b) => b.distance - a.distance).slice(0, 10);
}

export function createLeaderboard(getStorage = () => window.localStorage) {
  let name = fallbackName, rows = [], persistent = true;
  function refresh() {
    try {
      const storage = getStorage();
      let saved;
      try { saved = JSON.parse(storage.getItem(BOARD_KEY) || 'null'); }
      catch { /* Recover the independent distance record below. */ }
      if (Array.isArray(saved?.rows)) {
        name = pilot(saved.name);
        rows = topTen([...saved.rows, ...rows]);
      }
      const previous = Number(storage.getItem(BEST_KEY));
      if (Number.isFinite(previous) && previous > (rows[0]?.distance ?? 0)) {
        rows = topTen([{id:'legacy', distance:previous, name:'Récord'}, ...rows]);
      }
    } catch { persistent = false; }
  }
  function save() {
    try {
      const storage = getStorage();
      storage.setItem(BOARD_KEY, JSON.stringify({name, rows}));
      if (rows.length) storage.setItem(BEST_KEY, String(rows[0].distance));
      persistent = true;
    } catch { persistent = false; }
  }
  refresh();
  return {
    get rows() { return rows; },
    get name() { return name; },
    get persistent() { return persistent; },
    get best() { return rows[0]?.distance ?? 0; },
    refresh,
    backup() {
      return JSON.stringify({format:BOARD_KEY, rows}, null, 2);
    },
    restore(text) {
      const data = JSON.parse(text);
      if (data?.format !== BOARD_KEY || !Array.isArray(data.rows) || !data.rows.length ||
          data.rows.length > 10 || topTen(data.rows).length !== data.rows.length) {
        throw new Error('Copia de marcas inválida');
      }
      refresh();
      rows = topTen([...rows, ...data.rows]);
      save();
    },
    finish(race) {
      if (race.phase !== 'over' || race.runId || race.distance < 1) return;
      refresh();
      race.runId = globalThis.crypto?.randomUUID?.() ?? Date.now() + '-' + Math.random();
      rows = topTen([...rows, {id:race.runId, name, distance:race.distance, hits:race.hits, peak:race.peakSpeed}]);
      race.placement = rows.findIndex(row => row.id === race.runId) + 1;
      save();
    },
    rename(value, runId) {
      refresh();
      name = pilot(value);
      const last = rows.find(row => row.id === runId);
      if (last) last.name = name;
      save();
    }
  };
}
