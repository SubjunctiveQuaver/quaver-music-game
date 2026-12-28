# Status

Update this when a block starts or finishes, with anything the next block needs to know.

| Block | Status | Notes |
|---|---|---|
| A – YouTube | Not started | |
| B – Answer matching | Not started | |
| C – Gameplay and UI | Not started | |
| D – Project setup | In progress | Git done (local repo, branch `main`). GitHub repo `quaver-music-game`, linting and deployment still to do. |

## Handover notes
- 2026-12-28: Git repository created with a first commit. Git's name/email aren't saved in the project settings (the Copilot sandbox blocks writing `.git/config`), so sessions here must pass them per commit. No GitHub remote yet; the GitHub CLI (`gh`) isn't installed.
- 2026-12-28: v1 plus difficulty, typo-rule, time-bar and challenge-banner updates done. 43 tests pass; build clean.
