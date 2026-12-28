export type PresetId = 'peaceful' | 'easy' | 'medium' | 'hard' | 'hardcore' | 'impossible';
export type DifficultyId = PresetId | 'custom';
export type LengthId = 'short' | 'regular' | 'long' | 'all';
export type ClipStart = 'beginning' | 'random';

export interface GameSettings {
  difficulty: DifficultyId;
  clipSec: number;
  windowSec: number;
  length: LengthId;
  clipStart: ClipStart;
}

export const PRESETS: Record<PresetId, { label: string; clipSec: number; windowSec: number }> = {
  peaceful: { label: 'Peaceful', clipSec: 60, windowSec: 60 },
  easy: { label: 'Easy', clipSec: 30, windowSec: 60 },
  medium: { label: 'Medium', clipSec: 15, windowSec: 30 },
  hard: { label: 'Hard', clipSec: 5, windowSec: 30 },
  hardcore: { label: 'Hardcore', clipSec: 2, windowSec: 15 },
  impossible: { label: 'Impossible', clipSec: 1, windowSec: 15 },
};

export const PRESET_ORDER: PresetId[] = ['peaceful', 'easy', 'medium', 'hard', 'hardcore', 'impossible'];

export const LENGTHS: Record<LengthId, { label: string; count: number | null }> = {
  short: { label: 'Short', count: 5 },
  regular: { label: 'Regular', count: 10 },
  long: { label: 'Long', count: 20 },
  all: { label: 'Entire playlist', count: null },
};

export const LENGTH_ORDER: LengthId[] = ['short', 'regular', 'long', 'all'];

export const MAX_SECONDS = 60;
export const MIN_WINDOW_SECONDS = 5;
/** Custom clip lengths: 0.5s, then whole seconds 1–60. */
export const CLIP_OPTIONS: number[] = [0.5, ...Array.from({ length: MAX_SECONDS }, (_, i) => i + 1)];

export const isValidClip = (sec: number) => CLIP_OPTIONS.includes(sec);

/** "0.5s", "15s". */
export const formatSeconds = (sec: number) => `${sec}s`;

export const DEFAULT_SETTINGS: GameSettings = {
  difficulty: 'medium',
  clipSec: PRESETS.medium.clipSec,
  windowSec: PRESETS.medium.windowSec,
  length: 'regular',
  clipStart: 'random',
};

export function withDifficulty(settings: GameSettings, difficulty: DifficultyId): GameSettings {
  if (difficulty === 'custom') return { ...settings, difficulty };
  const preset = PRESETS[difficulty];
  return { ...settings, difficulty, clipSec: preset.clipSec, windowSec: preset.windowSec };
}

export function upgradeLegacyPreset(settings: GameSettings): GameSettings {
  const { difficulty, clipSec, windowSec } = settings;
  if (windowSec === 15 && (
    (difficulty === 'hardcore' && clipSec === 1) || (difficulty === 'impossible' && clipSec === 0.5)
  )) {
    return withDifficulty(settings, difficulty);
  }
  return settings;
}

function clampWindow(value: number): number {
  if (!Number.isFinite(value)) return MIN_WINDOW_SECONDS;
  return Math.min(MAX_SECONDS, Math.max(MIN_WINDOW_SECONDS, Math.round(value)));
}

/** Snap to the nearest allowed clip length. */
function clampClip(value: number): number {
  if (!Number.isFinite(value) || value < 0.75) return CLIP_OPTIONS[0];
  return Math.min(MAX_SECONDS, Math.round(value));
}

/** Moving the clip slider above the guessing window pushes the window up with it. */
export function withCustomClip(settings: GameSettings, clipSec: number): GameSettings {
  const clip = clampClip(clipSec);
  return { ...settings, difficulty: 'custom', clipSec: clip, windowSec: Math.max(settings.windowSec, Math.ceil(clip)) };
}

/** Moving the guessing window below the clip pulls the clip down with it. */
export function withCustomWindow(settings: GameSettings, windowSec: number): GameSettings {
  const win = clampWindow(windowSec);
  return { ...settings, difficulty: 'custom', windowSec: win, clipSec: Math.min(settings.clipSec, win) };
}

export function validateSettings(s: GameSettings): string[] {
  const errors: string[] = [];
  if (!isValidClip(s.clipSec)) errors.push(`Clip length must be 0.5s or a whole number of seconds up to ${MAX_SECONDS}.`);
  const windowOk = Number.isInteger(s.windowSec) && s.windowSec >= MIN_WINDOW_SECONDS && s.windowSec <= MAX_SECONDS;
  if (!windowOk) errors.push(`Guessing time must be a whole number from ${MIN_WINDOW_SECONDS} to ${MAX_SECONDS} seconds.`);
  if (s.clipSec > s.windowSec) errors.push('Clip length cannot be longer than the guessing time.');
  if (s.difficulty !== 'custom') {
    const preset = PRESETS[s.difficulty];
    if (!preset) errors.push('Unknown difficulty.');
    else if (preset.clipSec !== s.clipSec || preset.windowSec !== s.windowSec) {
      errors.push(`${preset.label} timings do not match the preset.`);
    }
  }
  if (!(s.length in LENGTHS)) errors.push('Unknown run length.');
  if (s.clipStart !== 'beginning' && s.clipStart !== 'random') errors.push('Unknown clip start.');
  return errors;
}

export function songCountFor(length: LengthId, available: number): number {
  const count = LENGTHS[length].count;
  return count === null ? available : Math.min(count, available);
}
