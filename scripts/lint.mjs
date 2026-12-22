// The rules in CONTRIBUTING.md, checked on data/projects.json, data/resources.json and data/guide.json. Exit 1 on any miss.
//   node scripts/lint.mjs
import fs from 'node:fs';
import path from 'node:path';
import { loadData, ROOT } from './lib.mjs';

const readJson = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));

const data = loadData();
const errs = [];
const cats = new Set(data.categories.map((c) => c.id));
const ids = new Set();
const HYPE = /\b(insane|crazy|mind[- ]?blowing|game[- ]?changer|agi|unreal(?! engine)|wild|goated)\b|炸裂|王炸|逆天|封神|吊打/i;
for (const p of data.projects) {
  const at = p.id || p.x?.url;
  const err = (m) => errs.push(`${at}: ${m}`);
  if (ids.has(p.id)) err('duplicate id'); ids.add(p.id);
  if (!cats.has(p.category)) err(`unknown category ${p.category}`);
  if (!['opus-5.6', 'unconfirmed'].includes(p.named)) err(`named must be opus-5.6 or unconfirmed, is ${p.named}`);
  // 1. The author's own words name Opus 5.6.
  if (p.named === 'opus-5.6' && !/5[.\-_,]?6/.test(p.proof || '')) err('proof does not quote the words that name 5.6');
  if (p.named === 'opus-5.6' && !['post', 'thread', 'self-quote'].includes(p.namedIn)) err('namedIn must say where the author named it');
  // 2. Something to see.
  if (!p.media?.mp4 && !(p.links || []).length) err('nothing to see: no video and no link');
  // 3. Credit; the source cover and the video stay X's own addresses.
  if (!/^https:\/\/x\.com\/[^/]+\/status\/\d+$/.test(p.x?.url || '')) err('x.url is not a post link');
  if (!p.x?.handle?.startsWith('@')) err('x.handle');
  if (p.media?.cover && !/^https:\/\/pbs\.twimg\.com\//.test(p.media.cover)) err('cover not served by X');
  if (p.media?.mp4 && !/^https:\/\/video\.twimg\.com\//.test(p.media.mp4)) err('mp4 not served by X');
  // 4. Numbers are X's, with when they were read.
  if (p.stats?.from !== 'x' || !p.stats?.at) err('stats must be read from X, with a time');
  // Every card has its 16:9 cover, one frame from the post's own video, or a screenshot of the page it links.
  if (!fs.existsSync(path.join(ROOT, 'assets/covers', `${p.id}.webp`))) err('no cover in assets/covers');
  // Plain words in what we write.
  if (!p.title?.en || !p.title?.zh) err('title needs en and zh');
  if (HYPE.test(`${p.title?.en} ${p.title?.zh}`)) err(`hype word in title: ${p.title.en} / ${p.title.zh}`);
  if (p.verdict !== 'compare' && /\bopus[\s-]*5[.\-]?6\b/i.test(p.title?.en || '')) err('title repeats “Opus 5.6”; the card already says it');
  if (p.how && !(p.how.en && p.how.zh)) err('how needs en and zh');
}
// Resources: both languages, a known category, an https link, no repeats, and when the numbers were read.
const res = readJson('data/resources.json');
const resCats = new Set(res.categories.map((c) => c.id)), resIds = new Set(), urls = new Set();
for (const r of res.items) {
  const err = (m) => errs.push(`resource ${r.id}: ${m}`);
  if (resIds.has(r.id)) err('duplicate id'); resIds.add(r.id);
  if (urls.has(r.url)) err('duplicate url'); urls.add(r.url);
  if (!resCats.has(r.category)) err(`unknown category ${r.category}`);
  if (!/^https:\/\//.test(r.url)) err('url must be https');
  for (const k of ['title', 'what', 'how']) if (!r[k]?.en || !r[k]?.zh) err(`${k} needs en and zh`);
  if (!r.by?.name || !r.stats?.at) err('needs by.name and stats.at');
  if (HYPE.test(`${r.title?.en} ${r.title?.zh}`)) err('hype word in title');
}
// Guide: every run in the time-and-cost table is a listed work.
for (const run of readJson('data/guide.json').runs) if (!ids.has(run.id)) errs.push(`guide run ${run.id}: no such work`);
if (errs.length) { console.error(errs.join('\n')); console.error(`${errs.length} problems`); process.exit(1); }
console.log(`lint ok: ${data.projects.length} works, ${res.items.length} resources`);
