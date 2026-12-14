// Re-read what can go stale in data/projects.json from X, then rebuild with `node scripts/build.mjs`:
// each post's views, likes, reposts, replies and bookmarks (stamped with the time they were read), its cover and MP4,
// and whether the post is still up. Public endpoints only (fxtwitter), a few requests at a time; no sign-in.
//   node scripts/refresh.mjs
import { loadData, saveData, xPost, pool } from './lib.mjs';

const data = loadData();
const now = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
let ok = 0, gone = 0, failed = 0, done = 0;
await pool(data.projects, 3, 350, async (p) => {
  const x = await xPost(p.x.url, { mp4: p.media?.mp4 });
  const flags = new Set((p.flags || []).filter((f) => f !== 'post-unavailable' && f !== 'stats-unverified'));
  if (x.error) {
    if (x.error === 404) { flags.add('post-unavailable'); gone++; } else { flags.add('stats-unverified'); failed++; }
  } else {
    ok++;
    p.x.posted = x.posted;
    p.x.name = x.name;
    p.stats = { views: x.views, likes: x.likes, reposts: x.reposts, replies: x.replies, bookmarks: x.bookmarks ?? p.stats?.bookmarks ?? null, at: now(), from: 'x' };
    if (x.video) p.video = x.video;
    p.media = { cover: x.cover || p.media?.cover || null, mp4: p.media?.mp4 || x.mp4 || null };
  }
  p.flags = [...flags];
  if (++done % 100 === 0) console.log(`  ${done}/${data.projects.length}`);
});
saveData(data);
console.log(`refreshed ${data.projects.length}: read ${ok}, gone ${gone}, failed ${failed}`);
if (gone) console.log('posts X no longer shows are flagged post-unavailable and hidden by build.mjs');
