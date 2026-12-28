import { expect, it } from 'vitest';
import { demoPlaylist } from '../import/songList';
import { decodeChallenge } from './challenge';
import { comparisonLine, comparisonPlanKey, compareResults } from './comparison';
import { decodeRunArchive, encodeRunArchive, mergeRuns, runArchiveFilename, runComparison, runStats, snapshotRun } from './runArchive';
import { GameSession } from './session';
import { DEFAULT_SETTINGS } from './settings';
import type { SourceKind } from './types';

function playRun(source: SourceKind = 'tone') {
  const session = new GameSession({ ...demoPlaylist(), source }, DEFAULT_SETTINGS, 'SEED');
  session.current.start();
  session.current.audioStarted(6000.5);
  session.current.audioBuffering(7000.8);
  session.current.audioStarted(8000.1);
  expect(session.current.guess(session.currentSong.title, 10000.9)).toBe('title');
  session.advance();
  session.endRun(15000);
  return snapshotRun(session);
}

it('names exports with a sortable UTC timestamp and a Windows-safe filename', () => {
  expect(runArchiveFilename(new Date('2026-01-02T00:04:05.678+11:00')))
    .toBe('quaver-music-game-results-export_2026-01-01_13-04-05Z.json');
});

it.each<SourceKind>(['tone', 'youtube', 'local'])('restores a %s run with elapsed results and VS data but not unplayed titles', (source) => {
  const run = playRun(source);
  const restored = decodeRunArchive(encodeRunArchive([run]));
  expect(restored).toEqual({ ok: true, runs: [run] });
  if (!restored.ok) throw new Error(restored.error);
  expect(run.rows[1]).toEqual({ title: '', artist: '', result: null });
  expect(runStats(restored.runs[0])).toMatchObject({ played: 1, solved: 1 });
  const vs = runComparison(restored.runs[0], DEFAULT_SETTINGS.windowSec);
  expect(compareResults(vs, comparisonLine(vs))).toMatchObject({ ok: true, sharedSolves: { count: 1, yoursMs: 3001, theirsMs: 3001 } });
});

it('merges by run ID without duplicating or overwriting local runs and rejects a damaged archive', () => {
  const first = playRun();
  const later = { ...playRun(), finishedAt: first.finishedAt + 1 };
  expect(mergeRuns([first], [later, { ...first, endedEarly: false }])).toEqual([later, first]);
  expect(decodeRunArchive(encodeRunArchive([first]).replace(first.planKey, 'invalid!'))).toMatchObject({ ok: false });
  expect(decodeRunArchive('not json')).toMatchObject({ ok: false });
});

it('preserves the original YouTube playlist ID while accepting older runs without one', () => {
  const youtubeListId = 'PLNwH7dk1uNLdz8Xitmd-lRfg3pqrxSFlX';
  const session = new GameSession({ ...demoPlaylist(), source: 'youtube', youtubeListId }, DEFAULT_SETTINGS, 'SEED');
  const linked = snapshotRun(session);
  const legacy = playRun('youtube');
  expect(linked.youtubeListId).toBe(youtubeListId);
  expect(legacy.youtubeListId).toBeUndefined();
  expect(decodeRunArchive(encodeRunArchive([linked, legacy]))).toEqual({ ok: true, runs: mergeRuns([], [linked, legacy]) });
  expect(decodeRunArchive(encodeRunArchive([{ ...linked, youtubeListId: 'bad/id' }]))).toMatchObject({ ok: false });
});

it('restores a legacy Impossible run and replays it with its original clip and VS identity', () => {
  const playlist = demoPlaylist();
  const original = new GameSession(playlist, { ...DEFAULT_SETTINGS, difficulty: 'impossible', clipSec: 0.5, windowSec: 15 }, 'SEED');
  original.endRun(0);
  const run = snapshotRun(original);
  expect(decodeRunArchive(encodeRunArchive([run]))).toEqual({ ok: true, runs: [run] });

  const decoded = decodeChallenge(run.code);
  if (!decoded.ok) throw new Error(decoded.error);
  const replay = new GameSession(playlist, decoded.challenge.settings, decoded.challenge.seed);
  expect(replay.settings.clipSec).toBe(0.5);
  expect(replay.plan).toEqual(original.plan);
  expect(comparisonPlanKey(replay)).toBe(run.planKey);
});
