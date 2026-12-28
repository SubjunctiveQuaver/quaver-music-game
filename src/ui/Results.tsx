import { useState } from 'react';
import type { SongResult } from '../engine/round';
import { MAX_POINTS } from '../engine/scoring';
import type { GameSession } from '../engine/session';
import { formatPoints, timeBar, timeBarEmoji } from '../engine/timeBar';
import { describeSettings } from './Setup';
import { TimeBar } from './TimeBar';

interface Props {
  session: GameSession;
  onReplay(): void;
  onNewRound(): void;
  onSetup(): void;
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
      return r.artistAtMs !== null ? `Artist (${secs(r.artistAtMs)}), then skipped` : 'Skipped';
    default:
      return 'Incomplete (playback problem)';
  }
}

/** One line per song, without song names, so it can be shared before friends play. */
function shareLine(r: SongResult | null, windowSec: number): string {
  const bar = timeBarEmoji(timeBar(r, windowSec));
  if (!r) return `${bar} not played`;
  if (r.ending === 'solved') return `${bar} ${secs(r.titleAtMs)} · ${formatPoints(r.points)}`;
  if (r.artistPoints !== null) return `${bar} 🎤 artist · ${formatPoints(r.points)}`;
  return `${bar} ${r.ending === 'incomplete' ? 'incomplete' : r.ending === 'skipped' ? 'skipped' : 'time up'} · 0`;
}

export function Results({ session, onReplay, onNewRound, onSetup }: Props) {
  const code = session.challengeCode();
  const link = `${window.location.origin}${window.location.pathname}#challenge=${code}`;
  const [copied, setCopied] = useState<string | null>(null);

  const rows = session.rounds.map((round) => ({ round, result: round.result() }));
  const max = session.rounds.length * MAX_POINTS;
  const played = rows.filter((r) => r.result).length;

  const summary = [
    `Quaver: ${formatPoints(session.totalPoints)} / ${formatPoints(max)} points`,
    describeSettings(session.settings),
    ...(session.endedEarly ? [`Ended early after ${played} of ${rows.length} songs`] : []),
    ...(session.possiblyDifferent ? ['Possibly different round (playlist differed)'] : []),
    ...rows.map((r, i) => `${i + 1}. ${shareLine(r.result, session.settings.windowSec)}`),
    `Challenge: ${code}`,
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
        {formatPoints(session.totalPoints)} <small>/ {formatPoints(max)} points</small>
      </h2>
      <p className="hint">{describeSettings(session.settings)}</p>
      {session.endedEarly && (
        <p className="banner">
          Ended early after {played} of {rows.length} songs.
        </p>
      )}
      {session.possiblyDifferent && <p className="banner">Possibly different round: your playlist didn’t match the challenge.</p>}
      {session.hasIncomplete && <p className="banner">Incomplete run: at least one song couldn’t be played.</p>}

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
            {rows.map(({ round, result }, i) => {
              const song = session.song(round.songId);
              return (
                <tr key={round.songId} className={result ? '' : 'excluded'}>
                  <td>{i + 1}</td>
                  <td>
                    {result ? (
                      <>
                        <strong>{song?.title}</strong>
                        <br />
                        <small>{song?.artist}</small>
                      </>
                    ) : (
                      <small>Hidden (not played)</small>
                    )}
                  </td>
                  <td>{describe(result)}</td>
                  <td>
                    <TimeBar bar={timeBar(result, session.settings.windowSec)} pending={!result} label="Time left when answered" />
                  </td>
                  <td className="num">{formatPoints(result?.points ?? 0)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <section className="share">
        <h3>Share</h3>
        <p className="hint">
          The copied results leave out song names, so they won’t spoil the round. Friends need the same playlist
          {session.playlist.source === 'youtube' ? ' link' : ''} to play your challenge: the code holds the seed and settings, not
          the songs.
        </p>
        <pre className="share-text" aria-label="Results to copy">
          {summary}
        </pre>
        <div className="row">
          <button type="button" className="primary" onClick={() => void copy(summary, 'Results')}>
            Copy results
          </button>
          <button type="button" className="secondary" onClick={() => void copy(code, 'Code')}>
            Copy challenge code
          </button>
          <button type="button" className="secondary" onClick={() => void copy(link, 'Link')}>
            Copy challenge link
          </button>
        </div>
        {copied && <p className="status">{copied}</p>}
      </section>

      <div className="row">
        <button type="button" className="primary" onClick={onNewRound}>
          New round
        </button>
        <button type="button" className="secondary" onClick={onReplay}>
          Replay this round
        </button>
        <button type="button" className="secondary" onClick={onSetup}>
          Change setup
        </button>
      </div>
    </div>
  );
}
