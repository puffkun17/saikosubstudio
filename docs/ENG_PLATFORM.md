# Engineering platform

This snapshot is TypeScript and React 19, built with Vite 8 and served by a Cloudflare Worker (`@cloudflare/vite-plugin`, Wrangler 4). Node.js 24 or newer.

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server, including the Worker |
| `npm run build` | Client bundle, service worker, Worker output |
| `npm run preview` | Build, then `wrangler dev` on that output |
| `npm run deploy` | Build, then `wrangler deploy` to the Worker named in `wrangler.jsonc` |
| `npm test` | Merge regression and unit tests |

`workers/app/entry.ts` serves `/api/tmdb/*` when `TMDB_API_KEY` is set, and answers 410 for `/api/feedback`. No custom domain is configured. Pushes to `main` do not deploy.
