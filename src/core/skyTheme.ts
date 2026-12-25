import { ARTIST_ACCENTS } from './artistAccent.js';

// The celestial sky's default values and motion rules (THEME-01, T1).
// The values are the Augment Humankind ones; docs/celestial-theme-plan.md sections 1 and 3 name them.
// The muted and accent defaults are a step lighter than theirs (#bba681, #c49440), which fall
// below 4.5:1 on the worst-case sky (owner ruling, T3).

// The closed font lists; 'system' is the look without the sky.
export const FONT_CHOICES = {
  heading: ['pinyon', 'lora', 'system'],
  body: ['lora', 'system'],
  code: ['courier', 'system'],
} as const;

export type SkyFonts = { [Key in keyof typeof FONT_CHOICES]: (typeof FONT_CHOICES)[Key][number] };

export type SkyTheme = {
  // The owner's off switch. false: no sky anywhere.
  enabled: boolean;
  sky: {
    background: string;
    nebula: [string, string, string];
    grid: string;
    stars: [string, string, string, string, string];
  };
  starCount: number;
  // Seconds per turn or per drift. 0 means still.
  starTurnSeconds: number;
  galaxyTurnSeconds: number;
  nebulaSeconds: number;
  shootingStars: boolean;
  // Colours and fonts of the pages that show the sky.
  page: { text: string; muted: string; panel: string; accent: string };
  fonts: SkyFonts;
};

export const SKY_DEFAULTS: SkyTheme = {
  enabled: true,
  sky: {
    background: '#000000',
    nebula: ['#00b4d2', '#d22d8c', '#d7912d'],
    grid: '#c89b3c',
    stars: ['#a5c3ff', '#ffffff', '#ffdc82', '#ffaa5a', '#ff6e50'],
  },
  starCount: 28,
  starTurnSeconds: 60,
  galaxyTurnSeconds: 300,
  nebulaSeconds: 55,
  shootingStars: true,
  page: { text: '#e8ddbf', muted: '#beaa86', panel: '#1c1a17', accent: '#cea660' },
  fonts: { heading: 'pinyon', body: 'lora', code: 'courier' },
};

// Slider ranges. A speed may also be 0 (still).
export const SKY_RANGES = {
  starCount: { min: 0, max: 120 },
  starTurnSeconds: { min: 30, max: 600 },
  galaxyTurnSeconds: { min: 60, max: 900 },
  nebulaSeconds: { min: 20, max: 180 },
} as const;

type SpeedKey = 'starTurnSeconds' | 'galaxyTurnSeconds' | 'nebulaSeconds';

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function onlyKeys(value: unknown, keys: string[]): boolean {
  return Object.keys(record(value)).every((key) => keys.includes(key));
}
function hex(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}
function hexList(value: unknown, length: number): boolean {
  return Array.isArray(value) && value.length === length && value.every(hex);
}
function whole(value: unknown, { min, max }: { min: number; max: number }): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}
function choice<Key extends keyof SkyFonts>(value: unknown, key: Key): value is SkyFonts[Key] {
  return (FONT_CHOICES[key] as readonly unknown[]).includes(value);
}
function speed(value: unknown, key: SpeedKey): value is number {
  return value === 0 || whole(value, SKY_RANGES[key]);
}

// For writes: every field present and in range, and nothing else.
export function validSkyTheme(input: unknown): input is SkyTheme {
  const x = record(input);
  const sky = record(x.sky);
  const page = record(x.page);
  const fonts = record(x.fonts);
  return onlyKeys(x, Object.keys(SKY_DEFAULTS))
    && onlyKeys(sky, Object.keys(SKY_DEFAULTS.sky))
    && typeof x.enabled === 'boolean'
    && hex(sky.background) && hexList(sky.nebula, 3) && hex(sky.grid) && hexList(sky.stars, 5)
    && whole(x.starCount, SKY_RANGES.starCount)
    && speed(x.starTurnSeconds, 'starTurnSeconds')
    && speed(x.galaxyTurnSeconds, 'galaxyTurnSeconds')
    && speed(x.nebulaSeconds, 'nebulaSeconds')
    && typeof x.shootingStars === 'boolean'
    && onlyKeys(page, Object.keys(SKY_DEFAULTS.page))
    && hex(page.text) && hex(page.muted) && hex(page.panel) && hex(page.accent)
    && onlyKeys(fonts, Object.keys(SKY_DEFAULTS.fonts))
    && choice(fonts.heading, 'heading') && choice(fonts.body, 'body') && choice(fonts.code, 'code');
}

// For reads: each bad or missing value falls back to its own default.
export function skyTheme(input: unknown): SkyTheme {
  const x = record(input);
  const sky = record(x.sky);
  const page = record(x.page);
  const fonts = record(x.fonts);
  const d = SKY_DEFAULTS;
  const colour = (value: unknown, fallback: string) => hex(value) ? value : fallback;
  const colours = <T extends string[]>(value: unknown, fallback: T) =>
    fallback.map((item, index) => colour(Array.isArray(value) ? value[index] : undefined, item)) as T;
  const flag = (value: unknown, fallback: boolean) => typeof value === 'boolean' ? value : fallback;
  const seconds = (key: SpeedKey) => {
    const value = x[key];
    return speed(value, key) ? value : d[key];
  };
  const font = <Key extends keyof SkyFonts>(key: Key): SkyFonts[Key] => {
    const value = fonts[key];
    return choice(value, key) ? value : d.fonts[key];
  };
  return {
    enabled: flag(x.enabled, d.enabled),
    sky: {
      background: colour(sky.background, d.sky.background),
      nebula: colours(sky.nebula, d.sky.nebula),
      grid: colour(sky.grid, d.sky.grid),
      stars: colours(sky.stars, d.sky.stars),
    },
    starCount: whole(x.starCount, SKY_RANGES.starCount) ? x.starCount : d.starCount,
    starTurnSeconds: seconds('starTurnSeconds'),
    galaxyTurnSeconds: seconds('galaxyTurnSeconds'),
    nebulaSeconds: seconds('nebulaSeconds'),
    shootingStars: flag(x.shootingStars, d.shootingStars),
    page: {
      text: colour(page.text, d.page.text),
      muted: colour(page.muted, d.page.muted),
      panel: colour(page.panel, d.page.panel),
      accent: colour(page.accent, d.page.accent),
    },
    fonts: { heading: font('heading'), body: font('body'), code: font('code') },
  };
}

// Each wash's alpha times its peak opacity, as sky.css draws them.
const WASH_PEAKS = [0.25 * 0.75, 0.28 * 0.85, 0.22 * 0.65] as const;

type Rgb = [number, number, number];
const rgb = (colour: string) => [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16) / 255) as Rgb;

function luminance(colour: Rgb): number {
  const [r, g, b] = colour.map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// The worst-case contrast of a text colour on the sky: all three washes at peak on the
// same spot, screen blended over the background. Point stars and rings are left out.
export function skyContrast(theme: SkyTheme, text: string): number {
  const ground = WASH_PEAKS.reduce<Rgb>((under, alpha, index) => {
    const wash = rgb(theme.sky.nebula[index]!);
    return under.map((c, channel) => 1 - (1 - c) * (1 - alpha * wash[channel]!)) as Rgb;
  }, rgb(theme.sky.background));
  const [light, dark] = [luminance(rgb(text)), luminance(ground)].sort((a, b) => b - a) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

export const CONTRAST_FLOOR = 4.5;

// An artist's accent as the sky pages draw it: sky.css mixes it 25% with white.
function lifted(colour: string): string {
  return `#${rgb(colour).map((c) => Math.round((c * 0.75 + 0.25) * 255).toString(16).padStart(2, '0')).join('')}`;
}

// The first text on the sky that falls below the floor, or null. The focus outline takes
// the accent colour, so the accent pair covers it. Artist accents are each artist's own
// choice; the sky behind them is what the owner can change.
export function lowContrast(theme: SkyTheme): { pair: string; ratio: number } | null {
  const pairs: [string, string][] = [
    ['Text colour', theme.page.text],
    ['Muted text colour', theme.page.muted],
    ['Accent colour (links and focus)', theme.page.accent],
    ...ARTIST_ACCENTS.map((accent): [string, string] => [`Artist accent ${accent.name}`, lifted(accent.color)]),
  ];
  for (const [pair, colour] of pairs) {
    const ratio = skyContrast(theme, colour);
    if (ratio < CONTRAST_FLOOR) return { pair, ratio };
  }
  return null;
}

// Label colour on an accent-filled button: black or white, whichever reads better.
export function onAccent(accent: string): '#000000' | '#ffffff' {
  const light = luminance(rgb(accent));
  return (light + 0.05) / 0.05 >= 1.05 / (light + 0.05) ? '#000000' : '#ffffff';
}

// The sentence the refused save shows.
export function contrastMessage({ pair, ratio }: { pair: string; ratio: number }): string {
  // Rounded down, so a failing ratio never reads as passing.
  return `${pair} on the sky is ${(Math.floor(ratio * 100) / 100).toFixed(2)}:1; it needs at least ${CONTRAST_FLOOR}:1. Nothing was saved.`;
}

// Upper bound of each spectral colour's share of the stars, in the order of sky.stars.
export const STAR_SHARES = [0.08, 0.22, 0.42, 0.72, 1] as const;

export type SkyConditions = {
  reducedMotion: boolean;
  saveData: boolean;
  deviceMemory?: number | undefined;
  hardwareConcurrency?: number | undefined;
  paused: boolean;
  hidden: boolean;
  // A piece is running on this page; the sky must not take frames from it.
  runningPiece: boolean;
};

export type SkyMotion = {
  // false: the part holds its still pose.
  turn: boolean;
  drift: boolean;
  twinkle: boolean;
  shoot: boolean;
  // true: moving parts stop where they are.
  frozen: boolean;
  stars: number;
};

export function lowPower(c: SkyConditions): boolean {
  return c.reducedMotion || c.saveData
    || (c.deviceMemory !== undefined && c.deviceMemory <= 4)
    || (c.hardwareConcurrency !== undefined && c.hardwareConcurrency <= 4);
}

export function skyMotion(c: SkyConditions, theme: SkyTheme = SKY_DEFAULTS): SkyMotion {
  const weak = lowPower(c);
  const frozen = c.paused || c.hidden || c.runningPiece;
  return {
    turn: !weak,
    drift: !weak,
    twinkle: !c.reducedMotion,
    // false means no canvas is created at all.
    shoot: theme.shootingStars && !weak && !frozen,
    frozen,
    stars: weak ? Math.ceil(theme.starCount / 2) : theme.starCount,
  };
}
