# SaikoSubStudio

A browser tool for aligning, merging, and styling bilingual subtitles, then previewing them in a cinema-style theater.

浏览器里完成双语字幕的对齐、合并、样式和影院预览。字幕在本机处理。这个工具不做翻译。

**Live demo / 线上演示：** [https://dualsubs.quest](https://dualsubs.quest)

The site at that address is the current product (v6.0.0). This repository's default branch is an earlier open-source snapshot. Read [Branches](#branches) before cloning for development.

![SaikoSubStudio on dualsubs.quest: cinema preview with bilingual subtitles, and buttons to import a file or a folder](docs/screenshots/home.png)

![SaikoSubStudio guide on dualsubs.quest: ingest, workbench, and theater, plus the local processing path](docs/screenshots/guide.png)

Both pictures are the live app, captured from [dualsubs.quest](https://dualsubs.quest). The first is the light homepage. The second is the guide in dark mode.

## What the live app does

Three steps, all in the browser:

1. **Ingest.** Drop SRT, ASS / SSA, ZIP / RAR / 7z, or a season folder. The page detects Chinese (simplified and traditional) and a second language (English, Japanese, Korean, Spanish, French, German, Portuguese, or Italian), plus hearing-impaired tracks and common encodings (UTF-8, GBK, Big5).
2. **Workbench.** Review the alignment. Unpaired lines, one-to-many splits, and shifted blocks are grouped so you can check, edit, or keep them. Switch the output among full, sound effects removed, and dialogue only. Switch alignment between automatic and strict overlap. Opening credits and starred lyrics are recognized as such. The original files on disk are left unchanged.
3. **Theater.** Check the layout at cinema aspect ratios, with built-in color grades and optional TMDB stills. Export styled ASS (separate type sizes, outline, and credit placement) or UTF-8 SRT. A merge can be restored from local history after a refresh.

Files stay on the machine. Alignment and export run in the browser. On the live site, an optional TMDB lookup sends a title and year through a server proxy. Subtitle text is not part of that lookup. The app does not translate.

Guide: [dualsubs.quest/guide](https://dualsubs.quest/guide).

线上版本是三幕：导入与双轨预检、工作台复核、影院预览与导出。支持 SRT / ASS / SSA、ZIP / RAR / 7z 和整季文件夹。默认在本机自动对齐，也可以改成严格守轴。导出 ASS 或 UTF-8 SRT。

## Branches

The two branches do not share git history. Do not merge or rebase one onto the other.

| Branch | What it is |
| --- | --- |
| [`cf-pages-hosted`](https://github.com/puffkun17/saikosubstudio/tree/cf-pages-hosted) | **Production.** [dualsubs.quest](https://dualsubs.quest) is built from this branch and hosted on Cloudflare. Product work belongs here. |
| `main` (this branch) | **Open-source self-host snapshot.** This is the GitHub default branch. It does not contain private API keys. It lags the live app, and it is not a current cut of v6. |

`cf-pages-hosted` 是生产分支，线上站点从这里构建，托管在 Cloudflare。`main` 是开源自部署快照，也是 GitHub 的默认分支：没有私有密钥，版本落后于线上。两条分支没有共同历史，不要互相合并。

To run the same source as the live site:

```bash
git clone -b cf-pages-hosted https://github.com/puffkun17/saikosubstudio.git
cd saikosubstudio
npm ci
npm run dev
```

That branch needs Node.js 24 or newer (`engines` in its `package.json`). `npm run dev` starts Vite. Put `TMDB_API_KEY` in your Cloudflare project or in a local `.dev.vars`. Do not commit the value.

GitHub's default branch stays `main`. Cloning without `-b` checks out this snapshot.

## Run this snapshot

These commands match **this** branch (`main`, app version 1.0.1). They start the snapshot, not the v6 live app.

```bash
git clone https://github.com/puffkun17/saikosubstudio.git
cd saikosubstudio
npm ci --legacy-peer-deps
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`--legacy-peer-deps` is required. This snapshot pins Next.js 15.5.2 because `@cloudflare/next-on-pages` only accepts that range, while `eslint-config-next` is 16.

Node.js 20 or newer is enough here. The production branch's Node.js 24 requirement does not apply to `main`.

### What this snapshot includes

- Load SRT / ASS files, a folder, or a ZIP of those files.
- Detect simplified Chinese, traditional Chinese, and English, mark commentary tracks from the file name, and align the two tracks in the browser.
- Edit timing and text, set ASS color, size, outline, and position, and preview on scene backdrops at 16:9, 2.39:1, 4:3, and 1.9:1.
- Export ASS or SRT. Past sessions stay in a library in the browser.

RAR / 7z import, the preflight report, the guide page, and the server-side TMDB proxy are part of the live app. They are not in this snapshot.

Optional movie stills: open the style sidebar and paste your own TMDB v3 key. The key stays in this browser's `localStorage`. Search requests go from the browser to `api.themoviedb.org`. Create a key at [themoviedb.org/settings/api](https://www.themoviedb.org/settings/api). This snapshot does not read `TMDB_API_KEY` from the environment. See `.env.example`.

本分支是 v1.0.1 快照：支持 SRT / ASS、文件夹和 ZIP，在浏览器里对齐并导出 ASS / SRT。剧照要使用你自己的 TMDB v3 key，保存在本机 localStorage，请求由浏览器直接发往 TMDB。本快照没有线上版的 RAR / 7z、预检和服务端代理。

## Self-host this snapshot on Cloudflare Pages

This snapshot deploys to Cloudflare Pages. A Vercel account is not used. `@cloudflare/next-on-pages` writes its bundle to `.vercel/output/static`, and Wrangler uploads that directory. `.vercel/` is gitignored build output.

```bash
npm ci --legacy-peer-deps
npm run pages:build
npm run preview
```

Deploy to your own Pages project:

```bash
npx wrangler login
npm run deploy:pages
```

`npm run deploy:pages` uploads to a Pages project named `saikosubstudio`. If that name is already taken, change `--project-name` in `package.json`.

This branch includes `.github/workflows/deploy.yml`. A push to `main` runs it. The workflow needs a repository secret named `CLOUDFLARE_API_TOKEN` with:

- User → User Details → Read
- Account → Cloudflare Pages → Edit, limited to the account that owns the project

`CLOUDFLARE_ACCOUNT_ID` is optional. Create tokens at [dash.cloudflare.com/profile/api-tokens](https://dash.cloudflare.com/profile/api-tokens).

That workflow publishes **this snapshot** to the Pages project `saikosubstudio`. [dualsubs.quest](https://dualsubs.quest) is served from `cf-pages-hosted`, not from this workflow.

## Stack

**Live app (`cf-pages-hosted`, v6.0.0)**

- TypeScript, React 19, Vite 8
- Cloudflare Workers (`@cloudflare/vite-plugin`, Wrangler 4)
- Zustand, Motion, Tailwind CSS 4
- Node.js 24 or newer

**This snapshot (`main`, v1.0.1)**

- TypeScript, React 19, Next.js 15.5.2 (App Router)
- Cloudflare Pages via `@cloudflare/next-on-pages`
- Zustand, Motion, Tailwind CSS 4

The live studio is a paper-ledger layout: a light paper surface, ink text, and a wine accent on the current action. The screenshots above are the current look.

## License

[MIT](LICENSE). Subtitles and media you import stay yours. This project does not host or distribute them. TMDB imagery follows [TMDB's terms](https://www.themoviedb.org/terms).
