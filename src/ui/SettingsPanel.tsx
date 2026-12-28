import {
  LENGTH_ORDER,
  LENGTHS,
  CLIP_OPTIONS,
  MAX_SECONDS,
  MIN_WINDOW_SECONDS,
  PRESET_ORDER,
  PRESETS,
  withCustomClip,
  withCustomWindow,
  withDifficulty,
  type GameSettings,
} from '../engine/settings';

interface Props {
  settings: GameSettings;
  disabled: boolean;
  onChange(s: GameSettings): void;
}

export function SettingsPanel({ settings, disabled, onChange }: Props) {
  return (
    <fieldset className="settings" disabled={disabled}>
      <div className="setting">
        <span className="label">Difficulty</span>
        <div className="chips">
          {PRESET_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              className={settings.difficulty === id ? 'chip active' : 'chip'}
              aria-pressed={settings.difficulty === id}
              onClick={() => onChange(withDifficulty(settings, id))}
            >
              {PRESETS[id].label}
              <small>
                {PRESETS[id].clipSec}s clip · {PRESETS[id].windowSec}s
              </small>
            </button>
          ))}
          <button
            type="button"
            className={settings.difficulty === 'custom' ? 'chip active' : 'chip'}
            aria-pressed={settings.difficulty === 'custom'}
            onClick={() => onChange(withDifficulty(settings, 'custom'))}
          >
            Custom
            <small>your timings</small>
          </button>
        </div>
      </div>

      {settings.difficulty === 'custom' && (
        <div className="sliders">
          <label>
            Clip length: <strong>{settings.clipSec}s</strong>
            {/* The slider moves through CLIP_OPTIONS by index: 0.5s, then 1s, 2s … 60s. */}
            <input
              type="range"
              min={0}
              max={CLIP_OPTIONS.length - 1}
              step={1}
              value={Math.max(0, CLIP_OPTIONS.indexOf(settings.clipSec))}
              onChange={(e) => onChange(withCustomClip(settings, CLIP_OPTIONS[Number(e.target.value)]))}
            />
          </label>
          <label>
            Guessing time: <strong>{settings.windowSec}s</strong>
            <input
              type="range"
              min={MIN_WINDOW_SECONDS}
              max={MAX_SECONDS}
              step={1}
              value={settings.windowSec}
              onChange={(e) => onChange(withCustomWindow(settings, Number(e.target.value)))}
            />
          </label>
          <p className="hint">
            Clip: 0.5s, or 1–60s in whole seconds. Guessing time: 5–60s. The clip plays inside the guessing time, so it can’t be
            longer.
          </p>
        </div>
      )}

      <div className="setting">
        <span className="label">Length</span>
        <div className="chips">
          {LENGTH_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              className={settings.length === id ? 'chip active' : 'chip'}
              aria-pressed={settings.length === id}
              onClick={() => onChange({ ...settings, length: id })}
            >
              {LENGTHS[id].label}
              <small>{LENGTHS[id].count === null ? 'every song' : `${LENGTHS[id].count} songs`}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="setting">
        <span className="label">Clip starts</span>
        <div className="chips">
          {(['random', 'beginning'] as const).map((id) => (
            <button
              key={id}
              type="button"
              className={settings.clipStart === id ? 'chip active' : 'chip'}
              aria-pressed={settings.clipStart === id}
              onClick={() => onChange({ ...settings, clipStart: id })}
            >
              {id === 'random' ? 'Seeded random point' : 'Beginning of song'}
            </button>
          ))}
        </div>
      </div>
    </fieldset>
  );
}
