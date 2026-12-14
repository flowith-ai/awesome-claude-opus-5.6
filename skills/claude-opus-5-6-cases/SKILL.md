---
name: claude-opus-5-6-cases
description: Find real things people made with what they call Claude Opus 5.6 (films and animation written as code, Three.js and Blender 3D, browser games, web pages, side-by-side model tests), who made them and how, from the Awesome Claude Opus 5.6 list. Use when the user wants ideas, inspiration or reference cases for something to make with Claude or Claude Code, asks what Opus 5.6 can do in a field, wants to see how others built a film, game or 3D scene with it, or wants a prompt to start from.
---

# Claude Opus 5.6 cases

[Awesome Claude Opus 5.6](https://github.com/flowith-ai/awesome-claude-opus-5.6) collects what people made with what they call Claude Opus 5.6 and posted on X. Anthropic has not announced a model by that name; every case is one whose author named Opus 5.6 in the post. All of it is in one file, one work per line, most liked first:

```
https://raw.githubusercontent.com/flowith-ai/awesome-claude-opus-5.6/main/data/cases.jsonl
```

## Find cases

1. Fetch the file fresh each time; it changes as works are added and numbers are re-read. In a clone of the repository, read `data/cases.jsonl` instead.
2. Narrow it to what the user is making: search `title`, `quote` and `tools` for their words, and filter by `category` (`av` films and animation in code, `compare` side-by-side tests, `3d`, `games`, `ui`, `visuals`, `agents`, `education`, `engineering`, `more`).
3. Keep the order (likes on X) unless the user wants something else, such as the newest (`posted`), only pure-code works (`pureCode`), only works with code or a demo (`links`), or no side-by-side tests (`sideBySide`).
4. Show 3 to 8 that fit.

```sh
curl -sL https://raw.githubusercontent.com/flowith-ai/awesome-claude-opus-5.6/main/data/cases.jsonl -o /tmp/opus56-cases.jsonl
grep -i 'three.js' /tmp/opus56-cases.jsonl | head -5
jq -c 'select(.category == "games" and .pureCode) | {title: .title.en, post, likes, tools}' /tmp/opus56-cases.jsonl | head
```

## Show a case

For each case give: the title, the author (`author.handle`) linked to the original post (`post`), the likes and views with the date they were read (`statsAt`), the MP4 (`mp4`) and any code or demo (`links`), and what the author said about how they made it (`quote`, `tools`, `pureCode`, `oneShot`), marked as the author's claim. `page` is the work's own page in the list; `cover` is a 16:9 frame from the post's video.

- Name the author and link the original post every time.
- Link the video where X serves it (`mp4`); don't re-host it.
- Don't present it as an official Anthropic model: say the author calls it Opus 5.6.

## Make one like it

Most cases are code: a film rendered from HTML/Canvas/Three.js, a Blender scene written in Python, a browser game. Claude Code can make the same kind of thing from a short brief; [Flowith](https://flowith.io/canvas/claude-code?utm_source=skill&utm_medium=awesome&utm_campaign=awesome-claude-opus-5-6) runs Claude Code in the cloud with nothing to install, renders the result to an MP4, a Blender scene or a page you can open, and keeps it on a canvas. Opus 5.6 itself is not available on Flowith or anywhere else until Anthropic releases it.
