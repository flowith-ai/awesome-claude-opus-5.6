# Contributing

[中文说明在下面](#中文)

## What gets in

A work is listed when all of these hold. `scripts/lint.mjs` checks each one.

| # | Rule | Field it is checked on |
|---|---|---|
| 1 | The author says, in the post or their own thread, that **Opus 5.6** made it. A post that only mentions Opus 5.6 while showing another model's work is not listed. Posts that only say "Opus Next", or hedge ("5.6 or 6"), are kept on the [Unconfirmed](cases/unconfirmed.md) page and not counted. | `proof` quotes the author's words; `namedIn`; `named` |
| 2 | Something to see: a video, a link you can open or a repository. | `media`, `links` |
| 3 | The author is credited and the original post is linked. Videos play from X (`video.twimg.com`). Each card's cover is one small 16:9 frame from the post's own video, in `assets/covers/<id>.webp`, so the grid lines up: X's thumbnail, or a frame from the video when the thumbnail is dark. A post with no video gets a screenshot of the page it links. | `x`, `media`, `assets/covers` |
| 4 | Numbers are X's, with the time we read them. What the author says about their own work (pure code, one prompt) is shown as their claim. | `stats.at`, `pureCode`, `oneShot` |
| 5 | No minimum of views or likes. | |
| 6 | Plain words in what we write: say what it is, no slogans. Authors' quotes stay as they wrote them. | `title` |

Anthropic released Claude Opus 5.6 on December 21, 2026. Works posted before that day are marked "before the release": the author named Opus 5.6, and nobody outside Anthropic could confirm it. Anthropic's own demos have a category of their own, and this list is not made or endorsed by Anthropic.

## Resources and the guide

`data/resources.json` holds the resources (docs, prompts and skills, open code, write-ups, benchmarks). An entry says in one line what it is and in another how to use it, in English and Chinese, names who made it, and gives a repo's stars and license with the date they were read. Open the link before you add it. Say so when it was written for another model or has no license.

`data/guide.json` holds the guide. Every point names its source; time and cost are what the author of a listed work reported.

## Suggest a work

Open an issue with the **Suggest a work** form, or add an entry to `data/projects.json` (works) or `data/resources.json` (resources) and run `node scripts/lint.mjs && node scripts/build.mjs`.

## Take a post down

If you made a work listed here and want it out, use the **Take my post down** form or email support@flowith.cc. No reason needed; we remove it within 48 hours.

---

<a id="中文"></a>
## 中文

收录条件：作者在帖子或自己的串里明说是 Opus 5.6 做的；有视频、链接或代码可看；写明作者并链接原帖；数据来自 X 并带读取时间；不设播放和点赞门槛。视频在 X 上播放，封面是从原帖视频里取的一张 16:9 画面，没有视频的用所链接页面的截图。只写「Opus Next」或说不准的帖子放在[未确认](cases/unconfirmed.zh-CN.md)页，不计数。

Anthropic 已在 2026 年 12 月 21 日发布 Claude Opus 5.6。在那之前发的作品标「发布前」：作者写明是 Opus 5.6，但当时外人没法确认。Anthropic 自己的演示单独一类。

资源在 `data/resources.json`，教程在 `data/guide.json`：中英文都要写，说清是什么、怎么用、谁做的；先打开链接看过再加；为别的模型写的、没写许可的要注明。

推荐作品用 **Suggest a work** 表单；作者想下架用 **Take my post down** 表单，或发邮件到 support@flowith.cc，48 小时内处理。
