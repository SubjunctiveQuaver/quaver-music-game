import { encodeChallenge, playlistFingerprint } from './challenge';
import { createSongMatcher } from './matching';
import { planRound, type PlannedSong, type RoundPlan } from './planning';
import { SongRound, type SongResult } from './round';
import type { GameSettings } from './settings';
import { playableSongs, type Playlist, type Song } from './types';

export interface SessionOptions {
  /** Set when a challenge was started despite a playlist fingerprint mismatch. */
  possiblyDifferent?: boolean;
}

/** One run through a planned list of songs. Pure state; playback is driven from outside. */
export class GameSession {
  readonly plan: RoundPlan;
  readonly rounds: SongRound[];
  readonly fingerprint: string;
  readonly possiblyDifferent: boolean;
  index = 0;
  /** The player ended the run before the last song. */
  endedEarly = false;
  private readonly songsById: Map<string, Song>;

  constructor(
    readonly playlist: Playlist,
    readonly settings: GameSettings,
    readonly seed: string,
    options: SessionOptions = {},
  ) {
    const songs = playableSongs(playlist);
    this.songsById = new Map(songs.map((s) => [s.id, s]));
    this.plan = planRound(songs, settings, seed);
    this.fingerprint = playlistFingerprint(playlist, songs);
    this.possiblyDifferent = options.possiblyDifferent ?? false;
    this.rounds = this.plan.songs.map(
      (p) => new SongRound(p.songId, settings.windowSec, createSongMatcher(this.songsById.get(p.songId)!)),
    );
  }

  get current(): SongRound {
    return this.rounds[this.index];
  }

  get currentSong(): Song {
    return this.songsById.get(this.current.songId)!;
  }

  get currentPlanned(): PlannedSong {
    return this.plan.songs[this.index];
  }

  get isLast(): boolean {
    return this.index === this.rounds.length - 1;
  }

  get isComplete(): boolean {
    return this.rounds.length > 0 && this.rounds.every((r) => r.isFinished);
  }

  song(id: string): Song | undefined {
    return this.songsById.get(id);
  }

  /** Move to the next song once the current one has finished. */
  advance(): boolean {
    if (!this.current.isFinished || this.isLast) return false;
    this.index++;
    return true;
  }

  /** Give up: a song in progress counts as skipped (keeping artist credit); later songs score 0. */
  endRun(now: number): void {
    if (!this.current.isFinished && this.current.phase !== 'ready') this.current.skip(now);
    this.endedEarly = !this.isComplete;
  }

  results(): SongResult[] {
    return this.rounds.map((r) => r.result()).filter((r): r is SongResult => r !== null);
  }

  get totalPoints(): number {
    return this.results().reduce((sum, r) => sum + r.points, 0);
  }

  get totalGuessingMs(): number {
    return this.results().reduce((sum, r) => sum + r.elapsedMs, 0);
  }

  get hasIncomplete(): boolean {
    return this.results().some((r) => r.ending === 'incomplete');
  }

  challengeCode(): string {
    return encodeChallenge({ seed: this.seed, settings: this.settings, fingerprint: this.fingerprint });
  }
}
