import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './style.css';
import { MAP } from './config.js';
import { store, downloadText, escapeHtml } from './store.js';
import { renderNav } from './nav.js';
import categories from './data/categories.json';
import locations from './data/locations.json';
import trophyData from './data/trophies.json';

renderNav('map');

const catById = Object.fromEntries(categories.map((c) => [c.id, c]));
const trophyById = Object.fromEntries(trophyData.trophies.map((t) => [t.id, t]));
const params = new URLSearchParams(location.search);
let trophyFilter = params.get('trophy');
if (trophyFilter && !trophyById[trophyFilter]) trophyFilter = null;

// ---- Map setup -------------------------------------------------------------
const { width: W, height: H } = MAP;
const toLatLng = (x, y) => L.latLng(H - y, x);
const fromLatLng = (ll) => ({ x: Math.round(ll.lng), y: Math.round(H - ll.lat) });

const bounds = L.latLngBounds([0, 0], [H, W]);
const map = L.map('map', {
  crs: L.CRS.Simple,
  minZoom: -2,
  maxZoom: 3,
  zoomSnap: 0.25,
  maxBounds: bounds.pad(0.25),
  attributionControl: true,
  zoomControl: false,
});
L.control.zoom({ position: 'topright' }).addTo(map);
L.imageOverlay(MAP.image, bounds).addTo(map);
map.fitBounds(bounds);
map.attributionControl.setPrefix(false);
map.attributionControl.addAttribution(MAP.isPlaceholder ? 'Illustrative placeholder map' : 'Map image: see README');

if (MAP.isPlaceholder) {
  document.querySelector('#placeholderNotice').innerHTML =
    '<strong>Work in progress.</strong> The map is an illustrative placeholder and pins with a dashed outline are not verified yet. See the README to swap in a real map and fix positions.';
} else {
  document.querySelector('#placeholderNotice').remove();
}

// ---- Pins ------------------------------------------------------------------
const prefs = store.get().prefs;
const visibleCats = new Set(prefs.visibleCats || categories.map((c) => c.id));
const markers = new Map(); // id -> { pin, marker }

function allPins() {
  return [...locations.pins, ...store.get().customPins];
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
  const regionName = pin.region ? pin.region.replace(/-/g, ' ') : '';
  return `
    <div class="popup">
      <div class="popup-cat" style="--c:${cat.color}">${cat.glyph} ${escapeHtml(cat.label)}${regionName ? ` · <span class="region">${escapeHtml(regionName)}</span>` : ''}</div>
      <h3>${escapeHtml(pin.title)}</h3>
      <p>${escapeHtml(pin.description)}</p>
      ${pin.verified ? '<span class="badge ok">Verified location</span>' : '<span class="badge warn">Placeholder position</span>'}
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
  if (document.querySelector('#hideFound').checked && store.isFound(pin.id)) return false;
  if (document.querySelector('#verifiedOnly').checked && !pin.verified) return false;
  if (trophyFilter && pin.trophy !== trophyFilter && !(pin.also || []).includes(trophyFilter)) return false;
  const q = document.querySelector('#search').value.trim().toLowerCase();
  if (q) {
    const t = pin.trophy && trophyById[pin.trophy];
    const hay = `${pin.title} ${pin.description} ${pin.region || ''} ${catById[pin.category]?.label || ''} ${t ? t.name : ''}`.toLowerCase();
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
      const marker = L.marker(toLatLng(pin.x, pin.y), { icon: iconFor(pin), title: pin.title, riseOnHover: true });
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
  const groups = [...new Set(categories.map((c) => c.group))];
  document.querySelector('#categories').innerHTML = groups
    .map(
      (g) => `<h3>${escapeHtml(g)}</h3>` +
        categories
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
  map.fitBounds(bounds);
});
for (const id of ['#hideFound', '#verifiedOnly']) {
  const el = document.querySelector(id);
  el.checked = !!prefs[id.slice(1)];
  el.addEventListener('change', () => {
    store.setPref(id.slice(1), el.checked);
    render();
  });
}
document.querySelector('#search').addEventListener('input', render);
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
  const { x, y } = fromLatLng(e.latlng);
  const opts = categories.map((c) => `<option value="${c.id}" ${c.id === 'custom' ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('');
  const trophyOpts = ['<option value="">No trophy</option>', ...trophyData.trophies.map((t) => `<option value="${t.id}">${escapeHtml(t.name)}</option>`)].join('');
  const form = L.popup({ maxWidth: 300 })
    .setLatLng(e.latlng)
    .setContent(`
      <form class="popup add-form">
        <h3>New pin at ${x}, ${y}</h3>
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
      x,
      y,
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
  const { x, y } = fromLatLng(e.latlng);
  document.querySelector('#coords').textContent = `x ${x}, y ${y}`;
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
  if (ll.length) map.fitBounds(L.latLngBounds(ll).pad(0.3), { maxZoom: 1 });
}
const focus = params.get('pin');
if (focus && markers.get(focus)) {
  const m = markers.get(focus).marker;
  if (!map.hasLayer(m)) m.addTo(map);
  map.setView(m.getLatLng(), 1);
  m.openPopup();
}

if (window.innerWidth < 720) document.querySelector('#sidebar').classList.add('collapsed');
