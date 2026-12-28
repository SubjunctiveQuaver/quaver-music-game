# Block C – Gameplay, layout and polish

## Goal
The game feels good to play and looks right, confirmed by actually playing it.

## Why this block matters
Most UI changes so far were checked only by build, tests and server-side rendering. Nobody has confirmed them in a browser except the user's quick tries.

## Tasks
1. **Playtest with test tones** on every difficulty, especially Impossible (0.5s) and Hardcore. Check:
   - Enter after a correct answer shows the reveal and doesn't skip it.
   - Time-left bars on the reveal, the header strip and the results; copied results paste correctly (emoji, line breaks).
   - End run, Replay this round, New round, Change setup.
   - Loading a challenge replaces settings, the banner explains it, and clearing restores them.
   - The developer buffering and failure simulations.
2. **Layout:** narrow screens (phone width), and the wide layout with the YouTube player beside the game. The player must stay at least 480×270 and never be covered.
3. **Accessibility:** keyboard-only play, focus after each reveal, screen-reader labels on the timer and bars, colour contrast (the bars also need non-colour meaning, e.g. a text label).
4. **Polish ideas to discuss with the user before building:**
   - A short countdown ("3, 2, 1") before each clip.
   - Sound or visual feedback for artist and title hits.
   - A results history in the browser.
5. Turn any bugs found into fixes with focused tests.

## Files
`src/ui/*` and `src/ui/styles.css`. Leave `YouTubePanel.tsx` to Block A and `src/engine/matching.ts` to Block B.

## Done when
- The checklist above has been played through and any bugs fixed.
- `npm.cmd test` and `npm.cmd run build` pass.
