import { useState } from 'react';
import { decodeRunArchive, encodeRunArchive, mergeRuns, runStats, type SavedRun } from '../engine/runArchive';
import { formatDuration, formatPoints } from '../engine/timeBar';

interface Props {
  runs: SavedRun[];
  onChange(runs: SavedRun[]): boolean;
  onOpen(run: SavedRun): void;
  onBack(): void;
}

const formatDate = (time: number) => new Date(time).toLocaleString();

export function RecentRuns({ runs, onChange, onOpen, onBack }: Props) {
  const [pending, setPending] = useState<SavedRun[] | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [reading, setReading] = useState(false);

  const read = async (file: File) => {
    setError('');
    setStatus('');
    setPending(null);
    setReading(true);
    try {
      const result = decodeRunArchive(await file.text());
      if (result.ok) setPending(result.runs);
      else setError(result.error);
    } catch {
      setError('Couldn’t read that archive. No runs were changed.');
    } finally {
      setReading(false);
    }
  };

  const importRuns = (replace: boolean) => {
    if (!pending) return;
    if (replace && runs.length && !window.confirm(`Replace all ${runs.length} recent runs with the selected archive?`)) return;
    const next = replace ? pending : mergeRuns(runs, pending);
    if (!onChange(next)) return;
    setStatus(replace ? `Replaced recent runs with ${next.length} imported.` : `Added ${next.length - runs.length} new runs.`);
    setPending(null);
  };

  const exportRuns = () => {
    const url = URL.createObjectURL(new Blob([encodeRunArchive(runs)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'quaver-runs.json';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section className="card">
      <h2>Recent runs</h2>
      <p className="hint">Runs are saved in this browser. Export a backup to move them to another device. Archives include revealed song names; use Copy results or Copy VS code to share without spoilers.</p>
      {runs.length ? (
        <ul className="recent-runs">
          {runs.map((run) => {
            const stats = runStats(run);
            const date = formatDate(run.finishedAt);
            return (
              <li key={run.id} className="row">
                <button type="button" className="secondary recent-run" onClick={() => onOpen(run)}>
                  {date} · {formatPoints(stats.points)} points · {stats.solved}/{run.rows.length} titles · {formatDuration(stats.elapsedMs)}
                </button>
                <button type="button" className="secondary" aria-label={`Delete run from ${date}`} onClick={() => {
                  if (window.confirm(`Delete the run from ${date}?`) && onChange(runs.filter((item) => item.id !== run.id))) {
                    setStatus('Run deleted.');
                  }
                }}>×</button>
              </li>
            );
          })}
        </ul>
      ) : <p>No saved runs yet.</p>}
      <div className="row">
        <button type="button" className="secondary" disabled={!runs.length} onClick={exportRuns}>Export runs</button>
        <button type="button" className="secondary" onClick={onBack}>Back to setup</button>
      </div>
      <label>
        Import runs
        <input type="file" accept=".json,application/json" disabled={reading} onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void read(file);
        }} />
      </label>
      {pending && (
        <div className="row">
          <span>{pending.length} runs ready to import.</span>
          <button type="button" className="primary" onClick={() => importRuns(false)}>Merge with recent runs</button>
          <button type="button" className="secondary" onClick={() => importRuns(true)}>Replace recent runs</button>
          <button type="button" className="secondary" onClick={() => setPending(null)}>Cancel</button>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {status && <p className="status" role="status">{status}</p>}
    </section>
  );
}
