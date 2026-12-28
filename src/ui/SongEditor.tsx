import { useState } from 'react';
import type { Song } from '../engine/types';
import { parseAliases, parseSongLines } from '../import/songList';

interface Props {
  songs: Song[];
  showVideoLinks: boolean;
  onChange(songs: Song[]): void;
}

/** Review and correct answers. Shows every title, so it is collapsed by default. */
export function SongEditor({ songs, showVideoLinks, onChange }: Props) {
  const [bulk, setBulk] = useState('');

  const update = (index: number, patch: Partial<Song>) =>
    onChange(songs.map((s, i) => (i === index ? { ...s, ...patch } : s)));

  const fillRows = () => {
    const lines = parseSongLines(bulk);
    onChange(songs.map((s, i) => (lines[i] ? { ...s, title: lines[i].title, artist: lines[i].artist } : s)));
    setBulk('');
  };

  return (
    <div className="song-editor">
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th title="Include in rounds">Use</th>
              <th>#</th>
              <th>Title</th>
              <th>Artist</th>
              <th>Title aliases</th>
              <th>Artist aliases</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {songs.map((s, i) => (
              <tr key={s.id} className={s.excluded ? 'excluded' : ''}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`Include song ${i + 1}`}
                    checked={!s.excluded}
                    onChange={(e) => update(i, { excluded: !e.target.checked })}
                  />
                </td>
                <td>
                  {showVideoLinks ? (
                    <a href={`https://www.youtube.com/watch?v=${s.id}`} target="_blank" rel="noreferrer" title="Open on YouTube">
                      {i + 1}
                    </a>
                  ) : (
                    i + 1
                  )}
                </td>
                <td>
                  <input aria-label="Title" value={s.title} placeholder="Title (required)" onChange={(e) => update(i, { title: e.target.value })} />
                </td>
                <td>
                  <input aria-label="Artist" value={s.artist} onChange={(e) => update(i, { artist: e.target.value })} />
                </td>
                <td>
                  <AliasInput label="Title aliases" values={s.titleAliases} onChange={(titleAliases) => update(i, { titleAliases })} />
                </td>
                <td>
                  <AliasInput label="Artist aliases" values={s.artistAliases} onChange={(artistAliases) => update(i, { artistAliases })} />
                </td>
                <td className="note">{s.title.trim() ? (s.note ?? '') : 'Needs a title'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details className="bulk">
        <summary>Fill titles in bulk</summary>
        <p className="hint">One “Title - Artist” per line, in playlist order. Row 1 gets line 1, and so on.</p>
        <textarea rows={5} value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder={'Hello - Adele\nYesterday - The Beatles'} />
        <button type="button" onClick={fillRows} disabled={!bulk.trim()}>
          Fill rows
        </button>
      </details>
    </div>
  );
}

/** Comma-separated aliases; keeps the raw text while typing. */
function AliasInput({ label, values, onChange }: { label: string; values: string[]; onChange(v: string[]): void }) {
  const [text, setText] = useState(values.join(', '));
  return (
    <input
      aria-label={label}
      value={text}
      placeholder="comma, separated"
      onChange={(e) => {
        setText(e.target.value);
        onChange(parseAliases(e.target.value));
      }}
    />
  );
}
