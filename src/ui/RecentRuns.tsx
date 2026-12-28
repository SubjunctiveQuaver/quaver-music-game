import { useState } from 'react';
import { decodeRunArchive, encodeRunArchive, mergeRuns, runArchiveFilename, runStats, type SavedRun } from '../engine/runArchive';
import { formatDuration, formatPoints } from '../engine/timeBar';

interface Props {
  runs: SavedRun[];
  onChange(runs: SavedRun[]): boolean;
  onOpen(run: SavedRun): void;
  onStats(): void;
  onBack(): void;
}

const formatDate = (time: number) => new Date(time).toLocaleString();

export function RecentRuns({ runs, onChange, onOpen, onStats, onBack }: Props) {
  const [pending, setPending] = useState<SavedRun[] | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [reading, setReading] = useState(false);
  const [backup, setBackup] = useState('');
  const [pasted, setPasted] = useState('');

  const stageImport = (text: string) => {
    setError('');
    setStatus('');
    setPending(null);
    const result = decodeRunArchive(text);
    if (result.ok) setPending(result.runs);
    else setError(result.error);
  };

  const read = async (file: File) => {
    setError('');
    setStatus('');
    setPending(null);
    setReading(true);
    let text: string;
    try {
      text = await file.text();
    } catch {
      setError('Couldn’t read that archive. No runs were changed.');
      return;
    } finally {
      setReading(false);
    }
    stageImport(text);
  };

  const importRuns = (replace: boolean) => {
    if (!pending) return;
    if (replace && runs.length && !window.confirm(`Replace all ${runs.length} recent runs with this archive?`)) return;
    const next = replace ? pending : mergeRuns(runs, pending);
    if (!onChange(next)) return;
    setStatus(replace ? `Replaced recent runs with ${next.length} imported.` : `Added ${next.length - runs.length} new runs.`);
    setPending(null);
    setPasted('');
  };

  const resetRuns = () => {
    if (!window.confirm('Reset recent runs? This deletes all saved runs from this browser and clears their stats. This can’t be undone unless you have an exported backup.')) return;
    setStatus('');
    if (!onChange([])) return;
    setPending(null);
    setBackup('');
    setPasted('');
    setError('');
    setStatus('Recent runs reset.');
  };

  const exportRuns = () => {
    const text = encodeRunArchive(runs);
    setBackup(text);
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = runArchiveFilename(new Date());
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const copyBackup = async () => {
    try {
      await navigator.clipboard.writeText(backup);
      setStatus('Backup JSON copied.');
    } catch {
      setStatus('Copy was blocked here. Select the backup JSON and copy it manually.');
    }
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
        <button type="button" className="secondary" disabled={!runs.length || reading} onClick={resetRuns}>Reset recent runs</button>
        <button type="button" className="secondary" onClick={onStats}>Stats</button>
        <button type="button" className="secondary" onClick={onBack}>Back to setup</button>
      </div>
      {backup && (
        <div>
          <p className="hint">If your backup didn’t download, copy the JSON below. You can restore it with Paste backup JSON.</p>
          <label htmlFor="run-backup">Backup JSON</label>
          <textarea id="run-backup" readOnly value={backup} rows={3} />
          <div className="row">
            <button type="button" className="secondary" onClick={() => void copyBackup()}>Copy backup JSON</button>
            <button type="button" className="secondary" onClick={() => setBackup('')}>Close backup</button>
          </div>
        </div>
      )}
      <label>
        Import runs
        <input type="file" accept=".json,application/json" disabled={reading} onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void read(file);
        }} />
      </label>
      <details>
        <summary>Paste backup JSON</summary>
        <textarea aria-label="Paste backup JSON" value={pasted} onChange={(event) => {
          setPasted(event.target.value);
          setPending(null);
        }} rows={3} />
        <button type="button" className="secondary" disabled={reading || !pasted.trim()} onClick={() => stageImport(pasted)}>
          Review pasted backup
        </button>
      </details>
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
