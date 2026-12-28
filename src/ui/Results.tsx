import { useState } from 'react';
import { decodeChallenge } from '../engine/challenge';
import { comparisonLine } from '../engine/comparison';
import type { SongResult } from '../engine/round';
import { runComparison, runStats, type SavedRun } from '../engine/runArchive';
import { MAX_POINTS } from '../engine/scoring';
import { formatDuration, formatPoints, formatSharedSongResult, timeBar } from '../engine/timeBar';
import { challengeLink } from './challengeLink';
import { FriendComparison } from './FriendComparison';
import { describeSettings } from './Setup';
import { TimeBar } from './TimeBar';

interface Props {
  run: SavedRun;
  onReplay?: () => void;
  onPlayAgain(): void;
  onSetup(): void;
  onHistory(): void;
}

const secs = (ms: number | null) => `${((ms ?? 0) / 1000).toFixed(1)}s`;

function describe(r: SongResult | null): string {
  if (!r) return 'Not played';
  switch (r.ending) {
    case 'solved':
      return r.artistAtMs !== null ? `Title at ${secs(r.titleAtMs)} (artist at ${secs(r.artistAtMs)})` : `Title at ${secs(r.titleAtMs)}`;
    case 'timeout':
      return r.artistAtMs !== null ? `Artist only (${secs(r.artistAtMs)}), time ran out` : 'Time ran out';
    case 'skipped':
      return r.artistAtMs !== null
        ? `Artist at ${secs(r.artistAtMs)}, skipped at ${secs(r.elapsedMs)}`
        : `Skipped at ${secs(r.elapsedMs)}`;
    default:
      return 'Incomplete (playback problem)';
  }
}

export function Results({ run, onReplay, onPlayAgain, onSetup, onHistory }: Props) {
  const [copied, setCopied] = useState<string | null>(null);
  const { code, rows } = run;
  const decoded = decodeChallenge(code);
  if (!decoded.ok) return <div className="card"><p role="alert">{decoded.error}</p><button onClick={onHistory}>Recent runs</button></div>;
  const { settings } = decoded.challenge;
  const comparison = runComparison(run, settings.windowSec);
  const vsCode = comparisonLine(comparison);

  const max = rows.length * MAX_POINTS;
  const stats = runStats(run);
  const timeSummary = `Total guessing time: ${formatDuration(stats.elapsedMs)} · ${stats.solved} of ${rows.length} titles solved`;

  const summary = [
    `Quaver: ${formatPoints(stats.points)} / ${formatPoints(max)} points`,
    describeSettings(settings),
    timeSummary,
    ...(run.endedEarly ? [`Ended early after ${stats.played} of ${rows.length} songs`] : []),
    ...(run.possiblyDifferent ? ['Possibly different round (playlist differed)'] : []),
    ...rows.map(({ result }, i) => `${i + 1}. ${formatSharedSongResult(result, settings.windowSec)}`),
    `Challenge: ${code}`,
    vsCode,
  ].join('\n');

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(`${what} copied`);
    } catch {
      setCopied('Copy was blocked here. Select the text and copy it manually.');
    }
  };

  return (
    <div className="results card">
      <h2>
        {formatPoints(stats.points)} <small>/ {formatPoints(max)} points</small>
      </h2>
      <p className="hint">{describeSettings(settings)}</p>
      <p>{timeSummary}</p>
      <div className="row">
        <button type="button" className="primary" onClick={onPlayAgain}>Play again</button>
        {onReplay && <button type="button" className="secondary" onClick={onReplay}>Replay this round</button>}
        <button type="button" className="secondary" onClick={onSetup}>Back to setup</button>
        <button type="button" className="secondary" onClick={onHistory}>Recent runs</button>
      </div>
      {run.endedEarly && (
        <p className="banner">
          Ended early after {stats.played} of {rows.length} songs.
        </p>
      )}
      {run.possiblyDifferent && <p className="banner">Possibly different round: your playlist didn’t match the challenge.</p>}
      {stats.incomplete && <p className="banner">Incomplete run: at least one song couldn’t be played.</p>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Song</th>
              <th>Result</th>
              <th>Time left</th>
              <th className="num">Points</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ title, artist, result }, i) => (
                <tr key={i} className={result ? '' : 'excluded'}>
                  <td>{i + 1}</td>
                  <td>
                    {result ? (
                      <>
                        <strong>{title}</strong>
                        <br />
                        <small>{artist}</small>
                      </>
                    ) : (
                      <small>Hidden (not played)</small>
                    )}
                  </td>
                  <td>{describe(result)}</td>
                  <td>
                    <TimeBar bar={timeBar(result, settings.windowSec)} pending={!result} label="Time left when answered" />
                  </td>
                  <td className="num">{formatPoints(result?.points ?? 0)}</td>
                </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="share">
        <h3>Share</h3>
        <p className="hint">
          Copy results shares the colour bars, solve and skip times, and points without song names. It includes the millisecond-precision VS code.
          Friends can paste the whole message or just the VS code to compare. To play, they need{' '}
          {run.source === 'local' ? 'the same audio files' : run.source === 'youtube' ? 'the same playlist link' : 'the same playlist'}.
        </p>
        <pre className="share-text" aria-label="Results to copy">
          {summary}
        </pre>
        <div className="row">
          <button type="button" className="primary" onClick={() => void copy(summary, 'Results')}>
            Copy results
          </button>
          <button type="button" className="secondary" onClick={() => void copy(vsCode, 'VS code')}>
            Copy VS code
          </button>
          <button type="button" className="secondary" onClick={() => void copy(code, 'Code')}>
            Copy challenge code
          </button>
          <button type="button" className="secondary" onClick={() => void copy(challengeLink(window.location.href, code), 'Link')}>
            Copy challenge link
          </button>
          {run.youtubeListId && (
            <button
              type="button"
              className="secondary"
              onClick={() => void copy(challengeLink(window.location.href, code, run.youtubeListId), 'Link with playlist')}
            >
              Copy challenge link with playlist
            </button>
          )}
        </div>
        {run.youtubeListId && <p className="hint">Including the playlist shares its link, even if it is unlisted.</p>}
        {copied && <p className="status">{copied}</p>}
      </section>

      <FriendComparison run={comparison} />
    </div>
  );
}
