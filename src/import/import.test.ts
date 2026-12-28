import { describe, expect, it } from 'vitest';
import { importLocalFiles } from './local';
import { parseSongLines } from './songList';
import { parsePlaylistId, suggestFromVideo } from './youtube';

function taggedWav(title: string, artist?: string): File {
  const text = (value: string) => new TextEncoder().encode(value);
  const chunk = (id: string, data: Uint8Array) => {
    const bytes = new Uint8Array(8 + data.length + (data.length % 2));
    bytes.set(text(id));
    new DataView(bytes.buffer).setUint32(4, data.length, true);
    bytes.set(data, 8);
    return bytes;
  };
  const info = chunk('LIST', new Uint8Array([
    ...text('INFO'),
    ...chunk('INAM', text(`${title}\0`)),
    ...(artist === undefined ? [] : chunk('IART', text(`${artist}\0`))),
  ]));
  const format = new Uint8Array([1, 0, 1, 0, 64, 31, 0, 0, 128, 62, 0, 0, 2, 0, 16, 0]);
  const wav = chunk('RIFF', new Uint8Array([
    ...text('WAVE'), ...chunk('fmt ', format), ...info, ...chunk('data', new Uint8Array(2)),
  ]));
  return new File([wav], 'Filename Title - Filename Artist.wav', { type: 'audio/wav' });
}

describe('importLocalFiles', () => {
  it('prefers embedded titles and artists to conflicting filenames', async () => {
    const { playlist } = await importLocalFiles([taggedWav('Tagged Title', 'Tagged Artist')]);
    expect(playlist.songs[0]).toMatchObject({ title: 'Tagged Title', artist: 'Tagged Artist' });
  });

  it('falls back to the filename for an individual missing tag', async () => {
    const { playlist } = await importLocalFiles([taggedWav('Tagged Title')]);
    expect(playlist.songs[0]).toMatchObject({ title: 'Tagged Title', artist: 'Filename Artist' });
    expect(playlist.songs[0].note).toBeUndefined();
  });

  it('uses filename answers when tag reading fails and preserves stable file IDs', async () => {
    const track = new File(['audio'], 'Night Flight - The Owls.wav');
    const otherVersion = new File(['different audio'], track.name);
    const otherTrack = new File(['audio'], 'Daylight.flac');
    const { playlist, files } = await importLocalFiles([track, otherTrack, track, otherVersion]);
    expect(playlist.songs.map(({ title, artist }) => [title, artist])).toEqual([
      ['Night Flight', 'The Owls'],
      ['Daylight', ''],
      ['Night Flight', 'The Owls'],
    ]);
    expect(playlist.songs.map((song) => files.get(song.id))).toEqual([track, otherTrack, otherVersion]);
    expect(playlist.songs[0].note).toContain('Could not read embedded tags');
    expect((await importLocalFiles([otherTrack, track])).playlist.songs[1].id).toBe(playlist.songs[0].id);
  });
});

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
