// Base map: "GTA VI Map Tiles" by gtadb.org and contributors, CC BY 4.0
// (https://map.gtadb.org, https://creativecommons.org/licenses/by/4.0/).
// Tiles are stored unchanged in public/tiles/{z}/{x}/{y}.jpg (zoom 0-6, plain-ocean tiles left out; see tiles/index.json),
// renamed from gtadb's {z}/{z},{y},{x}.jpg layout.
//
// Coordinates: pins use GTA VI world units (X east, Y north), the same system
// as map.gtadb.org. At tile zoom 0 the 32768-unit world is 1024 px wide.
export const MAP = {
  tiles: 'tiles/{z}/{x}/{y}.jpg',
  maxNativeZoom: 6,
  worldSize: 32768,
  zero: 16384,
  // Area covered by the tiles, in zoom-0 pixels.
  pixelBounds: [[0, 0], [768, 1024]],
  attribution:
    'Map tiles &amp; place data: <a href="https://map.gtadb.org" target="_blank" rel="noopener">gtadb.org</a> and contributors, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>',
};
