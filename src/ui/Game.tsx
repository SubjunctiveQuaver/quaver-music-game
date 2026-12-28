import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { clipStartSeconds } from '../engine/planning';
import { MAX_POINTS, titlePoints } from '../engine/scoring';
import { formatPoints, timeBar } from '../engine/timeBar';
import { TimeBar } from './TimeBar';
import type { GameSession } from '../engine/session';
import type { PlaybackAdapter } from '../playback/adapter';

interface Props {
  session: GameSession;
  adapter: PlaybackAdapter;
  onFinished(): void;
}

type ClipState = 'idle' | 'playing' | 'ended';

const REVEAL_KEY_DELAY_MS = 600;
const now = () => performance.now();
const seconds = (ms: number) => (ms / 1000).toFixed(1);

export function Game({ session, adapter, onFinished }: Props) {
  const [, rerender] = useReducer((x: number) => x + 1, 0);
  const [input, setInput] = useState('');
  const [clip, setClip] = useState<ClipState>('idle');
  const [feedback, setFeedback] = useState<string | null>(null);
  const segment = useRef<{ start: number; clip: number } | null>(null);
  const token = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const endRunDialog = useRef<HTMLDialogElement>(null);

  const round = session.current;
  const song = session.currentSong;

  useEffect(() => {
    const id = window.setInterval(() => {
      session.current.tick(now());
      rerender();
    }, 100);
    return () => window.clearInterval(id);
  }, [session]);

  useEffect(() => () => adapter.stop(), [adapter]);

  /** Load and play the current song's clip. Also used for Retry. */
  const begin = useCallback(async () => {
    const r = session.current;
    const s = session.currentSong;
    const planned = session.currentPlanned;
    const my = ++token.current;
    const live = () => my === token.current;
    r.start();
    segment.current = null;
    setClip('idle');
    rerender();
    try {
      const { durationSec } = await adapter.prepare(s, {
        onStarted: () => {
          if (!live()) return;
          r.audioStarted(now());
          setClip('playing');
          rerender();
        },
        onBuffering: () => {
          if (!live()) return;
          r.audioBuffering(now());
          rerender();
        },
        onEnded: () => {
          if (live()) setClip('ended');
        },
        onError: (message) => {
          if (!live()) return;
          r.fail(message, now());
          adapter.stop();
          setClip('idle');
          rerender();
        },
      });
      if (!live()) return;
      const clipSec = session.settings.clipSec;
      const start = clipStartSeconds(planned.offsetFraction, durationSec ?? s.durationSec, clipSec);
      segment.current = { start, clip: clipSec };
      adapter.playSegment(start, clipSec);
    } catch (e) {
      if (!live()) return;
      r.fail(e instanceof Error ? e.message : String(e), now());
      rerender();
    }
  }, [adapter, session]);

  useEffect(() => {
    if (round.phase === 'playing') inputRef.current?.focus();
  }, [round.phase]);

  const replay = () => {
    if (!segment.current) return;
    round.replay();
    adapter.playSegment(segment.current.start, segment.current.clip);
    setClip('playing');
  };

  const next = useCallback(() => {
    token.current++;
    adapter.stop();
    setInput('');
    setFeedback(null);
    if (session.isLast) {
      onFinished();
      return;
    }
    session.advance();
    void begin();
  }, [adapter, begin, onFinished, session]);

  // The Enter that solves a song must not also press Next, so keyboard Next waits briefly
  // after the reveal and the Next button only takes focus once that delay has passed.
  useEffect(() => {
    if (!round.isFinished) return;
    const revealedAt = now();
    const focusTimer = window.setTimeout(() => {
      if (!endRunDialog.current?.open) nextButton.current?.focus();
    }, REVEAL_KEY_DELAY_MS);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat || endRunDialog.current?.open || e.target instanceof HTMLButtonElement) return;
      if (now() - revealedAt >= REVEAL_KEY_DELAY_MS) next();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKey);
    };
  }, [round.isFinished, session.index, next]);

  const onType = (value: string) => {
    setInput(value);
    setFeedback(null);
    if (round.guess(value, now()) === 'artist') setInput('');
    rerender();
  };

  const onSubmit = () => {
    if (!input.trim()) return;
    const outcome = round.submit(input, now());
    if (outcome === 'artist') setInput('');
    setFeedback(outcome === 'close' ? 'Close, but not quite' : outcome === 'none' ? 'Not quite' : null);
    rerender();
  };

  const t = now();
  const elapsed = round.elapsedMs(t);
  const remaining = round.remainingMs(t);
  const windowMs = session.settings.windowSec * 1000;
  const potential = titlePoints(elapsed, session.settings.windowSec);
  const total = session.totalPoints;

  return (
    <div className="game card">
      <header className="game-head">
        <span>
          Song <strong>{session.index + 1}</strong> of {session.rounds.length}
        </span>
        <span>
          Score <strong>{formatPoints(total)}</strong>
        </span>
        <button type="button" className="link" onClick={() => endRunDialog.current?.showModal()}>
          End run
        </button>
      </header>
      <dialog
        ref={endRunDialog}
        className="card end-run-dialog"
        aria-labelledby="end-run-title"
        aria-describedby="end-run-description"
      >
        <h2 id="end-run-title">End the run?</h2>
        <p id="end-run-description">Unfinished songs score 0, but you keep any artist points.</p>
        <form method="dialog" className="row">
          <button type="submit" className="secondary">Keep playing</button>
          <button
            type="button"
            onClick={() => {
              token.current++;
              adapter.stop();
              session.endRun(now());
              onFinished();
            }}
          >
            End run and see scores
          </button>
        </form>
      </dialog>

      <div className="progress-strip" aria-label="Your songs so far">
        {session.rounds.map((r, i) => {
          const result = r.result();
          return (
            <TimeBar
              key={r.songId}
              bar={result ? timeBar(result, session.settings.windowSec) : null}
              pending={!result}
              label={`Song ${i + 1}: ${result ? `${formatPoints(result.points)} points` : 'not played yet'}`}
            />
          );
        })}
      </div>

      {session.possiblyDifferent && <p className="banner">Playlist differs from the challenge: possibly a different round.</p>}

      <div className="timer" aria-label="Time remaining">
        <div className="timer-fill" style={{ width: `${(remaining / windowMs) * 100}%` }} />
        <span className="timer-text">
          {round.phase === 'ready' ? `${session.settings.windowSec}s` : `${Math.ceil(remaining / 1000)}s`}
        </span>
      </div>

      {session.playlist.source === 'tone' && !round.isFinished && (
        <p className="test-answer" role="note">
          <span className="test-tag">Test mode</span> These are generated tones, so the answer is shown:{' '}
          <strong>{song.title}</strong> — {song.artist || 'no artist'}
        </p>
      )}

      {round.phase === 'ready' && (
        <div className="center">
          <p>
            {session.settings.clipSec}s clip · {session.settings.windowSec}s to guess. The clock starts when the music does.
          </p>
          {session.playlist.source === 'youtube' && <p className="hint">The YouTube player below can show the answer.</p>}
          <button type="button" className="primary big" autoFocus onClick={() => void begin()}>
            ▶ Start song {session.index + 1}
          </button>
        </div>
      )}

      {(round.phase === 'loading' || round.phase === 'playing') && (
        <div className="play-area">
          <p className="status" aria-live="polite">
            {round.phase === 'loading'
              ? 'Loading… the clock starts when the music does.'
              : round.buffering
                ? 'Buffering: clock paused.'
                : clip === 'ended'
                  ? 'Clip finished: keep thinking, or replay it.'
                  : 'Playing…'}
          </p>
          <p className="potential">
            Title now worth <strong>{formatPoints(round.phase === 'loading' ? MAX_POINTS : potential)}</strong>
          </p>
          {round.artistPoints !== null && (
            <p className="artist-ok" role="status">
              ✓ Artist: <strong>{song.artist}</strong> (+{formatPoints(round.artistPoints)} locked in)
            </p>
          )}
          <input
            ref={inputRef}
            className="guess"
            aria-label="Your guess"
            placeholder={round.artistPoints === null ? 'Type the title (or artist)…' : 'Now type the title…'}
            value={input}
            disabled={round.phase !== 'playing'}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => onType(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onSubmit();
              }
            }}
          />
          <p className={feedback === 'Close, but not quite' ? 'feedback close' : 'feedback'} aria-live="polite">
            {feedback ?? (
              <>
                Full answers match as you type.
                <br />
                Initials (3+ words): press Enter. Example: TWB for The Wonderful Blood.
                <br />
                Unsure of the spelling? Press Enter.
              </>
            )}
          </p>
          <div className="row">
            <button type="button" className="secondary" onClick={replay} disabled={!segment.current}>
              ↺ Replay clip
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => {
                if (session.playlist.source === 'local' && round.phase === 'loading') {
                  token.current++;
                  adapter.stop();
                }
                round.skip(now());
                rerender();
              }}
            >
              {session.playlist.source === 'local' ? 'Skip' : 'Skip / saw it'}
            </button>
          </div>
        </div>
      )}

      {round.phase === 'failed' && (
        <div className="warning" role="alert">
          <p>
            <strong>Playback problem:</strong> {round.error}
          </p>
          <p className="hint">The clock is paused. Retry, or mark this song incomplete (any artist credit is kept).</p>
          <div className="row">
            <button type="button" onClick={() => (round.retry(), void begin())}>
              Retry
            </button>
            <button type="button" className="secondary" onClick={() => (round.markIncomplete(now()), rerender())}>
              Mark incomplete
            </button>
          </div>
        </div>
      )}

      {round.isFinished && (
        <div className="reveal">
          <p className={`outcome ${round.phase}`}>{outcomeText(round.phase, round.titleAtMs)}</p>
          <h2 className="answer">{song.title}</h2>
          <p className="answer-artist">{song.artist}</p>
          <p className="points">+{formatPoints(round.points)} points</p>
          <TimeBar bar={timeBar(round.result(), session.settings.windowSec)} label="Time left when answered" />
          <div className="row center-row">
            <button type="button" className="secondary" onClick={replay} disabled={!segment.current}>
              ↺ Replay clip
            </button>
            <button type="button" className="primary" onClick={next} ref={nextButton}>
              {session.isLast ? 'See results' : `▶ Next song`}
            </button>
          </div>
          <p className="hint">Paused between songs. Press Next (or Enter) when you’re ready; the next clip starts straight away.</p>
        </div>
      )}
    </div>
  );
}

function outcomeText(phase: string, titleAtMs: number | null): string {
  switch (phase) {
    case 'solved':
      return `Got it in ${seconds(titleAtMs ?? 0)}s!`;
    case 'timeout':
      return 'Time’s up';
    case 'skipped':
      return 'Skipped';
    default:
      return 'Marked incomplete';
  }
}
