# Developing Quaver

How to run, test and change Quaver. For the game itself, see [README.md](README.md).

## Requirements

- **Node.js** 20.19+ or 22.12+. The development PC has v26.15.1 (ARM64) in `C:\Program Files\nodejs`.
- **Git**, and optionally the **GitHub CLI** (`C:\Program Files\GitHub CLI\gh.exe`).

## Running it

Open PowerShell or Windows Terminal in the project folder:

```powershell
cd 'C:\Users\lawre\OneDrive\Documents\Copilot\Code\Projects\Quaver Music Guessing Game'
npm.cmd install        # first time, or after package.json changes
npm.cmd run dev        # start the app at http://127.0.0.1:5173 (updates as you edit)
```

Open the address it prints in your browser. Press `Ctrl+C` in the terminal to stop it.

**Use `npm.cmd`, not `npm`, in PowerShell.** PowerShell's script policy blocks the plain `npm` command ("AuthorizationManager check failed" or "running scripts is disabled"). `npm.cmd` / `npx.cmd` do the same thing without the script. In Command Prompt, plain `npm` is fine.

| Command | What it does |
|---|---|
| `npm.cmd run dev` | Development server with live reload |
| `npm.cmd test` | Run the automated tests once |
| `npm.cmd run build` | Type-check and build the finished site into `dist/` |
| `npm.cmd run preview` | Serve the built `dist/` folder to check it |

Always open Quaver over `http://` or `https://`. YouTube refuses to embed in a page opened directly as a file.

## Project layout

| Folder | Contents |
|---|---|
| `src/engine/` | Game rules, with no UI or audio: settings, seeded rounds, scoring, answer matching, the round clock, challenge codes, time bars. Most tests live here. |
| `src/playback/` | Audio: the test-tone player and the YouTube player. |
| `src/import/` | Song lists: YouTube playlist import, the demo playlist, `Title - Artist` parsing. |
| `src/ui/` | React screens: setup, game, results, settings, song editor. |
| `planning/` | Dated work plans and handover notes (see below). |

## Saving and sharing changes (Git)

The project is on GitHub: https://github.com/SubjunctiveQuaver/quaver-music-game (public, branch `main`).

From a normal terminal:

```powershell
git status                       # what's changed
git add -A
git commit -m "Describe the change"
git push                         # needs the one-time setup below
```

**One-time setup** (in a normal terminal, not a Copilot sandboxed session):

```powershell
git remote add origin https://github.com/SubjunctiveQuaver/quaver-music-game.git
git config user.name "Lawrence Chen"
git config user.email "lawrence.d.chen@outlook.com"
```

Commits on a public repo show their email. To keep yours private, use the noreply address from GitHub → Settings → Emails instead.

## Working with Copilot Code

- Work is planned in `planning/<date>_<version>/`. Start a new session from a block brief there; see `00-overview.md` in the latest folder.
- To run blocks in parallel, start each in its own **worktree session** (an isolated copy) and merge it back when done. Two sessions in the same folder can overwrite each other.
- In Copilot's sandbox, a few things are blocked: writing Git's settings (so no `git remote add` or `git config`), youtube.com from the shell, and the Browser preview's automation tools. Workarounds are in the latest status and handover file.
