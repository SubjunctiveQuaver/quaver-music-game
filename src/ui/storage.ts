import { DEFAULT_SETTINGS, upgradeLegacyPreset, validateSettings, type GameSettings } from '../engine/settings';
import type { Playlist, SourceKind } from '../engine/types';
import type { ToneSimulation } from '../playback/tone';

export interface StoredState {
  source: SourceKind;
  settings: GameSettings;
  tonePlaylist: Playlist | null;
  youtubePlaylist: Playlist | null;
  youtubeUrl: string;
  simulation: ToneSimulation;
}

const KEY = 'quaver.v1';

function isPlaylist(value: unknown, source: SourceKind): value is Playlist {
  const p = value as Playlist;
  return !!p && p.source === source && Array.isArray(p.songs) && p.songs.every((s) => typeof s?.id === 'string' && typeof s.title === 'string');
}

export function loadState(): StoredState {
  let raw: Partial<StoredState> = {};
  try {
    raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
  } catch {
    raw = {};
  }
  const savedSettings = raw.settings && upgradeLegacyPreset(raw.settings);
  const settings = savedSettings && validateSettings(savedSettings).length === 0 ? savedSettings : DEFAULT_SETTINGS;
  return {
    source: raw.source === 'youtube' || raw.source === 'local' ? raw.source : 'tone',
    settings,
    tonePlaylist: isPlaylist(raw.tonePlaylist, 'tone') ? raw.tonePlaylist : null,
    youtubePlaylist: isPlaylist(raw.youtubePlaylist, 'youtube') ? raw.youtubePlaylist : null,
    youtubeUrl: typeof raw.youtubeUrl === 'string' ? raw.youtubeUrl : '',
    simulation: { buffering: !!raw.simulation?.buffering, failure: !!raw.simulation?.failure },
  };
}

export function saveState(state: StoredState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage may be unavailable (private mode, quota); the game still works.
  }
}
