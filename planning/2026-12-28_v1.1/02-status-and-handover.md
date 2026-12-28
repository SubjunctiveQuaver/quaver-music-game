# Status and handover – v1.1

Update this when a block starts or finishes. Add a dated handover entry (newest first) with anything the next session needs to know.

## Block status

| Block | Brief | Status | Notes |
|---|---|---|---|
| A – YouTube | `10-youtube.md` | Not started | |
| B – Answer matching | `20-answer-matching.md` | Not started | |
| C – Gameplay and UI | `30-gameplay-ui.md` | Not started | |
| D – Project setup | `40-project-setup.md` | In progress | Git and GitHub done. Linting and deployment to do. |

## Handover

### 2026-12-28 – Docs reorganised
- `README.md` now describes the game only. Running, testing, project layout and Git instructions moved to `DEVELOPING.md`.
- This file was renamed from `status.md` to fit the numbered planning files.
- The original handoff, `planning/Quaver - Copilot handoff 2026-12-02.md`, moved to `planning/2026-12-02_v1.0/00-overview.md` in the same format, marked superseded, with a table of how its open questions were settled.

### 2026-12-28 – Git and GitHub
- Repository: https://github.com/SubjunctiveQuaver/quaver-music-game (public, branch `main`).
- **Copilot sandbox limits:** writing `.git/config` is blocked, so there's no `origin` remote and no saved name/email in sandboxed sessions.
  - Commit with the author set per command:
    `$env:GIT_AUTHOR_NAME='Lawrence Chen'; $env:GIT_AUTHOR_EMAIL='lawrence.d.chen@outlook.com'; $env:GIT_COMMITTER_NAME=$env:GIT_AUTHOR_NAME; $env:GIT_COMMITTER_EMAIL=$env:GIT_AUTHOR_EMAIL`
  - Push straight to the URL using the GitHub CLI's sign-in:
    `git -c credential.helper= -c "credential.helper=!'C:/Program Files/GitHub CLI/gh.exe' auth git-credential" push https://github.com/SubjunctiveQuaver/quaver-music-game.git main:main`
  - The CLI is at `C:\Program Files\GitHub CLI\gh.exe` and may not be on PATH.
- Outside the sandbox, the one-time setup in `DEVELOPING.md` makes plain `git push` work.

### 2026-12-28 – v1.1 features
- Done before this plan: v1 plus Hardcore/Impossible presets, the Enter typo rule, time-left bars, comma-separated points, and the challenge settings banner (code format `Q2`).
- 43 tests pass; build clean.
- Node v26.15.1 (ARM64) is installed. In PowerShell use `npm.cmd` / `npx.cmd`.
