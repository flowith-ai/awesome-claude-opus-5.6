// Does every code and demo link still open? (MP4s are checked by refresh.mjs through X.) Fails a link only after two tries.
//   node scripts/check-links.mjs           report; exit 1 if any link is broken
//   node scripts/check-links.mjs --drop    also remove broken links from data/projects.json
import { loadData, saveData, opens, pool, sleep } from './lib.mjs';
const data = loadData();
const links = data.projects.flatMap((p) => (p.links || []).map((l) => [p, l]));
const first = await pool(links, 6, 100, async ([, l]) => opens(l.url));
const bad = [];
await pool(links.filter((_, i) => first[i] !== true), 2, 800, async ([p, l]) => {
  await sleep(1500);
  const ok = await opens(l.url);
  if (ok !== true) bad.push([p, l, ok]);
});
for (const [p, l, why] of bad) console.log(`broken: ${p.id} ${l.url} (${why})`);
if (process.argv.includes('--drop') && bad.length) {
  for (const [p, l] of bad) p.links = p.links.filter((x) => x !== l);
  saveData(data);
  console.log(`dropped ${bad.length} broken links`);
}
console.log(`${links.length} links checked, ${bad.length} broken`);
if (bad.length && !process.argv.includes('--drop')) process.exitCode = 1;
