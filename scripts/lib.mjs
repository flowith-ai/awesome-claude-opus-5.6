// Shared by every script. No dependencies: Node 20+ only.
import fs from 'node:fs';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
export const DATA = path.join(ROOT, 'data/projects.json');

// Every link back to Flowith carries these, plus utm_content = the project id (or the spot on the page).
export const UTM = { utm_source: 'github', utm_medium: 'awesome', utm_campaign: 'awesome-claude-opus-5-6' };
export const BAR = { views: 200, likes: 10 };

export const loadData = () => JSON.parse(fs.readFileSync(DATA, 'utf8'));
export const saveData = (d) => fs.writeFileSync(DATA, JSON.stringify(d, null, 2) + '\n');
export const postId = (url) => String(url).match(/status\/(\d+)/)?.[1];
export const categoryOf = (data, id) => data.categories.find((c) => c.id === id);

export function flowithUrl(pathname, content) {
  const u = new URL(pathname, 'https://flowith.io');
  for (const [k, v] of Object.entries(UTM)) u.searchParams.set(k, v);
  if (content) u.searchParams.set('utm_content', content);
  return u.toString();
}

// Quotes from other people's text (evidence, prompts) stay short: at most this many words.
export const QUOTE_WORDS = 25;
export const words = (s) => {
  const t = String(s || '').trim();
  const cjk = (t.match(/[぀-ヿ㐀-鿿가-힯]/g) || []).length;
  return t.replace(/[぀-ヿ㐀-鿿가-힯]/g, ' ').split(/\s+/).filter(Boolean).length + Math.ceil(cjk / 2);
};

// Turn a post's text into a short quote: no t.co links, one line, cut on a word.
export function excerpt(text, max) {
  const clean = String(text || '').replace(/https?:\/\/t\.co\/\S+/g, '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  // Never end on half of an emoji: a lone surrogate is not valid text, and JSON readers such as jq reject it.
  const cut = clean.slice(0, max - 1).replace(/[\uD800-\uDBFF]$/, '');
  const at = Math.max(cut.lastIndexOf(' '), cut.lastIndexOf('，'), cut.lastIndexOf('。'));
  return (at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,.;:，。、]+$/, '') + '…';
}
export function firstSentence(text, max) {
  const clean = String(text || '').replace(/https?:\/\/t\.co\/\S+/g, '').replace(/\s+/g, ' ').trim();
  const m = clean.match(/^(.{12,}?[.!?。！？])(\s|$)/);
  return excerpt(m ? m[1] : clean, max);
}

export const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36';
export const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

// One retry (more if asked) on a network error or a 5xx/429; never throws (status 0 = could not connect).
export async function getJson(url, tries = 2) {
  let last = { status: 0, body: null };
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
      let body = null;
      try { body = await r.json(); } catch { /* not JSON */ }
      last = { status: r.status, body };
      if (r.status < 500 && r.status !== 429) return last;
    } catch (e) { last = { status: 0, body: null, error: e.message }; }
    await sleep(1500 * (i + 1));
  }
  return last;
}

// Does a URL answer? HEAD first, then a ranged GET for servers that refuse HEAD.
export async function opens(url) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const r = await fetch(url, { method, headers: { 'User-Agent': UA, ...(method === 'GET' ? { Range: 'bytes=0-1023' } : {}) }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
      if (r.body) r.body.cancel().catch(() => {});
      if (r.status < 400) return true;
      if (method === 'GET') return `HTTP ${r.status}`;
    } catch (e) { if (method === 'GET') return e.message; }
  }
  return 'no answer';
}

// Run fn over items, a few at a time, with a pause between starts (to stay under rate limits).
export async function pool(items, n, gapMs, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
      if (gapMs) await sleep(gapMs);
    }
  }));
  return out;
}

// What X says about a post right now, through the public fxtwitter API (no sign-in).
// cover: the thumbnail of the video the data already names (matched by its media id), else the first video's.
export async function xPost(url, { mp4 } = {}) {
  const id = postId(url) || url;
  const { status, body } = await getJson(`https://api.fxtwitter.com/status/${id}`, 3);
  const t = body?.tweet;
  if (status !== 200 || !t) return { id, error: status || 'no answer' };
  const vids = [...(t.media?.videos || []), ...(t.quote?.media?.videos || [])];
  const want = String(mp4 || '').match(/_video\/(\d+)\//)?.[1];
  const v = vids.find((x) => want && String(x.url || '').includes(`/${want}/`)) || vids[0];
  const best = v ? [...(v.formats || [])].filter((f) => f.container === 'mp4').sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0))[0]?.url || v.url : null;
  return {
    id,
    url: `https://x.com/${t.author.screen_name}/status/${id}`,
    handle: '@' + t.author.screen_name,
    name: t.author.name,
    bio: t.author.description || '',
    posted: new Date(t.created_timestamp * 1000).toISOString().replace('.000Z', 'Z'),
    views: t.views ?? null, likes: t.likes, reposts: t.retweets, replies: t.replies, bookmarks: t.bookmarks ?? null,
    video: v ? { seconds: Math.round(v.duration * 10) / 10, width: v.width, height: v.height } : null,
    cover: v?.thumbnail_url || t.media?.photos?.[0]?.url || null,
    mp4: best ? best.replace(/\?tag=\d+$/, '') : null,
    text: t.text,
  };
}
