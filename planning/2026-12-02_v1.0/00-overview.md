# Quaver v1.0 – planning handoff (2026-12-02)

**Status: superseded.** This is the original pre-build handoff, kept as a record. Quaver v1 was built from it; current decisions are in `../2026-12-28_v1.1/01-decisions.md`, and the latest status is in `../2026-12-28_v1.1/02-status-and-handover.md`. See "What happened next" at the end for how each open question was settled.

## Purpose

Plan a browser-based song-guessing race named Quaver. This handoff captured the discussion up to the user's answers on version-one scope, configurable clips, thinking time, repeats and YouTube Music. The later repeat-penalty and app-architecture questions were deliberately left out.

At the time, no implementation had started, the workspace was empty, and no framework, backend, database or deployment approach had been chosen.

## Original concept

- Enter a Spotify or YouTube playlist link.
- Shuffle its songs and play audio without revealing the answer.
- Type the song title as quickly as possible.
- Accept sufficiently fuzzy answers; artist-only answers earn half points.
- Share a seed/code so another person can play the same round using the same playlist.
- Offer playback from the song's beginning or a seeded random point.

## Decisions and discussion

1. The user initially preferred YouTube-first playback, with Spotify playlist songs matched to YouTube videos if feasible.
2. The user asked whether scraping could extract audio and conceal song identity.
3. Research found that YouTube's supported integration doesn't permit separating audio or hiding standard player metadata. A hidden embedded player isn't a supported way to get blind playback.
4. Offered local/licensed audio, a visible YouTube player, or an engine-first plan, the user chose to plan the game engine first and leave the playback source open.
5. The user chose speed-based scoring:
   - The title gets full eligible points.
   - The artist alone gets half points.
   - Scores don't stack.
   - After an artist answer, the player can keep trying for the title.
6. Version one: solo runs plus asynchronous replayable challenges, with no live multiplayer or accounts. Proposed defaults were 10 songs and 30 seconds per song, with Start and Seeded Random modes.
7. Timing was refined:
   - Clip length and total guessing time are adjusted independently.
   - A five-second clip could sit within a 30- or 60-second guessing window.
   - Players may keep thinking after playback ends.
   - Players may replay the clip while elapsed time keeps reducing points.
8. The user asked whether YouTube Music offers another playback approach, recalling an older Quaver music bot built with a friend.

## Playback findings

YouTube Music tooling such as `ytmusicapi` can retrieve playlist and song metadata through unofficial web requests. It isn't supported or endorsed by Google, and it doesn't provide a supported blind-audio playback solution. The old bot might have used a separate extractor; that wasn't verified because its source code wasn't supplied.

Don't promise Spotify/YouTube import or concealed playback until permissions, authentication, provider rules and a viable audio source are established. Metadata import and audio playback are separate concerns. Provider credentials and extraction workarounds aren't part of an approved implementation.

Sources:
- https://developers.google.com/youtube/terms/developer-policies-guide
- https://ytmusicapi.readthedocs.io/en/stable/

## Proposed implementation steps

1. Specify the round rules: independent clip length and guessing deadline, thinking time, repeat behaviour, clock rules, scoring curve, artist-to-title upgrade, and fuzzy-matching thresholds.
2. Define provider-independent song, settings, round and result data, keeping title/artist aliases and audio identity/duration where available.
3. Define deterministic seeded song order and random offsets, including short songs. A seed plus a changeable playlist link can't by itself guarantee the same round.
4. Build and test the game engine independently of playback: lifecycle, deadline, guesses, partial credit, repeats, skips and results.
5. Build setup, game and results screens once the app technology is chosen. Keep answers hidden in normal play, noting that browser-only challenges aren't cheat-proof.
6. Add portable challenge replay once the sharing method is decided (files, encoded codes or hosted short codes). Recipients need access to the same audio; sharing metadata doesn't share audio.
7. Integrate a permitted playback source only once it's shown to be feasible, with clear loading and failure handling rather than silently substituting songs.
8. Verify deterministic replay, fuzzy-match false positives, scoring, timing, repeat offsets, playback failures and provider rules with focused tests and the in-app preview.

## Open questions (at the time)

- Playback source and a permitted playlist-import path, including YouTube Music.
- App framework, backend, hosting and how challenges are shared.
- Clip-length defaults and allowed ranges.
- Whether round length is customisable.
- Whether replays use the identical segment.
- Whether replays carry a separate penalty.
- Whether the clock continues during replays, buffering or backgrounding.
- The exact speed-score formula and artist-credit timing.
- Fuzzy-matching thresholds, short-title safeguards and ambiguous answers.

## Environment constraints

- Work within the Copilot Code sandbox; don't bypass its restrictions.
- Keep the in-app Browser canvas preview.
- HTTP servers must send `Allow-Connection-Allowlist-From: *` on every response.
- Don't rely on service workers or HTTPS development-server previews.
- Don't add a CSP meta tag to a new standalone static preview page.
- Provider playback in the preview is unverified; test and report limitations rather than promising it works.

## What happened next

How the open questions above were settled (full details in `../2026-12-28_v1.1/01-decisions.md`):

| Open question | Outcome |
|---|---|
| Playback source | Generated test tones for development, plus a **visible** YouTube player (official IFrame API) on the honour system, with a "Skip / saw it" button. Truly blind playback is still unsolved. |
| Framework, backend, sharing | Vite + React + TypeScript + Vitest; browser-only with no backend; challenges shared as a compact code (seed, settings, playlist fingerprint). A playlist mismatch warns but still lets the player continue. |
| Clip lengths | Presets from Peaceful 60s/60s to Impossible 0.5s/15s, plus Custom (clip 0.5s or 1–60s; guessing time 5–60s). |
| Round length | Short 5, Regular 10, Long 20, Entire playlist. |
| Replays | Unlimited, identical segment, no penalty beyond elapsed time. |
| Clock | Starts when audio starts; buffering pauses it; thinking, replays and backgrounding don't. Manual pause only between songs. |
| Scoring | 1,000 points falling linearly to 0. Artist changed from half to **25%**, locked in when earned; a later title gives the higher of the two. |
| Fuzzy matching | Exact (normalized) answers accepted while typing; typos only on Enter, with a typing-error distance and per-word caps; initials for 3+ word names. |
