// Everything here is generated from data/projects.json (the works), data/resources.json and data/guide.json. Change the
// data or this script, never the output.
//   node scripts/build.mjs            write README.md, GUIDE.md, RESOURCES.md (and their .zh-CN.md), CHANGELOG.md, cases/*.md,
//                                     works/*.md, data/cases.jsonl, data/resources.jsonl and llms.txt
//   node scripts/build.mjs --check    fail if any of them is out of date
//   node scripts/build.mjs --hero     also redraw assets/hero*.webp with the current numbers (needs Chrome and cwebp)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, loadData, flowithUrl, categoryOf, excerpt } from './lib.mjs';

const args = process.argv.slice(2);
const data = loadData();
const res = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/resources.json'), 'utf8'));
const guide = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/guide.json'), 'utf8'));
const TOP = 60;          // the hottest works on the README
const FEATURED = 14;     // side-by-side tests on the README when the data names none
const PER_PAGE = 200;
const REPO = 'flowith-ai/awesome-claude-opus-5.6';
const RAW = `https://raw.githubusercontent.com/${REPO}/main`;
const BLOB = `https://github.com/${REPO}/blob/main`;

// Shown: the author named Opus 5.6 (named = 'opus-5.6'). Kept apart: posts that only say "Opus Next" or hedge (named =
// 'unconfirmed'); they have their own page and are not counted anywhere else.
const all = data.projects.filter((p) => !(p.flags || []).some((f) => f === 'hidden' || f === 'post-unavailable'));
const shown = all.filter((p) => p.named === 'opus-5.6');
const apart = all.filter((p) => p.named === 'unconfirmed');
// Order: most liked on X first (the numbers on every card), then most viewed.
const order = (a, b) => (b.stats.likes ?? 0) - (a.stats.likes ?? 0) || (b.stats.views ?? 0) - (a.stats.views ?? 0);
const byLikes = [...shown].sort(order);
const apartByLikes = [...apart].sort(order);
byLikes.forEach((p, i) => { p.rank = i + 1; });
const works = byLikes.filter((p) => p.verdict !== 'compare');
const tests = byLikes.filter((p) => p.verdict === 'compare');
// The README's side-by-side section: the ids picked in data.featured.compare, else the most liked.
const featured = (data.featured?.compare || []).map((id) => tests.find((p) => p.id === id)).filter(Boolean);
const featuredTests = featured.length ? featured : tests.slice(0, FEATURED);
// The hottest grid: works, plus the tests named in data.featured.top.
const hottest = byLikes.filter((p) => p.verdict !== 'compare' || (data.featured?.top || []).includes(p.id)).slice(0, TOP);
// Two shortcuts across the categories, read from what each link is.
const isPrompt = (l) => /prompt/i.test(l.label), isCode = (l) => /^code$/i.test(l.label);
const isPlay = (l) => !isPrompt(l) && !isCode(l) && /demo|open|play|run|ride/i.test(l.label);
const SHORTCUTS = [
  { id: 'playable', icon: '▶️', en: 'Open or play it in your browser', zh: '打开就能看、能玩', list: byLikes.filter((p) => (p.links || []).some(isPlay)) },
  { id: 'with-prompt', icon: '📋', en: 'With the prompt or the code', zh: '公开了提示词或代码', list: byLikes.filter((p) => (p.links || []).some((l) => isPrompt(l) || isCode(l))) },
];
const beforeRelease = (p) => p.x.posted < data.model.releasedAt;

// ---------- words ----------
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (iso, lang) => { const d = new Date(iso); return lang === 'zh' ? `${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日` : `${MON[d.getUTCMonth()]} ${d.getUTCDate()}`; };
const hm = (iso) => new Date(iso).toISOString().slice(11, 16);
function num(n, lang) {
  if (n == null) return '–';
  if (lang === 'zh') {
    if (n >= 1e8) return `${+(n / 1e8).toFixed(n >= 1e9 ? 0 : 1)} 亿`;
    if (n >= 1e4) return `${+(n / 1e4).toFixed(n >= 1e6 ? 0 : 1)} 万`;
    return n.toLocaleString('en-US');
  }
  if (n >= 1e6) return `${+(n / 1e6).toFixed(n >= 1e8 ? 0 : n >= 1e7 ? 1 : 2)}M`;
  if (n >= 1e3) return `${+(n / 1e3).toFixed(n >= 1e5 ? 0 : 1)}K`;
  return String(n);
}
// The one line under a card: ▶ views · ♥ likes, short.
function short(n, lang) {
  if (n == null) return '–';
  if (lang === 'zh') return n >= 1e4 ? `${+(n / 1e4).toFixed(n >= 1e6 ? 0 : 1)}万` : n.toLocaleString('en-US');
  return num(n, 'en');
}
// An X handle as text: a word joiner after the @ keeps GitHub from linking it to a GitHub user of the same name.
// The numbers after it don't break apart, so a narrow card wraps only after the handle.
const xh = (p) => p.x.handle.replace(/^@/, '@\u2060');
const pick = (o, lang) => (o && (o[lang] || o.en)) || '';
const sum = (list, k) => list.reduce((s, p) => s + (p.stats?.[k] || 0), 0);
const totalViews = sum(shown, 'views');
const reads = shown.map((p) => p.stats.at).filter(Boolean).sort();
const readFrom = reads[0], readTo = reads[reads.length - 1];

const L = {
  en: {
    suffix: '', other: '[简体中文](README.zh-CN.md)', otherPage: (f) => `[简体中文](${f.replace(/\.md$/, '.zh-CN.md')})`,
    hero: 'assets/hero.webp',
    heroAlt: (n) => `Awesome Claude Opus 5.6: ${n} things people made with it, from X`,
    lead: (n) => `**${n} things people made with Claude Opus 5.6 and posted on X**, every one checked against the original post.`,
    lead2: 'Films written as code, 3D worlds, games, web pages and side-by-side tests. Each has its own page with the video, the author’s own words and X’s numbers.',
    star: '⭐ <b>Star</b> to see new works first',
        asOf: (n) => `${works.length} works and ${tests.length} side-by-side tests · most liked first · numbers read from X ${day(readFrom, 'en')}, ${hm(readFrom)}${day(readFrom, 'en') === day(readTo, 'en') ? `–${hm(readTo)}` : ` – ${day(readTo, 'en')}, ${hm(readTo)}`} UTC`,
    noteShort: 'Opus 5.6 came out on December 21, 2026. Every work here is one whose author says Opus 5.6 made it.',
    doors: `📖 <b><a href="GUIDE.md">How to get results like these</a></b> · 📚 <b><a href="RESOURCES.md">Prompts, skills, code and docs</a></b> · ▶️ <b><a href="cases/playable.md">Open and play</a></b>`,
    ctaLine: (u) => `🧰 <b>Make one yourself:</b> Claude Code on a cloud Mac with Blender, nothing to install → <a href="${u.cc}"><b>Open it on Flowith</b></a>`,
    noteTitle: `Released ${day(data.model.releasedAt, 'en')}.`,
    note: (since, apartN) => `[Anthropic’s announcement](${data.model.source}) · model ID \`${data.model.apiId}\`. People had been posting work they credited to it since ${day(since, 'en')}, while it was still in testing. Those ${shown.filter(beforeRelease).length} works are marked “before the release”: the author named Opus 5.6, but nobody outside Anthropic could confirm which model it was. ${apartN} posts that say only “Opus Next”, or “5.6 or 6”, are on [their own page](cases/unconfirmed.md) and not counted.`,
    hottest: `🔥 The ${TOP} most liked works`,
    tests: '⚖️ Opus 5.6, side by side',
    testsIntro: (n, u) => `The same prompt given to Opus 5.6 and to another model, or to Opus 5.5 and 5.6. ${n} tests in all: **[see every one →](${u})**`,
    cardLine: (p) => `${xh(p)} · ▶\u00a0${short(p.stats.views, 'en')}\u00a0·\u00a0♥\u00a0${short(p.stats.likes, 'en')}`,
    makeTitle: '🧰 Make your own',
    makeShort: (u) => `Almost everything here is code: films rendered from code, Three.js and Blender scenes, browser games. On **[Flowith](${u.home})**, Claude Code runs on a Mac in the cloud of its own, with a terminal, a browser and Blender, and there is nothing to install. Give it a brief: it writes the code, renders the MP4 or the Blender scene, checks the result and puts it on your canvas.`,
    makeLinks: (u) => `**[▶ Open Claude Code on Flowith](${u.cc})** · **[Start a blank canvas](${u.start})** · **[Already use Claude Code? Add Flowith to it](${u.agent})**`,
    makeModel: `<sub>Opus 5.6 is available in Claude, Claude Code and the Claude API. Claude Code on Flowith runs ${'{models}'} today (checked ${'{checked}'}).</sub>`,
    categories: '🗂 Browse by category',
    catHead: '| | Category | Works | Most liked |\n|:-:|:--|--:|:--|',
    apartRow: (n) => `| ❔ | [Unconfirmed: “Opus Next” and hedged posts](cases/unconfirmed.md) | ${n} | not counted above |`,
    agents: '🤖 Use it from your agent',
    rules: '✅ How a work gets in',
    contribute: '🙌 Add one, or ask us to take one down',
    post: 'Post', watch: '▶ MP4', views: 'views', likes: 'likes',
    pure: '🧩 Pure code', oneShot: '⚡ One prompt', vsTag: '⚖️ Side by side',
    named: { thread: 'named in the author’s thread', 'self-quote': 'named in the post it quotes' },
    page: (c, n, pages, page) => `${n} works${pages > 1 ? ` · page ${page} of ${pages}` : ''} · most liked first`,
    back: '← All categories',
    footer: (u) => `CC0 covers the list text, data and scripts in this repo. The works, posts and videos belong to their authors and are not part of that license; videos play from X, and each cover is a small 16:9 frame from the post’s own video, or a screenshot of the page it links, so the grid lines up. Authors can have theirs taken down at any time. Claude and Opus are Anthropic’s names; this list is not made or endorsed by Anthropic. Maintained by [Flowith](${u}).`,
  },
  zh: {
    suffix: '.zh-CN', other: '[English](README.md)', otherPage: (f) => `[English](${f.replace(/\.zh-CN\.md$/, '.md')})`,
    hero: 'assets/hero.zh-CN.webp',
    heroAlt: (n) => `Awesome Claude Opus 5.6：大家用它做的 ${n} 件作品，来自 X`,
    lead: (n) => `**大家用 Claude Opus 5.6 做出来、发在 X 上的 ${n} 件作品**，每一条都回原帖核过。`,
    lead2: '代码写出来的短片、3D 场景、游戏、网页和同题对比。每件都有自己的页面：视频、作者原话和 X 上的数据。',
    star: '⭐ <b>点 Star</b>，新作品第一时间看到',
        asOf: (n) => `作品 ${works.length} 件、同题对比 ${tests.length} 组 · 按点赞排序 · 数据读自 X，${day(readFrom, 'zh')} ${hm(readFrom)}${day(readFrom, 'zh') === day(readTo, 'zh') ? `–${hm(readTo)}` : ` 至 ${day(readTo, 'zh')} ${hm(readTo)}`}（UTC）`,
    noteShort: 'Opus 5.6 已于 2026 年 12 月 21 日正式发布。这里每一件，作者都明说是 Opus 5.6 做的。',
    doors: `📖 <b><a href="GUIDE.zh-CN.md">怎么做出这种效果</a></b> · 📚 <b><a href="RESOURCES.zh-CN.md">提示词、skill、代码和文档</a></b> · ▶️ <b><a href="cases/playable.zh-CN.md">打开就能玩</a></b>`,
    ctaLine: (u) => `🧰 <b>自己做一个：</b>云端 Mac 上的 Claude Code，带 Blender，什么都不用装 → <a href="${u.cc}"><b>在 Flowith 打开</b></a>`,
    noteTitle: `${day(data.model.releasedAt, 'zh')}已正式发布。`,
    note: (since, apartN) => `[Anthropic 发布公告](${data.model.source}) · 模型 ID \`${data.model.apiId}\`。从 ${day(since, 'zh')}起，它还在测试时，就有人在 X 上发作品，说是它做的。这 ${shown.filter(beforeRelease).length} 件标了「发布前」：作者写明是 Opus 5.6，但当时外人没法确认到底是哪个模型。只写「Opus Next」或「5.6 还是 6」的 ${apartN} 条放在[另一页](cases/unconfirmed.zh-CN.md)，不计数。`,
    hottest: `🔥 点赞最多的 ${TOP} 件作品`,
    tests: '⚖️ Opus 5.6 同题对比',
    testsIntro: (n, u) => `同一句提示交给 Opus 5.6 和另一个模型，或者交给 Opus 5.5 和 5.6。一共 ${n} 组：**[全部看 →](${u})**`,
    cardLine: (p) => `${xh(p)} · ▶\u00a0${short(p.stats.views, 'zh')}\u00a0·\u00a0♥\u00a0${short(p.stats.likes, 'zh')}`,
    makeTitle: '🧰 自己做一个',
    makeShort: (u) => `这里几乎全是代码做的：代码渲染的短片、Three.js 和 Blender 场景、网页游戏。在 **[Flowith](${u.home})** 上，Claude Code 跑在一台它自己的云端 Mac 上，有终端、浏览器和 Blender，什么都不用装。给它一段需求：它写代码，渲染出 MP4 或 Blender 场景，自己检查，再把结果放到你的画布上。`,
    makeLinks: (u) => `**[▶ 在 Flowith 打开 Claude Code](${u.cc})** · **[新建空白画布](${u.start})** · **[已经在用 Claude Code？把 Flowith 加进去](${u.agent})**`,
    makeModel: `<sub>Opus 5.6 现在可以在 Claude、Claude Code 和 Claude API 里用。Flowith 上的 Claude Code 目前用的是 ${'{models}'}（${'{checked}'}查过）。</sub>`,
    categories: '🗂 按分类看',
    catHead: '| | 分类 | 件数 | 最热 |\n|:-:|:--|--:|:--|',
    apartRow: (n) => `| ❔ | [未确认：只写「Opus Next」或说不准的帖子](cases/unconfirmed.zh-CN.md) | ${n} | 不计入上面 |`,
    agents: '🤖 给你的 Agent 用',
    rules: '✅ 收录规则',
    contribute: '🙌 推荐作品，或者申请下架',
    post: '原帖', watch: '▶ MP4', views: '播放', likes: '赞',
    pure: '🧩 纯代码', oneShot: '⚡ 一句提示', vsTag: '⚖️ 同题对比',
    named: { thread: '作者在自己的串里写明', 'self-quote': '写在作者引用的自己的帖子里' },
    page: (c, n, pages, page) => `${n} 件${pages > 1 ? ` · 第 ${page}/${pages} 页` : ''} · 按点赞排序`,
    back: '← 全部分类',
    footer: (u) => `本仓库的列表文字、数据和脚本以 CC0 发布。作品、帖子和视频归作者所有，不适用这个许可；视频在 X 上播放，封面是从原帖视频里取的一小张 16:9 画面，没有视频的是所链接页面的截图，为了让格子对齐。作者随时可以申请下架。Claude 和 Opus 是 Anthropic 的名称；本列表不是 Anthropic 做的，也没有得到它的认可。由 [Flowith](${u}) 维护。`,
  },
};

const firstSeen = shown.map((p) => p.x.posted).sort()[0];
const flowith = (where) => ({ home: flowithUrl('/', where), cc: flowithUrl('/canvas/claude-code', `${where}-claude-code`), start: flowithUrl('/blank', `${where}-start`), agent: flowithUrl('/agent', `${where}-agent`) });
const ccModels = (lang) => {
  const m = data.flowith?.claudeCodeModels || [];
  const list = lang === 'zh' ? m.join('、') : m.length > 1 ? `${m.slice(0, -1).join(', ')} and ${m[m.length - 1]}` : m.join('');
  return { models: list, checked: day(data.flowith?.checkedAt || data.model.checkedAt, lang) };
};
const fillModel = (s, lang) => { const v = ccModels(lang); return s.replace('{models}', v.models).replace('{checked}', v.checked); };

// ---------- a card ----------
// A card is the cover, the title and one line (author · views · likes). Both lead to the work's own page, which has the
// author's words, the video, the post and the links. base is the way back to the repo root from the page it is on.
const workFile = (p) => `works/${p.id}.md`;
const coverFile = (p) => `assets/covers/${p.id}.webp`;
function card(p, lang, base = '') {
  const t = L[lang];
  const title = esc(pick(p.title, lang));
  const href = `${base}${workFile(p)}`;
  return `<td width="50%" valign="top">
<a href="${href}"><img src="${base}${coverFile(p)}" width="400" alt="${title}"></a><br>
<b><a href="${href}">${title}</a></b><br>
<sub>${esc(t.cardLine(p))}</sub>
</td>`;
}
function grid(list, lang, base = '') {
  const rows = [];
  for (let i = 0; i < list.length; i += 2) rows.push(`<tr>\n${list.slice(i, i + 2).map((p) => card(p, lang, base)).join('\n')}\n</tr>`);
  return `<table>\n${rows.join('\n')}\n</table>`;
}

// ---------- categories ----------
const catList = (c) => byLikes.filter((p) => p.category === c.id);
// Fixed order: the kinds of work first (films, 3D, games), side-by-side tests after them, the rest by size.
const ORDER = ['av', '3d', 'games', 'compare', 'official', 'ui', 'visuals', 'education', 'agents', 'engineering', 'more'];
const used = () => data.categories.filter((c) => catList(c).length).sort((a, b) => (ORDER.indexOf(a.id) + 1 || 99) - (ORDER.indexOf(b.id) + 1 || 99));
const catFile = (c, lang, page = 1) => `cases/${c.id}${page > 1 ? `-${page}` : ''}${L[lang].suffix}.md`;
const pagesOf = (n) => Math.max(1, Math.ceil(n / PER_PAGE));
const pageOf = (p) => { const c = categoryOf(data, p.category); return catFile(c, 'en', Math.floor(catList(c).indexOf(p) / PER_PAGE) + 1); };
const catChips = (lang, rel = '') => used().map((c) => `${c.icon} [${pick(c, lang)}](${rel}${catFile(c, lang)}) ${catList(c).length}`).join(' · ');

function categoryTable(lang) {
  const t = L[lang];
  const rows = used().map((c) => {
    const top = catList(c)[0];
    return `| ${c.icon} | [${pick(c, lang)}](${catFile(c, lang)}) | ${catList(c).length} | [${esc(pick(top.title, lang))}](${workFile(top)}) · ♥\u00a0${short(top.stats.likes, lang)} |`;
  });
  for (const s of SHORTCUTS) rows.push(`| ${s.icon} | [${s[lang]}](cases/${s.id}${t.suffix}.md) | ${s.list.length} | [${esc(pick(s.list[0].title, lang))}](${workFile(s.list[0])}) · ♥\u00a0${short(s.list[0].stats.likes, lang)} |`);
  if (apart.length) rows.push(t.apartRow(apart.length));
  return `${t.catHead}\n${rows.join('\n')}`;
}

function readme(lang) {
  const t = L[lang];
  const n = shown.length.toLocaleString('en-US');
  const u = flowith('top');
  const f = flowith('footer');
  const other = lang === 'en' ? 'README.zh-CN.md' : 'README.md';
  return `<!-- Generated by scripts/build.mjs from data/projects.json. Do not edit by hand. -->
<div align="center">

<a href="#top"><img src="${t.hero}" alt="${esc(t.heroAlt(n))}" width="100%"></a>

${t.lead(n)}<br>
${t.lead2}

${t.star} · ${t.other}

${t.doors}

<sub>${catChips(lang)}</sub>

<sub>${t.noteShort} <a href="#about">${lang === 'zh' ? '说明' : 'About'}</a> · <a href="#rules">${lang === 'zh' ? '怎么核的' : 'How we check'}</a></sub>

${t.ctaLine(u)}

</div>

<a id="top"></a>
## ${t.hottest}

<sub>${t.asOf(n)}</sub>

${grid(hottest, lang)}

<a id="side-by-side"></a>
## ${t.tests}

${t.testsIntro(tests.length, catFile(categoryOf(data, 'compare'), lang))}

${grid(featuredTests, lang)}

<a id="categories"></a>
## ${t.categories}

${categoryTable(lang)}

<a id="guide"></a>
## ${lang === 'zh' ? '📖 怎么做出这种效果' : '📖 How to get results like these'}

${guideShort(lang)}

<a id="resources"></a>
## ${lang === 'zh' ? '📚 资源：先看这几个' : '📚 Resources: start here'}

${resourcesShort(lang)}

<a id="about"></a>
## ${lang === 'zh' ? '❔ 关于 Opus 5.6' : '❔ About Opus 5.6'}

> [!NOTE]
> **${t.noteTitle}** ${t.note(firstSeen, apart.length)}

<a id="make"></a>
## ${t.makeTitle}

${t.makeShort(f)}

${t.makeLinks(f)}

${fillModel(t.makeModel, lang)}

<a id="agents"></a>
## ${t.agents}

${agentsSection(lang)}

<a id="rules"></a>
## ${t.rules}

${rulesSection(lang)}

<a id="contribute"></a>
## ${t.contribute}

${contributeSection(lang)}

---

${t.footer(flowithUrl('/', 'footer'))}
`;
}

function agentsSection(lang) {
  const install = '`npx skills add flowith-ai/awesome-claude-opus-5.6`';
  if (lang === 'zh') return `把整份清单当数据交给 Claude Code、Codex 或别的 Agent，让它帮你找灵感和参考案例。

- **装 skill：** ${install}。然后问它，比如：「找几个用 Opus 5.6 和 Three.js 做的游戏，说说作者是怎么做的。」
- **或者直接读数据：** [\`data/cases.jsonl\`](data/cases.jsonl) 一行一件作品，点赞多的在前：作者、原帖、数据、链接、作者说的工具和做法。[\`data/resources.jsonl\`](data/resources.jsonl) 是资源，一行一个。[\`llms.txt\`](llms.txt) 是索引。
- **在 Flowith 上：** 把 skill 的 GitHub 地址 \`https://github.com/${REPO}/tree/main/skills/claude-opus-5-6-cases\` 加到你的 [Skills](${flowithUrl('/skills', 'agents-skills')})。
- 用到哪件作品，请写上作者、附上原帖链接。`;
  return `Give Claude Code, Codex or any agent the whole list as data, so it can find ideas and reference cases for what you are making.

- **Install the skill:** ${install}. Then ask, for example: “Find Opus 5.6 games built with Three.js, and how their authors made them.”
- **Or point it at the data:** [\`data/cases.jsonl\`](data/cases.jsonl) has one work per line, most liked first: author, original post, numbers, links, and the tools and method when the author said. [\`data/resources.jsonl\`](data/resources.jsonl) has the resources. [\`llms.txt\`](llms.txt) indexes everything.
- **On Flowith:** add the skill to your [Skills](${flowithUrl('/skills', 'agents-skills')}) from its GitHub link, \`https://github.com/${REPO}/tree/main/skills/claude-opus-5-6-cases\`.
- Name the author and link the original post when you use a case.`;
}

function rulesSection(lang) {
  if (lang === 'zh') return `1. 作者在帖子里（或自己的串里）明确写了 Opus 5.6 是做这件作品的模型。只写「Opus Next」、写「5.6 还是 6」这类说不准的，放到[未确认](cases/unconfirmed.zh-CN.md)，不计数。只是提到 Opus 5.6、作品其实是别的模型做的，不收。
2. 有东西可看：视频、能打开的链接或代码仓库。
3. 写明作者、链接原帖。视频在 X 上播放；封面是从原帖视频里取的一张 16:9 画面（X 的封面太暗时，从视频里挑一帧；没有视频的，用所链接页面的截图），只为让格子对齐。
4. 数据是 X 上的，带读取时间。作者对自己作品的说法（纯代码、一句提示）标成作者说的。
5. 不设播放和点赞门槛：作者明说是 Opus 5.6 做的就收。

最早的 ${data.sources?.['dk-1213']?.rows?.toLocaleString('en-US') || ''} 条线索和发布后补的 ${data.sources?.['release-1222']?.rows || ''} 条，每条都回原帖核过，没收的原因见 [CHANGELOG](CHANGELOG.md)。`;
  return `1. The author says, in the post or their own thread, that Opus 5.6 made the work. Posts that only say “Opus Next”, or hedge (“5.6 or 6”), go to [Unconfirmed](cases/unconfirmed.md) and are not counted. A post that only mentions Opus 5.6 while showing another model’s work is not listed.
2. There is something to see: a video, a link you can open or a repository.
3. The author is credited and the original post is linked. Videos play from X; each cover is one 16:9 frame from the post’s own video (X’s thumbnail, or a frame from the video when the thumbnail is dark; a screenshot of the linked page when the post has no video), so the grid lines up.
4. Numbers are X’s, with the time we read them. What authors say about their own work (pure code, one prompt) is shown as their claim.
5. No minimum of views or likes: if the author says Opus 5.6 made it, it is listed.

The ${data.sources?.['dk-1213']?.rows?.toLocaleString('en-US') || ''} leads we started from, and ${data.sources?.['release-1222']?.rows || ''} more after the release, were each checked against the original post; what was left out and why is in the [CHANGELOG](CHANGELOG.md).`;
}

function contributeSection(lang) {
  if (lang === 'zh') return `用 **Suggest a work** 表单推荐作品，或者改 \`data/projects.json\`（作品）、\`data/resources.json\`（资源）提 PR（\`node scripts/build.mjs\` 会重新生成所有页面）。你是作者、想把帖子撤掉？用 **Take my post down** 表单，或者发邮件到 support@flowith.cc，48 小时内处理。`;
  return `Suggest a work with the **Suggest a work** issue form, or edit \`data/projects.json\` (works) or \`data/resources.json\` (resources) and open a pull request; \`node scripts/build.mjs\` rebuilds every page. Are you an author who wants your post out? Use the **Take my post down** form or email support@flowith.cc; we remove it within 48 hours.`;
}

function categoryPage(c, lang, page = 1) {
  const t = L[lang];
  const list = catList(c);
  const pages = pagesOf(list.length);
  const slice = list.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const file = catFile(c, lang, page);
  const nav = pages > 1 ? `\n\n${Array.from({ length: pages }, (_, i) => (i + 1 === page ? `**${i + 1}**` : `[${i + 1}](${path.basename(catFile(c, lang, i + 1))})`)).join(' · ')}` : '';
  return `<!-- Generated by scripts/build.mjs from data/projects.json. Do not edit by hand. -->
# ${c.icon} ${pick(c, lang)}

[${t.back}](../${lang === 'en' ? 'README.md' : 'README.zh-CN.md'}#categories) · ${t.otherPage(path.basename(file))}

<sub>${t.page(c, list.length, pages, page)}</sub>${nav}

${grid(slice, lang, '../')}
${nav}

${t.makeShort(flowith(`cat-${c.id}`))}

${t.makeLinks(flowith(`cat-${c.id}`))}
`;
}

function apartPage(lang) {
  const t = L[lang];
  const intro = lang === 'zh'
    ? `这些帖子里，作者只写了「Opus Next」「routed Opus」，或者说不准是 5.6 还是 6。它们很可能是同一个模型，但作者没写明 Opus 5.6，所以单独放在这里，**不计入**主列表的 ${shown.length.toLocaleString('en-US')} 件。`
    : `In these posts the author says only “Opus Next” or “routed Opus”, or isn’t sure whether it is 5.6 or 6. They may well be the same model, but the author did not name Opus 5.6, so they are kept here and **not counted** in the main list of ${shown.length.toLocaleString('en-US')}.`;
  return `<!-- Generated by scripts/build.mjs from data/projects.json. Do not edit by hand. -->
# ❔ ${lang === 'zh' ? '未确认：只写「Opus Next」或说不准的帖子' : 'Unconfirmed: “Opus Next” and hedged posts'}

[${t.back}](../${lang === 'en' ? 'README.md' : 'README.zh-CN.md'}#categories) · ${t.otherPage(lang === 'en' ? 'unconfirmed.md' : 'unconfirmed.zh-CN.md')}

${intro}

${grid(apartByLikes, lang, '../')}
`;
}

// The two shortcuts: works you can open, and works with a prompt or code.
function shortcutPage(s, lang) {
  const t = L[lang];
  const about = {
    playable: { en: 'Each of these has a page or game you can open now. The link is on the work’s own page. These pages belong to their authors and can change or go away.', zh: '每一件都有现在就能打开的网页或游戏，链接在作品自己的页面里。页面归作者所有，可能会改动或下线。' },
    'with-prompt': { en: 'The author published the prompt or the code. The link is on the work’s own page. Check a repo’s license before you reuse its code.', zh: '作者公开了提示词或代码，链接在作品自己的页面里。用别人的代码前，先看仓库的许可。' },
  }[s.id][lang];
  return `<!-- Generated by scripts/build.mjs from data/projects.json. Do not edit by hand. -->
# ${s.icon} ${s[lang]}

[${t.back}](../${lang === 'en' ? 'README.md' : 'README.zh-CN.md'}#categories) · ${t.otherPage(`${s.id}${t.suffix}.md`)}

${about}

<sub>${t.page(s, s.list.length, 1, 1)}</sub>

${grid(s.list, lang, '../')}
`;
}

// ---------- guide ----------
const link = (o, lang) => `[${pick(o, lang)}](${o.url})`;
function guideShort(lang) {
  const zh = lang === 'zh';
  return `${guide.habits.slice(0, 6).map((x, i) => `${i + 1}. **${pick(x.do, lang)}.** ${pick(x.why, lang)}${x.say ? ` \`${x.say}\`` : ''}`.replace('.** ', zh ? '。** ' : '.** ')).join('\n')}

**[${zh ? '看完整教程：开头提示词、常见问题、耗时和花费 →' : 'Read the full guide: starter prompts, fixes, time and cost →'}](GUIDE${L[lang].suffix}.md)**`;
}
function guidePage(lang) {
  const zh = lang === 'zh', t = L[lang];
  const runs = guide.runs.map((r) => ({ ...r, p: shown.find((p) => p.id === r.id) })).filter((r) => r.p);
  const row = (r) => `| [${esc(pick(r.p.title, lang))}](${workFile(r.p)}) | ${r.effort ? (zh ? r.effort.replace('20 subagents', '20 个子代理') : r.effort) : '–'} | ${pick(r.time, lang)} | ${pick(r.cost, lang)} |`;
  return `<!-- Generated by scripts/build.mjs from data/guide.json. Do not edit by hand. -->
# ${zh ? '📖 怎么用好 Opus 5.6' : '📖 How to get good results from Opus 5.6'}

[← Awesome Claude Opus 5.6](README${t.suffix}.md) · [${zh ? '📚 资源' : '📚 Resources'}](RESOURCES${t.suffix}.md) · ${t.otherPage(`GUIDE${t.suffix}.md`)}

${zh ? '整理自 Anthropic 的指南、作者公开的提示词和第三方实测。每条都写了出处。' : 'Put together from Anthropic’s guides, the prompts authors published and independent tests. Every point names its source.'}

## ${zh ? '八个习惯' : 'Eight habits'}

${guide.habits.map((x, i) => `**${i + 1}. ${pick(x.do, lang)}**<br>
${pick(x.why, lang)}${x.say ? `<br>\n${zh ? '可以直接说' : 'Say'}：\`${x.say}\``.replace('Say：', 'Say: ') : ''}<br>
<sub>${zh ? '出处' : 'Source'}${zh ? '：' : ': '}${[x.source, x.also].filter(Boolean).map((o) => link(o, lang)).join(zh ? '、' : ', ')}</sub>`).join('\n\n')}

## ${zh ? '三段开头提示词' : 'Three prompts to start from'}

${zh ? '我们按上面的习惯写的模板，不是某件作品的原始提示词。把 [方括号] 里的换成你的。作者原版见[公开了提示词的作品](cases/with-prompt.zh-CN.md)。' : 'Our own templates, written from the habits above; they are not the prompt behind any one work. Change the parts in [brackets]. For authors’ originals, see [works with a published prompt](cases/with-prompt.md).'}

${guide.starters.map((x) => `### ${pick(x.title, lang)}\n\n\`\`\`text\n${x[lang]}\n\`\`\``).join('\n\n')}

## ${zh ? '要花多久、多少钱' : 'What a run takes'}

${zh ? '都是作者自己说的，没有统一条件，只能当参考。' : 'As the authors reported it. Conditions differ, so read these as a rough range.'}

| ${zh ? '作品 | 设置 | 用时 | 花费' : 'Work | Setting | Time | Cost'} |
|:--|:--|:--|:--|
${runs.map(row).join('\n')}

${pick(guide.runsNote, lang)}

## ${zh ? '常见问题怎么改' : 'When it goes wrong'}

| ${zh ? '现象 | 怎么办 | 出处' : 'What you see | What to do | Source'} |
|:--|:--|:--|
${guide.fixes.map((x) => `| ${x[lang][0]} | ${x[lang][1]} | ${link(x.source, lang)} |`).join('\n')}

## ${zh ? '什么时候用别的模型' : 'Which model for which job'}

| ${zh ? '任务 | 先用' : 'Job | Start with'} |
|:--|:--|
${guide.pickModel.map((x) => `| ${x[lang][0]} | ${x[lang][1]} |`).join('\n')}

<sub>${zh ? '出处：Anthropic，' : 'Source: Anthropic, '}${link(guide.pickSource, lang)}${zh ? '' : '.'}</sub>

---

**${zh ? '接着看：' : 'Next:'}** [${zh ? '📚 资源' : '📚 Resources'}](RESOURCES${t.suffix}.md) · [${zh ? '📋 公开了提示词或代码的作品' : '📋 Works with the prompt or the code'}](cases/with-prompt${t.suffix}.md) · [${zh ? '▶️ 打开就能玩的作品' : '▶️ Works you can open and play'}](cases/playable${t.suffix}.md)
`;
}

// ---------- resources ----------
const FLAG = { 'no-license': { en: 'no license stated: ask before reusing the code', zh: '没写许可：用代码前先问作者' }, 'written-for-5.5': { en: 'written for Opus 5.5', zh: '为 Opus 5.5 写的' }, 'pre-release': { en: 'written before the release', zh: '发布前写的' } };
const KIND = { github: 'GitHub', web: { en: 'Web', zh: '网页' }, x: 'X' };
const kindOf = (r, lang) => { const k = KIND[r.kind]; return typeof k === 'string' ? k : k[lang]; };
function resourceMeta(r, lang) {
  const zh = lang === 'zh', m = [kindOf(r, lang)];
  if (r.stats?.stars != null) m.push(`★ ${r.stats.stars.toLocaleString('en-US')}`);
  if (r.stats?.license) m.push(r.stats.license);
  if (r.stats?.likes != null) m.push(`♥ ${short(r.stats.likes, lang)}`);
  if (r.stats?.bookmarks != null) m.push(zh ? `收藏 ${short(r.stats.bookmarks, lang)}` : `${short(r.stats.bookmarks, lang)} bookmarks`);
  for (const f of r.flags || []) if (FLAG[f]) m.push(FLAG[f][lang]);
  return m.join(' · ');
}
function resourcesShort(lang) {
  const zh = lang === 'zh';
  const picks = res.categories.flatMap((c) => res.items.filter((r) => r.pick && r.category === c.id).slice(0, 2).map((r) => [c, r]));
  return `| | ${zh ? '资源 | 有什么用' : 'Resource | What it gives you'} |
|:-:|:--|:--|
${picks.map(([c, r]) => `| ${c.icon} | [${esc(pick(r.title, lang))}](${r.url}) | ${pick(r.what, lang)} |`).join('\n')}

**[${zh ? `全部 ${res.items.length} 个资源 →` : `All ${res.items.length} resources →`}](RESOURCES${L[lang].suffix}.md)**`;
}
function resourcesPage(lang) {
  const zh = lang === 'zh', t = L[lang];
  const code = SHORTCUTS.find((s) => s.id === 'with-prompt');
  return `<!-- Generated by scripts/build.mjs from data/resources.json. Do not edit by hand. -->
# ${zh ? '📚 Opus 5.6 资源' : '📚 Opus 5.6 resources'}

[← Awesome Claude Opus 5.6](README${t.suffix}.md) · [${zh ? '📖 教程' : '📖 Guide'}](GUIDE${t.suffix}.md) · ${t.otherPage(`RESOURCES${t.suffix}.md`)}

${zh ? `${res.items.length} 个资源，每个链接都在 ${day(res.checkedAt, 'zh')}打开看过。⭐ 是建议先看的。仓库里的代码我们没有逐行审过，skill 和 hooks 装之前自己先读一遍。` : `${res.items.length} resources; every link was opened on ${day(res.checkedAt, 'en')}. ⭐ marks the ones to start with. We have not audited the code in these repos: read a skill or hook before you install it.`}

${res.categories.map((c) => `[${c.icon} ${pick(c, lang)}](#${c.id})`).join(' · ')}

${res.categories.map((c) => `<a id="${c.id}"></a>
## ${c.icon} ${pick(c, lang)}

${res.items.filter((r) => r.category === c.id).map((r) => `**${r.pick ? '⭐ ' : ''}[${esc(pick(r.title, lang))}](${r.url})**<br>
${pick(r.what, lang)}<br>
${zh ? '怎么用：' : 'How to use it: '}${pick(r.how, lang)}<br>
<sub>${r.by.url ? `[${esc(r.by.name)}](${r.by.url})` : esc(r.by.name)} · ${resourceMeta(r, lang)}${r.links.map((l) => ` · [${zh ? l.zh : l.label}](${l.url})`).join('')}</sub>`).join('\n\n')}${c.id === 'code' ? `\n\n${zh ? `列表里还有 ${code.list.length} 件作品公开了提示词或代码：` : `${code.list.length} works in the list also come with their prompt or code: `}**[${zh ? '全部看 →' : 'see them →'}](cases/with-prompt${t.suffix}.md)**` : ''}`).join('\n\n')}

---

${zh ? '有好资源没收进来？改 `data/resources.json` 提 PR，或者开一个 issue。' : 'Know one we missed? Edit `data/resources.json` and open a pull request, or open an issue.'}
`;
}

// ---------- a work's own page ----------
// One page per work, in English and Chinese together: the bigger cover, the video, the post, the author's own words,
// what they said about how it was made, the numbers with when they were read, and how to make one like it.
function workPage(p) {
  const c = categoryOf(data, p.category);
  const en = pick(p.title, 'en'), zh = pick(p.title, 'zh');
  const handle = p.x.handle.replace(/^@/, '');
  const u = flowith(p.id);
  const quote = excerpt(p.proof, 220).replace(/@(?=\w)/g, '@⁠');
  const where = { post: 'in the post · 帖子原文', thread: 'in the author’s own thread · 作者自己的串', 'self-quote': 'in the author’s post it quotes · 作者引用的自己的帖子' }[p.namedIn] || '';
  const actions = [];
  if (p.media?.mp4) actions.push(`**[▶ Watch the video · 看视频](${p.media.mp4})**`);
  actions.push(`**[Open the post on X · 打开原帖](${p.x.url})**`);
  for (const l of p.links || []) actions.push(`[${l.label} · ${l.zh || l.label}](${l.url})`);
  const made = [];
  if (p.verdict === 'compare') made.push('⚖️ Side by side · 同题对比');
  if (p.pureCode) made.push('🧩 Pure code, the author says · 作者说是纯代码');
  if (p.oneShot) made.push('⚡ One prompt, the author says · 作者说一句提示');
  if ((p.tools || []).length) made.push(p.tools.join(', '));
  const how = p.how ? `\n${pick(p.how, 'en')}\n\n${pick(p.how, 'zh')}\n` : '';
  const stats = `▶ ${num(p.stats.views, 'en')} views · ♥ ${num(p.stats.likes, 'en')} likes${p.stats.reposts != null ? ` · ${num(p.stats.reposts, 'en')} reposts` : ''}`;
  const apartNote = p.named === 'unconfirmed'
    ? `\n> [!NOTE]\n> **Unconfirmed · 未确认.** The author says only “Opus Next”, or isn’t sure it is 5.6, so this post is not counted in the list. 作者只写了「Opus Next」或说不准是不是 5.6，所以不计入主列表。\n`
    : '';
  return `<!-- Generated by scripts/build.mjs from data/projects.json. Do not edit by hand. -->
[← Awesome Claude Opus 5.6](../README.md) · [中文首页](../README.zh-CN.md) · ${c.icon} [${c.en}](../${catFile(c, 'en')}) · [${c.zh}](../${catFile(c, 'zh')})

# ${esc(en)}

**${esc(zh)}**
${apartNote}
<a href="${p.media?.mp4 || p.x.url}"><img src="../${coverFile(p)}" width="100%" alt="${esc(en)}"></a>

${actions.join(' · ')}

> “${quote}”
>
> — [${esc(p.x.name || handle)} (@${handle})](https://x.com/${handle}), ${where}
${how}
| | |
|:--|:--|
| **Author · 作者** | [${esc(p.x.name || handle)} (@${handle})](https://x.com/${handle}) |
| **Posted · 发布** | ${day(p.x.posted, 'en')}, ${new Date(p.x.posted).getUTCFullYear()} · ${new Date(p.x.posted).getUTCFullYear()} 年 ${day(p.x.posted, 'zh')}${p.named === 'opus-5.6' && beforeRelease(p) ? ' <sub>(before the release: the author’s own claim · 发布前，作者自己的说法)</sub>' : ''} |
| **On X · X 上的数据** | ${stats} <sub>(read ${day(p.stats.at, 'en')}, ${hm(p.stats.at)} UTC)</sub> |
${made.length ? `| **How it was made · 怎么做的** | ${made.join(' · ')} |\n` : ''}| **Category · 分类** | ${c.icon} [${c.en}](../${catFile(c, 'en')}) · [${c.zh}](../${catFile(c, 'zh')}) |

### 🧰 Make one like it · 做一个类似的

On [Flowith](${u.home}), Claude Code runs on a cloud Mac with Blender; give it a brief and it writes the code, renders the video or scene and puts it on your canvas. Its page lists the models it runs today; Opus 5.6 itself is out in Claude, Claude Code and the Claude API.

在 Flowith 上，Claude Code 跑在带 Blender 的云端 Mac 上：给它一段需求，它写代码、渲染出视频或场景，放到你的画布上。它现在用哪些模型，以页面上写的为准；Opus 5.6 本身已经可以在 Claude、Claude Code 和 Claude API 里用。

**[▶ Open Claude Code on Flowith · 在 Flowith 打开 Claude Code](${u.cc})** · [📖 Guide](../GUIDE.md) · [教程](../GUIDE.zh-CN.md)

<sub>The work, the post and the video belong to ${esc(p.x.name || handle)}. Want it taken down? [Open an issue](https://github.com/${REPO}/issues/new?template=take-my-post-down.yml) or email support@flowith.cc. · 作品、帖子和视频归作者所有，申请下架请开 issue 或发邮件。</sub>
`;
}

// ---------- changelog ----------
function changelogPage() {
  const items = [...(data.changelog || [])].sort((a, b) => b.date.localeCompare(a.date));
  return `<!-- Generated by scripts/build.mjs from data/projects.json. Do not edit by hand. -->
# Changelog

${items.map((c) => `## ${c.date}\n\n${c.en}\n\n${c.zh}\n`).join('\n')}`;
}

// ---------- for agents ----------
const both = (o) => ({ en: pick(o, 'en'), zh: pick(o, 'zh') });
function agentCase(p) {
  return {
    id: p.id, rank: p.rank, category: p.category, title: both(p.title),
    author: { name: p.x.name, handle: p.x.handle, url: `https://x.com/${p.x.handle.replace(/^@/, '')}` },
    post: p.x.url, posted: p.x.posted, quote: excerpt(p.proof, 200), namedIn: p.namedIn,
    views: p.stats.views, likes: p.stats.likes, statsAt: p.stats.at,
    cover: `${RAW}/${coverFile(p)}`, mp4: p.media?.mp4 || null, links: p.links || [],
    tools: p.tools || [], pureCode: !!p.pureCode, oneShot: !!p.oneShot, sideBySide: p.verdict === 'compare', how: p.how ? both(p.how) : null, beforeRelease: beforeRelease(p),
    page: `${BLOB}/${workFile(p)}`,
  };
}
const jsonl = (rows) => rows.map((x) => JSON.stringify(x)).join('\n') + '\n';
function llmsTxt() {
  return `# Awesome Claude Opus 5.6

> ${shown.length.toLocaleString('en-US')} things people made with Claude Opus 5.6 (released by Anthropic on 2026-12-21) and posted on X: films and animation in code, 3D, games, UI and side-by-side tests, each with the author, the original post, X's numbers and, when the author said, the tools. Maintained by Flowith.

Name the author and link the original post when you use a case. Videos are served by X: link them, don't re-host them.

## Data

- [data/cases.jsonl](${RAW}/data/cases.jsonl): one work per line, most liked first. Fields: id, rank, category, title, author, post, posted, quote, namedIn, views, likes, statsAt, cover, mp4, links, tools, pureCode, oneShot, sideBySide, how, beforeRelease (posted before 2026-12-21: the author's claim), page
- [data/resources.jsonl](${RAW}/data/resources.jsonl): ${res.items.length} resources (official docs, prompts and skills, open code, write-ups, benchmarks), one per line
- [GUIDE.md](${RAW}/GUIDE.md): how to get good results from Opus 5.6, with starter prompts, fixes, time and cost
- [RESOURCES.md](${RAW}/RESOURCES.md): the resources as a page
- [Agent skill](${RAW}/skills/claude-opus-5-6-cases/SKILL.md): how to search the cases; install with \`npx skills add ${REPO}\`

## Categories

${used().map((c) => `- [${c.en}](${RAW}/${catFile(c, 'en')}): ${catList(c).length} works, category id \`${c.id}\``).join('\n')}
${SHORTCUTS.map((s) => `- [${s.en}](${RAW}/cases/${s.id}.md): ${s.list.length} works`).join('\n')}
`;
}

// ---------- write ----------
const outputs = {
  'README.md': readme('en'),
  'README.zh-CN.md': readme('zh'),
  'CHANGELOG.md': changelogPage(),
  'cases/unconfirmed.md': apartPage('en'),
  'cases/unconfirmed.zh-CN.md': apartPage('zh'),
  'data/cases.jsonl': jsonl(byLikes.map(agentCase)),
  'data/resources.jsonl': jsonl(res.items),
  'GUIDE.md': guidePage('en'),
  'GUIDE.zh-CN.md': guidePage('zh'),
  'RESOURCES.md': resourcesPage('en'),
  'RESOURCES.zh-CN.md': resourcesPage('zh'),
  'llms.txt': llmsTxt(),
};
for (const s of SHORTCUTS) for (const lang of ['en', 'zh']) outputs[`cases/${s.id}${L[lang].suffix}.md`] = shortcutPage(s, lang);
for (const p of [...byLikes, ...apartByLikes]) outputs[workFile(p)] = workPage(p);
for (const c of used()) for (const lang of ['en', 'zh']) for (let pg = 1; pg <= pagesOf(catList(c).length); pg++) outputs[catFile(c, lang, pg)] = categoryPage(c, lang, pg);

if (args.includes('--check')) {
  const stale = Object.entries(outputs).filter(([f, s]) => !fs.existsSync(path.join(ROOT, f)) || fs.readFileSync(path.join(ROOT, f), 'utf8') !== s).map(([f]) => f);
  if (stale.length) { console.error(`out of date: ${stale.join(', ')}\nrun: node scripts/build.mjs`); process.exit(1); }
  console.log(`up to date: ${Object.keys(outputs).length} files`);
} else {
  for (const dir of ['cases', 'works']) { fs.mkdirSync(path.join(ROOT, dir), { recursive: true }); for (const f of fs.readdirSync(path.join(ROOT, dir))) if (!outputs[`${dir}/${f}`]) fs.rmSync(path.join(ROOT, dir, f)); }
  for (const [f, s] of Object.entries(outputs)) { fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true }); fs.writeFileSync(path.join(ROOT, f), s); }
  console.log(`wrote ${Object.keys(outputs).length} files: ${shown.length} works in ${used().length} categories, ${apart.length} unconfirmed, ${num(totalViews, 'en')} views`);
  if (args.includes('--hero')) {
    const cats = used().length;
    const fill = {
      en: { kicker: 'Awesome · <b>made with</b>', sub: 'Films, 3D worlds, games and UI people made with it, from X', spec: [[shown.length.toLocaleString('en-US'), 'works'], [num(totalViews, 'en'), 'views on X'], [String(cats), 'categories'], [day(readTo, 'en'), 'numbers re-read']], foot: 'Every post checked: the author says Opus 5.6 made it' },
      'zh-CN': { kicker: 'Awesome · <b>作品合集</b>', sub: '大家用它做的短片、3D、游戏和网页，全部来自 X 原帖', spec: [[shown.length.toLocaleString('en-US'), '件作品'], [num(totalViews, 'zh'), 'X 上的播放'], [String(cats), '个分类'], [`${new Date(readTo).getUTCMonth() + 1}.${new Date(readTo).getUTCDate()}`, '数据重读']], foot: '每条都回原帖核过：作者明说是 Opus 5.6 做的' },
    };
    execFileSync(process.execPath, [path.join(ROOT, 'scripts/hero/render.mjs'), JSON.stringify(fill)], { stdio: 'inherit' });
  }
}
