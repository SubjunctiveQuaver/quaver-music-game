# Quaver

A browser song-guessing race. Hear a clip, type the title as fast as you can, and challenge friends to beat your score on the same round.

Quaver runs entirely in the browser: no accounts and no server. To run it or work on it, see [DEVELOPING.md](DEVELOPING.md).

## Where Quaver began

Quaver grew out of a game played by Melbourne High School students who raced to name songs from a playlist of music they knew in common. It’s still about testing how well you know the music you love, from familiar favourites to deep cuts.

## How it plays

- **Difficulty** (clip / guessing time, which run concurrently): Peaceful 60/60, Easy 30/60, Medium 15/30, Hard 5/30, Hardcore 2/15, Impossible 1/15, or Custom (clip 0.5s or 1–60s in whole seconds; guessing time 5–60s; clip ≤ guessing time).
- **Length:** Short 5, Regular 10, Long 20, or the entire playlist.
- **Clock** starts when the music actually starts. Buffering pauses it. Thinking time, replays and switching tabs don't pause it. You can only pause between songs.
- **Scoring:** up to 1,000 points per song, falling linearly to 0 over the guessing time.
  - Naming the artist locks in 25% of the title's current value.
  - A later title gives you whichever is higher: that locked artist credit or the title's value at that moment. Points never stack.
- **Answers** are accepted automatically as you type, but only when they are exactly right after normalizing:
  - Case, punctuation and accents are ignored.
  - `&`, `+` and "and" are the same, and "and" can be left out.
  - Spelling variants (saviour/savior), number words (seven/7), Mr/Mister and symbol letters (P!nk/pink) all match.
  - A leading "The" is optional.
  - Version extras in brackets or after a spaced hyphen are dropped, e.g. "(Live)", "- 2015 Remaster", "feat. …", ", Pt. 2".
- **Enter** checks an answer you're unsure of:
  - Swapped neighbouring letters, a missed or extra letter, or a neighbouring-key slip cost 1; any other wrong letter costs 2.
  - Up to 1 is forgiven for answers of 10+ letters, and 2 for 16+ (spaces ignored).
  - Each word also has a cap: 4 letters or fewer only forgive a swap, 5–7 letters allow 1, and 8+ allow 2.
  - Otherwise you're told "Close, but not quite" (a few typos, the right words in another order, or extra words) or "Not quite".
  - A wrong Enter costs only time.
- **Initials** require **Enter**. For a title or artist of 3+ words, include the first letter of every word, including articles: `TWB` = *The Wonderful Blood*.
- **Replay** the same clip as often as you like; it only costs time.
- **Skip / saw it** reveals the answer and keeps any artist credit.
- **End run** asks for confirmation before showing the results. Unfinished songs score 0, but artist credit is kept.
- **Time-left bars:** 6 squares show how much time was left when you got the title, coloured 🟩 (two-thirds or more left), 🟨 (one-third or more) or 🟥. Black means no title. They appear on each reveal, in a strip of songs so far during the game, and in the results.
- **Total guessing time** adds up the time on each song's guessing clock, including time spent before a skip or playback failure. Results show when each skip happened. Loading, buffering, time between songs, and unplayed songs don't count.
- **Copy results** shares a spoiler-free summary with colour bars, solve and skip times, and points per song. It also includes the challenge and H2H codes. **Copy VS code** copies just the comparison data, with times recorded to whole milliseconds.

## Song sources

- **YouTube playlist:** paste a playlist link.
  - Video IDs come from the official IFrame Player API.
  - Title and artist suggestions come from YouTube's public oEmbed endpoint. If that's blocked, type the details in the song list or fill them in bulk.
  - Review and correct the song list before playing.
  - The uncovered 200 × 200 player sits below the game, with extra space during rounds and an **Eyes up!** warning immediately above it. It can still show the answer if you look at it.
- **Local audio (recommended):** select audio files you have permission to use. Quaver prefers embedded title and artist tags, falling back to a filename like `Title - Artist.mp3` for missing tags. You can correct the answers in the song list. Quaver has no fixed local song-count limit, but large selections can take longer to scan and are subject to browser and device limits. A new selection replaces the previous one. There is no visible player during a round. Files and edits stay in the current tab and are not uploaded or saved after a reload.
- **Test tones:** turn on **Debug mode** at the bottom of setup to try generated melodies for fictional songs or your own `Title - Artist` list. You can simulate buffering or a failed load. Debug mode resets on reload.

## Challenges

Results include a code such as `Q2-7KD2M9QX-M03030RR-1a2b3c4d`: the format version, seed, settings and a playlist fingerprint. It holds no songs.

Loading a challenge replaces your difficulty, timings, length and clip start with the challenge's. Clearing it restores your own settings. Q2 codes created with the previous Hardcore and Impossible presets still play at their original timings. Codes with older format versions are rejected.

A friend loads the same playlist and enters the code, or opens the shared `#challenge=` link, to get the same songs and clip positions. If the playlist differs, Quaver warns them. They can still play, but the result is marked "possibly different round".

The challenge code does not include a YouTube playlist ID. For YouTube runs with a known playlist, **Copy challenge link with playlist** optionally includes it. Opening or pasting that link prefills the playlist; the recipient still needs to click **Import** before starting. Only use this option if you're comfortable sharing the playlist link, especially if it's unlisted.
For a local-audio challenge, both players need the same files with matching filenames and sizes, and should use the same answer edits.

Answers live in the browser, so challenges aren't cheat-proof.

After playing the same challenge, paste a friend's **Copy results** summary into **Compare with a friend** on the Results screen. The per-song comparison data is in the copied text, not the challenge link. The faster accepted title wins each song; titles within 0.1 seconds tie. Artist guesses don't count. If neither player gets the title, neither wins the song. Unplayed and playback-incomplete songs aren't compared. This is a friendly comparison of self-reported runs, not a verified leaderboard.

The comparison also shows each player's total guessing time on the titles both got right, including ties. Skips and other missed titles are excluded from these totals, not given a time penalty.

## Recent runs

Open **Recent runs** from setup or results to revisit a run, copy it, or compare it with a friend. Runs stay in this browser and don't sync across devices. Use **Export runs** to back them up, or **Import runs** to merge an archive without duplicates or replace the current list. The × button deletes an individual run. **Reset recent runs** asks for confirmation before deleting all saved runs and clearing their stats; it leaves your game settings unchanged. Archives include revealed song names; use the copied summary or VS code for spoiler-free sharing.

Quaver saves runs as a versioned JSON archive in browser storage. **Export runs** downloads a file named like `quaver-music-game-results-export_2026-12-28_11-16-07Z.json`. The timestamp is in UTC (`Z`) and sorts by date and time. If the browser or preview doesn't allow downloads, use **Copy backup JSON** and restore it through **Paste backup JSON**.

From any Results screen, **Play again** starts a fresh round with the same settings, and **Back to setup** lets you change them. If a saved run's playlist isn't loaded, **Play again** opens setup with the saved settings so you can choose a playlist or reselect local audio files. The archive saves the results, not the audio files.

## Your stats

Open **Stats** from setup or Recent runs. Music combines Local audio and YouTube; Test tones are separate. Filter by a current named difficulty, or use **All difficulties** to include Custom and older preset timings too.

The distributions show median and average guess time for correct titles, and median and average points per played song. The bars count songs: shorter guess times use narrower bands, and zero points has its own band. Points include artist credit and zero-point misses. Skips and timeouts count against your title solve rate; incomplete and unplayed songs don't count. The **Over time** charts show average points, median solve time, and solve rate both for each run and cumulatively across all matching songs played so far. Each chart's expandable table shows the latest 20 matching runs first, with a button to reveal older runs. This doesn't limit the charts or cumulative totals.

**Fastest artists** ranks artists by median title solve time after at least three distinct songs by that artist are solved. Explicit `feat.`, `ft.`, `featuring`, and semicolon-separated credits count toward each artist's stats. You can also guess any credited artist for the song's one-time artist credit. Use semicolons in the song editor to clarify separate credits; commas, `&`, and “and” are kept as part of the name.
