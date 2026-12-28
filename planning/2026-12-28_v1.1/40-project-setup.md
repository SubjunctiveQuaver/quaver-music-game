# Block D – Version control, tooling and deployment

## Goal
Changes are tracked and reversible, code style is checked automatically, and Quaver has a public web address friends can use.

## 1. Version control – done 2026-12-28
- Git repository on branch `main`, pushed to https://github.com/SubjunctiveQuaver/quaver-music-game (public).
- Sandbox workarounds for committing and pushing are in `02-status-and-handover.md`; normal setup is in `DEVELOPING.md`.
- Still open: the project is inside OneDrive, and syncing `node_modules` is slow. Consider excluding it or moving the project out of OneDrive.

## 2. Tooling
- Add ESLint (TypeScript + React hooks rules) and Prettier, with `npm.cmd run lint`.
- Optionally a GitHub Actions workflow that runs `npm ci`, tests and build on every push.

## 3. Deployment
- Quaver is static (`npm.cmd run build` → `dist/`), so any static host works: GitHub Pages, Netlify, Cloudflare Pages.
- Set Vite's `base` if hosting under a sub-path (GitHub Pages project sites).
- A real https address also gives YouTube a proper Referer, which helps Block A.
- Challenge links use `#challenge=…`, so no server routing is needed.

## Done when
- `lint`, `test` and `build` pass, and `DEVELOPING.md` lists the new commands.
- The site is deployed and the user has its address (if they choose to deploy).
