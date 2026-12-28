# Agreed decisions (don't change without asking)

The player-facing rules are in `README.md` → "How it plays". This file records the decisions behind them.

## Product
- Browser-only. No backend, no accounts, no live multiplayer.
- Solo runs plus asynchronous challenges: share a code, and each player supplies the same playlist.
- Sources: generated test tones (development and tests) and a YouTube playlist.

## YouTube (non-negotiable)
- Official IFrame Player API only. No audio extraction, scraping or unofficial endpoints.
- The player is always visible, at least 200×200 px (planned 480×270), and never hidden, collapsed, covered or obscured.
- No autoplay on page load; playback starts from the player's button press.
- Keep the default Referer; don't suppress it.
- The honour system covers seeing the answer: "Skip / saw it" reveals the answer and keeps artist points.

## Timing
- Presets (clip / guessing seconds): Peaceful 60/60, Easy 30/60, Medium 15/30, Hard 5/30, Hardcore 1/15, Impossible 0.5/15.
- Custom: clip 0.5s or 1–60s in whole seconds; guessing time 5–60s; clip ≤ guessing time.
- Clip and guessing time run together. The clock starts when audio actually starts. Genuine buffering pauses it; thinking, replays and backgrounding don't.
- Manual pause only between songs. Replays are unlimited, use the identical segment, and have no penalty beyond time.
- Lengths: Short 5, Regular 10, Long 20, Entire playlist.

## Scoring
- 1,000 points per song, falling linearly to 0 over the guessing time.
- Artist locks in 25% of the title's current value. A later title gives max(locked artist, title value then). Never stacks.
- Points shown with comma separators.

## Answers
- Exact (normalized) answers are accepted as you type; typos are never accepted while typing.
- Enter checks typos: neighbour swap, missed/extra letter, or neighbouring-key slip cost 1; any other wrong letter costs 2. Allowance 1 from 10 letters, 2 from 16. Per-word caps: ≤4 letters swap only, 5–7 letters 1, 8+ 2. No first-letter rule.
- Enter otherwise says "Close, but not quite" or "Not quite". Wrong Enters cost only time.
- Enter checks initials for titles or artists of 3+ words, including every word (TWB = The Wonderful Blood). Ambiguous initials are allowed.
- Version extras in brackets or after a spaced hyphen are optional.

## Challenges and sharing
- Code `Q2-<seed>-<settings>-<fingerprint>`: format version, seed, settings, playlist fingerprint. No songs.
- `CHALLENGE_FORMAT_VERSION` (code layout) is separate from `PLAN_ALGORITHM_VERSION` (seeded rounds). Bump the right one if either changes.
- A playlist mismatch warns but lets the player continue; results are marked "possibly different round".
- Loading a challenge replaces your settings; clearing it restores them.
- Copied results are spoiler-free: time-left bars (🟩 ≥⅔ time left, 🟨 ≥⅓, 🟥 less, ⬛ no title) and points, no song names.

## Ending
- "End run" jumps to the results; unplayed songs score 0 and stay hidden.
- Test-tone games show the answer in a clearly labelled "Test mode" box; YouTube games never do.
