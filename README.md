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

## What's real and what's placeholder

| Part | Status |
| --- | --- |
| Trophy names, tiers, requirements | Compiled from published trophy lists (see sources on the Trophies page). Each trophy has a `status`: `confirmed`, `partial` or `unknown`. Descriptions are written for this project. |
| Map image | **Placeholder.** `public/map/leonida-placeholder.svg` is an original illustration with the region names from Rockstar's announcements. It is not to scale. |
| Pin positions | **Placeholder.** All 91 pins have `"verified": false` and are shown with a dashed outline. Counts (18 meditation spots, 14 drone races, 8 garages, 5 vaults, 9 gang ops, 9 activity types) come from the trophy requirements; positions do not. |
| Cards and WAiNK | No pins yet. |

No tiles, pin data, artwork or text were copied from other map sites.

## Filling in the data

### Swap the map
1. Put an image you have the right to use in `public/map/` (PNG, JPG, WebP or SVG).
2. In `src/config.js`, set `image`, `width` and `height` to that image's path and pixel size, and set `isPlaceholder: false`.
3. Pin positions are pixels on the image (top-left is `0,0`), so re-place them on the new map.

### Add or fix pins
The quickest way is in the app: hover the map to read `x, y` in the sidebar, or use **Add my own pin**, then **Copy JSON** in the pin's popup and paste it into `src/data/locations.json`.

```json
{"id":"meditation-1","category":"meditation","title":"Meditation spot 1 of 18","description":"…","region":"vice-city","x":717,"y":950,"verified":true,"trophy":"positive-mental-attitude"}
```

- `category` is an id from `src/data/categories.json`.
- `trophy` (and optional `also: [...]`) links the pin to trophies, which powers "Show on map" on the Trophies page.
- Set `verified: true` once you've checked it in-game; the dashed outline goes away.

### Fix trophies
Edit `src/data/trophies.json`. Each entry has `name`, `tier`, `hidden`, `category`, `status`, `requirement`, `guide` (tips), and optionally `target` and `missable`. Run `npm run validate` after editing.

## Links
- Map filtered to one trophy: `index.html?trophy=top-fun`
- Map focused on one pin: `index.html?pin=bank-1`
- Trophy card: `trophies.html#maximum-withdrawal`
