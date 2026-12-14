// The rules in CONTRIBUTING.md, checked on data/projects.json. Exit 1 on any miss.
//   node scripts/lint.mjs
import fs from 'node:fs';
import path from 'node:path';
import { loadData, ROOT } from './lib.mjs';

const data = loadData();
const errs = [];
const cats = new Set(data.categories.map((c) => c.id));
const ids = new Set();
const HYPE = /\b(insane|crazy|mind[- ]?blowing|game[- ]?changer|agi|unreal|wild|goated)\b|炸裂|王炸|逆天|封神|吊打/i;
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
  // Every card has its 16:9 cover, made by .work/tools/covers.py from the post's own video.
  if (!fs.existsSync(path.join(ROOT, 'assets/covers', `${p.id}.webp`))) err('no cover in assets/covers');
  // Plain words in what we write.
  if (!p.title?.en || !p.title?.zh) err('title needs en and zh');
  if (HYPE.test(`${p.title?.en} ${p.title?.zh}`)) err(`hype word in title: ${p.title.en} / ${p.title.zh}`);
  if (p.verdict !== 'compare' && /\bopus[\s-]*5[.\-]?6\b/i.test(p.title?.en || '')) err('title repeats “Opus 5.6”; the card already says it');
}
if (errs.length) { console.error(errs.join('\n')); console.error(`${errs.length} problems`); process.exit(1); }
console.log(`lint ok: ${data.projects.length} entries`);
