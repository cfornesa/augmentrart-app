import { setSkyPaused, useSkyPaused } from './pause';
import { useSkyTheme } from './theme';
import { useSkyPage } from './useSkyPage';

export default function PauseSkySwitch() {
  const paused = useSkyPaused();
  const page = useSkyPage();
  const theme = useSkyTheme(page);
  if (!page || !theme?.enabled) return null;
  return <button type="button" role="switch" aria-checked={paused} onClick={() => setSkyPaused(!paused)}>
    Pause sky<span className="sky-switch__mark" aria-hidden="true">{paused ? '✓' : ''}</span>
  </button>;
}
