import { todayISO, mondayOf } from './data/program.js';

const KEY = 'calistenia3d.v1';

function defaults() {
  return {
    version: 1,
    profile: { name: '' },
    startDate: mondayOf(todayISO()),
    logs: [],
    prs: { pushup: '', pike: '', pistol: '' },
    body: [],
    settings: { sound: true, speed: 1 }
  };
}

let cache = null;

export function loadState() {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      cache = defaults();
      return cache;
    }
    const parsed = JSON.parse(raw);
    cache = { ...defaults(), ...parsed, settings: { ...defaults().settings, ...(parsed.settings || {}) } };
    if (!Array.isArray(cache.logs)) cache.logs = [];
    if (!Array.isArray(cache.body)) cache.body = [];
    return cache;
  } catch {
    cache = defaults();
    return cache;
  }
}

export function saveState(state = cache) {
  if (!state) return;
  cache = state;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked */
  }
}

export function updateState(mutator) {
  const state = loadState();
  mutator(state);
  saveState(state);
  return state;
}

export function isSessionDone(state, date, session) {
  return state.logs.some((l) => l.date === date && l.session === session);
}

export function getLog(state, date, session) {
  return state.logs.find((l) => l.date === date && l.session === session) || null;
}

export function addLog(entry) {
  return updateState((state) => {
    const idx = state.logs.findIndex((l) => l.date === entry.date && l.session === entry.session);
    if (idx >= 0) state.logs[idx] = entry;
    else state.logs.push(entry);
  });
}

export function completedCount(state) {
  return state.logs.length;
}

export function weekLogs(state, weekDates) {
  const dates = new Set(weekDates.map((d) => d.date));
  return state.logs.filter((l) => dates.has(l.date));
}

export function setPR(key, value) {
  return updateState((state) => {
    state.prs[key] = value;
  });
}

export function addBodyEntry(entry) {
  return updateState((state) => {
    state.body = state.body.filter((b) => b.date !== entry.date);
    state.body.push(entry);
    state.body.sort((a, b) => (a.date < b.date ? -1 : 1));
  });
}

export function resetCycle() {
  return updateState((state) => {
    state.startDate = mondayOf(todayISO());
    state.logs = [];
  });
}

export function wipeAll() {
  cache = defaults();
  saveState(cache);
  return cache;
}

export function exportJSON() {
  const state = loadState();
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `calistenia-3d-backup-${todayISO()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function importJSON(file) {
  const text = await file.text();
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.logs)) {
    throw new Error('Arquivo de backup inválido.');
  }
  cache = { ...defaults(), ...parsed, settings: { ...defaults().settings, ...(parsed.settings || {}) } };
  saveState(cache);
  return cache;
}
