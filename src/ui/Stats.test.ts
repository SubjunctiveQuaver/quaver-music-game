import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { SavedRun } from '../engine/runArchive';
import { Stats } from './Stats';

function render(runs: SavedRun[], archiveUnavailable = false) {
  return renderToStaticMarkup(createElement(Stats, {
    runs, archiveUnavailable, backLabel: 'Back to setup', onBack() {},
  }));
}

it('distinguishes an empty archive from a failed load', () => {
  expect(render([])).toContain('No saved runs yet.');
  const unavailable = render([], true);
  expect(unavailable).toContain('the saved runs couldn’t be loaded');
  expect(unavailable).not.toContain('No saved runs yet.');
});

it('shows points and accessible trend values even when no titles were solved', () => {
  const html = render([{
    id: '0000000000000001', finishedAt: 1, source: 'local', code: 'Q2-SEED-M03030RR-1234abcd',
    planKey: '1234abcd', endedEarly: false, possiblyDifferent: false,
    rows: [{
      title: 'One', artist: 'First Artist',
      result: {
        songId: 'one', ending: 'skipped', elapsedMs: 5000, points: 200,
        artistPoints: 200, artistAtMs: 1000, titleAtMs: null, replays: 0,
      },
    }],
  }]);
  expect(html).toContain('No correct titles in these runs.');
  expect(html).toContain('1 title missed · 1 skipped · 0 timed out');
  expect(html).toContain('<span>0 points</span>');
  expect(html).toContain('<span>200–400</span>');
  expect(html).toContain('<td>200</td><td>200</td>');
  expect(html).toContain('<td>—</td><td>—</td>');
  expect(html).toContain('class="stats-per-run"><circle');
  expect(html).toContain('class="stats-cumulative"><circle');
});
