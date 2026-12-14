# Third-party material

## GTA VI Map Tiles and Landmarks Data — gtadb.org

- **What:** the base map tiles in `public/tiles/` (zoom levels 0 to 6 of the "day" tile set, leaving out tiles that are plain ocean), the place list in `public/data/places.json`, and the positions and names of the pins in `src/data/locations.json` that carry a `"source": "gtadb:…"` field.
- **Source:** https://map.gtadb.org, repository https://github.com/rolux/gtadb.org
- **License:** Creative Commons Attribution 4.0 International (CC BY 4.0), https://creativecommons.org/licenses/by/4.0/
- **Attribution:** "GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org", "GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org". © gtadb.org and contributors.
- **Changes made:** the tiles are unchanged but renamed from `{z}/{z},{y},{x}.jpg` to `{z}/{x}/{y}.jpg`. The place list is a filtered subset (demolished or unnamed entries removed, and only the name, position and `#` tags kept). Pins are derived from the landmark tags (for example `#bank` → Banks) with descriptions written for this project. Region label positions are the median of each area's landmarks.

## Leaflet

- BSD 2-Clause license, https://github.com/Leaflet/Leaflet/blob/main/LICENSE (installed from npm).

Grand Theft Auto, GTA VI, Leonida and related names are trademarks of Take-Two Interactive / Rockstar Games. This project is unofficial and not affiliated with them.
