import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import App from './App';
import { challengeLink, readChallengeLink } from './challengeLink';
import { YouTubePanel } from './YouTubePanel';

const code = 'Q2-7KD2M9QX-M03030RR-1a2b3c4d';
const base = 'https://subjunctivequaver.github.io/apps/quaver-music-game/';
const playlistId = 'PLNwH7dk1uNLdz8Xitmd-lRfg3pqrxSFlX';

afterEach(() => vi.unstubAllGlobals());

it('opens a Pages challenge link with local audio and keeps test tones out of the default setup', () => {
  vi.stubGlobal('window', {
    location: new URL(challengeLink(base, code)),
  });
  vi.stubGlobal('localStorage', { getItem: () => null });

  const page = renderToStaticMarkup(createElement(App));
  expect(page).toContain('Choose audio files');
  expect(page).toMatch(/>YouTube playlist<\/button><button[^>]*class="chip active">Local audio/);
  expect(page).not.toContain('Eyes up!');
  expect(page).toContain('Debug mode (show Test tones)');
  expect(page).not.toContain('>Test tones</button>');
  expect(page).toContain(`value="${code}"`);
});

it('puts the spoiler warning before the player and adds room only during a game', () => {
  const setup = renderToStaticMarkup(createElement(YouTubePanel, { duringGame: false }));
  const game = renderToStaticMarkup(createElement(YouTubePanel, { duringGame: true }));
  expect(setup).not.toContain('yt-panel-in-game');
  expect(game).toContain('yt-panel-in-game');
  expect(game).toMatch(/<h2>Eyes up!<\/h2>.*Honour system: this player may show the song\. Look away while you guess, or press <strong>Skip \/ saw it<\/strong>.*<div class="yt-frame"/);
});

it('prefills the linked playlist but requires import instead of starting with stale saved songs', () => {
  vi.stubGlobal('window', { location: new URL(challengeLink(base, code, playlistId)) });
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => key === 'quaver.v1' ? JSON.stringify({
      source: 'local',
      youtubePlaylist: { source: 'youtube', name: 'Stale list', youtubeListId: 'PLStaleList', songs: [{ id: 'old', title: 'Old song' }] },
    }) : null,
  });
  const page = renderToStaticMarkup(createElement(App));
  expect(page).toContain(`value="https://www.youtube.com/playlist?list=${playlistId}"`);
  expect(page).toContain(`value="${code}"`);
  expect(page).not.toContain('Stale list');
  expect(page).toMatch(/<button[^>]*disabled="">Start game<\/button>/);
});

it('keeps plain links compatible and rejects an invalid optional playlist ID', () => {
  expect(challengeLink(base, code)).toBe(`${base}#challenge=${code}`);
  expect(readChallengeLink(challengeLink(base, code, playlistId))).toEqual({ code, playlistId, invalidPlaylist: false });
  vi.stubGlobal('window', { location: new URL(`${base}#challenge=${code}&youtube=bad%2Fid`) });
  vi.stubGlobal('localStorage', { getItem: () => null });
  const page = renderToStaticMarkup(createElement(App));
  expect(page).toContain('Choose audio files');
  expect(page).toContain('The shared YouTube playlist ID is invalid.');
  expect(page).toContain(`value="${code}"`);
});
