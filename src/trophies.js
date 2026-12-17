import './style.css';
import { store, escapeHtml } from './store.js';
import { renderNav, CREDITS_HTML } from './nav.js';
import trophyData from './data/trophies.json';
import locations from './data/locations.json';
import gtadbPins from './data/gtadb-pins.json';
import collectibles from './data/collectibles.json';

renderNav('trophies');

const { trophies, meta } = trophyData;
const CATEGORY_LABELS = {
  platinum: 'Platinum',
  story: 'Story',
  strangers: 'Strangers',
  activities: 'Activities',
  collectibles: 'Collectibles',
  exploration: 'Exploration',
  crime: 'Crime',
  economy: 'Money & property',
  completion: 'Completion',
  misc: 'Secrets & one-offs',
};
const STATUS_LABELS = { confirmed: 'Confirmed', partial: 'Partly confirmed', unknown: 'Needs info' };
const TIER_ICON = { platinum: '◆', gold: '●', silver: '●', bronze: '●' };

const pinsFor = (id) => [...locations.pins, ...collectibles.pins, ...gtadbPins.pins, ...store.get().customPins].filter((p) => p.trophy === id || (p.also || []).includes(id));

const catSel = document.querySelector('#catSel');
catSel.innerHTML += Object.entries(CATEGORY_LABELS)
  .map(([k, v]) => `<option value="${k}">${v}</option>`)
  .join('');

const revealed = new Set();

function card(t) {
  const earned = store.isEarned(t.id);
  const spoilersOn = document.querySelector('#showSpoilers').checked;
  const masked = t.hidden && !spoilersOn && !revealed.has(t.id) && !earned;
  const pins = pinsFor(t.id);
  const found = pins.filter((p) => store.isFound(p.id)).length;
  const target = t.target ? `<span class="chip">Target: ${t.target.toLocaleString()}</span>` : '';
  const missable = t.missable
    ? `<span class="chip warn" title="Check the notes below">${t.missable === 'soft' ? 'Possibly missable' : 'Could be missable'}</span>`
    : '';
  return `
  <article class="trophy t-${t.tier} ${earned ? 'earned' : ''} ${masked ? 'masked' : ''}" id="${t.id}">
    <label class="check" title="Mark as earned">
      <input type="checkbox" data-earn="${t.id}" ${earned ? 'checked' : ''} />
      <span class="tier-icon tier-${t.tier}">${TIER_ICON[t.tier]}</span>
    </label>
    <div class="trophy-body">
      <div class="trophy-title">
        <h3>${masked ? 'Hidden trophy' : escapeHtml(t.name)}</h3>
        <span class="chip tier-${t.tier}">${t.tier}</span>
        ${t.category !== t.tier ? `<span class="chip">${CATEGORY_LABELS[t.category]}</span>` : ""}
        ${t.hidden ? '<span class="chip">Hidden</span>' : ''}
        ${target}${missable}
        <span class="chip status-${t.status}" title="${escapeHtml(meta.statusKey[t.status])}">${STATUS_LABELS[t.status]}</span>
      </div>
      ${
        masked
          ? `<p class="req"><button class="reveal" data-reveal="${t.id}">Reveal spoiler</button></p>`
          : `<p class="req">${escapeHtml(t.requirement)}</p>
             <ul class="guide">${t.guide.map((g) => `<li>${escapeHtml(g)}</li>`).join('')}</ul>`
      }
      ${
        pins.length
          ? `<a class="map-link" href="./index.html?trophy=${t.id}">📍 Show on map · ${found}/${pins.length} pins found</a>`
          : t.pins
            ? `<span class="map-link muted">📍 Exact spots not mapped yet. Add them with "Add my own pin" on the map.</span>`
            : ''
      }
    </div>
  </article>`;
}

function render() {
  const q = document.querySelector('#tsearch').value.trim().toLowerCase();
  const tier = document.querySelector('#tierSel').value;
  const cat = catSel.value;
  const status = document.querySelector('#statusSel').value;
  const hideEarned = document.querySelector('#hideEarned').checked;
  const spoilers = document.querySelector('#showSpoilers').checked;

  const list = trophies.filter((t) => {
    if (tier && t.tier !== tier) return false;
    if (cat && t.category !== cat) return false;
    if (status && t.status !== status) return false;
    if (hideEarned && store.isEarned(t.id)) return false;
    if (q) {
      const canSearchName = !t.hidden || spoilers || revealed.has(t.id);
      const hay = (canSearchName ? `${t.name} ${t.requirement} ${t.guide.join(' ')}` : t.category).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  document.querySelector('#trophyList').innerHTML = list.length ? list.map(card).join('') : '<p class="empty">No trophies match those filters.</p>';

  const earned = trophies.filter((t) => store.isEarned(t.id)).length;
  document.querySelector('#earnedCount').textContent = `${earned} / ${trophies.length}`;
  document.querySelector('#earnedBar').style.width = `${(earned / trophies.length) * 100}%`;
  document.querySelector('#tierCounts').innerHTML = ['platinum', 'gold', 'silver', 'bronze']
    .map((tr) => {
      const all = trophies.filter((t) => t.tier === tr);
      const got = all.filter((t) => store.isEarned(t.id)).length;
      return `<span class="tier-${tr}">${TIER_ICON[tr]} ${got}/${all.length}</span>`;
    })
    .join('');
}

document.querySelector('#trophyList').addEventListener('change', (e) => {
  const id = e.target.dataset.earn;
  if (id) store.toggleEarned(id);
});
document.querySelector('#trophyList').addEventListener('click', (e) => {
  const id = e.target.dataset.reveal;
  if (id) {
    revealed.add(id);
    render();
  }
});
for (const sel of ['#tsearch', '#tierSel', '#catSel', '#statusSel', '#hideEarned', '#showSpoilers']) {
  document.querySelector(sel).addEventListener(sel === '#tsearch' ? 'input' : 'change', render);
}

const statusCounts = Object.keys(STATUS_LABELS).map((s) => `${trophies.filter((t) => t.status === s).length} ${STATUS_LABELS[s].toLowerCase()}`);
document.querySelector('#sources').innerHTML = `
  <h2>About this data</h2>
  <p>Trophy names and requirements are compiled from published trophy lists, with descriptions written for this site. Right now: ${statusCounts.join(', ')}.
  Edit <code>src/data/trophies.json</code> to correct or fill anything in.</p>
  <ul>${meta.sources.map((s) => `<li><a href="${s.url}" target="_blank" rel="noopener">${escapeHtml(s.name)}</a></li>`).join('')}</ul>
  ${CREDITS_HTML}
  <p class="hint">Last reviewed ${meta.lastReviewed}. Unofficial fan project, not affiliated with Rockstar Games, Take-Two or Sony.</p>`;

store.onChange(render);
render();

function focusHash() {
  const id = location.hash.slice(1);
  if (!id) return;
  if (trophies.some((t) => t.id === id && t.hidden)) revealed.add(id);
  render();
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ block: 'start' });
    el.classList.add('flash');
  }
}
window.addEventListener('hashchange', focusHash);
focusHash();
