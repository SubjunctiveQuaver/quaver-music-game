import type { SongMatcher } from './matching';
import { artistPoints, solvedPoints } from './scoring';

/**
 * ready      waiting for the player to start the song
 * loading    start pressed; the clock waits for audio to actually begin
 * playing    clock running (audio playing, buffering, or thinking time)
 * failed     playback error; clock frozen until Retry or Mark incomplete
 * the rest   finished
 */
export type SongPhase = 'ready' | 'loading' | 'playing' | 'failed' | 'solved' | 'timeout' | 'skipped' | 'incomplete';
export type SongEnding = 'solved' | 'timeout' | 'skipped' | 'incomplete';
export type GuessOutcome = 'title' | 'artist' | 'none' | 'ignored';
export type SubmitOutcome = GuessOutcome | 'close';

export interface SongResult {
  songId: string;
  ending: SongEnding;
  elapsedMs: number;
  points: number;
  artistPoints: number | null;
  artistAtMs: number | null;
  titleAtMs: number | null;
  replays: number;
}

export class SongRound {
  phase: SongPhase = 'ready';
  buffering = false;
  artistPoints: number | null = null;
  artistAtMs: number | null = null;
  titleAtMs: number | null = null;
  points = 0;
  replays = 0;
  error: string | null = null;

  private accumulatedMs = 0;
  private runningSince: number | null = null;
  private readonly windowMs: number;

  constructor(
    readonly songId: string,
    readonly windowSec: number,
    private readonly matcher: SongMatcher,
  ) {
    this.windowMs = windowSec * 1000;
  }

  get isFinished(): boolean {
    return this.phase === 'solved' || this.phase === 'timeout' || this.phase === 'skipped' || this.phase === 'incomplete';
  }

  get isActive(): boolean {
    return this.phase === 'loading' || this.phase === 'playing';
  }

  elapsedMs(now: number): number {
    const running = this.runningSince === null ? 0 : now - this.runningSince;
    return Math.min(this.windowMs, this.accumulatedMs + running);
  }

  remainingMs(now: number): number {
    return this.windowMs - this.elapsedMs(now);
  }

  start(): void {
    if (this.phase === 'ready') this.phase = 'loading';
  }

  /** Audio began (or resumed after buffering). The first call starts the clock. */
  audioStarted(now: number): void {
    if (this.phase === 'loading') {
      this.phase = 'playing';
      this.runningSince = now;
      this.buffering = false;
    } else if (this.phase === 'playing' && this.buffering) {
      this.runningSince = now;
      this.buffering = false;
    }
  }

  /** Genuine buffering pauses the clock until audio resumes. */
  audioBuffering(now: number): void {
    if (this.phase !== 'playing' || this.buffering) return;
    this.pauseClock(now);
    this.buffering = true;
  }

  tick(now: number): void {
    if (this.phase === 'playing' && this.elapsedMs(now) >= this.windowMs) this.finish('timeout', now);
  }

  /** Checked on every keystroke: only exact (normalized) answers are accepted. */
  guess(input: string, now: number): GuessOutcome {
    this.tick(now);
    if (this.phase !== 'playing') return 'ignored';
    if (this.matcher.title.matches(input)) return this.solve(now);
    if (this.artistPoints === null && this.matcher.artist.matches(input)) return this.lockArtist(now);
    return 'none';
  }

  /** Enter: also forgives a typo in long answers, and reports near-misses as 'close'. */
  submit(input: string, now: number): SubmitOutcome {
    const auto = this.guess(input, now);
    if (auto !== 'none') return auto;
    const title = this.matcher.title.check(input);
    if (title === 'accept') return this.solve(now);
    const artist = this.artistPoints === null ? this.matcher.artist.check(input) : 'miss';
    if (artist === 'accept') return this.lockArtist(now);
    return title === 'close' || artist === 'close' ? 'close' : 'none';
  }

  /** Replays are unlimited and only cost the time that passes. */
  replay(): void {
    if (this.isActive) this.replays++;
  }

  /** "Skip / saw it": reveal and keep any artist credit already earned. */
  skip(now: number): void {
    if (this.isActive || this.phase === 'failed') this.finish('skipped', now);
  }

  fail(message: string, now: number): void {
    if (!this.isActive) return;
    this.pauseClock(now);
    this.buffering = false;
    this.phase = 'failed';
    this.error = message;
  }

  /** Retrying waits for audio again; the clock resumes from where it stopped. */
  retry(): void {
    if (this.phase !== 'failed') return;
    this.error = null;
    this.phase = this.accumulatedMs > 0 ? 'playing' : 'loading';
    if (this.phase === 'playing') this.buffering = true;
  }

  markIncomplete(now: number): void {
    if (this.phase === 'failed') this.finish('incomplete', now);
  }

  result(): SongResult | null {
    if (!this.isFinished) return null;
    return {
      songId: this.songId,
      ending: this.phase as SongEnding,
      elapsedMs: this.accumulatedMs,
      points: this.points,
      artistPoints: this.artistPoints,
      artistAtMs: this.artistAtMs,
      titleAtMs: this.titleAtMs,
      replays: this.replays,
    };
  }

  private solve(now: number): 'title' {
    const elapsed = this.elapsedMs(now);
    this.titleAtMs = elapsed;
    this.points = solvedPoints(this.artistPoints, elapsed, this.windowSec);
    this.finish('solved', now);
    return 'title';
  }

  private lockArtist(now: number): 'artist' {
    const elapsed = this.elapsedMs(now);
    this.artistAtMs = elapsed;
    this.artistPoints = artistPoints(elapsed, this.windowSec);
    return 'artist';
  }

  private pauseClock(now: number): void {
    if (this.runningSince === null) return;
    this.accumulatedMs = this.elapsedMs(now);
    this.runningSince = null;
  }

  private finish(ending: SongEnding, now: number): void {
    this.pauseClock(now);
    this.buffering = false;
    this.phase = ending;
    if (ending !== 'solved') this.points = this.artistPoints ?? 0;
  }
}
