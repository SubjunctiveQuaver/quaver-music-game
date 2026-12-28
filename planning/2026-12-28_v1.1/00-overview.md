# Quaver v1.1 – work plan (2026-12-28)

Quaver v1 is built: engine, test tones, YouTube adapter (unverified), setup/game/results screens, challenge codes. Remaining work is split into four blocks. Each block has its own brief in this folder, written so a fresh session can start from it.

| Block | Brief | Focus | Main files |
|---|---|---|---|
| A | `10-youtube.md` | Get YouTube import and playback working | `src/playback/youtube*.ts`, `src/import/youtube.ts`, `src/ui/YouTubePanel.tsx` |
| B | `20-answer-matching.md` | Remaining answer-matching edge cases | `src/engine/matching.ts`, `src/engine/round.ts` (+ tests) |
| C | `30-gameplay-ui.md` | Playtesting, layout and polish | `src/ui/*` except `YouTubePanel.tsx`, `src/ui/styles.css` |
| D | `40-project-setup.md` | Version control, linting, deployment | Project config files, `DEVELOPING.md` |

Other files in this folder:
- `01-decisions.md`: the rules already agreed. Read it first in every block so they aren't reopened by accident.
- `02-status-and-handover.md`: block status and dated handover notes. Read the latest entries before starting.

Project docs: `README.md` describes the game (keep it in step with rule changes); `DEVELOPING.md` covers running, testing and Git.

## Order and running blocks in parallel

The project is a Git repository (branch `main`), so changes can be reviewed and undone.

- Two sessions working **in this same folder** can still overwrite each other. To run blocks in parallel, give each its own isolated copy (a worktree session in Code) and merge it back when done.
- Otherwise run the blocks one at a time, or at most two at once with no shared files (A and B are the safest pair).
- Suggested order: A and B → C → D (linting and deployment; Git and GitHub are already done).
- Commit at the end of each block (or each meaningful step).

C touches `Game.tsx`, which B may also need for Enter feedback. If they run together, B should keep its changes inside `src/engine/` and leave UI wording to C.

## Starting a block

Open a new session in this project and use a prompt like:

> Read `planning/2026-12-28_v1.1/01-decisions.md`, `planning/2026-12-28_v1.1/02-status-and-handover.md` and `planning/2026-12-28_v1.1/10-youtube.md`, then plan and do that block. Don't change files owned by other blocks.

When a block is finished, update its row in `02-status-and-handover.md`, add a dated handover entry at the top of the Handover section, and commit.

## Environment notes

- Running, testing and Git: see `DEVELOPING.md`. In PowerShell use `npm.cmd` / `npx.cmd`.
- In Copilot's sandbox: youtube.com is unreachable from the shell, the Browser preview's automation tools have timed out, and Git settings can't be written. YouTube needs testing in a normal browser or a deployed site. Git workarounds are in `02-status-and-handover.md`.

## Planning folder convention

Each round of work gets a folder `planning/<YYYY-MM-DD>_v<version>/` (date started). The original pre-build handoff is `planning/2026-12-02_v1.0/00-overview.md`. Inside: `00-overview.md`, `01-decisions.md`, `02-status-and-handover.md`, then block briefs numbered `10-`, `20-`, …. Start a new folder for the next version, carrying `01-decisions.md` forward.
