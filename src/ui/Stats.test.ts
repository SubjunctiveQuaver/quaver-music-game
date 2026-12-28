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

function missedRun(finishedAt: number, points: number): SavedRun {
  return {
    id: String(finishedAt).padStart(16, '0'), finishedAt, source: 'local', code: 'Q2-SEED-M03030RR-1234abcd',
    planKey: '1234abcd', endedEarly: false, possiblyDifferent: false,
    rows: [{
      title: 'One', artist: 'First Artist',
      result: {
        songId: 'one', ending: 'skipped', elapsedMs: 5000, points,
        artistPoints: points || null, artistAtMs: points ? 1000 : null, titleAtMs: null, replays: 0,
      },
    }],
  };
}

it('distinguishes an empty archive from a failed load', () => {
  expect(render([])).toContain('No saved runs yet.');
  const unavailable = render([], true);
  expect(unavailable).toContain('the saved runs couldn’t be loaded');
  expect(unavailable).not.toContain('No saved runs yet.');
});

it('shows points and accessible trend values even when no titles were solved', () => {
  const html = render([missedRun(1, 200)]);
  expect(html).toContain('No correct titles in these runs.');
  expect(html).toContain('1 title missed · 1 skipped · 0 timed out');
  expect(html).toContain('<span>0 points</span>');
  expect(html).toContain('<span>200–400</span>');
  expect(html).toContain('<td>200</td><td>200</td>');
  expect(html).toContain('<td>—</td><td>—</td>');
  expect(html).toContain('class="stats-per-run"><circle');
  expect(html).toContain('class="stats-cumulative"><circle');
  expect(html).not.toContain('Show 20 more');
});

it('shows the newest 20 table rows first without cutting older runs out of cumulative values', () => {
  const runs = Array.from({ length: 40 }, (_, i) => missedRun((i + 1) * 86400000, i < 20 ? 0 : 200));
  const html = render(runs);
  const tables = [...html.matchAll(/<tbody>(.*?)<\/tbody>/g)];
  expect(tables.map(([, rows]) => rows.match(/<tr>/g)?.length)).toEqual([20, 20, 20]);
  expect(tables[0][1]).toMatch(/^<tr><th scope="row">[^<]+<\/th><td>200<\/td><td>100<\/td>/);
  expect(html.match(/Showing 20 of 40 runs/g)).toHaveLength(3);
  expect(html.match(/Show 20 more/g)).toHaveLength(3);
});
