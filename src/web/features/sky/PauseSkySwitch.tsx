import { setSkyPaused, useSkyPaused } from './pause';
import { useSkyPage } from './useSkyPage';

export default function PauseSkySwitch() {
  const paused = useSkyPaused();
  if (!useSkyPage()) return null;
  return <button type="button" role="switch" aria-checked={paused} onClick={() => setSkyPaused(!paused)}>
    Pause sky<span className="sky-switch__mark" aria-hidden="true">{paused ? '✓' : ''}</span>
  </button>;
}
