export const MAX_POINTS = 1000;
export const ARTIST_SHARE = 0.25;

/** Linear decay from MAX_POINTS at 0s to 0 at the end of the guessing window. */
export function titlePoints(elapsedMs: number, windowSec: number): number {
  const fraction = Math.max(0, 1 - elapsedMs / (windowSec * 1000));
  return Math.round(MAX_POINTS * Math.min(1, fraction));
}

/** Artist credit is locked at the moment it is earned. */
export function artistPoints(elapsedMs: number, windowSec: number): number {
  return Math.round(titlePoints(elapsedMs, windowSec) * ARTIST_SHARE);
}

/** A title never stacks with artist credit; the player keeps whichever is higher. */
export function solvedPoints(lockedArtistPoints: number | null, elapsedMs: number, windowSec: number): number {
  return Math.max(lockedArtistPoints ?? 0, titlePoints(elapsedMs, windowSec));
}
