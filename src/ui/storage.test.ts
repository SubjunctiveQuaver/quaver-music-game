import { afterEach, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '../engine/settings';
import { loadState } from './storage';

afterEach(() => vi.unstubAllGlobals());

it.each([null, 'tone', 'youtube'] as const)('loads a usable source on reload (%s)', (source) => {
  const tonePlaylist = { source: 'tone', name: 'Saved list', songs: [{ id: '1', title: 'One' }] };
  vi.stubGlobal('localStorage', { getItem: () => source === null ? null : JSON.stringify({ source, tonePlaylist }) });
  const state = loadState();
  expect(state.source).toBe(source === 'youtube' ? 'youtube' : 'local');
  expect(state.tonePlaylist).toEqual(source === null ? null : tonePlaylist);
});

it.each([
  ['hardcore', 1, 2],
  ['impossible', 0.5, 1],
  ['custom', 0.5, 0.5],
] as const)('loads saved %s preferences without resetting unrelated choices', (difficulty, clipSec, expectedClipSec) => {
  const settings = { ...DEFAULT_SETTINGS, difficulty, clipSec, windowSec: 15, length: 'short', clipStart: 'beginning' };
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ settings }) });
  expect(loadState().settings).toEqual({ ...settings, clipSec: expectedClipSec });
});
