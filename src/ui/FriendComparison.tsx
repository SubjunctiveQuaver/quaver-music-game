import { useState } from 'react';
import { compareResults, TIE_MARGIN_MS, type ComparisonEntry, type ComparisonRun } from '../engine/comparison';
import { formatDuration } from '../engine/timeBar';

const ENTRY_LABELS = {
  timeout: 'Time ran out',
  skipped: 'Skipped',
  incomplete: 'Playback incomplete',
  unplayed: 'Not played',
};

const OUTCOME_LABELS = {
  you: 'You win',
  friend: 'Friend wins',
  tie: 'Tie',
  neither: 'No title',
  'not compared': 'Not compared',
};

function describeEntry(entry: ComparisonEntry): string {
  return typeof entry === 'number' ? `${(entry / 1000).toFixed(3)}s` : ENTRY_LABELS[entry];
}

export function FriendComparison({ run }: { run: ComparisonRun }) {
  const [pasted, setPasted] = useState('');
  const [comparison, setComparison] = useState<ReturnType<typeof compareResults> | null>(null);
  const rounds = comparison?.ok ? comparison.rounds : null;
  const yours = rounds?.filter((r) => r.outcome === 'you').length ?? 0;
  const theirs = rounds?.filter((r) => r.outcome === 'friend').length ?? 0;
  const ties = rounds?.filter((r) => r.outcome === 'tie').length ?? 0;
  const award = yours > theirs ? 'You won' : theirs > yours ? 'Your friend won' : 'Draw';
  const score = `${Math.max(yours, theirs)}–${Math.min(yours, theirs)}`;
  const hasComparableSongs = rounds?.some((r) => r.outcome !== 'not compared');

  return (
    <section className="share">
      <h3>Compare with a friend</h3>
      <p className="hint" id="comparison-rules">
        Fastest correct title wins the song. Times within {TIE_MARGIN_MS / 1000}s tie.
        Artist guesses don’t count, and unplayed or playback-incomplete songs aren’t compared.
      </p>
      <form onSubmit={(e) => { e.preventDefault(); setComparison(compareResults(run, pasted)); }}>
        <label htmlFor="friend-results">Paste your friend’s copied results or VS code</label>
        <textarea
          id="friend-results"
          aria-describedby="comparison-rules"
          rows={3}
          value={pasted}
          onChange={(e) => { setPasted(e.target.value); setComparison(null); }}
        />
        <button type="submit" className="secondary" disabled={!pasted.trim()}>Compare results</button>
      </form>
      {comparison && !comparison.ok && <p className="error" role="alert">{comparison.error}</p>}
      {rounds && (
        <>
          <p role="status">
            <strong>{hasComparableSongs ? `${award} ${score} · ${ties} ${ties === 1 ? 'tie' : 'ties'}` : 'No comparable songs'}</strong>
          </p>
          {comparison?.ok && (
            <p className="hint">
              {comparison.sharedSolves.count > 0 ? (
                <>
                  <strong>Time on shared solves ({comparison.sharedSolves.count}):</strong>{' '}
                  You {formatDuration(comparison.sharedSolves.yoursMs)} · Friend {formatDuration(comparison.sharedSolves.theirsMs)}
                </>
              ) : 'No shared solves to compare times on.'}
            </p>
          )}
          <div className="table-wrap">
            <table aria-label="Head-to-head results">
              <thead><tr><th scope="col">Song #</th><th scope="col">You</th><th scope="col">Friend</th><th scope="col">Winner</th></tr></thead>
              <tbody>
                {rounds.map((r, index) => (
                  <tr key={index}>
                    <th scope="row">{index + 1}</th>
                    <td>{describeEntry(r.yours)}</td>
                    <td>{describeEntry(r.theirs)}</td>
                    <td>{OUTCOME_LABELS[r.outcome]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
