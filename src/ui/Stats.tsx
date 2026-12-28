import { useMemo, useState } from 'react';
import { archiveStats, type Distribution, type StatsFilters, type TrendRun } from '../engine/archiveStats';
import type { SavedRun } from '../engine/runArchive';
import { MAX_POINTS } from '../engine/scoring';
import { MAX_SECONDS, PRESETS, PRESET_ORDER } from '../engine/settings';

interface Props {
  runs: SavedRun[];
  archiveUnavailable: boolean;
  backLabel: string;
  onBack(): void;
}

const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const percent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 });
const points = (value: number) => number.format(value);
const seconds = (ms: number) => `${number.format(ms / 1000)}s`;
const rate = (ratio: number) => percent.format(ratio);
const metric = (value: number | null, format: (value: number) => string) => value === null ? '—' : format(value);
const timeBand = (from: number, to: number) => `${number.format(from / 1000)}–${seconds(to)}`;
const pointsBand = (from: number, to: number) => from === to ? '0 points' : from === 0
  ? `Under ${points(to)}` : `${points(from)}–${points(to)}`;

function Histogram({ title, hint, data, format, formatBand, empty }: {
  title: string;
  hint: string;
  data: Distribution;
  format(value: number): string;
  formatBand(from: number, to: number): string;
  empty?: string;
}) {
  const peak = Math.max(1, ...data.bins.map(({ count }) => count));
  return (
    <section className="stats-panel">
      <h3>{title}</h3>
      <p className="hint">{hint}</p>
      {data.median === null ? <p>{empty}</p> : (
        <>
          <dl className="stats-metrics">
            <div><dt>Median</dt><dd>{format(data.median)}</dd></div>
            <div><dt>Average</dt><dd>{metric(data.average, format)}</dd></div>
          </dl>
          <ul className="stats-histogram">
            {data.bins.map(({ from, to, count }) => (
              <li key={to}>
                <span>{formatBand(from, to)}</span>
                <span className="stats-bar" aria-hidden="true"><span style={{ width: `${count / peak * 100}%` }} /></span>
                <span>{count}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

const trendMetrics = [
  { key: 'averagePoints', title: 'Average points per song', max: MAX_POINTS, format: points },
  { key: 'medianSolveMs', title: 'Median solve time', max: MAX_SECONDS * 1000, format: seconds },
  { key: 'solveRate', title: 'Title solve rate', max: 1, format: rate },
] as const;
const TREND_TABLE_PAGE_SIZE = 20;

function TrendChart({ runs, config }: { runs: TrendRun[]; config: typeof trendMetrics[number] }) {
  const [visibleCount, setVisibleCount] = useState(TREND_TABLE_PAGE_SIZE);
  const { key, title, max, format } = config;
  const tableRuns = runs.slice(-visibleCount).reverse();
  const hiddenCount = runs.length - tableRuns.length;
  const width = 400;
  const height = 100;
  const inset = 5;

  function series(kind: 'perRun' | 'cumulative') {
    const segments: { x: number; y: number }[][] = [];
    let segment: { x: number; y: number }[] = [];
    runs.forEach((run, index) => {
      const value = run[kind][key];
      if (value === null) {
        if (segment.length) segments.push(segment);
        segment = [];
        return;
      }
      segment.push({
        x: runs.length === 1 ? width / 2 : inset + index / (runs.length - 1) * (width - 2 * inset),
        y: height - inset - value / max * (height - 2 * inset),
      });
    });
    if (segment.length) segments.push(segment);
    return segments.map((entries) => {
      const [{ x, y }] = entries;
      return entries.length === 1
        ? <circle key={x} cx={x} cy={y} r={kind === 'perRun' ? 3.5 : 2} />
        : <polyline key={x} points={entries.map((entry) => `${entry.x},${entry.y}`).join(' ')} />;
    });
  }

  const perRun = series('perRun');
  return (
    <section className="stats-panel">
      <h4>{title}</h4>
      {perRun.length ? (
        <div className="stats-chart" aria-hidden="true">
          <div className="stats-axis"><span>{format(max)}</span><span>{format(0)}</span></div>
          <svg viewBox={`0 0 ${width} ${height}`} focusable="false">
            <line x1={0} x2={width} y1={height / 2} y2={height / 2} className="stats-gridline" />
            <g className="stats-per-run">{perRun}</g>
            <g className="stats-cumulative">{series('cumulative')}</g>
          </svg>
          <div className="stats-chart-labels">{runs.length > 1 ? <><span>Older runs</span><span>Newer runs</span></> : <span>One run</span>}</div>
        </div>
      ) : <p className="hint">No correct titles in these runs.</p>}
      <details>
        <summary>{title} values by run</summary>
        <div className="stats-table-wrap" tabIndex={0} role="region" aria-label={`${title} values`}>
          <table className="stats-table" aria-label={title}>
            <thead><tr><th scope="col">Run ended</th><th scope="col">Per run</th><th scope="col">Cumulative</th></tr></thead>
            <tbody>{tableRuns.map(({ id, finishedAt, perRun: run, cumulative }) => (
              <tr key={id}>
                <th scope="row">{new Date(finishedAt).toLocaleString()}</th>
                <td>{metric(run[key], format)}</td><td>{metric(cumulative[key], format)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        {runs.length > TREND_TABLE_PAGE_SIZE && (
          <div className="row">
            <span className="hint" role="status">Showing {tableRuns.length} of {runs.length} runs</span>
            {hiddenCount > 0 && (
              <button type="button" className="secondary" onClick={() => setVisibleCount((count) => count + TREND_TABLE_PAGE_SIZE)}>
                Show {Math.min(hiddenCount, TREND_TABLE_PAGE_SIZE)} more
              </button>
            )}
          </div>
        )}
      </details>
    </section>
  );
}

export function Stats({ runs, archiveUnavailable, backLabel, onBack }: Props) {
  const [difficulty, setDifficulty] = useState<StatsFilters['difficulty']>('all');
  const [source, setSource] = useState<StatsFilters['source']>('music');
  const stats = useMemo(() => archiveStats(runs, { difficulty, source }), [runs, difficulty, source]);
  const missed = stats.skipped + stats.timedOut;

  return (
    <section className="card stats">
      <div className="row stats-header">
        <h2>Your stats</h2>
        <button type="button" className="secondary" onClick={onBack}>{backLabel}</button>
      </div>
      <p className="hint">Based on runs in this browser. Incomplete and unplayed songs don’t count.</p>
      <div className="row stats-filters">
        <label>
          Difficulty
          <select value={difficulty} onChange={(event) => {
            const value = event.currentTarget.value;
            setDifficulty(PRESET_ORDER.find((preset) => preset === value) ?? 'all');
          }}>
            <option value="all">All difficulties</option>
            {PRESET_ORDER.map((preset) => <option key={preset} value={preset}>{PRESETS[preset].label}</option>)}
          </select>
        </label>
        <label>
          Song source
          <select value={source} onChange={(event) => setSource(event.currentTarget.value === 'tone' ? 'tone' : 'music')}>
            <option value="music">Music (Local audio and YouTube)</option>
            <option value="tone">Test tones</option>
          </select>
        </label>
      </div>
      {difficulty === 'all' && <p className="hint">All difficulties mixes guessing windows and includes Custom and older preset timings.</p>}
      {stats.unreadable > 0 && <p className="error" role="alert">{stats.unreadable} saved runs had unreadable settings and couldn’t be filtered.</p>}
      <div role="status">
        {stats.played ? (
          <>
            <p className="stats-overview">
              <strong>{stats.trend.length}</strong> {stats.trend.length === 1 ? 'run' : 'runs'} ·{' '}
              <strong>{stats.played}</strong> {stats.played === 1 ? 'played song' : 'played songs'} ·{' '}
              <strong>{stats.solved}</strong> {stats.solved === 1 ? 'correct title' : 'correct titles'} ({rate(stats.solved / stats.played)})
            </p>
            <p className="hint">{missed} {missed === 1 ? 'title' : 'titles'} missed · {stats.skipped} skipped · {stats.timedOut} timed out</p>
          </>
        ) : (
          <p>{runs.length ? 'No played songs match these filters.' : archiveUnavailable
            ? 'Stats aren’t available because the saved runs couldn’t be loaded.'
            : 'No saved runs yet. Play or import a run to see your stats.'}</p>
        )}
      </div>
      {stats.played > 0 && (
        <>
          <div className="stats-distributions">
            <Histogram title="Time to guess a title" hint="Correct title guesses only." data={stats.timing} format={seconds} formatBand={timeBand} empty="No correct titles in these runs." />
            <Histogram title="Points per song" hint="Includes artist credit and zero-point misses." data={stats.points} format={points} formatBand={pointsBand} />
          </div>
          <p className="hint">Bars show song counts. Boundary values start the next band: 3s goes in 3–6s, and 200 points goes in 200–400. The final band includes the maximum.</p>
          <section className="stats-section">
            <h3>Over time</h3>
            <p className="hint">Each step is one run. Cumulative values use all matching songs through that run.</p>
            <div className="row stats-legend">
              <span className="stats-per-run">Per run</span>
              <span className="stats-cumulative">Cumulative</span>
            </div>
            <div className="stats-trends">
              {trendMetrics.map((config) => <TrendChart key={`${config.key}-${difficulty}-${source}`} runs={stats.trend} config={config} />)}
            </div>
          </section>
          <section className="stats-panel">
            <h3>Fastest artists</h3>
            <p className="hint">Ranked by median title solve time. Artists need at least three distinct songs solved; repeats also count toward the median.</p>
            {stats.artists.length ? (
              <div className="stats-table-wrap" tabIndex={0} role="region" aria-label="Fastest artist rankings">
                <table className="stats-table" aria-label="Fastest artists">
                  <thead><tr><th scope="col">Artist</th><th scope="col">Median time</th><th scope="col">Solved attempts</th><th scope="col">Distinct songs</th></tr></thead>
                  <tbody>{stats.artists.map(({ name, medianMs, attempts, songs }) => (
                    <tr key={name}><th scope="row">{name}</th><td>{seconds(medianMs)}</td><td>{attempts}</td><td>{songs}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <p>No artists with three distinct songs solved in these runs.</p>}
          </section>
        </>
      )}
    </section>
  );
}
