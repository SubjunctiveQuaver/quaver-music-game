import { describe, expect, it } from 'vitest';
import { createSongMatcher } from './matching';
import { SongRound } from './round';

const song = { title: 'The Wonderful Blood', artist: 'Paper Lanterns', titleAliases: [], artistAliases: [] };
const newRound = () => new SongRound('s1', 30, createSongMatcher(song));

function startedAt(t: number) {
  const r = newRound();
  r.start();
  r.audioStarted(t);
  return r;
}

describe('SongRound clock', () => {
  it('starts when audio actually begins, not when Start is pressed', () => {
    const r = newRound();
    r.start();
    expect(r.elapsedMs(5000)).toBe(0);
    expect(r.guess('the wonderful blood', 5000)).toBe('ignored');
    r.audioStarted(5000);
    expect(r.elapsedMs(8000)).toBe(3000);
  });

  it('pauses during buffering and resumes afterwards', () => {
    const r = startedAt(0);
    r.audioBuffering(2000);
    expect(r.elapsedMs(9000)).toBe(2000);
    r.audioStarted(9000);
    expect(r.elapsedMs(10000)).toBe(3000);
  });

  it('times out at the end of the guessing window and keeps artist credit', () => {
    const r = startedAt(0);
    expect(r.guess('paper lanterns', 6000)).toBe('artist');
    r.tick(30000);
    expect(r.phase).toBe('timeout');
    expect(r.result()).toMatchObject({ points: 200, elapsedMs: 30000 });
  });
});

describe('SongRound scoring', () => {
  it('accepts a featured artist but awards only one artist credit per song', () => {
    const matcher = createSongMatcher({
      ...song, title: `${song.title} (feat. Meadow Lines)`, artist: 'Paper Lanterns; Earth, Wind & Fire',
      artistAliases: ['Lanterns'],
    });
    expect(matcher.artist.matches('Lanterns')).toBe(true);
    expect(matcher.artist.matches('Earth Wind and Fire')).toBe(true);
    expect(matcher.artist.matches('Earth')).toBe(false);
    const round = new SongRound('s1', 30, matcher);
    round.start();
    round.audioStarted(0);
    expect(round.guess('Meadow Lines', 3000)).toBe('artist');
    expect(round.guess('Paper Lanterns', 4000)).toBe('none');
    expect(round.artistPoints).toBe(225);
    expect(round.guess(song.title, 5000)).toBe('title');
  });

  it('keeps locked artist credit when a late title is worth less', () => {
    const r = startedAt(0);
    expect(r.guess('Paper Lanterns', 6000)).toBe('artist');
    expect(r.artistPoints).toBe(200);
    expect(r.guess('the wonderful blood', 27000)).toBe('title');
    expect(r.points).toBe(200);
  });

  it('awards the later title when it is worth more', () => {
    const r = startedAt(0);
    r.guess('paper lanterns', 6000);
    expect(r.guess('TWB', 17000)).toBe('none');
    expect(r.submit('TWB', 18000)).toBe('title');
    expect(r.phase).toBe('solved');
    expect(r.points).toBe(400);
  });

  it('awards full points for an instant title, and only one artist credit', () => {
    const r = startedAt(0);
    r.guess('paper lanterns', 3000);
    expect(r.guess('paper lanterns', 4000)).toBe('none');
    expect(r.artistPoints).toBe(225);
    const fast = startedAt(0);
    fast.guess('the wonderful blood', 0);
    expect(fast.points).toBe(1000);
  });

  it('ignores guesses after the song has ended', () => {
    const r = startedAt(0);
    r.guess('the wonderful blood', 1000);
    expect(r.guess('paper lanterns', 2000)).toBe('ignored');
  });
});

describe('SongRound Enter', () => {
  it('only awards artist initials on Enter', () => {
    const r = new SongRound('s1', 30, createSongMatcher({ ...song, artist: 'Earth Wind Fire' }));
    r.start();
    r.audioStarted(0);
    expect(r.guess('EWF', 3000)).toBe('none');
    expect(r.artistPoints).toBeNull();
    expect(r.submit('EWF', 6000)).toBe('artist');
    expect(r.artistPoints).toBe(200);
  });

  it('accepts a typo on Enter, scored at that moment, and reports near-misses', () => {
    const r = startedAt(0);
    expect(r.guess('the wonderfull blood', 3000)).toBe('none');
    expect(r.submit('xhe wonderful blood', 4000)).toBe('close');
    expect(r.submit('something else', 5000)).toBe('none');
    expect(r.submit('the wonderfull blood', 6000)).toBe('title');
    expect(r.points).toBe(800);
  });

  it('accepts an artist typo on Enter', () => {
    const r = startedAt(0);
    expect(r.submit('paper lantrens', 6000)).toBe('artist');
    expect(r.artistPoints).toBe(200);
  });
});

describe('GameSession.endRun', () => {
  it('skips the song in progress, keeps its artist credit and leaves later songs unplayed', async () => {
    const { GameSession } = await import('./session');
    const { demoPlaylist } = await import('../import/songList');
    const { DEFAULT_SETTINGS } = await import('./settings');
    const session = new GameSession(demoPlaylist(), DEFAULT_SETTINGS, 'SEED');
    const r = session.current;
    r.start();
    r.audioStarted(0);
    r.guess(session.currentSong.artist, 6000);
    session.endRun(7000);
    expect(session.endedEarly).toBe(true);
    expect(session.results()).toEqual([expect.objectContaining({ ending: 'skipped', points: 200 })]);
    expect(session.totalPoints).toBe(200);
    expect(session.totalGuessingMs).toBe(7000);
  });

  it('sums only guessing-clock time through solves, skips and failed playback', async () => {
    const { GameSession } = await import('./session');
    const { demoPlaylist } = await import('../import/songList');
    const { DEFAULT_SETTINGS } = await import('./settings');
    const session = new GameSession(demoPlaylist(), DEFAULT_SETTINGS, 'SEED');
    const first = session.current;
    first.start();
    first.audioStarted(5000);
    first.audioBuffering(7000);
    first.audioStarted(12000);
    expect(first.guess(session.currentSong.title, 13000)).toBe('title');

    session.advance();
    session.current.start();
    session.current.audioStarted(20000);
    session.current.skip(24000);

    session.advance();
    session.current.start();
    session.current.audioStarted(30000);
    session.current.fail('Network error', 31000);
    session.current.markIncomplete(35000);
    session.advance();
    session.endRun(40000);

    expect(session.results().map((r) => r.elapsedMs)).toEqual([3000, 4000, 1000]);
    expect(session.totalGuessingMs).toBe(8000);
  });
});

describe('SongRound skip and failure', () => {
  it('skip keeps artist credit', () => {
    const r = startedAt(0);
    r.guess('paper lanterns', 6000);
    r.skip(7000);
    expect(r.result()).toMatchObject({ ending: 'skipped', points: 200 });
  });

  it('freezes the clock on failure and resumes it after a successful retry', () => {
    const r = startedAt(0);
    r.fail('Network error', 4000);
    expect(r.phase).toBe('failed');
    expect(r.elapsedMs(20000)).toBe(4000);
    r.retry();
    expect(r.elapsedMs(25000)).toBe(4000);
    r.audioStarted(25000);
    expect(r.elapsedMs(26000)).toBe(5000);
  });

  it('can be marked incomplete after a failure', () => {
    const r = newRound();
    r.start();
    r.fail('Video unavailable', 100);
    r.retry();
    expect(r.phase).toBe('loading');
    r.fail('Video unavailable', 200);
    r.markIncomplete(300);
    expect(r.result()).toMatchObject({ ending: 'incomplete', points: 0 });
  });
});
