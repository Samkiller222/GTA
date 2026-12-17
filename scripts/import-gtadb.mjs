// Imports the GTA VI Landmarks Data from gtadb.org (CC BY 4.0) into the app.
//
// gtadb asks people not to fetch live data from the site, so this reads a local
// clone of their repository instead:
//
//   git clone --depth 1 --filter=blob:none --sparse https://github.com/rolux/gtadb.org
//   git -C gtadb.org sparse-checkout set map/data/6
//   node scripts/import-gtadb.mjs ./gtadb.org
//
// It writes:
//   public/data/places.json   every GTA VI landmark that has a map position
//   src/data/gtadb-pins.json  pins made from the landmarks' "#" tags (shops, banks, gas stations…)
// and moves hand-made pins in src/data/locations.json that sit on a gtadb landmark
// ("source": "gtadb:L…", basis "named-place") to that landmark's latest position.
//
// Attribution: "GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org", © gtadb.org and contributors.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const repo = process.argv[2];
if (!repo) {
  console.error('Usage: node scripts/import-gtadb.mjs <path to a gtadb.org clone>');
  process.exit(1);
}
const root = new URL('..', import.meta.url).pathname;
const landmarks = JSON.parse(readFileSync(join(repo, 'map/data/6/landmarks.json'), 'utf8'));

// gtadb tags: "#bank" = what the place is in-game, plain words = kind of place,
// "l1".."l8" = which trailer/screenshot set it appears in, "//…" and "@…" = editor notes.
const NOTE = /^(\/|@|l\d+$|gtav$|mirrored$|reused$|fictional$|uncomfirmed$)/;
const FLAGS = ['demolished', 'closed', 'unconfirmed', 'enterable', 'construction'];

const round = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
const areaOf = (name) => name.split(',').slice(1).join(',').trim();
const titleOf = (name) => name.split(',')[0].trim();

const places = [];
for (const [id, item] of Object.entries(landmarks)) {
  const [name, xy, , rl, latlng, , tags] = item;
  if (!Array.isArray(xy) || xy.length !== 2 || !xy.every(Number.isFinite)) continue;
  const kept = tags.filter((t) => !NOTE.test(t) && !FLAGS.includes(t));
  const flags = FLAGS.filter((f) => tags.includes(f));
  const real = rl && rl !== '?' ? rl.replace(/(?<=.)\?$/, '') : '';
  const ll = Array.isArray(latlng) && latlng.length === 2 ? latlng.map((v) => round(v, 5)) : null;
  places.push([id, name.trim(), round(xy[0]), round(xy[1]), kept, real, real && ll ? ll : null, flags]);
}
places.sort((a, b) => Number(a[0].slice(1)) - Number(b[0].slice(1)));

writeFileSync(
  join(root, 'public/data/places.json'),
  JSON.stringify({
    source: 'GTA VI Landmarks Data (CC BY 4.0) - https://map.gtadb.org',
    license: 'https://creativecommons.org/licenses/by/4.0/',
    credit: 'gtadb.org and contributors',
    changes: 'Filtered to GTA VI landmarks with a map position; editor notes and photo/edit metadata removed; coordinates rounded.',
    fields: ['id', 'name', 'X', 'Y', 'tags', 'realWorld', 'realWorldLatLng', 'flags'],
    places,
  }),
);

// ---- Pins from tags ---------------------------------------------------------
// First matching rule wins. Trophy categories reuse the categories of the hand-made pins.
const RULES = [
  { tags: ['#bank'], category: 'bank', description: 'Bank branch. Which 5 branches have robbable vaults is not confirmed yet.', trophy: 'maximum-withdrawal' },
  { tags: ['#jewels', '#diamonds'], category: 'jewelry', description: 'Jewelry store you can rob.' },
  { tags: ['#convenience', '#liquor'], category: 'shop', description: 'Store you can likely hold up. Chain 3 nearby ones with your partner for Retail Therapy.', trophy: 'retail-therapy' },
  { tags: ['#guns'], category: 'gun-store', description: 'Gun store.' },
  { tags: ['#modshop'], category: 'modshop', description: 'Vehicle mod shop.' },
  { tags: ['#paynspray', "#pay'n'spray"], category: 'paynspray', description: "Pay 'n' Spray: lose your wanted level and respray your car." },
  { tags: ['#racetrack'], category: 'race', description: 'Race track.' },
  { tags: ['#gas'], category: 'gas', description: 'Gas station.' },
  { tags: ['#pawn', '#loans'], category: 'pawn', description: 'Pawn shop or loan store.' },
  { tags: ['#carwash'], category: 'carwash', description: 'Car wash.' },
  { tags: ['#bar', '#nightclub', '#stripclub', '#beer', '#drinks'], category: 'nightlife', description: 'Bar or club.' },
  { tags: ['#food', '#fastfood', '#streetfood', '#deli', '#ice', '#juice', '#drivethru'], category: 'food', description: 'Place to eat.' },
  { tags: ['#casual', '#formal', '#shoes', '#sportswear', '#streetwear', '#clothing', '#thrift', '#souvenirs', '#bargain', '#hair', '#tattoos', '#electronics', '#pharmacy'], category: 'store', description: 'Store or service.' },
  { tags: ['#gym', '#tennis', '#golf', '#volleyball'], category: 'sport', description: 'Sports and fitness.' },
  { tags: ['#airport', '#airbase', '#train', '#metro', '#metromover'], category: 'transport', description: 'Airport or station.' },
  { tags: ['#police', '#hospital', '#jail'], category: 'public', description: 'Police, hospital or jail.' },
  { tags: ['#landmark', '#landmarks', '#sculpture', '#curiosity', '#curiosities', '#ferriswheel', '#blimp'], category: 'landmark', description: 'Landmark or sight.' },
];

const locPath = join(root, 'src/data/locations.json');
const locations = JSON.parse(readFileSync(locPath, 'utf8'));
const handMade = new Set(locations.pins.map((p) => p.source?.startsWith('gtadb:') && p.source.slice(6)).filter(Boolean));
const byId = Object.fromEntries(places.map((p) => [p[0], p]));

const pins = [];
for (const [id, name, X, Y, tags, real, , flags] of places) {
  if (handMade.has(id) || flags.includes('demolished') || flags.includes('closed')) continue;
  const rule = RULES.find((r) => r.tags.some((t) => tags.includes(t)));
  if (!rule) continue;
  const title = titleOf(name);
  pins.push({
    id: `gtadb-${id.toLowerCase()}`,
    category: rule.category,
    title: title ? title.replace(/^\?/, 'Unnamed place') : 'Unnamed place',
    description: rule.description,
    area: areaOf(name),
    X,
    Y,
    verified: false,
    basis: 'named-place',
    source: `gtadb:${id}`,
    ...(real ? { realWorld: real } : {}),
    ...(rule.trophy ? { trophy: rule.trophy } : {}),
  });
}
writeFileSync(
  join(root, 'src/data/gtadb-pins.json'),
  JSON.stringify({ meta: { note: 'Generated by scripts/import-gtadb.mjs from GTA VI Landmarks Data (CC BY 4.0) - https://map.gtadb.org. Do not edit by hand: copy a pin into locations.json to customise it.' }, pins }, null, 0).replace(/\},\{"id"/g, '},\n{"id"'),
);

// ---- Keep hand-made pins on their landmark's latest position ----------------
const moved = [];
const missing = [];
for (const p of locations.pins) {
  const id = p.source?.startsWith('gtadb:') && p.source.slice(6);
  if (!id) continue;
  const pl = byId[id];
  if (!pl) {
    missing.push(p.id);
    continue;
  }
  if (p.basis !== 'named-place') continue;
  if (Math.hypot(pl[2] - p.X, pl[3] - p.Y) > 0.5) {
    p.X = pl[2];
    p.Y = pl[3];
    moved.push(p);
  }
}
if (moved.length) {
  // Rewrite only the coordinates in place to keep the file's one-pin-per-line layout.
  let text = readFileSync(locPath, 'utf8');
  for (const p of moved) {
    text = text.replace(new RegExp(`(\\{"id": "${p.id}",[^\\n]*?"X": )[-\\d.]+(, "Y": )[-\\d.]+`), `$1${p.X.toFixed(1)}$2${p.Y.toFixed(1)}`);
  }
  writeFileSync(locPath, text);
}

const counts = pins.reduce((c, p) => ((c[p.category] = (c[p.category] || 0) + 1), c), {});
console.log(`${places.length} places, ${pins.length} tag pins`, counts);
console.log(`${moved.length} hand-made pins moved to their landmark's latest position.`);
if (missing.length) console.warn(`Pins whose gtadb landmark no longer has a position: ${missing.join(', ')}`);
