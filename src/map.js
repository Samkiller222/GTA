import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './style.css';
import { MAP } from './config.js';
import { store, downloadText, escapeHtml } from './store.js';
import { renderNav, CREDITS_HTML } from './nav.js';
import categories from './data/categories.json';
import locations from './data/locations.json';
import gtadbPins from './data/gtadb-pins.json';
import collectibles from './data/collectibles.json';
import trophyData from './data/trophies.json';

renderNav('map');
document.querySelector('#credits').innerHTML = CREDITS_HTML;

const GTADB = 'https://map.gtadb.org/#VI,';
const builtInPins = [...locations.pins, ...collectibles.pins, ...gtadbPins.pins];
const catById = Object.fromEntries(categories.map((c) => [c.id, c]));
const trophyById = Object.fromEntries(trophyData.trophies.map((t) => [t.id, t]));
const params = new URLSearchParams(location.search);
let trophyFilter = params.get('trophy');
if (trophyFilter && !trophyById[trophyFilter]) trophyFilter = null;

// ---- Map setup -------------------------------------------------------------
// World units (X east, Y north) <-> Leaflet CRS.Simple, where 1 unit = 1 zoom-0 tile pixel.
const SCALE = MAP.worldSize / 1024;
const toLatLng = (X, Y) => L.latLng(-(MAP.zero - Y) / SCALE, (X + MAP.zero) / SCALE);
const fromLatLng = (ll) => ({ X: Math.round(ll.lng * SCALE - MAP.zero), Y: Math.round(MAP.zero + ll.lat * SCALE) });
const [[px0, py0], [px1, py1]] = MAP.pixelBounds;
const bounds = L.latLngBounds([-py1, px0], [-py0, px1]);
const landBounds = L.latLngBounds([-870, 150], [-150, 690]);

const map = L.map('map', {
  crs: L.CRS.Simple,
  minZoom: -1,
  maxZoom: 7,
  zoomSnap: 0.5,
  maxBounds: bounds.pad(0.1),
  zoomControl: false,
  preferCanvas: true,
});
L.control.zoom({ position: 'topright' }).addTo(map);
map.attributionControl.setPrefix(false);
// Only request tiles that exist and aren't plain ocean: everything else is drawn
// by the map's ocean-coloured background, so there are no 404s or empty requests.
const TileLayer = L.TileLayer.extend({
  createTile(coords, done) {
    if (!hasTile(coords)) {
      const blank = document.createElement('div');
      setTimeout(() => done(null, blank), 0);
      return blank;
    }
    return L.TileLayer.prototype.createTile.call(this, coords, done);
  },
});
let tileIndex = null;
function hasTile({ x, y, z }) {
  const t = tileIndex?.[z];
  if (!t) return !tileIndex; // index not loaded yet: just try
  const i = (y - t.y0) * t.w + (x - t.x0);
  if (x < t.x0 || y < t.y0 || x >= t.x0 + t.w || y >= t.y0 + t.h) return false;
  return (t.bytes[i >> 3] >> (i & 7)) & 1;
}
const tiles = new TileLayer(MAP.tiles, {
  tileSize: 256,
  minNativeZoom: 0,
  maxNativeZoom: MAP.maxNativeZoom,
  minZoom: -1,
  maxZoom: 8,
  bounds,
  noWrap: true,
  keepBuffer: 4,
  updateWhenZooming: false,
  attribution: MAP.attribution,
});
fetch('tiles/index.json')
  .then((r) => r.json())
  .then((idx) => {
    for (const z of Object.keys(idx)) idx[z].bytes = Uint8Array.from(atob(idx[z].bits), (c) => c.charCodeAt(0));
    tileIndex = idx;
  })
  .catch(() => {})
  .finally(() => tiles.addTo(map));
map.fitBounds(landBounds);

document.querySelector('#placeholderNotice').innerHTML =
  '<strong>About the pins.</strong> Pins sit on real places from the gtadb.org community map. Trophy pins use locations reported by trophy guides. Ones marked <em>Approximate</em> are in the right area but not on the exact spot. Dashed pins have not been checked in-game yet.';

// Region labels
const labelLayer = L.layerGroup().addTo(map);
for (const l of locations.labels || []) {
  L.marker(toLatLng(l.X, l.Y), {
    interactive: false,
    keyboard: false,
    icon: L.divIcon({ className: 'map-label-wrap', html: `<span class="map-label ${l.county ? 'county' : ''}">${escapeHtml(l.name)}</span>`, iconSize: [0, 0] }),
  }).addTo(labelLayer);
}
const syncLabels = () => {
  const z = map.getZoom();
  document.querySelector('#map').classList.toggle('show-towns', z >= 1);
};
map.on('zoomend', syncLabels);
syncLabels();

// Places layer: every GTA VI landmark from gtadb.org (CC BY 4.0), loaded on demand.
let places = null;
const placesLayer = L.layerGroup();
const placeTitle = (name) => (name.trim() ? name.replace(/^\s*\?/, 'Unnamed place') : 'Unnamed place');
function placePopupHtml(pl) {
  const [title, ...area] = placeTitle(pl.name).split(',');
  const tags = pl.tags.map((t) => t.replace(/^#/, '')).filter((t, i, a) => a.indexOf(t) === i);
  const badges = [
    pl.flags.includes('demolished') && '<span class="badge warn">Demolished in later footage</span>',
    pl.flags.includes('closed') && '<span class="badge warn">Closed</span>',
    pl.flags.includes('enterable') && '<span class="badge info">Enterable</span>',
  ].filter(Boolean).join(' ');
  const real = pl.real
    ? `<p class="real">Real-world counterpart${pl.flags.includes('unconfirmed') ? ' (unconfirmed)' : ''}: ${pl.ll ? `<a href="https://www.google.com/maps/search/?api=1&query=${pl.ll[0]},${pl.ll[1]}" target="_blank" rel="noopener">${escapeHtml(pl.real)}</a>` : escapeHtml(pl.real)}</p>`
    : '';
  return `<div class="popup">
    <div class="popup-cat" style="--c:#94a0b8">Place${area.length ? ` · <span class="region">${escapeHtml(area.join(',').trim())}</span>` : ''}</div>
    <h3>${escapeHtml(title)}</h3>
    ${tags.length ? `<p class="tags">${tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join(' ')}</p>` : ''}
    ${real}${badges}
    <div class="info-src"><a href="${GTADB}${encodeURIComponent(pl.id)}" target="_blank" rel="noopener">${escapeHtml(pl.id)} on map.gtadb.org</a> · photos and edits there · CC BY 4.0</div>
  </div>`;
}
async function loadPlaces() {
  if (places) return places;
  const res = await fetch('data/places.json');
  places = (await res.json()).places.map(([id, name, X, Y, tags, real, ll, flags]) => ({
    id, name, X, Y, tags, real, ll, flags,
    hay: `${name} ${real} ${tags.join(' ')}`.toLowerCase(),
  }));
  for (const pl of places) {
    const gone = pl.flags.includes('demolished');
    L.circleMarker(toLatLng(pl.X, pl.Y), { radius: 3.5, color: '#0b0f17', weight: 1, fillColor: gone ? '#7b8494' : '#e8ecf4', fillOpacity: 0.85 })
      .bindTooltip(escapeHtml(placeTitle(pl.name)), { direction: 'top' })
      .bindPopup(() => placePopupHtml(pl), { maxWidth: 300 })
      .addTo(placesLayer);
  }
  return places;
}
loadPlaces().then(() => renderSearchResults());

// ---- Pins ------------------------------------------------------------------
const prefs = store.get().prefs;
const visibleCats = new Set(prefs.visibleCats || categories.map((c) => c.id));
// Categories added after the visitor saved their filters start switched on.
if (prefs.visibleCats) {
  const known = new Set(prefs.knownCats || ['trophy-spot', 'stranger', 'bank', 'gang-op', 'shop', 'jewelry', 'meditation', 'card', 'waink', 'activity', 'drone-race', 'race', 'fishing', 'arcade', 'gun-store', 'modshop', 'paynspray', 'garage', 'custom']);
  for (const c of categories) if (!known.has(c.id)) visibleCats.add(c.id);
}
store.setPref('knownCats', categories.map((c) => c.id));
const markers = new Map(); // id -> { pin, marker }
let layer = ['all', 'trophy', 'items'].includes(params.get('layer')) ? params.get('layer') : prefs.layer || 'all';
const inLayer = (catId) => layer === 'all' || [layer, 'both'].includes((catById[catId] || catById.custom).layer);

function allPins() {
  return [...builtInPins, ...store.get().customPins.filter((p) => p.X != null)];
}

function iconFor(pin) {
  const cat = catById[pin.category] || catById.custom;
  const cls = ['pin', pin.verified ? 'verified' : 'unverified', store.isFound(pin.id) ? 'found' : ''].join(' ');
  return L.divIcon({
    className: '',
    html: `<div class="${cls}" style="--c:${cat.color}"><span>${cat.glyph}</span></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 34],
    popupAnchor: [0, -32],
  });
}

function popupHtml(pin) {
  const cat = catById[pin.category] || catById.custom;
  const linked = [pin.trophy, ...(pin.also || [])].filter(Boolean).map((id) => trophyById[id]).filter(Boolean);
  const found = store.isFound(pin.id);
  const regionName = pin.area || '';
  return `
    <div class="popup">
      <div class="popup-cat" style="--c:${cat.color}">${cat.glyph} ${escapeHtml(cat.label)}${regionName ? ` · <span class="region">${escapeHtml(regionName)}</span>` : ''}</div>
      <h3>${escapeHtml(pin.title)}</h3>
      <p>${escapeHtml(pin.description)}</p>
      ${pin.verified ? '<span class="badge ok">Checked in-game</span>' : pin.basis === 'best-guess' ? '<span class="badge warn">Best guess</span>' : pin.basis === 'approximate' ? '<span class="badge warn">Approximate: right area, exact spot not pinned</span>' : pin.custom ? '<span class="badge warn">Your pin</span>' : '<span class="badge info">Real place, not yet checked in-game</span>'}
      ${pin.realWorld ? `<p class="real">Real-world counterpart: ${escapeHtml(pin.realWorld)}</p>` : ''}
      ${pin.info ? `<div class="info-src">Location info: ${escapeHtml(pin.info)}${pin.source ? ' · position: gtadb.org' : ''}</div>` : ''}
      ${pin.source?.startsWith('gtadb:') ? `<div class="info-src"><a href="${GTADB}${encodeURIComponent(pin.source.slice(6))}" target="_blank" rel="noopener">${escapeHtml(pin.source.slice(6))} on map.gtadb.org</a> · CC BY 4.0</div>` : ''}
      ${linked.map((t) => `<a class="trophy-link tier-${t.tier}" href="./trophies.html#${t.id}">🏆 ${escapeHtml(t.name)}</a>`).join('')}
      <div class="popup-actions">
        <button data-act="found" data-id="${escapeHtml(pin.id)}" class="${found ? 'done' : 'primary'}">${found ? '✓ Found' : 'Mark as found'}</button>
        ${pin.custom ? `<button data-act="remove" data-id="${escapeHtml(pin.id)}">Delete</button>` : ''}
        <button data-act="copy" data-id="${escapeHtml(pin.id)}" title="Copy this pin as JSON for src/data/locations.json">Copy JSON</button>
      </div>
    </div>`;
}

function matches(pin) {
  if (!visibleCats.has(pin.category)) return false;
  if (!trophyFilter && !inLayer(pin.category)) return false;
  if (document.querySelector('#hideFound').checked && store.isFound(pin.id)) return false;
  if (document.querySelector('#verifiedOnly').checked && !pin.verified) return false;
  if (trophyFilter && pin.trophy !== trophyFilter && !(pin.also || []).includes(trophyFilter)) return false;
  const q = document.querySelector('#search').value.trim().toLowerCase();
  if (q) {
    const t = pin.trophy && trophyById[pin.trophy];
    const hay = `${pin.title} ${pin.description} ${pin.area || ''} ${catById[pin.category]?.label || ''} ${t ? t.name : ''}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

function render() {
  const pins = allPins();
  const seen = new Set();
  for (const pin of pins) {
    seen.add(pin.id);
    let entry = markers.get(pin.id);
    if (!entry) {
      const marker = L.marker(toLatLng(pin.X, pin.Y), { icon: iconFor(pin), title: pin.title, riseOnHover: true });
      marker.bindPopup(() => popupHtml(pin), { maxWidth: 300 });
      entry = { pin, marker };
      markers.set(pin.id, entry);
    }
    entry.marker.setIcon(iconFor(pin));
    const show = matches(pin);
    if (show && !map.hasLayer(entry.marker)) entry.marker.addTo(map);
    if (!show && map.hasLayer(entry.marker)) entry.marker.remove();
  }
  for (const [id, entry] of markers) {
    if (!seen.has(id)) {
      entry.marker.remove();
      markers.delete(id);
    }
  }
  renderSidebar(pins);
}

// ---- Sidebar ---------------------------------------------------------------
function renderSidebar(pins) {
  const counts = {};
  for (const p of pins) {
    const c = (counts[p.category] ||= { total: 0, found: 0 });
    c.total++;
    if (store.isFound(p.id)) c.found++;
  }
  const shownCats = categories.filter((c) => inLayer(c.id));
  const groups = [...new Set(shownCats.map((c) => c.group))];
  document.querySelector('#categories').innerHTML = groups
    .map(
      (g) => `<h3>${escapeHtml(g)}</h3>` +
        shownCats
          .filter((c) => c.group === g)
          .map((c) => {
            const n = counts[c.id] || { total: 0, found: 0 };
            return `<label class="cat ${visibleCats.has(c.id) ? '' : 'off'}" style="--c:${c.color}">
              <input type="checkbox" data-cat="${c.id}" ${visibleCats.has(c.id) ? 'checked' : ''} />
              <span class="dot">${c.glyph}</span><span class="name">${escapeHtml(c.label)}</span>
              <span class="count">${n.total ? `${n.found}/${n.total}` : 'none yet'}</span></label>`;
          })
          .join(''),
    )
    .join('');

  document.querySelectorAll('#layerSwitch button').forEach((b) => b.classList.toggle('active', b.dataset.layer === layer));
  const byTrophy = document.querySelector('#byTrophy');
  byTrophy.hidden = layer !== 'trophy';
  if (layer === 'trophy') {
    const rows = trophyData.trophies
      .map((t) => ({ t, ps: pins.filter((p) => p.trophy === t.id || (p.also || []).includes(t.id)) }))
      .filter((r) => r.ps.length);
    byTrophy.innerHTML = '<h3>By trophy</h3>' + rows
      .map(({ t, ps }) => {
        const f = ps.filter((p) => store.isFound(p.id)).length;
        const name = t.hidden && !store.isEarned(t.id) && !prefs.spoilers ? `Hidden ${t.category} trophy` : t.name;
        return `<a class="trophy-row ${trophyFilter === t.id ? 'on' : ''}" href="?trophy=${t.id}" data-trophy="${t.id}">
          <span class="tier-icon tier-${t.tier}">●</span><span class="name">${escapeHtml(name)}</span><span class="count">${f}/${ps.length}</span></a>`;
      })
      .join('');
  }

  const relevant = pins.filter((p) => !trophyFilter || p.trophy === trophyFilter || (p.also || []).includes(trophyFilter));
  const found = relevant.filter((p) => store.isFound(p.id)).length;
  document.querySelector('#foundCount').textContent = `${found} / ${relevant.length}`;
  document.querySelector('#foundBar').style.width = relevant.length ? `${(found / relevant.length) * 100}%` : '0';

  const tf = document.querySelector('#trophyFilter');
  if (trophyFilter) {
    const t = trophyById[trophyFilter];
    tf.hidden = false;
    tf.innerHTML = `Showing pins for <strong class="tier-${t.tier}">🏆 ${escapeHtml(t.name)}</strong><br><small>${escapeHtml(t.requirement)}</small><br><button id="clearTrophy">Show all pins</button>`;
  } else {
    tf.hidden = true;
  }
}

document.querySelector('#categories').addEventListener('change', (e) => {
  const id = e.target.dataset.cat;
  if (!id) return;
  if (e.target.checked) visibleCats.add(id);
  else visibleCats.delete(id);
  store.setPref('visibleCats', [...visibleCats]);
  render();
});
document.querySelector('#trophyFilter').addEventListener('click', (e) => {
  if (e.target.id !== 'clearTrophy') return;
  trophyFilter = null;
  history.replaceState(null, '', location.pathname);
  render();
  map.fitBounds(landBounds);
});
for (const id of ['#hideFound', '#verifiedOnly']) {
  const el = document.querySelector(id);
  el.checked = !!prefs[id.slice(1)];
  el.addEventListener('change', () => {
    store.setPref(id.slice(1), el.checked);
    render();
  });
}
document.querySelector('#search').addEventListener('input', () => {
  render();
  renderSearchResults();
});
function renderSearchResults() {
  const box = document.querySelector('#searchResults');
  const q = document.querySelector('#search').value.trim().toLowerCase();
  if (q.length < 2 || !places) {
    box.innerHTML = '';
    return;
  }
  const hits = places.filter((p) => p.hay.includes(q)).slice(0, 8);
  box.innerHTML = hits.length
    ? '<h3>Places</h3>' + hits.map((p) => `<button class="place-hit" data-place="${escapeHtml(p.id)}">${escapeHtml(placeTitle(p.name))}</button>`).join('')
    : '';
}
document.querySelector('#searchResults').addEventListener('click', (e) => {
  const id = e.target.dataset.place;
  const pl = id && places.find((p) => p.id === id);
  if (!pl) return;
  const ll = toLatLng(pl.X, pl.Y);
  map.setView(ll, 4);
  L.popup({ maxWidth: 300 }).setLatLng(ll).setContent(placePopupHtml(pl)).openOn(map);
});
const placesToggle = document.querySelector('#showPlaces');
placesToggle.checked = !!prefs.showPlaces;
const syncPlaces = async () => {
  if (placesToggle.checked) {
    await loadPlaces();
    placesLayer.addTo(map);
  } else placesLayer.remove();
};
placesToggle.addEventListener('change', () => {
  store.setPref('showPlaces', placesToggle.checked);
  syncPlaces();
});
syncPlaces();
document.querySelector('#layerSwitch').addEventListener('click', (e) => {
  const l = e.target.dataset.layer;
  if (!l) return;
  layer = l;
  store.setPref('layer', l);
  render();
});
document.querySelector('#byTrophy').addEventListener('click', (e) => {
  const a = e.target.closest('[data-trophy]');
  if (!a) return;
  e.preventDefault();
  trophyFilter = a.dataset.trophy;
  history.replaceState(null, '', `?trophy=${trophyFilter}`);
  render();
  const ll = [...markers.values()].filter((m) => map.hasLayer(m.marker)).map((m) => m.marker.getLatLng());
  if (ll.length) map.fitBounds(L.latLngBounds(ll).pad(0.3), { maxZoom: 4 });
});
document.querySelector('#showAll').addEventListener('click', () => {
  categories.forEach((c) => visibleCats.add(c.id));
  store.setPref('visibleCats', [...visibleCats]);
  render();
});
document.querySelector('#hideAll').addEventListener('click', () => {
  visibleCats.clear();
  store.setPref('visibleCats', []);
  render();
});
document.querySelector('#sidebarToggle').addEventListener('click', () => {
  document.querySelector('#sidebar').classList.toggle('collapsed');
  setTimeout(() => map.invalidateSize(), 250);
});

// Popup buttons (one delegated listener, so it never doubles up)
document.querySelector('#map').addEventListener('click', (ev) => {
  const btn = ev.target.closest('.leaflet-popup button[data-act]');
  if (!btn) return;
  const id = btn.dataset.id;
  const entry = markers.get(id);
  if (!entry) return;
  if (btn.dataset.act === 'found') {
    store.toggleFound(id);
    entry.marker.setPopupContent(popupHtml(entry.pin));
  } else if (btn.dataset.act === 'remove') {
    map.closePopup();
    store.removeCustomPin(id);
  } else if (btn.dataset.act === 'copy') {
    const { custom, ...clean } = entry.pin;
    navigator.clipboard?.writeText(JSON.stringify(clean));
    btn.textContent = 'Copied';
  }
});

// ---- Add pin mode ----------------------------------------------------------
let adding = false;
const addBtn = document.querySelector('#addPin');
addBtn.addEventListener('click', () => {
  adding = !adding;
  addBtn.classList.toggle('active', adding);
  addBtn.textContent = adding ? 'Click the map to place it… (cancel)' : '＋ Add my own pin';
  document.querySelector('#map').classList.toggle('placing', adding);
});

map.on('click', (e) => {
  if (!adding) return;
  const { X, Y } = fromLatLng(e.latlng);
  const opts = categories.map((c) => `<option value="${c.id}" ${c.id === 'custom' ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('');
  const trophyOpts = ['<option value="">No trophy</option>', ...trophyData.trophies.map((t) => `<option value="${t.id}">${escapeHtml(t.name)}</option>`)].join('');
  const form = L.popup({ maxWidth: 300 })
    .setLatLng(e.latlng)
    .setContent(`
      <form class="popup add-form">
        <h3>New pin at X ${X}, Y ${Y}</h3>
        <input name="title" placeholder="Title" required />
        <select name="category">${opts}</select>
        <select name="trophy">${trophyOpts}</select>
        <textarea name="description" rows="3" placeholder="Notes (how to reach it, what to do)"></textarea>
        <label><input type="checkbox" name="verified" /> I checked this in-game</label>
        <button class="primary" type="submit">Save pin</button>
      </form>`)
    .openOn(map);
  form.getElement().querySelector('form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const fd = new FormData(ev.target);
    const pin = {
      id: `custom-${Date.now().toString(36)}`,
      category: fd.get('category'),
      title: fd.get('title'),
      description: fd.get('description'),
      X,
      Y,
      verified: fd.get('verified') === 'on',
      custom: true,
    };
    if (fd.get('trophy')) pin.trophy = fd.get('trophy');
    store.addCustomPin(pin);
    visibleCats.add(pin.category);
    map.closePopup();
    addBtn.click();
  });
});

map.on('mousemove', (e) => {
  const { X, Y } = fromLatLng(e.latlng);
  document.querySelector('#coords').textContent = `X ${X}, Y ${Y}`;
});

// ---- Import / export -------------------------------------------------------
document.querySelector('#exportBtn').addEventListener('click', () => downloadText('leonida-atlas-progress.json', store.exportJSON()));
const fileInput = document.querySelector('#importFile');
document.querySelector('#importBtn').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', async () => {
  const file = fileInput.files[0];
  if (!file) return;
  try {
    store.importJSON(await file.text());
  } catch {
    document.querySelector('#coords').textContent = 'That file could not be read.';
  }
  fileInput.value = '';
});

store.onChange(render);
render();

// Focus on a trophy's pins or a single pin from the URL.
if (trophyFilter) {
  const ll = [...markers.values()].filter((m) => map.hasLayer(m.marker)).map((m) => m.marker.getLatLng());
  if (ll.length) map.fitBounds(L.latLngBounds(ll).pad(0.3), { maxZoom: 4 });
}
const focus = params.get('pin');
if (focus && markers.get(focus)) {
  const m = markers.get(focus).marker;
  if (!map.hasLayer(m)) m.addTo(map);
  map.setView(m.getLatLng(), 4);
  m.openPopup();
}

if (window.innerWidth < 720) document.querySelector('#sidebar').classList.add('collapsed');
