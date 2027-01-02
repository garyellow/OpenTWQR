import { useState, useCallback, useEffect, useRef } from 'react';
import { Palette, RotateCcw } from 'lucide-react';
import { useThemeStore, ACCENT_PRESETS, applyAccentHue } from '../../stores/useThemeStore';
import { useLocaleStore } from '../../stores/useLocaleStore';
import { haptic } from '../../utils/haptics';
import { QRCodeSection } from './QRCodeSection';
import { ToggleSwitch } from '../ui/ToggleSwitch';

const DEFAULT_HUE = 216;

/**
 * "Appearance & Display" settings section — custom accent colour + QR Code display settings.
 */
export const AppearanceSection = () => {
  const t = useLocaleStore((s) => s.t);

  const accentHue = useThemeStore((s) => s.accentHue);
  const accentEnabled = useThemeStore((s) => s.accentEnabled);
  const setAccentHue = useThemeStore((s) => s.setAccentHue);
  const setAccentEnabled = useThemeStore((s) => s.setAccentEnabled);

  const [dragHue, setDragHue] = useState<number | null>(null);
  const displayHue = dragHue ?? accentHue;
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleToggleAccent = useCallback(() => {
    haptic();
    if (accentEnabled) {
      setDragHue(null);
      setAccentEnabled(false);
    } else {
      setAccentEnabled(true);
    }
  }, [accentEnabled, setAccentEnabled]);

  const handlePreset = useCallback(
    (hue: number) => {
      haptic();
      setDragHue(null);
      setAccentHue(hue, true);
    },
    [setAccentHue],
  );

  const handleSlider = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const hue = Number(e.target.value);
    setDragHue(hue);
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      applyAccentHue(hue);
      rafRef.current = null;
    });
  }, []);

  const commitSliderHue = useCallback(
    (value: string) => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      const hue = Number(value);
      setDragHue(null);
      setAccentHue(hue);
    },
    [setAccentHue],
  );

  const handleReset = useCallback(() => {
    haptic();
    setDragHue(null);
    setAccentHue(DEFAULT_HUE, true);
  }, [setAccentHue]);

  return (
    <div>
      <h2 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider px-1 mb-3">
        {t.personalization.appearanceTitle}
      </h2>
      <div className="app-surface overflow-hidden shadow-xs divide-y divide-zinc-100 dark:divide-zinc-800/50">
        <div>
          <button
            type="button"
            role="switch"
            aria-checked={accentEnabled}
            onClick={handleToggleAccent}
            className="w-full flex items-center justify-between p-4 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
          >
            <div className="flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: 'var(--ca-light)' }}
              >
                <Palette size={18} aria-hidden="true" style={{ color: 'var(--ca)' }} />
              </div>
              <div className="text-left">
                <p className="font-medium text-zinc-900 dark:text-zinc-100 text-sm">
                  {t.personalization.accentTitle}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {t.personalization.accentDesc}
                </p>
              </div>
            </div>
            <ToggleSwitch checked={accentEnabled} />
          </button>

          {accentEnabled && (
            <div className="p-4 pt-0">
              <div
                className="flex flex-wrap gap-2 mb-4"
                role="radiogroup"
                aria-label={t.personalization.accentPresetsLabel}
              >
                {ACCENT_PRESETS.map(({ hue, color }) => (
                  <button
                    key={hue}
                    type="button"
                    role="radio"
                    aria-checked={accentHue === hue}
                    aria-label={t.accentPresets[hue] ?? String(hue)}
                    title={t.accentPresets[hue] ?? String(hue)}
                    onClick={() => handlePreset(hue)}
                    className={`relative w-8 h-8 rounded-full action-transition active:scale-90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950 ${
                      accentHue === hue
                        ? 'ring-2 ring-offset-2 dark:ring-offset-zinc-950 shadow-sm'
                        : ''
                    }`}
                    style={{
                      backgroundColor: color,
                      '--tw-ring-color': color,
                    } as React.CSSProperties}
                  />
                ))}
                {accentHue !== DEFAULT_HUE && (
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label={t.personalization.resetColor}
                    title={t.personalization.resetColorShort}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 action-transition"
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="accent-hue-slider"
                    className="text-xs font-medium text-zinc-500 dark:text-zinc-400"
                  >
                    {t.personalization.accentSliderLabel}
                  </label>
                  <span className="text-xs text-zinc-400 dark:text-zinc-500 font-mono tabular-nums">
                    {displayHue}°
                  </span>
                </div>
                <input
                  id="accent-hue-slider"
                  type="range"
                  min={0}
                  max={360}
                  step={1}
                  value={displayHue}
                  onChange={handleSlider}
                  onPointerUp={(e) => commitSliderHue(e.currentTarget.value)}
                  onTouchEnd={(e) => commitSliderHue(e.currentTarget.value)}
                  onKeyUp={(e) => commitSliderHue(e.currentTarget.value)}
                  onBlur={(e) => commitSliderHue(e.currentTarget.value)}
                  aria-label={t.personalization.accentHueLabel}
                  aria-valuemin={0}
                  aria-valuemax={360}
                  aria-valuenow={displayHue}
                  className="w-full h-2.5 rounded-full appearance-none cursor-pointer
                    [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-zinc-300 dark:[&::-webkit-slider-thumb]:border-zinc-500 [&::-webkit-slider-thumb]:action-transition
                    [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-zinc-300 dark:[&::-moz-range-thumb]:border-zinc-500"
                  style={{
                    background:
                      'linear-gradient(to right, oklch(55% 0.15 0), oklch(55% 0.15 60), oklch(55% 0.15 120), oklch(55% 0.15 180), oklch(55% 0.15 240), oklch(55% 0.15 300), oklch(55% 0.15 360))',
                  }}
                />
              </div>
            </div>
          )}
        </div>

        <QRCodeSection />
      </div>
    </div>
  );
};
