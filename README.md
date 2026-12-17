# Leonida Atlas

An unofficial, fan-made interactive map and trophy guide for **Grand Theft Auto VI**.

- **Map** (`index.html`): pins for collectibles, activities, crimes and one-off trophy spots. Filter by category, search, mark pins as found, add your own pins, and export/import your progress.
- **Trophies** (`trophies.html`): all 55 PlayStation trophies with what each needs, tips, a platinum roadmap, spoiler masking for hidden trophies, and a "Show on map" link for trophies that have pins.

Progress is saved in your browser (localStorage). There's no account or server.

> Not affiliated with or endorsed by Rockstar Games, Take-Two Interactive or Sony. Grand Theft Auto and related names are trademarks of their owners.

## Run it

```bash
npm install
npm run dev        # local dev server
npm run validate   # check the data files
npm run build      # static site in dist/
```

The build is plain static files, so it can be hosted anywhere. `.github/workflows/pages.yml` deploys to GitHub Pages on pushes to `main`/`master` once Pages is set to "GitHub Actions" in the repo settings.

## Where the map and pins come from

| Part | Source |
| --- | --- |
| Base map | Community-made GTA VI map tiles from [gtadb.org](https://map.gtadb.org), **CC BY 4.0**. See `THIRD_PARTY_LICENSES.md`. |
| Region labels, place search, "show all places" (6,600+ landmarks with real-world counterparts) | gtadb.org GTA VI Landmarks Data, **CC BY 4.0**, imported with `scripts/import-gtadb.mjs`. |
| Banks, jewelers, shops, gun stores, mod shops, Pay 'n' Spray, race tracks, and the "Places (gtadb.org)" layers (gas stations, food, bars, stores, pawn shops, car washes, sports, transport, public services, landmarks) | Pins on real places from that data, chosen by their `#` tags. Hand-made ones are in `src/data/locations.json`; the rest are generated into `src/data/gtadb-pins.json`. |
| Meditation spots, Top Fun drone sites, garages, gang operations, stranger missions, WAiNK scans | Location *facts* (place names and areas) from published trophy guides (PowerPyx, Gaming.net, gta6location.org, Duuro Plays, TheClick.gg, TheGameExtras), placed by hand on the matching community-map place. Each pin names its info source. Pins with `"basis": "approximate"` sit in the right area but not the exact spot. |
| Arcades, the 480 collectible cards, about 70 of the WAiNK scans | Not mapped yet. |

GTA BOOM asked that their markers and research not be used, so nothing on this map comes from them. Thanks to [GTA BOOM](https://www.gtaboom.com/) for research help; their GTA 6 guides are linked from the site's credits.
| Trophy names, tiers, requirements | Compiled from published trophy lists (see the Trophies page). Each trophy has a `status`: `confirmed`, `partial` or `unknown`. Descriptions are written for this project. |

The map's pin layers are split into **Trophy events & interactions** (trophy spots, strangers, banks, gang ops, shops, jewelers) and **Items** (collectibles, activities, services), with a switch at the top of the sidebar. The Trophy events view also lists each trophy that has pins.

No art, tiles or pin coordinates were copied from Map Genie or other map sites that don't allow reuse. Guides were used only for facts about where things are.

## Filling in the data

### Add or fix pins
Pins use GTA VI world coordinates (`X` east, `Y` north), the same system as map.gtadb.org. Hover the map to read `X, Y` in the sidebar, or use **Add my own pin**, then **Copy JSON** in the pin's popup and paste it into `src/data/locations.json`.

```json
{"id":"meditation-1","category":"meditation","title":"Meditation spot 1 of 18","description":"…","area":"Vice Beach","X":1714,"Y":1042,"verified":true,"trophy":"positive-mental-attitude"}
```

- `category` is an id from `src/data/categories.json` (its `layer` decides whether it shows under Trophy events or Items).
- `trophy` (and optional `also: [...]`) links the pin to trophies. This powers "Show on map" on the Trophies page.
- Set `verified: true` once you've checked it in-game.

### Update the gtadb.org place data
gtadb.org asks people not to fetch live data from the site, so pull it with git:

```bash
git clone --depth 1 --filter=blob:none --sparse https://github.com/rolux/gtadb.org ../gtadb.org
git -C ../gtadb.org sparse-checkout set map/data/6
node scripts/import-gtadb.mjs ../gtadb.org
npm run validate
```

This rewrites `public/data/places.json` and `src/data/gtadb-pins.json`, and moves hand-made pins in `locations.json` to their landmark's latest position. Tag-to-category rules are at the top of the script.

### Update the map tiles
Pull the latest tiles from https://github.com/rolux/gtadb.org (`maps/tiles/6/day`) and copy each `{z}/{z},{y},{x}.jpg` to `public/tiles/{z}/{x}/{y}.jpg`. Keep the attribution.

### Fix trophies
Edit `src/data/trophies.json`. Each entry has `name`, `tier`, `hidden`, `category`, `status`, `requirement`, `guide` (tips), and optionally `target` and `missable`. Run `npm run validate` after editing.

## Links
- Map filtered to one trophy: `index.html?trophy=top-fun`
- Map focused on one pin: `index.html?pin=trophy-spot-ocean-beach`
- Map opened on the trophy layer: `index.html?layer=trophy`
- Trophy card: `trophies.html#maximum-withdrawal`
