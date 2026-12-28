import { hash128, shortHash } from '../engine/rng';
import type { Playlist, Song } from '../engine/types';

/** Parse lines like "Title - Artist". Blank lines are skipped; artist is optional. */
export function parseSongLines(text: string): { title: string; artist: string }[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [title, ...rest] = line.split(/\s[-–—]\s/);
      return { title: title.trim(), artist: rest.join(' - ').trim() };
    });
}

/** Comma-separated alias text <-> list. */
export const parseAliases = (text: string) =>
  text
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean);

/** Test-tone songs get a stable ID and a pretend duration derived from their names. */
export function toneSong(title: string, artist: string): Song {
  const key = `${title.trim().toLowerCase()}|${artist.trim().toLowerCase()}`;
  return {
    id: `t${shortHash(key)}`,
    title,
    artist,
    titleAliases: [],
    artistAliases: [],
    durationSec: 120 + (hash128(key)[1] % 180),
  };
}

const DEMO: [string, string][] = [
  ['The Wonderful Blood', 'Paper Lanterns'],
  ['Saviour of the Sea', 'Harbour & Lighthouse'],
  ["Rock 'n' Roll Moonlight", 'The Velvet Foxes'],
  ['Neon Rain', 'Static Bloom'],
  ['Colour Me Golden', 'Mira Vale'],
  ['Midnight Train to Nowhere', 'The Lost Conductors'],
  ['Paper Planes and Promises', 'Juniper + June'],
  ['Hollow', 'Echo Park Ghosts'],
  ['A Song for the Quiet Ones', 'Lumen'],
  ['Electric Daydream', 'Kites Over Tokyo'],
  ['Wild Honey', 'The Meadowlarks'],
  ['Northern Lights (Live)', 'Aurora Kings'],
  ['Glass Houses', 'Rosa Lindqvist'],
  ['Running on Sunshine', 'The Weekenders'],
  ['Cathedral', 'Iron Orchard'],
  ['Slow Dancing in the Kitchen', 'Bea & the Biscuits'],
  ['Satellite Heart', 'Nova Lane'],
  ['Thunder Road Again', 'Grey Horizon'],
  ['Lullaby for a Robot', 'Tin Moth'],
  ['Summer of the Comet', 'Starling Avenue'],
  ['Velvet Underground Station', 'The Commuters'],
  ['Feather and Stone', 'Willow Creek'],
  ['Bright Side of the Moon', 'Pink Lemonade'],
  ['Ocean Eyes Closed', 'Marlow'],
];

export function demoPlaylist(): Playlist {
  return { source: 'tone', name: 'Demo (fictional songs)', songs: DEMO.map(([t, a]) => toneSong(t, a)) };
}
