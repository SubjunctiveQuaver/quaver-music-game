import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocalAudioAdapter } from './local';

function setup(duration = 4) {
  const file = new File(['audio'], 'Night Flight.wav');
  const first = { start: vi.fn(), stop: vi.fn(), connect: vi.fn(), disconnect: vi.fn(), onended: null as (() => void) | null };
  const second = { ...first, start: vi.fn(), stop: vi.fn() };
  const decode = vi.fn().mockResolvedValue({ duration });
  const createBufferSource = vi.fn().mockReturnValueOnce(first).mockReturnValueOnce(second);
  vi.stubGlobal('AudioContext', class {
    resume = vi.fn().mockResolvedValue(undefined);
    decodeAudioData = decode;
    createBufferSource = createBufferSource;
    destination = {};
  });
  const events = { onStarted: vi.fn(), onEnded: vi.fn(), onBuffering: vi.fn(), onError: vi.fn() };
  const adapter = new LocalAudioAdapter(() => file);
  const prepare = () => adapter.prepare({ id: 'local-track', title: 'Night Flight', artist: '', titleAliases: [], artistAliases: [] }, events);
  return { adapter, prepare, events, first, second, decode };
}

afterEach(() => vi.unstubAllGlobals());

describe('LocalAudioAdapter', () => {
  it.each([0.5, 1])('schedules a %ss clip and replays the exact segment without overlapping', async (length) => {
    const { adapter, prepare, first, second, events } = setup();
    await expect(prepare()).resolves.toEqual({ durationSec: 4 });
    adapter.playSegment(1.25, length);
    adapter.playSegment(1.25, length);
    expect(first.start).toHaveBeenCalledWith(0, 1.25, length);
    expect(first.stop).toHaveBeenCalledOnce();
    expect(first.onended).toBeNull();
    expect(second.start).toHaveBeenCalledWith(0, 1.25, length);
    expect(events.onStarted).toHaveBeenCalledTimes(2);
    expect(events.onEnded).not.toHaveBeenCalled();
    second.onended?.();
    expect(events.onEnded).toHaveBeenCalledOnce();
  });

  it('ends at the end of a file shorter than the requested clip', async () => {
    const { adapter, prepare, first } = setup(0.25);
    await prepare();
    adapter.playSegment(0, 0.5);
    expect(first.start).toHaveBeenCalledWith(0, 0, 0.25);
  });

  it('reports unreadable audio without exposing the filename', async () => {
    const { prepare, decode } = setup();
    decode.mockRejectedValue(new Error('Night Flight.wav is not decodable'));
    await expect(prepare()).rejects.toThrow(/^Could not read this audio file\./);
  });

  it('does not play a file that finished decoding after the round was stopped', async () => {
    const { adapter, prepare, first, events } = setup();
    const pending = prepare();
    adapter.stop();
    await pending;
    adapter.playSegment(0, 0.5);
    expect(first.start).not.toHaveBeenCalled();
    expect(events.onStarted).not.toHaveBeenCalled();
  });
});
