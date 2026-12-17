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
  <p>Thanks to <a href="https://www.gtaboom.com/" target="_blank" rel="noopener">GTA BOOM</a> for research help. Their GTA 6 guides are worth a read.</p>
  <p>Collectible locations (magazines, cards, special vehicles and weapons) are summarised from the text guides of
  <a href="https://www.powerpyx.com/" target="_blank" rel="noopener">PowerPyx</a>,
  <a href="https://conquestcapped.com/guides/gta-6/unique-weapons/" target="_blank" rel="noopener">Conquest Capped</a>,
  <a href="https://metaforge.app/gta-6/gta-6-standout-vehicles-locations" target="_blank" rel="noopener">MetaForge</a> and
  <a href="https://www.itechpost.com/" target="_blank" rel="noopener">iTechPost</a>, then placed by hand on gtadb.org landmarks.</p>`;
