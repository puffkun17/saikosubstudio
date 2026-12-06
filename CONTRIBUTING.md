# Contributing

SaikoSubStudio on `main` is the open-source snapshot. The hosted site at https://dualsubs.quest is a separate deployment. Do not open pull requests against `cf-pages-hosted` from this snapshot, and do not merge the two branches. They do not share history.

## Local setup

Node.js 24 or newer.

```bash
npm ci
npm run dev
```

Open http://localhost:5173 (Vite prints the exact URL).

Optional movie metadata: copy `.env.example` to `.dev.vars` and set `TMDB_API_KEY`. Without it, import, alignment, and export still work.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

`npm test` runs the merge regression and the unit tests. GitHub Actions on `main` runs lint, typecheck, and build only.

## Pull requests

Describe what changed and how you tried it. Do not commit `.dev.vars`, API keys, or account IDs. Subtitle files you use for testing stay on your machine.

## Reports

Use GitHub Issues. Do not paste subtitle text, keys, or private paths into an issue.
