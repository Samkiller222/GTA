// Checks the data files for mistakes: run with `npm run validate`.
import { readFileSync } from 'node:fs';

const read = (p) => JSON.parse(readFileSync(new URL(`../src/data/${p}`, import.meta.url)));
const { trophies, meta } = read('trophies.json');
const pins = [...read('locations.json').pins, ...read('collectibles.json').pins, ...read('gtadb-pins.json').pins];
const categories = read('categories.json');

const errors = [];
const trophyIds = new Set();
for (const t of trophies) {
  if (trophyIds.has(t.id)) errors.push(`Duplicate trophy id ${t.id}`);
  trophyIds.add(t.id);
  if (!['platinum', 'gold', 'silver', 'bronze'].includes(t.tier)) errors.push(`${t.id}: bad tier ${t.tier}`);
  if (!meta.statusKey[t.status]) errors.push(`${t.id}: bad status ${t.status}`);
  if (!t.requirement) errors.push(`${t.id}: missing requirement`);
}
if (trophies.length !== meta.total) errors.push(`Expected ${meta.total} trophies, found ${trophies.length}`);

const catIds = new Set(categories.map((c) => c.id));
const pinIds = new Set();
for (const p of pins) {
  if (pinIds.has(p.id)) errors.push(`Duplicate pin id ${p.id}`);
  pinIds.add(p.id);
  if (!catIds.has(p.category)) errors.push(`${p.id}: unknown category ${p.category}`);
  for (const t of [p.trophy, ...(p.also || [])].filter(Boolean)) if (!trophyIds.has(t)) errors.push(`${p.id}: unknown trophy ${t}`);
  if (!(Math.abs(p.X) <= 16000 && Math.abs(p.Y) <= 16000)) errors.push(`${p.id}: X/Y missing or outside the world`);
}

const verified = pins.filter((p) => p.verified).length;
console.log(`${trophies.length} trophies, ${pins.length} pins (${verified} verified), ${categories.length} categories.`);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('Data looks good.');
