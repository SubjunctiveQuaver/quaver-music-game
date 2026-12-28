import { createRng } from './rng';
import { LENGTHS, songCountFor, type GameSettings } from './settings';
import type { Song } from './types';

export const PLAN_ALGORITHM_VERSION = 1;

export interface PlannedSong {
  songId: string;
  /** Position of the clip within the song, as a fraction in [0, 1). */
  offsetFraction: number;
}

export interface RoundPlan {
  seed: string;
  songs: PlannedSong[];
  /** True when the playlist had fewer songs than the chosen length. */
  shortPlaylist: boolean;
}

/** Playlist order must not affect the round, so songs are sorted by ID first. */
export function canonicalOrder(songs: Song[]): Song[] {
  const seen = new Set<string>();
  const unique = songs.filter((s) => (seen.has(s.id) ? false : (seen.add(s.id), true)));
  return unique.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

export function planRound(songs: Song[], settings: GameSettings, seed: string): RoundPlan {
  const ordered = canonicalOrder(songs);
  const rng = createRng(`quaver:v${PLAN_ALGORITHM_VERSION}:${seed}`);
  for (let i = ordered.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
  }
  const count = songCountFor(settings.length, ordered.length);
  const planned = ordered.slice(0, count).map((song) => ({
    songId: song.id,
    offsetFraction: settings.clipStart === 'random' ? rng() : 0,
  }));
  const target = LENGTHS[settings.length].count;
  return { seed, songs: planned, shortPlaylist: target !== null && ordered.length < target };
}

/**
 * Whole-second start position. Clips longer than the song, or songs with an
 * unknown duration, start at the beginning.
 */
export function clipStartSeconds(offsetFraction: number, durationSec: number | undefined, clipSec: number): number {
  if (!durationSec || !Number.isFinite(durationSec) || durationSec <= 0) return 0;
  const room = Math.max(0, Math.floor(durationSec) - clipSec);
  return Math.min(room, Math.floor(offsetFraction * (room + 1)));
}
