import React, { useEffect, useState } from 'react';
import { Check, Download, Share, X } from 'lucide-react';
import type {
  AccentPresetId,
  AppSettings,
  FourthSubjectChoice,
  ThemeSurface,
} from '../types/syllabus';
import { ACCENT_PRESETS, normalizeHex } from '../utils/accent';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface AppearanceModalProps {
  open: boolean;
  settings: AppSettings;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

const THEMES: { id: ThemeSurface; label: string; desc: string }[] = [
  { id: 'light', label: 'Light', desc: 'Warm Paper' },
  { id: 'dark', label: 'Dark', desc: 'Editorial Charcoal' },
  { id: 'oled', label: 'AMOLED', desc: 'Pitch Black' },
];

const FOURTH_OPTIONS: { id: FourthSubjectChoice; label: string }[] = [
  { id: 'both', label: 'Include Both' },
  { id: 'biology', label: 'Biology (4th)' },
  { id: 'higher_math', label: 'Higher Math (4th)' },
];

export const AppearanceModal: React.FC<AppearanceModalProps> = ({
  open,
  settings,
  onClose,
  onUpdateSettings,
}) => {
  const [hexDraft, setHexDraft] = useState(settings.customHex);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    setHexDraft(settings.customHex);
  }, [settings.customHex]);

  if (!open) return null;

  const handleHexInput = (val: string) => {
    setHexDraft(val);
    const valid = normalizeHex(val);
    if (valid) {
      onUpdateSettings({ accentPreset: 'custom', customHex: valid });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="appearance-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: 'var(--backdrop)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-[12px] sm:rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3.5">
          <div>
            <h2
              id="appearance-modal-title"
              className="text-base font-medium text-[var(--text-main)]"
            >
              Appearance &amp; Preferences
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Surface Theme, Accent Color ও 4th Subject সেটিংস
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Appearance Modal"
            className="flex h-10 w-10 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-main)] cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.25} />
          </button>
        </div>

        <div className="mt-5 space-y-6">
          {/* Surface Theme Switcher */}
          <div>
            <span className="block text-xs font-medium text-[var(--text-main)] mb-2">
              Surface Theme
            </span>
            <div className="grid grid-cols-3 gap-2">
              {THEMES.map((t) => {
                const active = settings.theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onUpdateSettings({ theme: t.id })}
                    aria-pressed={active}
                    className={`flex flex-col items-start rounded-[6px] border p-3 text-left cursor-pointer transition-colors ${
                      active
                        ? 'border-[var(--accent-ink)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <span className="text-xs font-medium text-[var(--text-main)]">
                      {t.label}
                    </span>
                    <span className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {t.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent Color Presets */}
          <div>
            <span className="block text-xs font-medium text-[var(--text-main)] mb-2">
              Accent Color
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ACCENT_PRESETS.map((preset) => {
                const active = settings.accentPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ accentPreset: preset.id as AccentPresetId })
                    }
                    aria-pressed={active}
                    className={`flex items-center gap-2 rounded-[6px] border px-2.5 py-2 text-left cursor-pointer transition-colors ${
                      active
                        ? 'border-[var(--accent-ink)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 rounded-[3px] border border-[var(--border-hairline)] flex items-center justify-center"
                      style={{ backgroundColor: preset.hex }}
                    >
                      {active && (
                        <Check
                          className="h-2.5 w-2.5"
                          style={{
                            color:
                              preset.id === 'monochrome'
                                ? '#FFFFFF'
                                : preset.id === 'yellow'
                                ? '#11110F'
                                : '#FFFFFF',
                          }}
                          strokeWidth={2}
                        />
                      )}
                    </span>
                    <span className="truncate text-xs text-[var(--text-main)]">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Unlimited Custom Color Picker */}
            <div className="mt-3 flex flex-wrap items-center gap-2.5 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
              <label
                htmlFor="custom-accent-color"
                className="text-xs text-[var(--text-muted)]"
              >
                Custom Color:
              </label>
              <input
                id="custom-accent-color"
                type="color"
                value={normalizeHex(settings.customHex) ?? '#FFE100'}
                onChange={(e) => {
                  const upper = e.target.value.toUpperCase();
                  setHexDraft(upper);
                  onUpdateSettings({
                    accentPreset: 'custom',
                    customHex: upper,
                  });
                }}
                aria-label="Pick custom accent color"
                className="h-8 w-10 cursor-pointer rounded-[4px] border border-[var(--border-hairline)] p-0.5"
              />
              <input
                type="text"
                value={hexDraft}
                onChange={(e) => handleHexInput(e.target.value)}
                aria-label="Custom hex color code"
                placeholder="#FFE100"
                maxLength={7}
                className="h-8 w-24 rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-card)] px-2 font-mono-num text-xs text-[var(--text-main)]"
              />
              {settings.accentPreset === 'custom' && (
                <span className="text-[11px] font-medium text-[var(--accent-ink)]">
                  Active
                </span>
              )}
            </div>
          </div>

          {/* 4th Subject Toggle */}
          <div>
            <span className="block text-xs font-medium text-[var(--text-main)] mb-1">
              4th Subject Preference
            </span>
            <p className="text-[11px] text-[var(--text-muted)] mb-2">
              Biology অথবা Higher Math-কে 4th Subject হিসেবে চিহ্নিত করুন
            </p>
            <div className="grid grid-cols-3 gap-1.5 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1">
              {FOURTH_OPTIONS.map((opt) => {
                const active = settings.fourthSubject === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ fourthSubject: opt.id })}
                    className={`h-9 rounded-[4px] text-xs font-medium cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--accent-solid)] text-[var(--accent-on-solid)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* In-App PWA Install Prompt */}
          {!isInstalled && (isInstallable || isIOS) && (
            <div className="border-t border-[var(--border-hairline)] pt-4">
              {isInstallable ? (
                <button
                  type="button"
                  onClick={() => void install()}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[6px] bg-[var(--accent-solid)] px-4 text-xs font-medium text-[var(--accent-on-solid)] cursor-pointer"
                >
                  <Download className="h-4 w-4" strokeWidth={1.25} />
                  <span>Install App for Offline Study</span>
                </button>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowIOSGuide((s) => !s)}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-xs font-medium text-[var(--text-main)] cursor-pointer"
                  >
                    <Share className="h-4 w-4" strokeWidth={1.25} />
                    <span>Install on iPhone / iPad</span>
                  </button>
                  {showIOSGuide && (
                    <p className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-xs text-[var(--text-muted)]">
                      Safari-এর Share বাটনে ট্যাপ করে <strong>Add to Home Screen</strong> সিলেক্ট করুন।
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
