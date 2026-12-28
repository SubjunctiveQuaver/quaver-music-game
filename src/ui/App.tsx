import { useEffect, useMemo, useRef, useState } from 'react';
import type { Challenge } from '../engine/challenge';
import { generateSeed } from '../engine/rng';
import { GameSession } from '../engine/session';
import type { GameSettings } from '../engine/settings';
import type { Playlist, SourceKind } from '../engine/types';
import type { LocalLibrary } from '../import/local';
import { demoPlaylist } from '../import/songList';
import { LocalAudioAdapter } from '../playback/local';
import { ToneAdapter, type ToneSimulation } from '../playback/tone';
import { YouTubeAdapter } from '../playback/youtube';
import { Game } from './Game';
import { Results } from './Results';
import { Setup } from './Setup';
import { loadState, saveState } from './storage';
import { YouTubePanel } from './YouTubePanel';

type Screen = 'setup' | 'game' | 'results';

function challengeFromHash(): string {
  const match = /[#&]challenge=([^&]+)/.exec(window.location.hash);
  return match ? decodeURIComponent(match[1]) : '';
}

export default function App() {
  const initial = useMemo(loadState, []);
  const [source, setSource] = useState<SourceKind>(initial.source);
  const [tonePlaylist, setTonePlaylist] = useState<Playlist>(initial.tonePlaylist ?? demoPlaylist());
  const [youtubePlaylist, setYoutubePlaylist] = useState<Playlist | null>(initial.youtubePlaylist);
  const [localLibrary, setLocalLibrary] = useState<LocalLibrary | null>(null);
  const [youtubeUrl, setYoutubeUrl] = useState(initial.youtubeUrl);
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
  const initialChallengeText = useMemo(challengeFromHash, []);

  useEffect(() => {
    saveState({ source, settings, tonePlaylist, youtubePlaylist, youtubeUrl, simulation });
  }, [source, settings, tonePlaylist, youtubePlaylist, youtubeUrl, simulation]);

  const simulationRef = useRef(simulation);
  simulationRef.current = simulation;
  const localFiles = useRef(localLibrary?.files);
  localFiles.current = localLibrary?.files;
  const toneAdapter = useMemo(() => new ToneAdapter(() => simulationRef.current), []);
  const youtubeAdapter = useMemo(() => new YouTubeAdapter(), []);
  const localAdapter = useMemo(() => new LocalAudioAdapter((id) => localFiles.current?.get(id)), []);
  const adapters = { youtube: youtubeAdapter, local: localAdapter, tone: toneAdapter };

  const play = (playlist: Playlist, s: GameSettings, seed: string, possiblyDifferent: boolean) => {
    setSession(new GameSession(playlist, s, seed, { possiblyDifferent }));
    setSessionKey((k) => k + 1);
    setScreen('game');
  };

  const playlist = source === 'tone' ? tonePlaylist : source === 'youtube' ? youtubePlaylist : localLibrary?.playlist ?? null;

  return (
    <div className={source === 'youtube' ? 'app with-player' : 'app'}>
      <header className="app-head">
        <h1>
          <span aria-hidden="true">♪</span> Quaver
        </h1>
        <p>Name that song, fast.</p>
      </header>

      <main>
        {screen === 'setup' && (
          <Setup
            source={source}
            onSource={setSource}
            tonePlaylist={tonePlaylist}
            onTonePlaylist={setTonePlaylist}
            youtubePlaylist={youtubePlaylist}
            onYoutubePlaylist={setYoutubePlaylist}
            localPlaylist={localLibrary?.playlist ?? null}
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
            initialChallengeText={initialChallengeText}
            onStart={(seed, possiblyDifferent) => playlist && play(playlist, settings, seed, possiblyDifferent)}
          />
        )}
        {screen === 'game' && session && (
          <Game
            key={sessionKey}
            session={session}
            adapter={adapters[session.playlist.source]}
            onFinished={() => setScreen('results')}
          />
        )}
        {screen === 'results' && session && (
          <Results
            session={session}
            onReplay={() => play(session.playlist, session.settings, session.seed, session.possiblyDifferent)}
            onNewRound={() => {
              // A new round keeps the challenge's settings, which become your own.
              setChallenge(null);
              setOwnSettings(null);
              play(session.playlist, session.settings, generateSeed(), false);
            }}
            onSetup={() => setScreen('setup')}
          />
        )}
      </main>

      {source === 'youtube' && <YouTubePanel />}
    </div>
  );
}
