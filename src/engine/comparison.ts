import { PLAN_ALGORITHM_VERSION } from './planning';
import { shortHash } from './rng';
import type { SongResult } from './round';
import type { GameSession } from './session';

export const TIE_MARGIN_MS = 100;
const PREFIX = 'Quaver H2H:';
const PREVIOUS_PACKED_PREFIX = 'Quaver H2H2:';
const LEGACY_PREFIX = 'Quaver H2H1:';
const NON_SOLVES = ['timeout', 'skipped', 'incomplete', 'unplayed'] as const;
const FIRST_NON_SOLVE = 65532;

export type ComparisonEntry = number | (typeof NON_SOLVES)[number];
export interface ComparisonRun {
  planKey: string;
  windowSec: number;
  results: readonly (Pick<SongResult, 'ending' | 'elapsedMs'> | null)[];
}
type Outcome = 'you' | 'friend' | 'tie' | 'neither' | 'not compared';

interface ComparisonRound {
  yours: ComparisonEntry;
  theirs: ComparisonEntry;
  outcome: Outcome;
}

type Comparison =
  | { ok: true; rounds: ComparisonRound[]; sharedSolves: { count: number; yoursMs: number; theirsMs: number } }
  | { ok: false; error: string };

export function comparisonPlanKey(session: GameSession): string {
  // Include the ordered plan and offsets to catch changes the challenge code alone can't detect.
  return shortHash(JSON.stringify([session.challengeCode(), PLAN_ALGORITHM_VERSION, session.plan.songs]));
}

function entries(run: ComparisonRun): ComparisonEntry[] {
  return run.results.map((result) => {
    if (!result) return 'unplayed';
    return result.ending === 'solved' ? Math.floor(result.elapsedMs) : result.ending;
  });
}

export function comparisonLine(run: ComparisonRun): string {
  // A 16-bit value holds any allowed solve time; the last four values encode non-solves.
  let bytes = '';
  for (const entry of entries(run)) {
    const value = typeof entry === 'number' ? entry : FIRST_NON_SOLVE + NON_SOLVES.indexOf(entry);
    bytes += String.fromCharCode(value >>> 8, value & 0xff);
  }
  const payload = btoa(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${PREFIX} ${run.planKey} ${payload}`;
}

function readLegacyEntry(token: string, windowMs: number): ComparisonEntry | null {
  if (token === 'timeout' || token === 'skipped' || token === 'incomplete' || token === 'unplayed') return token;
  if (!/^\d+$/.test(token)) return null;
  const ms = Number(token);
  return ms < windowMs ? ms : null;
}

function outcome(yours: ComparisonEntry, theirs: ComparisonEntry): Outcome {
  if (yours === 'unplayed' || theirs === 'unplayed' || yours === 'incomplete' || theirs === 'incomplete') return 'not compared';
  if (typeof yours !== 'number') return typeof theirs === 'number' ? 'friend' : 'neither';
  if (typeof theirs !== 'number') return 'you';
  if (Math.abs(yours - theirs) <= TIE_MARGIN_MS) return 'tie';
  return yours < theirs ? 'you' : 'friend';
}

export function compareResults(run: ComparisonRun, pasted: string): Comparison {
  const lines = pasted.split(/\r?\n/).map((line) => line.trim())
    .filter((line) => [PREFIX, PREVIOUS_PACKED_PREFIX, LEGACY_PREFIX].some((prefix) => line.startsWith(prefix)));
  if (!lines.length) return { ok: false, error: 'No compatible comparison data found. Ask your friend to use Copy results in the current Quaver.' };
  if (lines.length !== 1) return { ok: false, error: 'Paste results from just one friend run at a time.' };

  const match = /^([0-9a-f]{8}) (\S+)$/.exec(lines[0].slice(lines[0].indexOf(':') + 1).trim());
  if (!match) return { ok: false, error: 'The comparison line is damaged. Ask your friend to copy their results again.' };
  if (match[1] !== run.planKey) return { ok: false, error: 'These results are from a different round. Play the same challenge with the same playlist.' };

  const yours = entries(run);
  const windowMs = run.windowSec * 1000;
  const payload = match[2];
  let tokens: (ComparisonEntry | null)[];
  if (lines[0].startsWith(LEGACY_PREFIX)) {
    tokens = payload.split(',').map((token) => readLegacyEntry(token, windowMs));
  } else {
    if (!/^[A-Za-z0-9_-]+$/.test(payload) || payload.length !== Math.ceil(yours.length * 8 / 3)) {
      return { ok: false, error: 'The comparison code is damaged or has the wrong number of songs.' };
    }
    const bytes = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    tokens = Array.from({ length: yours.length }, (_, index) => {
      const value = (bytes.charCodeAt(index * 2) << 8) | bytes.charCodeAt(index * 2 + 1);
      if (value >= FIRST_NON_SOLVE) return NON_SOLVES[value - FIRST_NON_SOLVE];
      return value < windowMs ? value : null;
    });
  }
  if (tokens.length !== yours.length) return { ok: false, error: 'The pasted results have the wrong number of songs.' };
  const rounds: ComparisonRound[] = [];
  const sharedSolves = { count: 0, yoursMs: 0, theirsMs: 0 };
  for (const [index, theirs] of tokens.entries()) {
    if (theirs === null) return { ok: false, error: `Invalid comparison result for song ${index + 1}. Ask your friend to copy their results again.` };
    const yourEntry = yours[index];
    rounds.push({ yours: yourEntry, theirs, outcome: outcome(yourEntry, theirs) });
    if (typeof yourEntry === 'number' && typeof theirs === 'number') {
      sharedSolves.count++;
      sharedSolves.yoursMs += yourEntry;
      sharedSolves.theirsMs += theirs;
    }
  }
  return { ok: true, rounds, sharedSolves };
}
