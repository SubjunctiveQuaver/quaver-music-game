import { artistCredits } from './artistCredits';
import { decodeChallenge } from './challenge';
import type { SavedRun } from './runArchive';
import { MAX_POINTS } from './scoring';
import { MAX_SECONDS, PRESETS, type PresetId } from './settings';

export interface StatsFilters {
  difficulty: PresetId | 'all';
  source: 'music' | 'tone';
}

export interface Distribution {
  average: number | null;
  median: number | null;
  bins: { from: number; to: number; count: number }[];
}

interface TrendValues {
  averagePoints: number;
  medianSolveMs: number | null;
  solveRate: number;
}

export interface TrendRun {
  id: string;
  finishedAt: number;
  perRun: TrendValues;
  cumulative: TrendValues;
}

const ascending = (a: number, b: number) => a - b;

function sortedMedian(values: readonly number[]): number | null {
  const middle = Math.floor(values.length / 2);
  if (!values.length) return null;
  return values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
}

function distribution(values: readonly number[], upperBounds: readonly number[]): Distribution {
  const bins = upperBounds.map((to, i) => ({ from: i === 0 ? 0 : upperBounds[i - 1], to, count: 0 }));
  let total = 0;
  for (const value of values) {
    total += value;
    const index = bins.findIndex(({ from, to }) => from === to ? value === to : value < to);
    bins[index === -1 ? bins.length - 1 : index].count++;
  }
  return {
    average: values.length ? total / values.length : null,
    median: sortedMedian([...values].sort(ascending)),
    bins,
  };
}

export function archiveStats(runs: readonly SavedRun[], filters: StatsFilters) {
  const trend: TrendRun[] = [];
  const points: number[] = [];
  const solveTimes: number[] = [];
  const credits = new Map<string, { name: string; times: number[]; songs: Set<string> }>();
  let totalPoints = 0;
  let skipped = 0;
  let timedOut = 0;
  let unreadable = 0;

  for (const run of [...runs].sort((a, b) => a.finishedAt - b.finishedAt || a.id.localeCompare(b.id))) {
    if ((run.source === 'tone') !== (filters.source === 'tone')) continue;
    if (filters.difficulty !== 'all') {
      const decoded = decodeChallenge(run.code);
      if (!decoded.ok) {
        unreadable++;
        continue;
      }
      const { difficulty, clipSec, windowSec } = decoded.challenge.settings;
      const preset = PRESETS[filters.difficulty];
      if (difficulty !== filters.difficulty || clipSec !== preset.clipSec || windowSec !== preset.windowSec) continue;
    }

    const runTimes: number[] = [];
    let played = 0;
    let runPoints = 0;
    for (const { title, artist, result } of run.rows) {
      if (!result || result.ending === 'incomplete') continue;
      played++;
      runPoints += result.points;
      points.push(result.points);
      if (result.ending === 'skipped') skipped++;
      else if (result.ending === 'timeout') timedOut++;
      else if (result.titleAtMs !== null) {
        const ms = result.titleAtMs;
        const songKey = JSON.stringify([run.source, result.songId]);
        const seen = new Set<string>();
        runTimes.push(ms);
        solveTimes.push(ms);
        for (const name of artistCredits(artist, title)) {
          const key = name.normalize('NFKC').replace(/\s+/g, ' ').toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          const entry = credits.get(key) ?? { name, times: [], songs: new Set<string>() };
          entry.times.push(ms);
          entry.songs.add(songKey);
          credits.set(key, entry);
        }
      }
    }
    if (!played) continue;
    totalPoints += runPoints;
    if (runTimes.length) solveTimes.sort(ascending);
    trend.push({
      id: run.id,
      finishedAt: run.finishedAt,
      perRun: {
        averagePoints: runPoints / played,
        medianSolveMs: sortedMedian(runTimes.sort(ascending)),
        solveRate: runTimes.length / played,
      },
      cumulative: {
        averagePoints: totalPoints / points.length,
        medianSolveMs: sortedMedian(solveTimes),
        solveRate: solveTimes.length / points.length,
      },
    });
  }

  const artists = [...credits.values()]
    .filter(({ songs }) => songs.size >= 3)
    .flatMap(({ name, times, songs }) => {
      const medianMs = sortedMedian(times.sort(ascending));
      return medianMs === null ? [] : [{ name, medianMs, attempts: times.length, songs: songs.size }];
    })
    .sort((a, b) => a.medianMs - b.medianMs || a.name.localeCompare(b.name));

  return {
    played: points.length, solved: solveTimes.length, skipped, timedOut, unreadable,
    points: distribution(points, [0, 200, 400, 600, 800, MAX_POINTS]),
    timing: distribution(solveTimes, [3000, 6000, 10000, 15000, 20000, 30000, 40000, 50000, MAX_SECONDS * 1000]),
    trend, artists,
  };
}
