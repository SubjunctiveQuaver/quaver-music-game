# Block A – YouTube import and playback

## Goal
Importing the test playlist and playing a full round with YouTube clips works in a normal browser.

Test playlist: https://youtube.com/playlist?list=PLNwH7dk1uNLdz8Xitmd-lRfg3pqrxSFlX

## Current state
- Import fails with "Couldn't load the YouTube player". The message has since been split into "Couldn't reach www.youtube.com…" (script blocked or failed) and "…didn't start within 15 seconds…" (script loaded but the API never started).
- Likely cause: the Copilot Browser preview blocks youtube.com. **Not confirmed.**
- Nothing YouTube-related has been run for real. Playlist loading, title lookups (oEmbed), seeking, clip stopping, buffering events and error codes are all untested.

## Tasks
1. **Find out where it fails.** Run `npm.cmd run dev` and open the address in a normal browser (not the Copilot preview). Note which error appears, and check the browser console and network tab.
2. If it works there, the preview is the blocker: document that and test YouTube outside the preview, or on the deployed site (Block D).
3. Then check each step against the test playlist:
   - Video IDs load (`cuePlaylist` / `getPlaylist`), including playlists over 200 videos.
   - Title and artist suggestions arrive. If oEmbed is blocked by CORS, the song list must still allow manual entry.
   - Unavailable and embed-blocked videos are flagged and left out.
   - Clips start at the seeded position and stop on time, including 0.5s (Impossible) and 1s clips.
   - Buffering pauses the clock; errors show Retry / Mark incomplete.
   - Challenges: two browsers with the same playlist get the same songs and start points.
4. Fix what fails, keeping to the YouTube rules in `01-decisions.md`.
5. Add tests where behaviour can be checked without the network (mock the player API).

## Watch out for
- Sub-second clips may be inconsistent because of YouTube's seek and start delay. Measure it; if 0.5s is unreliable, report back rather than changing the Impossible preset.
- Never hide or cover the player to fix a problem.

## Done when
- A full Regular round plays on the test playlist in a normal browser, or the remaining blocker is identified and documented.
- `npm.cmd test` and `npm.cmd run build` pass.
