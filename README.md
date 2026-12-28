# Quaver

A browser song-guessing race. Hear a clip, type the title as fast as you can.

## Run it (Windows Terminal)

Requires Node.js 20.19+ (or 22.12+).

```sh
cd 'C:\Users\lawre\OneDrive\Documents\Copilot\Code\Projects\Quaver Music Guessing Game'
npm install       # first time only
npm run dev       # http://127.0.0.1:5173
npm test          # engine tests
npm run build     # type-check + production build
npm run preview   # serve the build
```

Serve over http(s). YouTube refuses embeds on pages opened directly as files.

## How it plays

- **Difficulty** (clip / guessing time, which run concurrently): Peaceful 60/60, Easy 30/60, Medium 15/30, Hard 5/30, Hardcore 1/15, Impossible 0.5/15, or Custom (clip 0.5s or 1–60s in whole seconds; guessing time 5–60s; clip ≤ guessing time).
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
- **Initials** work for names of 3+ words and must include every word: `TWB` = *The Wonderful Blood*.
- **Replay** the same clip as often as you like; it only costs time.
- **Skip / saw it** reveals the answer and keeps any artist credit.
- **End run** jumps to the results. Unfinished songs score 0, but artist credit is kept.
- **Time-left bars:** 6 squares show how much time was left when you got the title, coloured 🟩 (two-thirds or more left), 🟨 (one-third or more) or 🟥. Black means no title. They appear on each reveal, in a strip of songs so far during the game, and in the results.
- **Copy results** copies a spoiler-free summary: a bar and points per song, no song names, plus the challenge code.

## Song sources

- **Test tones:** generated melodies for fictional songs, or your own `Title - Artist` list. Developer options can simulate buffering or a failed load.
- **YouTube playlist:** paste a playlist link.
  - Video IDs come from the official IFrame Player API.
  - Title and artist suggestions come from YouTube's public oEmbed endpoint. If that's blocked, type the details in the song list or fill them in bulk.
  - Review and correct the song list before playing.
  - The player stays visible and uncovered, as YouTube's terms require, so it can show the answer. Quaver relies on the honour system.

## Challenges

Results include a code such as `Q2-7KD2M9QX-M03030RR-1a2b3c4d`: the format version, seed, settings and a playlist fingerprint. It holds no songs.

Loading a challenge replaces your difficulty, timings, length and clip start with the challenge's. Clearing it restores your own settings. Codes from older versions of Quaver are rejected.

A friend loads the same playlist and enters the code, or opens the shared `#challenge=` link, to get the same songs and clip positions. If the playlist differs, Quaver warns them. They can still play, but the result is marked "possibly different round".

Answers live in the browser, so challenges aren't cheat-proof.
