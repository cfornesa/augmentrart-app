// The celestial sky's default values and motion rules (THEME-01, T1).
// The values are the Augment Humankind ones; docs/celestial-theme-plan.md sections 1 and 3 name them.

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
function speed(value: unknown, key: SpeedKey): value is number {
  return value === 0 || whole(value, SKY_RANGES[key]);
}

// For writes: every field present and in range, and nothing else.
export function validSkyTheme(input: unknown): input is SkyTheme {
  const x = record(input);
  const sky = record(x.sky);
  return onlyKeys(x, Object.keys(SKY_DEFAULTS))
    && onlyKeys(sky, Object.keys(SKY_DEFAULTS.sky))
    && typeof x.enabled === 'boolean'
    && hex(sky.background) && hexList(sky.nebula, 3) && hex(sky.grid) && hexList(sky.stars, 5)
    && whole(x.starCount, SKY_RANGES.starCount)
    && speed(x.starTurnSeconds, 'starTurnSeconds')
    && speed(x.galaxyTurnSeconds, 'galaxyTurnSeconds')
    && speed(x.nebulaSeconds, 'nebulaSeconds')
    && typeof x.shootingStars === 'boolean';
}

// For reads: each bad or missing value falls back to its own default.
export function skyTheme(input: unknown): SkyTheme {
  const x = record(input);
  const sky = record(x.sky);
  const d = SKY_DEFAULTS;
  const colour = (value: unknown, fallback: string) => hex(value) ? value : fallback;
  const colours = <T extends string[]>(value: unknown, fallback: T) =>
    fallback.map((item, index) => colour(Array.isArray(value) ? value[index] : undefined, item)) as T;
  const flag = (value: unknown, fallback: boolean) => typeof value === 'boolean' ? value : fallback;
  const seconds = (key: SpeedKey) => {
    const value = x[key];
    return speed(value, key) ? value : d[key];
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
