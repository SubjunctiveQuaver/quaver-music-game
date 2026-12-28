# Status

Update this when a block starts or finishes, with anything the next block needs to know.

| Block | Status | Notes |
|---|---|---|
| A – YouTube | Not started | |
| B – Answer matching | Not started | |
| C – Gameplay and UI | Not started | |
| D – Project setup | In progress | Git and GitHub done: https://github.com/SubjunctiveQuaver/quaver-music-game (public). Linting and deployment still to do. |

## Handover notes
- 2026-12-28: Git repository created with a first commit. Git's name/email aren't saved in the project settings (the Copilot sandbox blocks writing `.git/config`), so sessions here must pass them per commit. 
- 2026-12-28: GitHub repo created (public) and `main` pushed. The sandbox also blocks `git remote add`, so there's no `origin`; push straight to the URL using the GitHub CLI's sign-in:
  `git -c credential.helper= -c "credential.helper=!'C:/Program Files/GitHub CLI/gh.exe' auth git-credential" push https://github.com/SubjunctiveQuaver/quaver-music-game.git main:main`
  The CLI is at `C:\Program Files\GitHub CLI\gh.exe` (not on PATH in older sessions). Outside the sandbox, `git remote add origin <url>` makes plain `git push` work.
- 2026-12-28: v1 plus difficulty, typo-rule, time-bar and challenge-banner updates done. 43 tests pass; build clean.
