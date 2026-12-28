import { afterEach, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '../engine/settings';
import { loadState } from './storage';

afterEach(() => vi.unstubAllGlobals());

it.each([
  ['hardcore', 1, 2],
  ['impossible', 0.5, 1],
  ['custom', 0.5, 0.5],
] as const)('loads saved %s preferences without resetting unrelated choices', (difficulty, clipSec, expectedClipSec) => {
  const settings = { ...DEFAULT_SETTINGS, difficulty, clipSec, windowSec: 15, length: 'short', clipStart: 'beginning' };
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ settings }) });
  expect(loadState().settings).toEqual({ ...settings, clipSec: expectedClipSec });
});
