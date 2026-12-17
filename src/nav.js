export function renderNav(active) {
  const nav = document.querySelector('#topnav');
  nav.innerHTML = `
    <a class="brand" href="./index.html"><span class="brand-mark">L</span> Leonida Atlas</a>
    <a href="./index.html" class="${active === 'map' ? 'active' : ''}">Map</a>
    <a href="./trophies.html" class="${active === 'trophies' ? 'active' : ''}">Trophies</a>
    <span class="nav-note">Unofficial fan project. Not affiliated with Rockstar Games.</span>`;
}

// Credits shown on every page. gtadb.org data is CC BY 4.0, which requires this attribution.
export const CREDITS_HTML = `
  <h3>Credits</h3>
  <p>Map tiles and place data: <a href="https://map.gtadb.org" target="_blank" rel="noopener">GTA VI Map Tiles and GTA VI Landmarks Data</a>
  by gtadb.org and contributors, licensed <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.
  Changes: tiles renamed, landmark data filtered and turned into pins.</p>
  <p>Thanks to <a href="https://www.gtaboom.com/" target="_blank" rel="noopener">GTA BOOM</a> for research help. Their GTA 6 guides are worth a read.</p>`;
