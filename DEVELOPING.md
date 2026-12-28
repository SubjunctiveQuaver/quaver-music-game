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

## Publishing under Forms and Formations

1. The **Build Quaver for Forms and Formations** workflow runs tests and uploads a `quaver-music-game` artifact containing the built `index.html` and `assets/`. The game repository does not deploy directly to Pages.
2. Include the artifact's contents under `apps/quaver-music-game/` in the blog's normal build output, without replacing any other blog files. Do not copy files directly to the blog's `gh-pages` branch: the next blog deployment replaces that branch's contents.
3. Check [the game site](https://subjunctivequaver.github.io/apps/quaver-music-game/): play a round with local audio and open a copied challenge link. Once the site works, link to it from the blog.

To check the blog build locally, run `npm.cmd run build -- --base=/apps/quaver-music-game/`, then `npm.cmd run preview -- --base=/apps/quaver-music-game/` and open the project path printed by Vite. Builds without `--base` still serve from the root.

## Project layout

| Folder | Contents |
|---|---|
| `src/engine/` | Game rules, with no UI or audio: settings, seeded rounds, scoring, answer matching, the round clock, challenge codes, time bars. Most tests live here. |
| `src/playback/` | Audio: the test-tone player and the YouTube player. |
| `src/import/` | Song lists: YouTube playlist import, the demo playlist, `Title - Artist` parsing. |
| `src/ui/` | React screens: setup, game, results, settings, song editor. |
| `planning/` | Dated work plans and handover notes (see below). |

## Pulling and sharing manual changes (Git)

The project is on [GitHub](https://github.com/SubjunctiveQuaver/quaver-music-game). Pull updates into your local `main`, then publish your changes on a separate branch and open a pull request into `main`.

### Update before editing

From the project folder, check where you are and whether you have local edits:

```powershell
git status --short --branch
git remote -v
```

These commands assume `origin` points to the Quaver repository. If you already have edits or local commits on `main`, create a new branch from where you are with `git switch -c docs/manual-git-workflow` first. That keeps your work on the branch you're about to publish. Otherwise, start from a clean working tree:

```powershell
git switch main
git pull --ff-only origin main
git switch -c docs/manual-git-workflow  # choose a branch name for your change
```

`--ff-only` stops rather than merging diverged histories. If `main` is checked out elsewhere, update it there, or run `git fetch origin` followed by `git switch -c docs/manual-git-workflow origin/main` in a clean worktree. Copilot Code sessions already have a branch; use that branch rather than switching to `main`.

### Identify, stage and commit your edits

For example, if you edited only this guide:

```powershell
git status --short --branch         # current branch and changed or untracked files
git diff                            # unstaged changes to tracked files
git add -- DEVELOPING.md            # stage only the file you intend to publish
git diff --staged                   # review exactly what the commit will contain
git commit -m "Document the manual Git workflow"
git log -1 --oneline                # verify that the commit exists locally
```

`git diff` does not show new untracked files. Review those before staging, and keep credentials and local-only files out of commits.

### Push your branch and open a pull request

Check that the current branch is **not** `main`, then publish it:

```powershell
git branch --show-current
git push -u origin HEAD  # first push; sets the upstream for future git push commands
```

If the Copilot sandbox doesn't permit saving the upstream, use `git push origin HEAD` to publish without setting it. If a push reports that it updated the remote branch but couldn't write the local config, the commit can already be on GitHub; check before pushing again.

On GitHub, open a pull request with **base: `main`** and **compare: your branch**. After it merges, pull `main` again to see the merged changes locally.

**If your commit isn't visible:** `git commit` is local only, and `git push origin main` pushes the local `main` branch, not the branch you're currently editing. Use `git log -1 --oneline` to find the commit and `git ls-remote --heads origin docs/manual-git-workflow` (with your actual branch name) to see the commit GitHub has for that branch. Check that the same branch is selected on GitHub.

**One-time setup:** A clone normally already has `origin`. Only add a remote if `git remote -v` shows it is missing. If Git needs an author identity, set `user.name` and `user.email` for your checkout. Commit emails in this public repository are visible; use your GitHub noreply address from **Settings > Emails** if you prefer.

## Working with Copilot Code

- Work is planned in `planning/<date>_<version>/`. Start a new session from a block brief there; see `00-overview.md` in the latest folder.
- To run blocks in parallel, start each in its own **worktree session** (an isolated copy) and merge it back when done. Two sessions in the same folder can overwrite each other.
- In Copilot's sandbox, a few things are blocked: writing Git's settings (so no `git remote add` or `git config`), youtube.com from the shell, and the Browser preview's automation tools. Workarounds are in the latest status and handover file.
