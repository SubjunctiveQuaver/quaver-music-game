# Quaver v1.1 – work plan (2026-12-28)

Quaver v1 is built: engine, test tones, YouTube adapter (unverified), setup/game/results screens, challenge codes. Remaining work is split into four blocks. Each block has its own brief in this folder, written so a fresh session can start from it.

| Block | Brief | Focus | Main files |
|---|---|---|---|
| A | `10-youtube.md` | Get YouTube import and playback working | `src/playback/youtube*.ts`, `src/import/youtube.ts`, `src/ui/YouTubePanel.tsx` |
| B | `20-answer-matching.md` | Remaining answer-matching edge cases | `src/engine/matching.ts`, `src/engine/round.ts` (+ tests) |
| C | `30-gameplay-ui.md` | Playtesting, layout and polish | `src/ui/*` except `YouTubePanel.tsx`, `src/ui/styles.css` |
| D | `40-project-setup.md` | Version control, linting, deployment | Project config files, `README.md` |

Read `01-decisions.md` first in every block: it lists the rules already agreed, so they aren't reopened by accident.

## Order and running blocks in parallel

The project is a Git repository (branch `main`), so changes can be reviewed and undone.

- Two sessions working **in this same folder** can still overwrite each other. To run blocks in parallel, give each its own isolated copy (a worktree session in Code) and merge it back when done.
- Otherwise run the blocks one at a time, or at most two at once with no shared files (A and B are the safest pair).
- Suggested order: A and B → C → D (GitHub, linting, deployment).
- Commit at the end of each block (or each meaningful step).

C touches `Game.tsx`, which B may also need for Enter feedback. If they run together, B should keep its changes inside `src/engine/` and leave UI wording to C.

## Starting a block

Open a new session in this project and use a prompt like:

> Read `planning/2026-12-28_v1.1/01-decisions.md` and `planning/2026-12-28_v1.1/10-youtube.md`, then plan and do that block. Don't change files owned by other blocks.

When a block is finished, tick it in `status.md` and note anything the next block needs to know.

## Environment notes

- Node v26.15.1 is installed (ARM64). In PowerShell use `npm.cmd` / `npx.cmd`; plain `npm` was blocked by PowerShell's script policy.
- Commands: `npm.cmd run dev`, `npm.cmd test`, `npm.cmd run build`.
- In Copilot's sandbox, youtube.com is unreachable from the shell, and the Browser preview's automation tools have timed out. YouTube needs testing in a normal browser or a deployed site.
