import { expect, it } from 'vitest';
import { demoPlaylist } from '../import/songList';
import { comparisonLine, compareResults } from './comparison';
import { decodeRunArchive, encodeRunArchive, mergeRuns, runComparison, runStats, snapshotRun } from './runArchive';
import { GameSession } from './session';
import { DEFAULT_SETTINGS } from './settings';

function playRun() {
  const session = new GameSession(demoPlaylist(), DEFAULT_SETTINGS, 'SEED');
  session.current.start();
  session.current.audioStarted(6000.5);
  session.current.audioBuffering(7000.8);
  session.current.audioStarted(8000.1);
  expect(session.current.guess(session.currentSong.title, 10000.9)).toBe('title');
  session.advance();
  session.endRun(15000);
  return snapshotRun(session);
}

it('restores an ended run with its elapsed results and millisecond VS data, without storing unplayed titles', () => {
  const run = playRun();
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
