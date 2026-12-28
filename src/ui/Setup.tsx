import { useState } from 'react';
import { decodeChallenge, playlistFingerprint, type Challenge } from '../engine/challenge';
import { generateSeed } from '../engine/rng';
import { LENGTHS, PRESETS, validateSettings, type GameSettings } from '../engine/settings';
import { playableSongs, type Playlist, type SourceKind } from '../engine/types';
import { importLocalFiles, type LocalLibrary } from '../import/local';
import { demoPlaylist, parseSongLines, toneSong } from '../import/songList';
import { lookupAll, parsePlaylistId } from '../import/youtube';
import type { ToneSimulation } from '../playback/tone';
import { youtube } from '../playback/youtubeApi';
import { readChallengeLink } from './challengeLink';
import { HowToPlay } from './HowToPlay';
import { SettingsPanel } from './SettingsPanel';
import { SongEditor } from './SongEditor';

interface Props {
  source: SourceKind;
  onSource(s: SourceKind): void;
  debugMode: boolean;
  onDebugMode(enabled: boolean): void;
  tonePlaylist: Playlist;
  onTonePlaylist(p: Playlist): void;
  youtubePlaylist: Playlist | null;
  onYoutubePlaylist(p: Playlist): void;
  needsYoutubeImport: boolean;
  onYoutubeImported(): void;
  onLinkedPlaylist(id: string): void;
  localPlaylist: Playlist | null;
  onLocalLibrary(library: LocalLibrary): void;
  onLocalPlaylist(p: Playlist): void;
  youtubeUrl: string;
  onYoutubeUrl(u: string): void;
  settings: GameSettings;
  onSettings(s: GameSettings): void;
  simulation: ToneSimulation;
  onSimulation(s: ToneSimulation): void;
  challenge: Challenge | null;
  onChallenge(c: Challenge | null): void;
  initialChallengeText: string;
  invalidLinkedPlaylist: boolean;
  onStart(seed: string, possiblyDifferent: boolean): void;
}

export function describeSettings(s: GameSettings): string {
  const difficulty = s.difficulty === 'custom' ? 'Custom' : PRESETS[s.difficulty].label;
  const start = s.clipStart === 'random' ? 'seeded random start' : 'start of song';
  return `${difficulty} (${s.clipSec}s clip, ${s.windowSec}s to guess) · ${LENGTHS[s.length].label} · ${start}`;
}

export function Setup(props: Props) {
  const { source, settings, challenge } = props;
  const playlist = source === 'tone'
    ? props.tonePlaylist
    : source === 'youtube'
      ? props.needsYoutubeImport ? null : props.youtubePlaylist
      : props.localPlaylist;
  const playable = playlist ? playableSongs(playlist) : [];

  const [showSongs, setShowSongs] = useState(false);
  const [customText, setCustomText] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [localImportError, setLocalImportError] = useState<string | null>(null);
  const [challengeText, setChallengeText] = useState(props.initialChallengeText);
  const [challengeError, setChallengeError] = useState<string | null>(null);
  const [invalidLinkedPlaylist, setInvalidLinkedPlaylist] = useState(props.invalidLinkedPlaylist);
  const [mismatch, setMismatch] = useState(false);

  const importYouTube = async () => {
    setImportError(null);
    const listId = parsePlaylistId(props.youtubeUrl);
    if (!listId) {
      setImportError('Paste a YouTube or YouTube Music playlist link (it contains “list=”).');
      return;
    }
    try {
      setImportStatus('Loading playlist…');
      const ids = [...new Set(await youtube.loadPlaylistIds(listId))];
      setImportStatus(`Looking up song details… 0/${ids.length}`);
      const details = await lookupAll(ids, (done) => setImportStatus(`Looking up song details… ${done}/${ids.length}`));
      const previous =
        props.youtubePlaylist?.youtubeListId === listId ? new Map(props.youtubePlaylist.songs.map((s) => [s.id, s])) : new Map();
      const songs = ids.map((id, i) => {
        const kept = previous.get(id);
        if (kept && kept.title.trim()) return kept;
        const d = details[i];
        return {
          id,
          title: d.title ?? '',
          artist: d.artist ?? '',
          titleAliases: [],
          artistAliases: [],
          excluded: d.excluded ?? false,
          note: d.note,
        };
      });
      props.onYoutubePlaylist({ source: 'youtube', name: 'YouTube playlist', youtubeListId: listId, songs });
      props.onYoutubeImported();
      if (songs.some((s) => !s.excluded && !s.title.trim())) {
        setImportError('Some song details couldn’t be fetched. Open the song list to type titles, or fill them in bulk.');
      }
    } catch (e) {
      setImportError(e instanceof Error ? e.message : String(e));
    } finally {
      setImportStatus(null);
    }
  };

  const importLocal = async (files: File[]) => {
    setLocalImportError(null);
    setShowSongs(false);
    setMismatch(false);
    const progress = (done: number) => setImportStatus(`Reading audio tags… ${done}/${files.length}`);
    progress(0);
    try {
      props.onLocalLibrary(await importLocalFiles(files, progress));
    } catch (e) {
      setLocalImportError(`Could not import audio files: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setImportStatus(null);
    }
  };

  const applyCustomList = () => {
    const lines = parseSongLines(customText).filter((l) => l.title);
    if (!lines.length) return;
    props.onTonePlaylist({ source: 'tone', name: 'Custom list', songs: lines.map((l) => toneSong(l.title, l.artist)) });
    setCustomText('');
  };

  const loadChallenge = () => {
    if (importStatus) return;
    const link = readChallengeLink(challengeText);
    const decoded = decodeChallenge(link.code);
    if (!decoded.ok) {
      setChallengeError(decoded.error);
      return;
    }
    setChallengeError(null);
    setInvalidLinkedPlaylist(link.invalidPlaylist);
    setMismatch(false);
    if (link.playlistId) props.onLinkedPlaylist(link.playlistId);
    props.onChallenge(decoded.challenge);
  };

  const settingsErrors = validateSettings(settings);
  const canStart = playable.length > 0 && settingsErrors.length === 0 && !importStatus;

  const start = () => {
    if (!playlist || !canStart) return;
    if (!challenge) return props.onStart(generateSeed(), false);
    if (playlistFingerprint(playlist, playable) !== challenge.fingerprint) {
      setMismatch(true);
      return;
    }
    props.onStart(challenge.seed, false);
  };

  return (
    <div className="setup">
      <section className="card">
        <h2>1. Songs</h2>
        <div className="chips" role="group" aria-label="Song source">
          <button type="button" className={source === 'youtube' ? 'chip active' : 'chip'} onClick={() => props.onSource('youtube')}>
            YouTube playlist
          </button>
          <button type="button" className={source === 'local' ? 'chip active' : 'chip'} onClick={() => props.onSource('local')}>
            Local audio
          </button>
          {props.debugMode && (
            <button type="button" className={source === 'tone' ? 'chip active' : 'chip'} onClick={() => props.onSource('tone')}>
              Test tones
            </button>
          )}
        </div>

        {source === 'youtube' ? (
          <div className="source-body">
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                void importYouTube();
              }}
            >
              <input
                className="grow"
                aria-label="YouTube playlist link"
                placeholder="https://youtube.com/playlist?list=…"
                value={props.youtubeUrl}
                onChange={(e) => props.onYoutubeUrl(e.target.value)}
              />
              <button type="submit" disabled={!!importStatus}>
                {playlist ? 'Re-import' : 'Import'}
              </button>
            </form>
            <p className="hint">
              Playlists must be public or unlisted, and only embeddable videos can be played.
            </p>
            {props.needsYoutubeImport && <p className="hint">Import the linked playlist before starting.</p>}
          </div>
        ) : source === 'local' ? (
          <div className="source-body">
            <label>
              Choose audio files{' '}
              <input
                type="file"
                accept="audio/*,.m4a,.flac"
                multiple
                disabled={!!importStatus}
                onChange={(e) => {
                  const files = Array.from(e.currentTarget.files ?? []);
                  e.currentTarget.value = '';
                  if (files.length) void importLocal(files);
                }}
              />
            </label>
            <p className="hint">
              Choose audio files from your device to play. Quaver reads title and artist tags or filenames like
              Title - Artist.mp3. Files stay in this tab and are never uploaded. A new selection replaces the list.
            </p>
          </div>
        ) : (
          <div className="source-body">
            <p className="hint">
              Generated melodies stand in for real songs, so you can try the game and its timing. Each song has its own tune.
            </p>
            <details>
              <summary>Use your own song list</summary>
              <p className="hint">One “Title - Artist” per line. Good for testing answer matching.</p>
              <textarea rows={5} value={customText} onChange={(e) => setCustomText(e.target.value)} placeholder={'Hello - Adele\nYesterday - The Beatles'} />
              <div className="row">
                <button type="button" onClick={applyCustomList} disabled={!customText.trim()}>
                  Use this list
                </button>
                <button type="button" className="secondary" onClick={() => props.onTonePlaylist(demoPlaylist())}>
                  Reset to demo
                </button>
              </div>
            </details>
            <details>
              <summary>Developer: simulate playback problems</summary>
              <label className="check">
                <input
                  type="checkbox"
                  checked={props.simulation.buffering}
                  onChange={(e) => props.onSimulation({ ...props.simulation, buffering: e.target.checked })}
                />
                Buffer for 2 seconds during each clip (clock pauses)
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={props.simulation.failure}
                  onChange={(e) => props.onSimulation({ ...props.simulation, failure: e.target.checked })}
                />
                Fail the first load of each song (test Retry)
              </label>
            </details>
          </div>
        )}

        {importStatus && <p className="status" role="status">{importStatus}</p>}
        {source === 'youtube' && importError && <p className="error">{importError}</p>}
        {source === 'local' && localImportError && <p className="error" role="alert">{localImportError}</p>}

        {playlist && (
          <div className="song-summary">
            <p>
              <strong>{playable.length}</strong> playable song{playable.length === 1 ? '' : 's'} in “{playlist.name}”
              {playlist.songs.length > playable.length && <> · {playlist.songs.length - playable.length} left out</>}
            </p>
            <button type="button" className="secondary" onClick={() => setShowSongs((v) => !v)} aria-expanded={showSongs}>
              {showSongs ? 'Hide song list' : 'Review song list (shows answers)'}
            </button>
          </div>
        )}
        {playlist && showSongs && (
          <SongEditor
            songs={playlist.songs}
            showVideoLinks={playlist.source === 'youtube'}
            onChange={(songs) => {
              const update = { ...playlist, songs };
              if (source === 'tone') props.onTonePlaylist(update);
              else if (source === 'youtube') props.onYoutubePlaylist(update);
              else props.onLocalPlaylist(update);
            }}
          />
        )}
      </section>

      <section className="card">
        <h2>2. Settings</h2>
        {challenge && (
          <p className="banner">
            <span>
              <strong>Set by challenge.</strong> Your own settings are replaced until you clear the challenge.
            </span>
          </p>
        )}
        <SettingsPanel settings={settings} disabled={!!challenge} onChange={props.onSettings} />
      </section>

      <section className="card">
        <h2>3. Play</h2>
        <HowToPlay />
        <div className="challenge">
          {challenge ? (
            <div className="banner">
              <span>
                <strong>Challenge loaded.</strong> This challenge sets: {describeSettings(challenge.settings)}. Your own settings are
                replaced; clearing the challenge restores them. Use the same playlist as the sender.
              </span>
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  props.onChallenge(null);
                  setMismatch(false);
                }}
              >
                Clear challenge
              </button>
            </div>
          ) : (
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                loadChallenge();
              }}
            >
              <input
                className="grow"
                aria-label="Challenge code"
                placeholder="Have a challenge code? e.g. Q2-7KD2M9QX-M03030RR-1a2b3c4d"
                value={challengeText}
                onChange={(e) => setChallengeText(e.target.value)}
              />
              <button type="submit" className="secondary" disabled={!challengeText.trim() || !!importStatus}>
                Load challenge
              </button>
            </form>
          )}
          {challengeError && <p className="error">{challengeError}</p>}
          {invalidLinkedPlaylist && <p className="error" role="alert">The shared YouTube playlist ID is invalid. Enter the playlist separately.</p>}
        </div>

        {mismatch && challenge && (
          <div className="warning" role="alert">
            <p>
              <strong>This playlist doesn’t match the challenge.</strong> Songs may have been added, removed or left out, so your
              round may differ from the sender’s. Results will be marked “possibly different round”.
            </p>
            <div className="row">
              <button type="button" disabled={!canStart} onClick={() => props.onStart(challenge.seed, true)}>
                Play anyway
              </button>
              <button type="button" className="secondary" onClick={() => setMismatch(false)}>
                Cancel
              </button>
            </div>
          </div>
        )}

        {settingsErrors.map((e) => (
          <p className="error" key={e}>
            {e}
          </p>
        ))}
        {!playable.length && <p className="hint">Add some songs above to start.</p>}
        {!mismatch && (
          <button type="button" className="primary big" disabled={!canStart} onClick={start}>
            {challenge ? 'Start challenge' : 'Start game'}
          </button>
        )}
      </section>
      <section className="card">
        <h2>Where Quaver began</h2>
        <p>
          Quaver grew out of a game played by Melbourne High School students who raced to name songs from a playlist
          of music they knew in common. It’s still about testing how well you know the music you love, from familiar
          favourites to deep cuts.
        </p>
      </section>
      <footer>
        <label>
          <input type="checkbox" checked={props.debugMode} onChange={(e) => props.onDebugMode(e.currentTarget.checked)} />
          {' '}Debug mode (show Test tones)
        </label>
      </footer>
    </div>
  );
}
