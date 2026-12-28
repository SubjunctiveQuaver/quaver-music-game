# Quaver - planning handoff

## Purpose

Plan a browser-based song-guessing race named Quaver. This handoff captures the discussion through the user's response about version-one scope, configurable clips, thinking time, repeats, and YouTube Music. Later repeat-penalty and app-architecture questions are deliberately excluded.

No implementation has started. The workspace inspection returned no existing files. No framework, backend, database, or deployment approach has been chosen.

## Original concept

* Enter a Spotify or YouTube playlist link.
* Shuffle its songs and play audio without revealing the answer.
* Type the song title as quickly as possible.
* Accept sufficiently fuzzy answers; artist-only answers earn half points.
* Share a seed/code so another person can play the same round using the same playlist.
* Offer playback from the song's beginning or a seeded random point.

## Decisions and discussion

1. The user initially preferred YouTube-first playback, with Spotify playlist songs matched to YouTube videos if feasible.
2. The user asked whether scraping could extract audio and conceal song identity.
3. Research identified that YouTube's supported integration does not permit separating audio or hiding standard player metadata. A hidden embedded player is not a supported solution to blind playback.
4. When offered local/licensed audio, a visible YouTube player, or an engine-first plan, the user selected: plan the game engine first and leave the playback source unresolved.
5. The user selected speed-based scoring:

   * Title gets full eligible points.
   * Artist alone gets half points.
   * Scores do not stack.
   * An artist answer leaves the player free to keep trying for the title.
6. The user accepted solo runs plus asynchronous replayable challenges for version one, without live multiplayer or accounts. Proposed defaults were 10 songs and 30 seconds per song, with Start and Seeded Random modes.
7. Timing was refined:

   * Clip length and total guessing time should be independently adjustable.
   * A five-second clip could sit within a 30-second or 60-second guessing window.
   * Players may continue thinking after playback ends.
   * Players may replay the clip while elapsed time continues reducing points.
8. The user asked whether YouTube Music offers another playback approach, recalling an older Quaver music bot built with a friend.

## Playback findings and open issue

YouTube Music tooling such as `ytmusicapi` can retrieve playlist and song metadata using unofficial web requests. It is not supported or endorsed by Google and does not establish a supported blind-audio playback solution. The old bot might have used a separate extractor, but that has not been verified because its source code has not been supplied.

Do not promise Spotify/YouTube ingestion or concealed playback until permissions, authentication, provider constraints, and a viable audio source are established. Metadata import and audio playback are separate concerns. Provider credentials and extraction workarounds are not part of an approved implementation.

### Sources

* https://developers.google.com/youtube/terms/developer-policies-guide
* https://ytmusicapi.readthedocs.io/en/stable/

## Proposed implementation steps

1. Specify round rules:

   * Independent clip duration and guess deadline.
   * Thinking time.
   * Repeat behaviour.
   * Clock semantics.
   * Scoring curve.
   * Artist-to-title upgrade behaviour.
   * Fuzzy-matching thresholds.
2. Define provider-independent song, settings, round, and result data. Preserve title/artist aliases and audio identity/duration where available.
3. Define deterministic seeded song ordering and random offsets, including short-song handling. Freeze playlist contents and resolved recordings in a versioned challenge snapshot. A seed plus a mutable playlist link alone cannot guarantee the same round.
4. Implement and test the game engine independently from playback: lifecycle, deadline, guesses, partial credit, repeats, skips, and results.
5. Build setup, gameplay, and results screens after choosing the app technology. Keep answers concealed in normal gameplay, while noting that client-side challenges are not cheat-proof.
6. Add portable challenge replay after deciding whether sharing uses files, encoded payloads, or hosted short codes. Recipients need access to the same audio; sharing metadata does not distribute audio.
7. Integrate a permitted playback source only after feasibility is established. Use explicit loading/failure handling rather than silently substituting different songs.
8. Verify deterministic replay, fuzzy-match false positives, scoring, timing, repeat offsets, playback failures, and provider constraints with focused tests and in-app preview.

## Unresolved decisions

* Playback source and permitted playlist-import path, including YouTube Music feasibility.
* App framework, backend, hosting, and challenge transport.
* Clip-duration defaults and allowed ranges.
* Round-length customisation.
* Whether repeats replay the identical segment.
* Whether repeats carry a separate penalty.
* Whether the clock continues during repeats, buffering, or backgrounding.
* Exact speed-score formula and artist-credit timing.
* Fuzzy-matching thresholds, short-title safeguards, and ambiguous-answer handling.

## Environment constraints

* Work within the Copilot Code sandbox; do not bypass restrictions.
* Keep the requested in-app Browser canvas preview.
* HTTP servers must include `Allow-Connection-Allowlist-From: \*` on every response.
* Do not rely on service workers or HTTPS development-server previews.
* Do not add a CSP meta tag to a new standalone static preview artifact.
* Provider playback in the preview is unverified. Test and report limitations rather than promising compatibility.

