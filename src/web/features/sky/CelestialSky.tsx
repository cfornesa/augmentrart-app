import { useEffect, useLayoutEffect, useMemo, useState, type CSSProperties } from 'react';
import { STAR_SHARES, onAccent, skyMotion, type SkyTheme } from '../../../core/skyTheme.js';
import { useSkyPaused } from './pause';
import ShootingStars from './ShootingStars';
import { useSkyTheme } from './theme';
import { useRunningPiece, useSkyPage } from './useSkyPage';
// Vite handles stylesheet imports; TypeScript has no CSS declaration in this starter.
// @ts-expect-error Vite resolves CSS imports at build time.
import './sky.css';

const reducedQuery = '(prefers-reduced-motion: reduce)';

type Device = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

function useConditions() {
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia(reducedQuery).matches);
  const [hidden, setHidden] = useState(() => document.visibilityState === 'hidden');
  useEffect(() => {
    const query = window.matchMedia(reducedQuery);
    const motion = () => setReducedMotion(query.matches);
    const visibility = () => setHidden(document.visibilityState === 'hidden');
    query.addEventListener('change', motion);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      query.removeEventListener('change', motion);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);
  const device = navigator as Device;
  return {
    reducedMotion,
    hidden,
    saveData: Boolean(device.connection?.saveData),
    deviceMemory: device.deviceMemory,
    hardwareConcurrency: device.hardwareConcurrency,
  };
}

// 'system' sets nothing, so the stylesheet's fallback (the look without the sky) stands.
const fontStacks: Record<string, string> = {
  pinyon: "'Pinyon Script', cursive",
  lora: "'Lora', serif",
  courier: "'Courier Prime', monospace",
};

// The page colours and fonts the stylesheets read; unset whenever no sky is drawn.
function pageVariables({ page, fonts, sky }: SkyTheme): [string, string | undefined][] {
  return [
    ['--sky-background', sky.background],
    ['--page-text', page.text],
    ['--page-muted', page.muted],
    ['--page-panel', page.panel],
    ['--page-accent', page.accent],
    ['--page-on-accent', onAccent(page.accent)],
    ['--font-heading', fontStacks[fonts.heading]],
    ['--font-body', fontStacks[fonts.body]],
    ['--font-code', fontStacks[fonts.code]],
  ];
}

function makeStars(count: number) {
  return Array.from({ length: count }, () => {
    const size = Math.random() < 0.07 ? 2 + Math.random() * 1.2 : 0.7 + Math.random() * 0.9;
    const spectral = Math.random();
    return {
      // Which of the five star colours; the colour itself is the owner's.
      shade: STAR_SHARES.findIndex((share) => spectral < share),
      style: {
      left: `${(Math.random() * 100).toFixed(1)}%`,
      top: `${(Math.random() * 100).toFixed(1)}%`,
      width: `${size.toFixed(1)}px`,
      height: `${size.toFixed(1)}px`,
      animationDuration: `${(10 + Math.random() * 14).toFixed(1)}s`,
      animationDelay: `${(-Math.random() * 15).toFixed(1)}s`,
      } satisfies CSSProperties,
    };
  });
}

// contained: the admin preview, which stays inside its box and leaves the page alone.
export function Sky({ theme, contained = false }: { theme: SkyTheme; contained?: boolean }) {
  const paused = useSkyPaused();
  const running = useRunningPiece();
  const motion = skyMotion({ ...useConditions(), paused, runningPiece: running }, theme);
  const stars = useMemo(() => makeStars(motion.stars), [motion.stars]);

  // The body is transparent only while the sky is there to paint the ground.
  useLayoutEffect(() => {
    if (contained) return;
    const root = document.documentElement;
    const set = pageVariables(theme);
    root.classList.add('sky-on');
    root.dataset.headingFont = theme.fonts.heading;
    for (const [name, value] of set) if (value) root.style.setProperty(name, value);
    return () => {
      root.classList.remove('sky-on');
      delete root.dataset.headingFont;
      for (const [name] of set) root.style.removeProperty(name);
    };
  }, [contained, theme]);

  const variables = {
    '--sky-background': theme.sky.background,
    '--sky-nebula-1': theme.sky.nebula[0],
    '--sky-nebula-2': theme.sky.nebula[1],
    '--sky-nebula-3': theme.sky.nebula[2],
    '--sky-grid': theme.sky.grid,
    '--sky-star-turn': `${theme.starTurnSeconds}s`,
    '--sky-galaxy-turn': `${theme.galaxyTurnSeconds}s`,
    '--sky-drift-1': `${theme.nebulaSeconds}s`,
    '--sky-drift-2': `${theme.nebulaSeconds && theme.nebulaSeconds + 10}s`,
    '--sky-drift-3': `${theme.nebulaSeconds && theme.nebulaSeconds + 20}s`,
  } as CSSProperties;

  return <div className={contained ? 'sky sky--contained' : 'sky'} aria-hidden="true" style={variables}
    data-turn={motion.turn} data-drift={motion.drift} data-twinkle={motion.twinkle} data-frozen={motion.frozen}>
    <div className="sky__wash sky__wash--1" />
    <div className="sky__wash sky__wash--2" />
    <div className="sky__wash sky__wash--3" />
    <svg className="sky__grid" viewBox="0 0 100 100" focusable="false" fill="none" stroke="currentColor">
      <circle cx="50" cy="50" r="48" strokeWidth="0.1" strokeDasharray="1 3" />
      <circle cx="50" cy="50" r="35" strokeWidth="0.1" />
      <circle cx="50" cy="50" r="20" strokeWidth="0.08" strokeDasharray="2 1" />
      <line x1="50" y1="2" x2="50" y2="98" strokeWidth="0.05" />
      <line x1="2" y1="50" x2="98" y2="50" strokeWidth="0.05" />
      <path d="M 16 16 L 84 84 M 84 16 L 16 84" strokeDasharray="1 5" strokeWidth="0.05" />
    </svg>
    <div className="sky__disc">
      {stars.map(({ shade, style }, index) => {
        const colour = theme.sky.stars[shade]!;
        return <span key={index} className="sky__star"
          style={{ ...style, background: colour, boxShadow: `0 0 4px 1px color-mix(in srgb, ${colour} 40%, transparent)` }} />;
      })}
    </div>
    {motion.shoot && <ShootingStars contained={contained} />}
  </div>;
}

export default function CelestialSky() {
  const page = useSkyPage();
  const theme = useSkyTheme(page);
  return page && theme?.enabled ? <Sky theme={theme} /> : null;
}
