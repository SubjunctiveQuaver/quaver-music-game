import { ARTIST_SHARE, MAX_POINTS } from '../engine/scoring';

export function HowToPlay() {
  return (
    <details className="how-to-play">
      <summary>How to play</summary>
      <ul>
        <li>Press Start: the clip plays and the clock starts when the music does. Replay the clip as often as you like; the clock keeps running.</li>
        <li>
          Type the <strong>title</strong>. It’s worth up to {MAX_POINTS} points, falling steadily to 0 at the end of the guessing
          time.
        </li>
        <li>
          Know the <strong>artist</strong>? Type it to lock in {ARTIST_SHARE * 100}% of the title’s current value, then keep going for
          the title. You keep whichever is higher; points don’t stack.
        </li>
        <li>
          Full answers are accepted as you type. Capitals, punctuation, accents, “&amp;/and”, a leading “The”, and extras like
          “(Live)” or “- Remastered” don’t matter.
        </li>
        <li>
          For a title or artist with 3+ words, type the first letter of every word (including articles like “The”) and press{' '}
          <strong>Enter</strong>: TWB = The Wonderful Blood.
        </li>
        <li>
          Unsure of the spelling? Press <strong>Enter</strong>. Typos are forgiven up to 1 for answers of 10+ letters and 2 for
          16+. Swapped letters, a missed or extra letter, or a neighbouring key count as 1; any other wrong letter counts as 2.
          Short words (4 letters or fewer) only forgive swapped letters. Otherwise you’ll see “Close, but not quite” or “Not
          quite”.
        </li>
        <li>
          <strong>Skip / saw it</strong> reveals the answer and keeps any artist points. <strong>End run</strong> jumps to your
          scores.
        </li>
        <li>You can only pause between songs.</li>
        <li>
          The coloured bars show time left when you got the title: 🟩 two-thirds or more, 🟨 one-third or more, 🟥 less. Black
          means no title.
        </li>
      </ul>
    </details>
  );
}
