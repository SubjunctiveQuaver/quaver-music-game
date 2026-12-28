import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import App from './App';

afterEach(() => vi.unstubAllGlobals());

it('opens a Pages challenge link with local audio and keeps test tones out of the default setup', () => {
  const code = 'Q2-7KD2M9QX-M03030RR-1a2b3c4d';
  vi.stubGlobal('window', {
    location: new URL(`https://subjunctivequaver.github.io/apps/quaver-music-game/#challenge=${code}`),
  });
  vi.stubGlobal('localStorage', { getItem: () => null });

  const page = renderToStaticMarkup(createElement(App));
  expect(page).toContain('Choose audio files');
  expect(page).toContain('YouTube playlist (Work in progress)');
  expect(page).toContain('Debug mode (show Test tones)');
  expect(page).not.toContain('>Test tones</button>');
  expect(page).toContain(`value="${code}"`);
});
