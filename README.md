# SaikoSubStudio

An MIT-licensed open-source tool for aligning, merging, and styling bilingual subtitles in the browser, with a cinema-style preview. Clone this repository, run it locally, or self-host it.

开源的浏览器双语字幕工具：对齐、合并、样式和影院预览。克隆后即可在本机运行，也可以自己部署。MIT 许可。

**Live demo / 线上演示：** [https://dualsubs.quest](https://dualsubs.quest)

That site is a live demo of this project. The source is this repository. The default branch, `main`, is the open-source self-host line (v1.0.1).

![SaikoSubStudio live demo: cinema preview with bilingual subtitles, and buttons to import a file or a folder](docs/screenshots/home.png)

![SaikoSubStudio live demo guide: ingest, workbench, and theater](docs/screenshots/guide.png)

Both pictures are the live demo at [dualsubs.quest](https://dualsubs.quest). The first is the light homepage. The second is the guide in dark mode. The demo's guide is at [dualsubs.quest/guide](https://dualsubs.quest/guide).

## Features

You bring the subtitle files. Alignment, styling, preview, and export run in the browser, on your machine.

1. **Load.** Open SRT or ASS / SSA files, a folder, or a ZIP of those files. The page detects simplified Chinese, traditional Chinese, and English, and it can mark commentary tracks from the file name.
2. **Align and edit.** Review the alignment of the two tracks. Edit timing and text. Set ASS color, size, outline, and position.
3. **Preview and export.** Check the layout on scene backdrops at 16:9, 2.39:1, 4:3, and 1.9:1. Export ASS or SRT. Past sessions stay in a library in this browser.

Optional TMDB stills and metadata use a key you create yourself. Open the style sidebar and paste a TMDB v3 key. The key stays in this browser's `localStorage`, and search requests go from the browser to `api.themoviedb.org`. Create a free key at [themoviedb.org/settings/api](https://www.themoviedb.org/settings/api). On this branch the key is entered in the app. See `.env.example`.

本分支在浏览器里处理字幕：支持 SRT / ASS、文件夹和 ZIP，对齐后可改样式并导出 ASS 或 SRT。剧照是可选项，使用你自己的 TMDB v3 key，保存在本机 localStorage，由浏览器直接请求 TMDB。

## Run it

These commands match **this** branch (`main`, v1.0.1).

```bash
git clone https://github.com/puffkun17/saikosubstudio.git
cd saikosubstudio
npm ci --legacy-peer-deps
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`--legacy-peer-deps` is required. This branch pins Next.js 15.5.2 because `@cloudflare/next-on-pages` only accepts that range, while `eslint-config-next` is 16.

Node.js 20 or newer is enough on `main`.

## Self-host on Cloudflare Pages

This branch deploys to Cloudflare Pages. `@cloudflare/next-on-pages` writes its bundle to `.vercel/output/static`, which is the artifact directory Wrangler expects, and Wrangler uploads that directory. The `.vercel/` name is build output. It is gitignored. Hosting stays on Cloudflare Pages.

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
- Account → Cloudflare Pages → Edit, scoped to the account that owns the project

`CLOUDFLARE_ACCOUNT_ID` is optional. Create tokens at [dash.cloudflare.com/profile/api-tokens](https://dash.cloudflare.com/profile/api-tokens).

That workflow publishes **this branch** to the Pages project `saikosubstudio`. The live demo at [dualsubs.quest](https://dualsubs.quest) is built from `cf-pages-hosted`.

## Branches

GitHub's default branch stays `main`, the open-source self-host line. Current work on the hosted demo lives on [`cf-pages-hosted`](https://github.com/puffkun17/saikosubstudio/tree/cf-pages-hosted). The two branches do not share git history. Do not merge or rebase one onto the other.

| Branch | What it is |
| --- | --- |
| `main` (this branch) | **Open-source self-host line.** v1.0.1. Next.js 15.5.2 on Cloudflare Pages via `@cloudflare/next-on-pages`. A plain clone runs this. |
| [`cf-pages-hosted`](https://github.com/puffkun17/saikosubstudio/tree/cf-pages-hosted) | **Current hosted line.** v6.0.0. Vite on Cloudflare Workers. [dualsubs.quest](https://dualsubs.quest) is built from here. Product work belongs on this branch. |

`main` 是开源自部署线，也是默认分支。`cf-pages-hosted` 是当前的托管线，线上演示从这里构建。两条分支没有共同历史，不要互相合并。

To run the same source as the live demo:

```bash
git clone -b cf-pages-hosted https://github.com/puffkun17/saikosubstudio.git
cd saikosubstudio
npm ci
npm run dev
```

That branch needs Node.js 24 or newer (`engines` in its `package.json`). `npm run dev` starts Vite. TMDB on that line is also your own key: set `TMDB_API_KEY` in your Cloudflare project, or in a local `.dev.vars`, so the host-side lookup can run. Do not commit the value. The Node.js 24 requirement applies to `cf-pages-hosted`. `main` stays on Node.js 20 or newer.

## Stack

**This branch (`main`, v1.0.1)**

- TypeScript, React 19, Next.js 15.5.2 (App Router)
- Cloudflare Pages via `@cloudflare/next-on-pages`
- Zustand, Motion, Tailwind CSS 4

**Hosted line (`cf-pages-hosted`, v6.0.0)**

- TypeScript, React 19, Vite 8
- Cloudflare Workers (`@cloudflare/vite-plugin`, Wrangler 4)
- Zustand, Motion, Tailwind CSS 4
- Node.js 24 or newer

The live demo uses a paper-ledger layout: a light paper surface, ink text, and a wine accent on the current action. The screenshots above are that demo.

## License

[MIT](LICENSE). Subtitles and media you import stay yours. This project does not host or distribute them. TMDB imagery follows [TMDB's terms](https://www.themoviedb.org/terms).
