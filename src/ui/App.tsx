import { useEffect, useMemo, useRef, useState } from 'react';
import { decodeChallenge, playlistFingerprint, type Challenge } from '../engine/challenge';
import { generateSeed } from '../engine/rng';
import { decodeRunArchive, encodeRunArchive, mergeRuns, snapshotRun, type SavedRun } from '../engine/runArchive';
import { GameSession } from '../engine/session';
import type { GameSettings } from '../engine/settings';
import { playableSongs, type Playlist, type SourceKind } from '../engine/types';
import type { LocalLibrary } from '../import/local';
import { demoPlaylist } from '../import/songList';
import { LocalAudioAdapter } from '../playback/local';
import { ToneAdapter, type ToneSimulation } from '../playback/tone';
import { YouTubeAdapter } from '../playback/youtube';
import { readChallengeLink, youtubePlaylistUrl } from './challengeLink';
import { Game } from './Game';
import { RecentRuns } from './RecentRuns';
import { Results } from './Results';
import { Setup } from './Setup';
import { Stats } from './Stats';
import { loadState, saveState } from './storage';
import { YouTubePanel } from './YouTubePanel';

type Screen = 'setup' | 'game' | 'results' | 'history' | 'saved-result' | 'stats';
const RUNS_KEY = 'quaver-runs-v1';

function loadRuns(): { runs: SavedRun[]; error: string; unreadable: boolean } {
  try {
    const raw = localStorage.getItem(RUNS_KEY);
    if (raw === null) return { runs: [], error: '', unreadable: false };
    const saved = decodeRunArchive(raw);
    return saved.ok
      ? { runs: saved.runs, error: '', unreadable: false }
      : { runs: [], error: `Couldn’t load saved runs: ${saved.error}`, unreadable: true };
  } catch {
    return { runs: [], error: 'This browser blocked access to saved runs.', unreadable: true };
  }
}

export default function App() {
  const initial = useMemo(loadState, []);
  const entry = useMemo(() => readChallengeLink(window.location.hash), []);
  const linkedId = entry.playlistId && decodeChallenge(entry.code).ok ? entry.playlistId : null;
  const [needsYoutubeImport, setNeedsYoutubeImport] = useState(!!linkedId);
  const [source, setSource] = useState<SourceKind>(linkedId ? 'youtube' : initial.source);
  const [debugMode, setDebugMode] = useState(false);
  const [tonePlaylist, setTonePlaylist] = useState<Playlist>(initial.tonePlaylist ?? demoPlaylist());
  const [youtubePlaylist, setYoutubePlaylist] = useState<Playlist | null>(initial.youtubePlaylist);
  const [localLibrary, setLocalLibrary] = useState<LocalLibrary | null>(null);
  const [youtubeUrl, setYoutubeUrl] = useState(linkedId ? youtubePlaylistUrl(linkedId) : initial.youtubeUrl);
  const [settings, setSettings] = useState<GameSettings>(initial.settings);
  const [simulation, setSimulation] = useState<ToneSimulation>(initial.simulation);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  // Settings from before a challenge was loaded, restored when it is cleared.
  const [ownSettings, setOwnSettings] = useState<GameSettings | null>(null);

  const applyChallenge = (c: Challenge | null) => {
    if (c) {
      if (!challenge) setOwnSettings(settings);
      setSettings(c.settings);
    } else if (ownSettings) {
      setSettings(ownSettings);
      setOwnSettings(null);
    }
    setChallenge(c);
  };
  const [session, setSession] = useState<GameSession | null>(null);
  const [sessionKey, setSessionKey] = useState(0);
  const [screen, setScreen] = useState<Screen>('setup');
  const [statsBack, setStatsBack] = useState<'setup' | 'history'>('setup');
  const [setupNotice, setSetupNotice] = useState('');
  const [archive, setArchive] = useState(loadRuns);
  const [run, setRun] = useState<SavedRun | null>(null);
  const savedSource = useRef({ source: initial.source, youtubeUrl: initial.youtubeUrl });

  const openStats = (back: 'setup' | 'history') => {
    setStatsBack(back);
    setScreen('stats');
  };

  useEffect(() => {
    if (!needsYoutubeImport) savedSource.current = { source, youtubeUrl };
    else if (source !== 'youtube') savedSource.current.source = source;
    saveState({ ...savedSource.current, settings, tonePlaylist, youtubePlaylist, simulation });
  }, [source, settings, tonePlaylist, youtubePlaylist, youtubeUrl, simulation, needsYoutubeImport]);

  const simulationRef = useRef(simulation);
  simulationRef.current = simulation;
  const localFiles = useRef(localLibrary?.files);
  localFiles.current = localLibrary?.files;
  const toneAdapter = useMemo(() => new ToneAdapter(() => simulationRef.current), []);
  const youtubeAdapter = useMemo(() => new YouTubeAdapter(), []);
  const localAdapter = useMemo(() => new LocalAudioAdapter((id) => localFiles.current?.get(id)), []);
  const adapters = { youtube: youtubeAdapter, local: localAdapter, tone: toneAdapter };

  const play = (playlist: Playlist, s: GameSettings, seed: string, possiblyDifferent: boolean) => {
    setSetupNotice('');
    setSession(new GameSession(playlist, s, seed, { possiblyDifferent }));
    setSessionKey((k) => k + 1);
    setScreen('game');
  };

  const playlists: Record<SourceKind, Playlist | null> = {
    tone: tonePlaylist,
    youtube: youtubePlaylist,
    local: localLibrary?.playlist ?? null,
  };
  const playlist = playlists[source];

  const playAgain = (p: Playlist, s: GameSettings) => {
    setChallenge(null);
    setOwnSettings(null);
    setSettings(s);
    play(p, s, generateSeed(), false);
  };

  const playSavedRun = (saved: SavedRun) => {
    const decoded = decodeChallenge(saved.code);
    if (!decoded.ok) {
      setSetupNotice(decoded.error);
      setScreen('setup');
      return;
    }
    const savedPlaylist = playlists[saved.source];
    const { settings: savedSettings, fingerprint } = decoded.challenge;
    if (saved.source === 'tone') setDebugMode(true);
    setSource(saved.source);
    if (savedPlaylist && playlistFingerprint(savedPlaylist, playableSongs(savedPlaylist)) === fingerprint) {
      playAgain(savedPlaylist, savedSettings);
      return;
    }
    setChallenge(null);
    setOwnSettings(null);
    setSettings(savedSettings);
    setSetupNotice(saved.source === 'local'
      ? 'The saved settings are ready. Select the original audio files or choose a different source to play again.'
      : 'The saved settings are ready. Load the original playlist or choose another to play again.');
    setScreen('setup');
  };

  const storeRuns = (runs: SavedRun[]) => {
    try {
      localStorage.setItem(RUNS_KEY, encodeRunArchive(runs));
      setArchive({ runs, error: '', unreadable: false });
      return true;
    } catch {
      setArchive({ ...archive, error: 'Couldn’t save recent runs in this browser. Your saved archive was not changed.' });
      return false;
    }
  };

  const finish = (finished: GameSession) => {
    const saved = snapshotRun(finished);
    const runs = mergeRuns(archive.runs, [saved]);
    if (archive.unreadable || !storeRuns(runs)) {
      setArchive({ ...archive, runs, error: 'Recent runs couldn’t be saved automatically. You can export the runs shown here before closing Quaver.' });
    }
    setRun(saved);
    setScreen('results');
  };

  return (
    <div className={source === 'youtube' ? 'app with-player' : 'app'}>
      <header className="app-head">
        <h1>
          <span aria-hidden="true">♪</span> Quaver
        </h1>
        <p>Name that song, fast.</p>
      </header>

      <main>
        {archive.error && (screen === 'history' || screen === 'results' || screen === 'stats') && <p className="error" role="alert">{archive.error}</p>}
        {screen === 'setup' && (
          <>
            <div className="row">
              <button type="button" className="secondary" onClick={() => setScreen('history')}>Recent runs</button>
              <button type="button" className="secondary" onClick={() => openStats('setup')}>Stats</button>
            </div>
            {setupNotice && <p className="banner" role="status">{setupNotice}</p>}
            <Setup
              source={source}
              onSource={setSource}
              debugMode={debugMode}
              onDebugMode={(enabled) => {
                setDebugMode(enabled);
                if (!enabled && source === 'tone') setSource('local');
              }}
              tonePlaylist={tonePlaylist}
              onTonePlaylist={setTonePlaylist}
              youtubePlaylist={youtubePlaylist}
              onYoutubePlaylist={setYoutubePlaylist}
              needsYoutubeImport={needsYoutubeImport}
              onYoutubeImported={() => setNeedsYoutubeImport(false)}
              onLinkedPlaylist={(id) => {
                setSource('youtube');
                setYoutubeUrl(youtubePlaylistUrl(id));
                setNeedsYoutubeImport(true);
              }}
              localPlaylist={playlists.local}
              onLocalLibrary={setLocalLibrary}
              onLocalPlaylist={(updated) => setLocalLibrary((library) => library && { ...library, playlist: updated })}
              youtubeUrl={youtubeUrl}
              onYoutubeUrl={setYoutubeUrl}
              settings={settings}
              onSettings={setSettings}
              simulation={simulation}
              onSimulation={setSimulation}
              challenge={challenge}
              onChallenge={applyChallenge}
              initialChallengeText={entry.code}
              invalidLinkedPlaylist={entry.invalidPlaylist}
              onStart={(seed, possiblyDifferent) => {
                if (playlist && (source !== 'youtube' || !needsYoutubeImport)) play(playlist, settings, seed, possiblyDifferent);
              }}
            />
          </>
        )}
        {screen === 'game' && session && (
          <Game
            key={sessionKey}
            session={session}
            adapter={adapters[session.playlist.source]}
            onFinished={() => finish(session)}
          />
        )}
        {screen === 'results' && session && run && (
          <Results
            key={run.id}
            run={run}
            onReplay={() => play(session.playlist, session.settings, session.seed, session.possiblyDifferent)}
            onPlayAgain={() => playAgain(session.playlist, session.settings)}
            onSetup={() => setScreen('setup')}
            onHistory={() => setScreen('history')}
          />
        )}
        {screen === 'history' && (
          <RecentRuns
            runs={archive.runs}
            onChange={(runs) => {
              if (archive.unreadable && !window.confirm('Quaver could not read the saved archive. Saving these changes may overwrite it. Continue?')) return false;
              return storeRuns(runs);
            }}
            onOpen={(saved) => { setRun(saved); setScreen('saved-result'); }}
            onStats={() => openStats('history')}
            onBack={() => setScreen('setup')}
          />
        )}
        {screen === 'saved-result' && run && (
          <Results
            key={run.id}
            run={run}
            onPlayAgain={() => playSavedRun(run)}
            onSetup={() => setScreen('setup')}
            onHistory={() => setScreen('history')}
          />
        )}
        {screen === 'stats' && (
          <Stats
            runs={archive.runs}
            archiveUnavailable={archive.unreadable}
            backLabel={statsBack === 'history' ? 'Back to recent runs' : 'Back to setup'}
            onBack={() => setScreen(statsBack)}
          />
        )}
      </main>

      {source === 'youtube' && <YouTubePanel duringGame={screen === 'game'} />}
    </div>
  );
}
