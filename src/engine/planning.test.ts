import { describe, expect, it } from 'vitest';
import { decodeChallenge, encodeChallenge, playlistFingerprint } from './challenge';
import { clipStartSeconds, planRound } from './planning';
import { DEFAULT_SETTINGS, type GameSettings } from './settings';
import type { Playlist, Song } from './types';

const songs: Song[] = Array.from({ length: 30 }, (_, i) => ({
  id: `id${String(i).padStart(2, '0')}`,
  title: `Song ${i}`,
  artist: 'Artist',
  titleAliases: [],
  artistAliases: [],
  durationSec: 200,
}));
const playlist: Playlist = { source: 'tone', name: 'Test', songs };

describe('planRound', () => {
  it('is deterministic for a seed and independent of playlist order', () => {
    const a = planRound(songs, DEFAULT_SETTINGS, 'SEED1');
    const b = planRound([...songs].reverse(), DEFAULT_SETTINGS, 'SEED1');
    expect(a).toEqual(b);
    expect(a.songs).toHaveLength(10);
    expect(planRound(songs, DEFAULT_SETTINGS, 'SEED2').songs).not.toEqual(a.songs);
  });

  it('uses every song when the playlist is shorter than the chosen length', () => {
    const plan = planRound(songs.slice(0, 7), { ...DEFAULT_SETTINGS, length: 'long' }, 'X');
    expect(plan.songs).toHaveLength(7);
    expect(plan.shortPlaylist).toBe(true);
    expect(planRound(songs, { ...DEFAULT_SETTINGS, length: 'all' }, 'X').songs).toHaveLength(30);
  });

  it('starts at the beginning when Beginning is chosen', () => {
    const plan = planRound(songs, { ...DEFAULT_SETTINGS, clipStart: 'beginning' }, 'X');
    expect(plan.songs.every((s) => s.offsetFraction === 0)).toBe(true);
  });
});

describe('clipStartSeconds', () => {
  it('keeps the clip inside the song', () => {
    expect(clipStartSeconds(0.999, 200, 15)).toBe(185);
    expect(clipStartSeconds(0, 200, 15)).toBe(0);
    expect(clipStartSeconds(0.5, 10, 15)).toBe(0);
    expect(clipStartSeconds(0.5, undefined, 15)).toBe(0);
  });
});

describe('challenge codes', () => {
  const settings: GameSettings = { difficulty: 'custom', clipSec: 7, windowSec: 45, length: 'all', clipStart: 'beginning' };

  it('round-trips seed, settings and fingerprint', () => {
    const fingerprint = playlistFingerprint(playlist, songs);
    const code = encodeChallenge({ seed: '7KD2M9QX', settings, fingerprint });
    expect(code).toMatch(/^Q2-7KD2M9QX-C01445AB-[0-9a-f]{8}$/);
    expect(decodeChallenge(code)).toEqual({ ok: true, challenge: { seed: '7KD2M9QX', settings, fingerprint } });
    expect(decodeChallenge(`https://example.test/#challenge=${code}`).ok).toBe(true);
  });

  it.each([
    ['hardcore', 1, 'X002'],
    ['hardcore', 2, 'X004'],
    ['impossible', 0.5, 'I001'],
    ['impossible', 1, 'I002'],
    ['custom', 0.5, 'C001'],
  ] as const)('round-trips %s with a %ss clip without changing its Q2 code', (difficulty, clipSec, timing) => {
    const challenge = {
      seed: 'ABC',
      settings: { ...DEFAULT_SETTINGS, difficulty, clipSec, windowSec: 15 },
      fingerprint: '00000000',
    };
    const code = `Q2-ABC-${timing}15RR-00000000`;
    expect(decodeChallenge(code)).toEqual({ ok: true, challenge });
    expect(encodeChallenge(challenge)).toBe(code);
  });

  it('rejects malformed codes, old or newer versions and invalid timings', () => {
    expect(decodeChallenge('hello').ok).toBe(false);
    expect(decodeChallenge('Q1-ABC-M1530RR-00000000')).toMatchObject({ ok: false, error: expect.stringContaining('older') });
    expect(decodeChallenge('Q3-ABC-M03030RR-00000000')).toMatchObject({ ok: false, error: expect.stringContaining('newer') });
    expect(decodeChallenge('Q2-ABC-C06010RR-00000000').ok).toBe(false); // clip longer than guessing time
    expect(decodeChallenge('Q2-ABC-C00304RR-00000000').ok).toBe(false); // guessing time under 5s
    expect(decodeChallenge('Q2-ABC-C00330RR-00000000').ok).toBe(false); // 1.5s clips aren't allowed
    expect(decodeChallenge('Q2-ABC-M01030RR-00000000').ok).toBe(false); // doesn't match Medium
    expect(decodeChallenge('Q2-ABC-X00230RR-00000000').ok).toBe(false); // legacy clip with the wrong window
    expect(decodeChallenge('Q2-ABC-I00415RR-00000000').ok).toBe(false); // neither legacy nor current Impossible
  });

  it('fingerprints the song set regardless of order or edited titles', () => {
    const edited = songs.map((s) => ({ ...s, title: s.title + '!' })).reverse();
    expect(playlistFingerprint(playlist, edited)).toBe(playlistFingerprint(playlist, songs));
    expect(playlistFingerprint(playlist, songs.slice(1))).not.toBe(playlistFingerprint(playlist, songs));
  });
});
