import type { Song } from '../engine/types';

export const isPlaylistId = (value: string): boolean => /^[A-Za-z0-9_-]{10,}$/.test(value);

/** Extract a playlist ID from a YouTube / YouTube Music URL, or accept a bare ID. */
export function parsePlaylistId(input: string): string | null {
  const text = input.trim();
  if (isPlaylistId(text)) return text;
  try {
    const url = new URL(text);
    if (!/(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(url.hostname)) return null;
    const list = url.searchParams.get('list');
    return list && isPlaylistId(list) ? list : null;
  } catch {
    return null;
  }
}

const NOISE =
  /\b(official|video|audio|lyrics?|lyric video|visuali[sz]er|music video|mv|m\/v|hd|hq|4k|remaster(ed)?|explicit|clean|color coded)\b/i;

function cleanTitlePart(text: string): string {
  return text
    .replace(/[([{【][^)\]}】]*[)\]}】]/g, (m) => (NOISE.test(m) ? ' ' : m))
    .replace(/\s(feat\.?|ft\.?|featuring)\s[^()[\]]*$/i, '')
    .replace(/\s*[|｜].*$/, '')
    .replace(/^["'“‘]+|["'”’]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function cleanChannel(channel: string): string {
  return channel
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/VEVO$/i, '')
    .replace(/\s+Official$/i, '')
    .trim();
}

/** Suggest title/artist from a video title like "Artist - Song (Official Video)". */
export function suggestFromVideo(videoTitle: string, channel: string): { title: string; artist: string } {
  const split = videoTitle.split(/\s[-–—]\s/);
  if (split.length >= 2) {
    return { artist: cleanTitlePart(split[0]), title: cleanTitlePart(split.slice(1).join(' - ')) };
  }
  return { title: cleanTitlePart(videoTitle), artist: cleanChannel(channel) };
}

type OEmbed = { title?: string; author_name?: string };

/**
 * Look up a video's title and channel through YouTube's public oEmbed endpoint.
 * Unavailable videos are flagged; if the browser blocks the request, fields stay blank.
 */
export async function lookupVideo(videoId: string): Promise<Partial<Song>> {
  const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}`;
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    return { note: 'Details unavailable – enter manually' };
  }
  if (response.status === 401 || response.status === 403) {
    return { excluded: true, note: 'Embedding disabled or private' };
  }
  if (response.status === 404 || response.status === 400) {
    return { excluded: true, note: 'Video unavailable' };
  }
  if (!response.ok) return { note: 'Details unavailable – enter manually' };
  const data = (await response.json()) as OEmbed;
  return suggestFromVideo(data.title ?? '', data.author_name ?? '');
}

/** Run lookups with limited concurrency, reporting progress. */
export async function lookupAll(
  ids: string[],
  onProgress: (done: number) => void,
  concurrency = 4,
): Promise<Partial<Song>[]> {
  const results: Partial<Song>[] = new Array(ids.length);
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < ids.length) {
      const i = next++;
      results[i] = await lookupVideo(ids[i]);
      onProgress(++done);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, ids.length) }, worker));
  return results;
}
