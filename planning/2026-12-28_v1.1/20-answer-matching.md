# Block B – Answer matching edge cases

## Goal
Real playlists don't trip up answer matching, without making typing easier to game.

## Known issues
1. **Multiple artists:** "Drake, Rihanna" doesn't accept `drake`. Splitting on commas would also wrongly accept `earth` for "Earth, Wind & Fire" or `tyler` for "Tyler, the Creator". Options: split only on clear separators ("feat.", "x", "&" between two known names?), a per-song "accept any listed artist" toggle in the song list, or leave it to aliases.
2. **Alternate titles in brackets:** "P.Y.T. (Pretty Young Thing)" doesn't accept `pretty young thing`. Accepting bracket text generally would accept `live` for "(Live)". Option: accept bracket text only when it isn't a version word (Live, Remix, Remaster, Acoustic, Edit, Version, Demo, Mono, Stereo, feat. …).
3. **Title starts with the artist's name:** with artist "Queen" and title "Queen of Hearts", typing "Queen" earns the artist and clears the box mid-title. Option: when the typed text is also the start of the title, award the artist but don't clear the box.
4. **Repeated Enter guessing:** wrong Enters cost only time. Decide whether that's acceptable after playtesting (Block C).

## Approach
- Ask the user before choosing between options in each issue.
- Build a table of realistic tricky names (title, artist, typed, expected) as a test, like the ~45-case run done before, and extend it.
- Keep matching in `src/engine/`. If the UI wording needs to change (issue 3), coordinate with Block C.

## Done when
- Each issue is decided and either fixed or documented as "use aliases".
- New cases are covered by tests; `npm.cmd test` and `npm.cmd run build` pass.
- `README.md` and `src/ui/HowToPlay.tsx` match any rule changes.
