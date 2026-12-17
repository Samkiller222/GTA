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
  <p>Collectible, secret and wildlife locations are summarised from text guides by
  <a href="https://www.powerpyx.com/" target="_blank" rel="noopener">PowerPyx</a>,
  <a href="https://conquestcapped.com/guides/gta-6/unique-weapons/" target="_blank" rel="noopener">Conquest Capped</a>,
  <a href="https://metaforge.app/gta-6/gta-6-standout-vehicles-locations" target="_blank" rel="noopener">MetaForge</a>,
  <a href="https://www.itechpost.com/" target="_blank" rel="noopener">iTechPost</a>,
  <a href="https://games.gg/grand-theft-auto-vi/" target="_blank" rel="noopener">games.gg</a>,
  <a href="https://beebom.com/gta-6-luxury-watches-locations/" target="_blank" rel="noopener">Beebom</a>,
  <a href="https://holdtoreset.com/gta-6-no-flusher-tags-all-15-locations/" target="_blank" rel="noopener">Hold to Reset</a>,
  <a href="https://beatcopgame.com/all-gta-6-tattoo-magazine-locations-for-jason-and-lucia/" target="_blank" rel="noopener">Beat Cop</a>,
  <a href="https://www.gfinityesports.com/article/gta-6-all-33-underwater-discoveries-locations-guide" target="_blank" rel="noopener">Gfinity</a>,
  <a href="https://gamertagmythras.com/blog/gta-6/gta-6-easter-eggs-secrets" target="_blank" rel="noopener">Gamertag Mythras</a>,
  <a href="https://theloadout.com/" target="_blank" rel="noopener">The Loadout</a> and
  <a href="https://duuro.net/blog/gta-6-waink-locations" target="_blank" rel="noopener">Duuro Plays</a>,
  then placed by hand on gtadb.org landmarks.</p>`;
