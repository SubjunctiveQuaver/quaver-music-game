import { describe, expect, it } from 'vitest';
import type { SongResult } from './round';
import { DEFAULT_SETTINGS, validateSettings, withCustomClip, withCustomWindow, withDifficulty } from './settings';
import { formatPoints, formatSharedSongResult, timeBar, timeBarEmoji } from './timeBar';

describe('settings', () => {
  it('has valid presets, including Hardcore 1/15 and Impossible 0.5/15', () => {
    expect(withDifficulty(DEFAULT_SETTINGS, 'hardcore')).toMatchObject({ clipSec: 1, windowSec: 15 });
    expect(withDifficulty(DEFAULT_SETTINGS, 'impossible')).toMatchObject({ clipSec: 0.5, windowSec: 15 });
    for (const d of ['peaceful', 'easy', 'medium', 'hard', 'hardcore', 'impossible'] as const) {
      expect(validateSettings(withDifficulty(DEFAULT_SETTINGS, d))).toEqual([]);
    }
  });

  it('allows a 0.5s custom clip, otherwise whole seconds, and 5–60s guessing time', () => {
    const custom = withDifficulty(DEFAULT_SETTINGS, 'custom');
    expect(withCustomClip(custom, 0.5).clipSec).toBe(0.5);
    expect(withCustomClip(custom, 1.5).clipSec).toBe(2);
    expect(validateSettings({ ...custom, clipSec: 1.5 })).not.toEqual([]);
    expect(withCustomWindow(custom, 2).windowSec).toBe(5);
    expect(validateSettings({ ...custom, clipSec: 1, windowSec: 4 })).not.toEqual([]);
    expect(withCustomWindow({ ...custom, clipSec: 20 }, 10)).toMatchObject({ windowSec: 10, clipSec: 10 });
  });
});

describe('time bars', () => {
  const solved = (titleAtMs: number): SongResult => ({
    songId: 's', ending: 'solved', elapsedMs: titleAtMs, points: 0, artistPoints: null, artistAtMs: null, titleAtMs, replays: 0,
  });

  it('shows time left in sixths, coloured by speed', () => {
    expect(timeBarEmoji(timeBar(solved(4200), 30))).toBe('🟩🟩🟩🟩🟩🟩');
    expect(timeBarEmoji(timeBar(solved(10000), 30))).toBe('🟩🟩🟩🟩⬛⬛');
    expect(timeBarEmoji(timeBar(solved(12600), 30))).toBe('🟨🟨🟨🟨⬛⬛');
    expect(timeBarEmoji(timeBar(solved(20000), 30))).toBe('🟨🟨⬛⬛⬛⬛');
    expect(timeBarEmoji(timeBar(solved(27100), 30))).toBe('🟥⬛⬛⬛⬛⬛');
  });

  it('is all black without a title', () => {
    const artistOnly: SongResult = { ...solved(0), ending: 'timeout', titleAtMs: null, artistPoints: 190 };
    expect(timeBarEmoji(timeBar(artistOnly, 30))).toBe('⬛⬛⬛⬛⬛⬛');
    expect(timeBarEmoji(timeBar(null, 30))).toBe('⬛⬛⬛⬛⬛⬛');
  });

  it('shares colour bars and solve times, but never shows a skip time', () => {
    const title = { ...solved(12600), points: 580 };
    const skip: SongResult = { ...title, ending: 'skipped', titleAtMs: null, artistPoints: 175, points: 175 };
    expect(formatSharedSongResult(title, 30)).toBe('🟨🟨🟨🟨⬛⬛ 12.6s · 580');
    expect(formatSharedSongResult(skip, 30)).toBe('⬛⬛⬛⬛⬛⬛ skipped · 🎤 artist · 175');
  });

  it('formats points with thousands separators', () => {
    expect(formatPoints(6735)).toBe('6,735');
    expect(formatPoints(10000)).toBe('10,000');
    expect(formatPoints(860)).toBe('860');
  });
});
