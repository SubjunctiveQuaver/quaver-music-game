import { isPlaylistId } from '../import/youtube';
import { decodeChallenge } from './challenge';
import { comparisonPlanKey, type ComparisonRun } from './comparison';
import { generateSeed } from './rng';
import type { SongResult } from './round';
import { MAX_POINTS } from './scoring';
import type { GameSession } from './session';
import type { SourceKind } from './types';

export interface SavedRun {
  id: string;
  finishedAt: number;
  code: string;
  planKey: string;
  source: SourceKind;
  youtubeListId?: string;
  endedEarly: boolean;
  possiblyDifferent: boolean;
  rows: { title: string; artist: string; result: SongResult | null }[];
}

export function snapshotRun(session: GameSession): SavedRun {
  const { source, youtubeListId } = session.playlist;
  return {
    id: generateSeed(16),
    finishedAt: Date.now(),
    code: session.challengeCode(),
    planKey: comparisonPlanKey(session),
    source,
    ...(source === 'youtube' && youtubeListId && isPlaylistId(youtubeListId) ? { youtubeListId } : {}),
    endedEarly: session.endedEarly,
    possiblyDifferent: session.possiblyDifferent,
    rows: session.rounds.map((round) => {
      const result = round.result();
      const song = result ? session.song(round.songId) : undefined;
      return { title: song?.title ?? '', artist: song?.artist ?? '', result };
    }),
  };
}

export function runComparison(run: SavedRun, windowSec: number): ComparisonRun {
  return { planKey: run.planKey, windowSec, results: run.rows.map((row) => row.result) };
}

export function runStats(run: SavedRun) {
  return run.rows.reduce((stats, { result }) => {
    if (result) {
      stats.points += result.points;
      stats.elapsedMs += result.elapsedMs;
      stats.played++;
      if (result.ending === 'solved') stats.solved++;
      if (result.ending === 'incomplete') stats.incomplete = true;
    }
    return stats;
  }, { points: 0, elapsedMs: 0, played: 0, solved: 0, incomplete: false });
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const between = (value: unknown, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max;

function isResult(value: unknown, windowMs: number): value is SongResult {
  if (!isRecord(value)) return false;
  const { ending, elapsedMs, points, artistPoints, artistAtMs, titleAtMs, songId, replays } = value;
  if (ending !== 'solved' && ending !== 'timeout' && ending !== 'skipped' && ending !== 'incomplete') return false;
  return typeof songId === 'string' && between(elapsedMs, windowMs) && between(points, MAX_POINTS)
    && (artistPoints === null || between(artistPoints, MAX_POINTS)) && (artistAtMs === null || between(artistAtMs, windowMs))
    && (ending === 'solved' ? titleAtMs === elapsedMs && elapsedMs < windowMs : titleAtMs === null)
    && (ending !== 'timeout' || elapsedMs === windowMs) && typeof replays === 'number' && Number.isSafeInteger(replays) && replays >= 0;
}

function isSavedRun(value: unknown): value is SavedRun {
  if (!isRecord(value)) return false;
  const { id, finishedAt, code, planKey, source, endedEarly, possiblyDifferent, rows } = value;
  const { youtubeListId } = value;
  if (
    typeof id !== 'string' || !/^[0-9A-Z]{16}$/.test(id) || !between(finishedAt, 8.64e15) ||
    typeof code !== 'string' || !/^Q\d+-[0-9A-Z-]+-[0-9a-f]{8}$/.test(code) ||
    typeof planKey !== 'string' || !/^[0-9a-f]{8}$/.test(planKey) || (source !== 'tone' && source !== 'youtube' && source !== 'local') ||
    (youtubeListId !== undefined && (source !== 'youtube' || typeof youtubeListId !== 'string' || !isPlaylistId(youtubeListId))) ||
    typeof endedEarly !== 'boolean' || typeof possiblyDifferent !== 'boolean' || !Array.isArray(rows) || !rows.length
  ) return false;
  const challenge = decodeChallenge(code);
  return challenge.ok && rows.every((row: unknown) => isRecord(row) && typeof row.title === 'string' && typeof row.artist === 'string'
    && (row.result === null || isResult(row.result, challenge.challenge.settings.windowSec * 1000)));
}

export function runArchiveFilename(exportedAt: Date): string {
  const timestamp = exportedAt.toISOString().slice(0, 19).replace('T', '_').replace(/:/g, '-');
  return `quaver-music-game-results-export_${timestamp}Z.json`;
}

export function encodeRunArchive(runs: SavedRun[]): string {
  return JSON.stringify({ format: 'quaver-runs', version: 1, runs });
}

export function decodeRunArchive(text: string): { ok: true; runs: SavedRun[] } | { ok: false; error: string } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return { ok: false, error: 'This file is not valid JSON.' };
  }
  if (!isRecord(data) || data.format !== 'quaver-runs' || data.version !== 1 || !Array.isArray(data.runs)) {
    return { ok: false, error: 'This is not a supported Quaver run archive.' };
  }
  if (!data.runs.every(isSavedRun)) return { ok: false, error: 'The file contains an invalid run. Nothing was imported.' };
  return { ok: true, runs: mergeRuns([], data.runs) };
}

export function mergeRuns(current: SavedRun[], incoming: SavedRun[]): SavedRun[] {
  const runs = new Map(current.map((run) => [run.id, run]));
  for (const run of incoming) if (!runs.has(run.id)) runs.set(run.id, run);
  return [...runs.values()].sort((a, b) => b.finishedAt - a.finishedAt);
}
