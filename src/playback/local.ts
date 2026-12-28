import type { Song } from '../engine/types';
import type { PlaybackAdapter, PlaybackEvents } from './adapter';

export class LocalAudioAdapter implements PlaybackAdapter {
  private context: AudioContext | null = null;
  private buffer: AudioBuffer | null = null;
  private source: AudioBufferSourceNode | null = null;
  private events: PlaybackEvents | null = null;

  constructor(private readonly getFile: (id: string) => File | undefined) {}

  async prepare(song: Song, events: PlaybackEvents): Promise<{ durationSec?: number }> {
    this.stop();
    const file = this.getFile(song.id);
    if (!file) throw new Error('This audio file is missing. Select it again in setup.');
    this.events = events;
    const context = (this.context ??= new AudioContext());
    // Resume from the user's click, before the asynchronous file read.
    const [, buffer] = await Promise.all([context.resume(), this.decode(context, file)]);
    if (this.events === events) this.buffer = buffer;
    return { durationSec: buffer.duration };
  }

  private async decode(context: AudioContext, file: File): Promise<AudioBuffer> {
    try {
      return await context.decodeAudioData(await file.arrayBuffer());
    } catch (cause) {
      throw new Error('Could not read this audio file. It may be damaged or in an unsupported format.', { cause });
    }
  }

  playSegment(startSec: number, clipSec: number): void {
    const { context, buffer, events } = this;
    if (!context || !buffer || !events) return;
    this.stopSource();
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.onended = () => {
      if (this.source !== source) return;
      source.disconnect();
      this.source = null;
      events.onEnded();
    };
    source.start(0, startSec, Math.min(clipSec, buffer.duration - startSec));
    this.source = source;
    events.onStarted();
  }

  stop(): void {
    this.stopSource();
    this.buffer = null;
    this.events = null;
  }

  private stopSource(): void {
    if (!this.source) return;
    this.source.onended = null;
    this.source.stop();
    this.source.disconnect();
    this.source = null;
  }
}
