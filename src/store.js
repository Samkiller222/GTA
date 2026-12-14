// Progress is saved in the browser (localStorage), so nothing needs a server.
const KEY = 'leonida-atlas:v1';

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { found: raw.found || {}, earned: raw.earned || {}, customPins: raw.customPins || [], prefs: raw.prefs || {} };
  } catch {
    return { found: {}, earned: {}, customPins: [], prefs: {} };
  }
}

const state = load();
const listeners = new Set();

function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
  listeners.forEach((fn) => fn(state));
}

export const store = {
  get: () => state,
  onChange: (fn) => listeners.add(fn),
  isFound: (id) => !!state.found[id],
  toggleFound(id) {
    if (state.found[id]) delete state.found[id];
    else state.found[id] = true;
    save();
  },
  isEarned: (id) => !!state.earned[id],
  toggleEarned(id) {
    if (state.earned[id]) delete state.earned[id];
    else state.earned[id] = true;
    save();
  },
  addCustomPin(pin) {
    state.customPins.push(pin);
    save();
  },
  removeCustomPin(id) {
    state.customPins = state.customPins.filter((p) => p.id !== id);
    delete state.found[id];
    save();
  },
  setPref(key, value) {
    state.prefs[key] = value;
    save();
  },
  exportJSON: () => JSON.stringify(state, null, 2),
  importJSON(text) {
    const data = JSON.parse(text);
    state.found = data.found || {};
    state.earned = data.earned || {};
    state.customPins = data.customPins || [];
    state.prefs = data.prefs || state.prefs;
    save();
  },
  reset() {
    state.found = {};
    state.earned = {};
    save();
  },
};

export function downloadText(filename, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
