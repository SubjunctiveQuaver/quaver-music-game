import { expect, it } from 'vitest';
import { archiveStats } from './archiveStats';
import { encodeChallenge } from './challenge';
import type { SongEnding } from './round';
import { decodeRunArchive, encodeRunArchive, type SavedRun } from './runArchive';
import { DEFAULT_SETTINGS, withDifficulty, type GameSettings } from './settings';

function row(id: string, ending: SongEnding, ms: number, points: number, artist = '', title = id): SavedRun['rows'][number] {
  const artistPoints = ending !== 'solved' && points > 0 ? points : null;
  return {
    title, artist,
    result: {
      songId: id, ending, elapsedMs: ms, points, artistPoints, artistAtMs: artistPoints === null ? null : 1000,
      titleAtMs: ending === 'solved' ? ms : null, replays: 0,
    },
  };
}

function run(finishedAt: number, rows: SavedRun['rows'], source: SavedRun['source'] = 'local', settings: GameSettings = DEFAULT_SETTINGS): SavedRun {
  return {
    id: String(finishedAt).padStart(16, '0'), finishedAt, rows, source,
    code: encodeChallenge({ seed: 'SEED', fingerprint: '1234abcd', settings }),
    planKey: '1234abcd', endedEarly: true, possiblyDifferent: false,
  };
}

const music = { difficulty: 'all', source: 'music' } as const;

it('compares per-run stats with cumulative stats weighted by songs, after archive restore', () => {
  const first = run(10, [row('1', 'timeout', 30000, 0)]);
  const second = run(20, [
    row('2', 'solved', 0, 1000), row('3', 'solved', 5000, 833),
    row('4', 'skipped', 8000, 200), { title: '', artist: '', result: null },
  ]);
  const third = run(30, [row('5', 'solved', 9000, 700), row('6', 'incomplete', 1000, 0)]);
  const fourth = run(40, [row('7', 'skipped', 5000, 0)]);
  const restored = decodeRunArchive(encodeRunArchive([third, fourth, first, second]));
  if (!restored.ok) throw new Error(restored.error);
  const stats = archiveStats(restored.runs, music);
  expect(stats).toMatchObject({ played: 6, solved: 3, skipped: 2, timedOut: 1 });
  expect(stats.points).toMatchObject({ average: 2733 / 6, median: 450 });
  expect(stats.points.bins.map(({ count }) => count)).toEqual([2, 0, 1, 0, 1, 2]);
  expect(stats.timing).toMatchObject({ average: 14000 / 3, median: 5000 });
  expect(stats.timing.bins.map(({ count }) => count)).toEqual([1, 1, 1, 0, 0, 0, 0, 0, 0]);
  expect(stats.trend.map(({ finishedAt, perRun, cumulative }) => [finishedAt, perRun, cumulative])).toEqual([
    [10, { averagePoints: 0, medianSolveMs: null, solveRate: 0 }, { averagePoints: 0, medianSolveMs: null, solveRate: 0 }],
    [20, { averagePoints: 2033 / 3, medianSolveMs: 2500, solveRate: 2 / 3 }, { averagePoints: 2033 / 4, medianSolveMs: 2500, solveRate: 0.5 }],
    [30, { averagePoints: 700, medianSolveMs: 9000, solveRate: 1 }, { averagePoints: 2733 / 5, medianSolveMs: 5000, solveRate: 0.6 }],
    [40, { averagePoints: 0, medianSolveMs: null, solveRate: 0 }, { averagePoints: 2733 / 6, medianSolveMs: 5000, solveRate: 0.5 }],
  ]);
});

it('puts exact time boundaries in the next band and counts guesses up to the 60-second window', () => {
  const times = [0, 2999.5, 3000, 6000, 10000, 15000, 20000, 30000, 40000, 50000, 59999.5];
  const rows = times.map((ms, i) => row(String(i), 'solved', ms, i === 0 ? 1000 : 1));
  const stats = archiveStats([run(10, rows, 'local', withDifficulty(DEFAULT_SETTINGS, 'peaceful'))], music);
  expect(stats.timing.bins.map(({ count }) => count)).toEqual([2, 1, 1, 1, 1, 1, 1, 1, 2]);
  expect(stats.points.bins.map(({ count }) => count)).toEqual([0, 10, 0, 0, 0, 1]);
});

it('keeps legacy and custom timings in All only, and test tones separate', () => {
  const current = withDifficulty(DEFAULT_SETTINGS, 'impossible');
  const rows = [row('1', 'solved', 3000, 800)];
  const runs = [
    run(10, rows, 'local', current),
    run(20, rows, 'youtube', { ...current, clipSec: 0.5 }),
    run(30, rows, 'local', { ...current, difficulty: 'custom' }),
    run(40, rows, 'tone', current),
    run(50, [row('2', 'incomplete', 1000, 0)], 'local', current),
  ];
  expect(archiveStats(runs, music).trend.map(({ finishedAt }) => finishedAt)).toEqual([10, 20, 30]);
  expect(archiveStats(runs, { ...music, difficulty: 'impossible' }).trend.map(({ finishedAt }) => finishedAt)).toEqual([10]);
  expect(archiveStats(runs, { ...music, source: 'tone' }).trend.map(({ finishedAt }) => finishedAt)).toEqual([40]);
  expect(archiveStats(runs, { ...music, difficulty: 'hard' })).toMatchObject({
    played: 0, points: { average: null }, timing: { median: null }, trend: [],
  });
});

it('ranks credited artists by median across attempts, requiring three distinct solved songs', () => {
  const runs = [
    run(10, [
      row('a', 'solved', 3000, 900, 'First Artist; Second Artist', 'One [ft. First Artist]'),
      row('b', 'solved', 6000, 800, 'First Artist', 'Two featuring Second Artist'),
      row('c', 'solved', 12000, 600, 'First Artist feat. Second Artist'),
      row('d', 'solved', 18000, 400, 'First Artist'),
      row('e', 'solved', 1000, 967, 'Earth, Wind & Fire'),
      row('f', 'skipped', 2000, 200, 'Earth, Wind & Fire'),
    ]),
    run(20, [
      row('a', 'solved', 15000, 500, 'first artist'),
      row('e', 'solved', 1000, 967, 'Earth, Wind & Fire'),
      row('e', 'solved', 1000, 967, 'Earth, Wind & Fire'),
    ]),
  ];
  expect(archiveStats(runs, music).artists).toEqual([
    { name: 'Second Artist', medianMs: 6000, attempts: 3, songs: 3 },
    { name: 'First Artist', medianMs: 12000, attempts: 5, songs: 4 },
  ]);
});
