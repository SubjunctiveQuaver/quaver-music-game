import { canonicalOrder } from './planning';
import { isValidSeed, shortHash } from './rng';
import { upgradeLegacyPreset, validateSettings, type ClipStart, type DifficultyId, type GameSettings, type LengthId } from './settings';
import type { Playlist, Song } from './types';

/**
 * Format: Q<version>-<seed>-<difficulty><clip in half-seconds, 3 digits><window, 2 digits><length><start>-<fingerprint>
 * e.g.    Q2-7KD2M9QX-M03030RR-1a2b3c4d  (Medium: 15s clip = 030, 30s to guess)
 * The code carries no songs or audio; the recipient supplies the same playlist.
 */
export interface Challenge {
  seed: string;
  settings: GameSettings;
  fingerprint: string;
}

const DIFFICULTY_CODES: Record<DifficultyId, string> = {
  peaceful: 'P', easy: 'E', medium: 'M', hard: 'H', hardcore: 'X', impossible: 'I', custom: 'C',
};
const LENGTH_CODES: Record<LengthId, string> = { short: 'S', regular: 'R', long: 'L', all: 'A' };
const START_CODES: Record<ClipStart, string> = { beginning: 'B', random: 'R' };

const invert = <K extends string>(map: Record<K, string>) =>
  Object.fromEntries(Object.entries(map).map(([k, v]) => [v, k])) as Record<string, K>;

/** Bumped when the code layout changes. Independent of PLAN_ALGORITHM_VERSION, which controls seeded rounds. */
export const CHALLENGE_FORMAT_VERSION = 2;

const pad = (n: number, width: number) => String(n).padStart(width, '0');

/** Fingerprint of the songs a round can draw from; playlist order and edited titles don't matter. */
export function playlistFingerprint(playlist: Playlist, songs: Song[]): string {
  return shortHash([playlist.source, ...canonicalOrder(songs).map((s) => s.id)].join('\n'));
}

export function encodeChallenge(c: Challenge): string {
  const s = c.settings;
  const settingsPart = `${DIFFICULTY_CODES[s.difficulty]}${pad(Math.round(s.clipSec * 2), 3)}${pad(s.windowSec, 2)}${LENGTH_CODES[s.length]}${START_CODES[s.clipStart]}`;
  return `Q${CHALLENGE_FORMAT_VERSION}-${c.seed}-${settingsPart}-${c.fingerprint}`;
}

export type DecodeResult = { ok: true; challenge: Challenge } | { ok: false; error: string };

export function decodeChallenge(code: string): DecodeResult {
  const trimmed = code.trim().replace(/^.*#challenge=/, '');
  const version = /^Q(\d+)-/i.exec(trimmed)?.[1];
  if (version && Number(version) !== CHALLENGE_FORMAT_VERSION) {
    return {
      ok: false,
      error:
        Number(version) < CHALLENGE_FORMAT_VERSION
          ? 'That challenge code is from an older version of Quaver and can’t be used. Ask for a new code.'
          : 'That challenge code is from a newer version of Quaver. Update this app to play it.',
    };
  }
  const m = /^Q(\d+)-([0-9A-Z]{1,16})-([A-Z])(\d{3})(\d{2})([A-Z])([A-Z])-([0-9A-F]{8})$/i.exec(trimmed);
  if (!m) return { ok: false, error: 'That doesn’t look like a Quaver challenge code.' };
  const [, , seed, d, clip, win, len, start, fp] = m;
  const difficulty = invert(DIFFICULTY_CODES)[d.toUpperCase()];
  const length = invert(LENGTH_CODES)[len.toUpperCase()];
  const clipStart = invert(START_CODES)[start.toUpperCase()];
  if (!difficulty || !length || !clipStart || !isValidSeed(seed.toUpperCase())) {
    return { ok: false, error: 'That challenge code contains unknown settings.' };
  }
  const settings: GameSettings = { difficulty, clipSec: Number(clip) / 2, windowSec: Number(win), length, clipStart };
  // Accept known legacy presets, but replay the exact timings encoded in the challenge.
  const errors = validateSettings(upgradeLegacyPreset(settings));
  if (errors.length) return { ok: false, error: `Invalid challenge: ${errors[0]}` };
  return { ok: true, challenge: { seed: seed.toUpperCase(), settings, fingerprint: fp.toLowerCase() } };
}
