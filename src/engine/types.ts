export type SourceKind = 'tone' | 'youtube';

export interface Song {
  /** Stable identity: the YouTube video ID, or a hash for test-tone songs. */
  id: string;
  title: string;
  artist: string;
  titleAliases: string[];
  artistAliases: string[];
  durationSec?: number;
  /** Left out of rounds (for example, an unavailable video). */
  excluded?: boolean;
  /** Import status note shown in the song list. */
  note?: string;
}

export interface Playlist {
  source: SourceKind;
  name: string;
  songs: Song[];
  youtubeListId?: string;
}

/** Songs that can actually be played in a round. */
export function playableSongs(playlist: Playlist): Song[] {
  return playlist.songs.filter((s) => !s.excluded && s.title.trim() !== '');
}
