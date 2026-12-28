import type { SongResult } from './round';

export const BAR_SQUARES = 6;

export type BarColour = 'green' | 'amber' | 'red';

/** filled = squares with time left when the title was solved; 0 for anything else. */
export interface TimeBar {
  filled: number;
  colour: BarColour | null;
}

export function timeBar(result: SongResult | null, windowSec: number): TimeBar {
  if (!result || result.ending !== 'solved' || result.titleAtMs === null) return { filled: 0, colour: null };
  const windowMs = windowSec * 1000;
  const left = Math.max(0, windowMs - result.titleAtMs);
  const filled = Math.min(BAR_SQUARES, Math.ceil(left / (windowMs / BAR_SQUARES)));
  const share = left / windowMs;
  const colour: BarColour = share >= 2 / 3 ? 'green' : share >= 1 / 3 ? 'amber' : 'red';
  return { filled, colour: filled ? colour : null };
}

const EMOJI: Record<BarColour, string> = { green: '🟩', amber: '🟨', red: '🟥' };

export function timeBarEmoji(bar: TimeBar): string {
  const lit = bar.colour ? EMOJI[bar.colour].repeat(bar.filled) : '';
  return lit + '⬛'.repeat(BAR_SQUARES - (bar.colour ? bar.filled : 0));
}

const pointsFormat = new Intl.NumberFormat('en-AU');

/** 6735 -> "6,735". */
export const formatPoints = (n: number) => pointsFormat.format(n);

export function formatSharedSongResult(result: SongResult | null, windowSec: number): string {
  const bar = timeBarEmoji(timeBar(result, windowSec));
  if (!result) return `${bar} not played`;
  const points = formatPoints(result.points);
  const elapsed = `${(result.elapsedMs / 1000).toFixed(1)}s`;
  if (result.ending === 'solved') return `${bar} ${elapsed} · ${points}`;
  const artist = result.artistPoints === null ? '' : ' · 🎤 artist';
  const ending = result.ending === 'timeout' ? 'time up' : result.ending === 'skipped' ? `skipped at ${elapsed}` : result.ending;
  return `${bar} ${ending}${artist} · ${points}`;
}

export function formatDuration(ms: number): string {
  const tenths = Math.round(ms / 100);
  const minutes = Math.floor(tenths / 600);
  const seconds = (tenths % 600) / 10;
  return minutes ? `${minutes}m ${seconds}s` : `${seconds}s`;
}
