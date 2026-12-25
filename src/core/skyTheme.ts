// The celestial sky's default values and motion rules (THEME-01, T1).
// The values are the Augment Humankind ones; docs/celestial-theme-plan.md sections 1 and 3 name them.

export type SkyTheme = {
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
