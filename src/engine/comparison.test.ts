import { describe, expect, it } from 'vitest';
import { demoPlaylist } from '../import/songList';
import { compareResults, comparisonLine, comparisonPlanKey, type ComparisonRun } from './comparison';
import { GameSession } from './session';
import { DEFAULT_SETTINGS } from './settings';

type Played = number | 'timeout' | 'skipped' | 'artist only' | 'incomplete';

function play(outcomes: Played[] = [], seed = 'SEED') {
  const session = new GameSession(demoPlaylist(), DEFAULT_SETTINGS, seed);
  outcomes.forEach((outcome, index) => {
    if (index > 0) expect(session.advance()).toBe(true);
    const round = session.current;
    round.start();
    round.audioStarted(0);
    if (typeof outcome === 'number') expect(round.guess(session.currentSong.title, outcome)).toBe('title');
    else if (outcome === 'skipped') round.skip(9000);
    else if (outcome === 'incomplete') {
      round.fail('Playback failed', 1000);
      round.markIncomplete(2000);
    } else {
      if (outcome === 'artist only') expect(round.guess(session.currentSong.artist, 2000)).toBe('artist');
      round.tick(DEFAULT_SETTINGS.windowSec * 1000);
    }
  });
  return session;
}

function forComparison(session: GameSession): ComparisonRun {
  return {
    planKey: comparisonPlanKey(session),
    windowSec: session.settings.windowSec,
    results: session.rounds.map((round) => round.result()),
  };
}

describe('friend comparison', () => {
  it('compares only accepted title times, including the exact tie boundary and unavailable songs', () => {
    const yours = play([1000, 1101, 1100, 28000, 'artist only', 'timeout', 'incomplete', 3000]);
    const theirs = play([1101, 1000, 1000, 'artist only', 28000, 'skipped', 1000]);
    const line = comparisonLine(forComparison(theirs));
    expect(line).not.toContain(theirs.currentSong.title);
    const comparison = compareResults(forComparison(yours), `Quaver: 1,000 points\r\n${line}\r\n`);
    expect(comparison).toMatchObject({
      ok: true,
      sharedSolves: { count: 3, yoursMs: 3201, theirsMs: 3101 },
      rounds: [
        { yours: 1000, theirs: 1101, outcome: 'you' },
        { outcome: 'friend' },
        { outcome: 'tie' },
        { outcome: 'you' },
        { outcome: 'friend' },
        { outcome: 'neither' },
        { outcome: 'not compared', yours: 'incomplete' },
        { outcome: 'not compared', theirs: 'unplayed' },
        ...yours.rounds.slice(8).map(() => ({ outcome: 'not compared' })),
      ],
    });
  });

  it('has no shared time when players solve different songs', () => {
    const yours = play([1000, 'skipped']);
    const theirs = play(['timeout', 2000]);
    expect(compareResults(forComparison(yours), comparisonLine(forComparison(theirs)))).toMatchObject({
      ok: true,
      sharedSolves: { count: 0, yoursMs: 0, theirsMs: 0 },
      rounds: [
        { outcome: 'you' },
        { outcome: 'friend' },
        ...yours.rounds.slice(2).map(() => ({ outcome: 'not compared' })),
      ],
    });
  });

  it('rejects a different challenge or plan even if song counts match', () => {
    const session = play();
    expect(compareResults(forComparison(session), comparisonLine(forComparison(play([], 'OTHER'))))).toMatchObject({ ok: false, error: expect.stringContaining('different round') });
    const oldPlan = comparisonLine(forComparison(session));
    session.plan.songs.reverse();
    expect(compareResults(forComparison(session), oldPlan)).toMatchObject({ ok: false, error: expect.stringContaining('different round') });
  });

  it('rejects old summaries and malformed results rather than awarding wins', () => {
    const run = forComparison(play([500]));
    const line = comparisonLine(run);
    expect(line).toMatch(/^Quaver H2H:/);
    expect(compareResults(run, line.replace('H2H:', 'H2H2:'))).toEqual(compareResults(run, line));
    expect(compareResults(run, 'Quaver: 1,000 points')).toMatchObject({ ok: false, error: expect.stringContaining('Copy results') });
    expect(compareResults(run, line.slice(0, -1))).toMatchObject({ ok: false, error: expect.stringContaining('number of songs') });
    const legacy = `Quaver H2H1: ${run.planKey} ${['500', ...run.results.slice(1).map(() => 'unplayed')].join(',')}`;
    expect(compareResults(run, legacy)).toMatchObject({ ok: true, sharedSolves: { count: 1, theirsMs: 500 } });
    expect(compareResults(run, legacy.replace(' 500,', ' 30000,'))).toMatchObject({ ok: false, error: expect.stringContaining('song 1') });
  });

  it('keeps a 1,000-song code under 2,700 characters without dropping millisecond precision', () => {
    const run: ComparisonRun = {
      planKey: '1234abcd', windowSec: 60,
      results: Array.from({ length: 1000 }, (_, i) => ({ ending: 'solved', elapsedMs: 59000 + i })),
    };
    const line = comparisonLine(run);
    expect(line.length).toBeLessThan(2700);
    const comparison = compareResults(run, line);
    expect(comparison.ok && comparison.rounds.at(-1)).toEqual({ yours: 59999, theirs: 59999, outcome: 'tie' });
  });
});
