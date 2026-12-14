export function renderNav(active) {
  const nav = document.querySelector('#topnav');
  nav.innerHTML = `
    <a class="brand" href="./index.html"><span class="brand-mark">L</span> Leonida Atlas</a>
    <a href="./index.html" class="${active === 'map' ? 'active' : ''}">Map</a>
    <a href="./trophies.html" class="${active === 'trophies' ? 'active' : ''}">Trophies</a>
    <span class="nav-note">Unofficial fan project. Not affiliated with Rockstar Games.</span>`;
}
