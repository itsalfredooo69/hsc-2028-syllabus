import type { AccentPresetId, ThemeSurface } from '../types/syllabus';

export interface AccentPreset {
  id: AccentPresetId;
  label: string;
  labelBn: string;
  hex: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: 'yellow', label: 'Editorial Yellow', labelBn: 'ডিফল্ট', hex: '#FFE100' },
  { id: 'crimson', label: 'Crimson Red', labelBn: 'লাল', hex: '#EF4444' },
  { id: 'cobalt', label: 'Cobalt Blue', labelBn: 'নীল', hex: '#3B82F6' },
  { id: 'emerald', label: 'Emerald Green', labelBn: 'সবুজ', hex: '#10B981' },
  { id: 'violet', label: 'Royal Violet', labelBn: 'বেগুনি', hex: '#8B5CF6' },
  { id: 'tangerine', label: 'Tangerine', labelBn: 'কমলা', hex: '#F97316' },
  { id: 'monochrome', label: 'Monochrome', labelBn: 'সাদাকালো', hex: '#141412' },
];

export interface AccentTokens {
  solid: string;
  onSolid: string;
  ink: string;
  soft: string;
}

export function normalizeHex(input: string): string | null {
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((c) => c + c)
      .join('')
      .toUpperCase();
    return `#${expanded}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return null;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const normalized = normalizeHex(hex) ?? '#FFE100';
  const num = parseInt(normalized.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const srgb = [r, g, b].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

export function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

function darkenForLightSurface(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  let factor = 1;
  let candidate = hex;
  while (contrastRatio(candidate, '#FFFFFF') < 4.6 && factor > 0.15) {
    factor -= 0.06;
    candidate = rgbToHex(r * factor, g * factor, b * factor);
  }
  return candidate;
}

function lightenForDarkSurface(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  let mix = 0;
  let candidate = hex;
  while (contrastRatio(candidate, '#191916') < 4.8 && mix < 0.9) {
    mix += 0.08;
    candidate = rgbToHex(
      r + (255 - r) * mix,
      g + (255 - g) * mix,
      b + (255 - b) * mix
    );
  }
  return candidate;
}

export function computeAccentTokens(
  preset: AccentPresetId,
  customHex: string,
  theme: ThemeSurface
): AccentTokens {
  if (preset === 'monochrome') {
    if (theme === 'light') {
      return {
        solid: '#141412',
        onSolid: '#F5F4F0',
        ink: '#141412',
        soft: 'rgba(20, 20, 18, 0.09)',
      };
    }
    return {
      solid: '#F2F1EC',
      onSolid: '#121210',
      ink: '#F2F1EC',
      soft: 'rgba(242, 241, 236, 0.12)',
    };
  }

  let baseHex = '#FFE100';
  if (preset === 'custom') {
    baseHex = normalizeHex(customHex) ?? '#FFE100';
  } else {
    const found = ACCENT_PRESETS.find((p) => p.id === preset);
    baseHex = found ? found.hex : '#FFE100';
  }

  const { r, g, b } = hexToRgb(baseHex);
  const contrastBlack = contrastRatio(baseHex, '#11110F');
  const contrastWhite = contrastRatio(baseHex, '#FFFFFF');
  const onSolid = contrastBlack >= contrastWhite ? '#11110F' : '#FFFFFF';

  let ink = baseHex;
  if (preset === 'yellow' && theme === 'light') {
    ink = '#8A6800';
  } else if (theme === 'light') {
    ink = darkenForLightSurface(baseHex);
  } else {
    ink = lightenForDarkSurface(baseHex);
  }

  return {
    solid: baseHex,
    onSolid,
    ink,
    soft: `rgba(${r}, ${g}, ${b}, ${theme === 'light' ? 0.16 : 0.18})`,
  };
}

export function applyThemeAndAccent(
  theme: ThemeSurface,
  preset: AccentPresetId,
  customHex: string
): AccentTokens {
  const tokens = computeAccentTokens(preset, customHex, theme);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.style.setProperty('--accent-solid', tokens.solid);
    root.style.setProperty('--accent-on-solid', tokens.onSolid);
    root.style.setProperty('--accent-ink', tokens.ink);
    root.style.setProperty('--accent-soft', tokens.soft);

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      const bg =
        theme === 'light' ? '#F5F4F0' : theme === 'dark' ? '#121210' : '#000000';
      themeMeta.setAttribute('content', bg);
    }
  }
  return tokens;
}
