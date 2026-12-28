# Block D – Version control, tooling and deployment

## Goal
Changes are tracked and reversible, code style is checked automatically, and Quaver has a public web address friends can use.

## 1. Version control (do this first)
- Put the project under Git (with the user's go-ahead), with a first commit of the current state. `.gitignore` already excludes `node_modules` and `dist`.
- Optionally push to a private GitHub repository. This lets Copilot Code run each block in its own isolated copy (worktree) so parallel sessions don't overwrite each other.
- Note: the project is inside OneDrive. Syncing `node_modules` is slow; consider excluding it or moving the project out of OneDrive.

## 2. Tooling
- Add ESLint (TypeScript + React hooks rules) and Prettier, with `npm.cmd run lint`.
- Optionally a GitHub Actions workflow that runs `npm ci`, tests and build on every push.

## 3. Deployment
- Quaver is static (`npm.cmd run build` → `dist/`), so any static host works: GitHub Pages, Netlify, Cloudflare Pages.
- Set Vite's `base` if hosting under a sub-path (GitHub Pages project sites).
- A real https address also gives YouTube a proper Referer, which helps Block A.
- Challenge links use `#challenge=…`, so no server routing is needed.

## Done when
- The project is in Git and the user knows how to start block sessions in isolated copies.
- `lint`, `test` and `build` pass.
- The site is deployed and the user has its address (if they choose to deploy).
