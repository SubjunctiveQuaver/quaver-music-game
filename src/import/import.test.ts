import { describe, expect, it } from 'vitest';
import { parseSongLines } from './songList';
import { parsePlaylistId, suggestFromVideo } from './youtube';

describe('parsePlaylistId', () => {
  it('reads the list parameter from YouTube and YouTube Music links', () => {
    const id = 'PLNwH7dk1uNLdz8Xitmd-lRfg3pqrxSFlX';
    expect(parsePlaylistId(`https://youtube.com/playlist?list=${id}&si=RuF0kJaRyAP3fUuq`)).toBe(id);
    expect(parsePlaylistId(`https://music.youtube.com/playlist?list=${id}`)).toBe(id);
    expect(parsePlaylistId(`https://www.youtube.com/watch?v=abc&list=${id}`)).toBe(id);
    expect(parsePlaylistId(id)).toBe(id);
  });

  it('rejects other sites and links without a playlist', () => {
    expect(parsePlaylistId('https://example.com/playlist?list=PLNwH7dk1uNLdz8X')).toBeNull();
    expect(parsePlaylistId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(parsePlaylistId('not a link')).toBeNull();
  });
});

describe('suggestFromVideo', () => {
  it('splits "Artist - Title" and removes video noise', () => {
    expect(suggestFromVideo('Queen - Bohemian Rhapsody (Official Video Remastered)', 'Queen Official')).toEqual({
      artist: 'Queen',
      title: 'Bohemian Rhapsody',
    });
    expect(suggestFromVideo('Daft Punk - Get Lucky ft. Pharrell Williams', 'x').title).toBe('Get Lucky');
  });

  it('keeps meaningful brackets and falls back to the channel for the artist', () => {
    expect(suggestFromVideo('Northern Lights (Live)', 'Aurora Kings - Topic')).toEqual({
      title: 'Northern Lights (Live)',
      artist: 'Aurora Kings',
    });
    expect(suggestFromVideo('Hello [Lyrics]', 'AdeleVEVO').artist).toBe('Adele');
  });
});

describe('parseSongLines', () => {
  it('parses "Title - Artist" lines and skips blanks', () => {
    expect(parseSongLines('Hello - Adele\n\n  Yesterday  \n')).toEqual([
      { title: 'Hello', artist: 'Adele' },
      { title: 'Yesterday', artist: '' },
    ]);
  });
});
