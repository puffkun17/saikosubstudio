# SaikoSubStudio

A browser tool for aligning, merging, and styling bilingual subtitles, then previewing them in a cinema-style theater.

浏览器里完成双语字幕的对齐、合并、样式和影院预览。字幕在本机处理。这个工具不做翻译。

**Hosted demo / 线上演示：** [https://dualsubs.quest](https://dualsubs.quest)

This repository's default branch, `main`, is the open-source snapshot of v6.0.0 (Vite + Cloudflare Workers). The hosted demo is a separate deployment. The two lines do not share git history. Do not merge them.

![SaikoSubStudio running locally: the import screen](docs/screenshots/home.png)

![SaikoSubStudio running locally: two SRT files aligned in the workbench](docs/screenshots/workbench.png)

Both pictures are this snapshot, from `npm run dev` on `main`. They are not pictures of the hosted site. The workbench shows `demo.zh.srt` and `demo.en.srt` after alignment, with TMDB left unmatched.

## What you can do

1. **Ingest.** Drop SRT, ASS / SSA, ZIP / RAR / 7z, or a folder of subtitle files. The page detects Chinese and a second language, plus common encodings.
2. **Workbench.** Review the alignment, edit lines, and choose automatic alignment or strict overlap.
3. **Theater.** Preview at cinema aspect ratios and export styled ASS or UTF-8 SRT.

Alignment and export run in the browser. Movie stills are optional. They need a TMDB key on the host (see below). Without that key, the built-in preview scenes still work.

## Run it

Node.js 24 or newer.

```bash
git clone https://github.com/puffkun17/saikosubstudio.git
cd saikosubstudio
npm ci
npm run dev
```

Open the URL Vite prints, usually http://localhost:5173.

```bash
npm test
npm run build
```

## Movie metadata

Copy `.env.example` to `.dev.vars` and set `TMDB_API_KEY` to your own TMDB v3 key or v4 read token. Create one at [themoviedb.org/settings/api](https://www.themoviedb.org/settings/api). `.dev.vars` is gitignored.

With no key, `/api/tmdb` answers 503 and stills stay off. Import, alignment, and export do not use that key.

The hosted demo supplies this lookup for visitors. This snapshot does not.

## Deploy your own Worker

Rename `name` in `wrangler.jsonc` so you do not collide with someone else's Worker. No account id, zone, or custom domain is set in this repo.

```bash
npx wrangler login
npx wrangler secret put TMDB_API_KEY
npm run deploy
```

`npm run deploy` builds and runs `wrangler deploy` against the Worker named in `wrangler.jsonc`, on the account you logged into. Pushes to `main` do not deploy. There is no Pages workflow.

Optional: set `CANONICAL_HOST` to your apex hostname if you want `www` to redirect. Leave it unset otherwise.

## What this snapshot leaves out

Compared with the hosted demo:

- No feedback mailbox. `/api/feedback` returns 410. Use [GitHub Issues](https://github.com/puffkun17/saikosubstudio/issues).
- No Cloudflare Web Analytics beacon.
- No custom domain in the Worker config.
- TMDB works only after you set your own key.

## Stack

- TypeScript, React 19, Vite 8
- Cloudflare Workers (`@cloudflare/vite-plugin`, Wrangler 4)
- Zustand, Motion, Tailwind CSS 4
- Node.js 24 or newer

视觉原则参考 Cindy Design System（Apache-2.0）。

Fonts in `public/fonts/` are SIL Open Font License 1.1 (Geist, Noto Serif SC). See `docs/FONT_LICENSES.md`.

## Branches

| Branch | What it is |
| --- | --- |
| `main` | This open-source snapshot. Pull requests for the public tree land here. |
| `cf-pages-hosted` | Hosted line for [dualsubs.quest](https://dualsubs.quest). Not a parent of `main`. |

## License

[MIT](LICENSE). Subtitles and media you import stay yours. This project does not host or distribute them. TMDB imagery follows [TMDB's terms](https://www.themoviedb.org/terms).
