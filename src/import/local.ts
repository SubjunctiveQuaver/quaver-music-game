import type { Playlist, Song } from '../engine/types';
import { parseSongLines } from './songList';

export interface LocalLibrary {
  playlist: Playlist;
  files: ReadonlyMap<string, File>;
}

export async function importLocalFiles(
  selected: readonly File[],
  onProgress?: (done: number) => void,
): Promise<LocalLibrary> {
  const { parseBlob } = await import('music-metadata');
  const files = new Map<string, File>();
  const songs: Song[] = [];
  for (const [index, file] of selected.entries()) {
    const id = JSON.stringify([file.name, file.size]);
    if (!files.has(id)) {
      const name = file.name.replace(/\.[^.]+$/, '');
      const fallback = parseSongLines(name)[0];
      let title = fallback?.title ?? '';
      let artist = fallback?.artist ?? '';
      let note: string | undefined;
      try {
        const { common } = await parseBlob(file, { skipCovers: true });
        title = common.title?.trim() || title;
        artist = common.artist?.trim() || artist;
      } catch {
        note = 'Could not read embedded tags; check the filename answers.';
      }
      files.set(id, file);
      songs.push({ id, title, artist, titleAliases: [], artistAliases: [], note });
    }
    onProgress?.(index + 1);
  }
  return { playlist: { source: 'local', name: 'Local audio files', songs }, files };
}
