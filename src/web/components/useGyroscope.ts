import { useCallback, useEffect, useRef, useState } from 'react';
import { hasOrientationReading, isPermissionGatedIOS, lookChange, orientationLook, type Look } from '../../core/gyroscope.js';

const driverEvent = 'augmentrart:view-driver';
type Driver = 'hand' | 'gyroscope';
type Sensor = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };
export const gyroIcon = 'M12 2 22 12 12 22 2 12 12 2Zm0 4v12m-6-6h12';

export function announceViewDriver(driver: Driver, owner?: symbol) {
  window.dispatchEvent(new CustomEvent(driverEvent, { detail: { driver, owner } }));
}

export function useGyroscope(onLook: (change: Look) => void, enabled = true) {
  const callback = useRef(onLook); callback.current = onLook;
  const owner = useRef(Symbol('gyroscope'));
  const previous = useRef<Look | null>(null);
  const pending = useRef(0);
  const [available, setAvailable] = useState(() =>
    typeof window !== 'undefined' && isPermissionGatedIOS(navigator.platform, navigator.maxTouchPoints,
      typeof (window.DeviceOrientationEvent as Sensor | undefined)?.requestPermission === 'function'));
  const [active, setActive] = useState(false);
  const [error, setError] = useState(false);
  const stop = useCallback(() => { pending.current++; previous.current = null; setActive(false); }, []);
  useEffect(() => {
    if (!enabled) stop();
  }, [enabled, stop]);
  useEffect(() => {
    function driver(event: Event) {
      const detail = (event as CustomEvent<{ driver: Driver; owner?: symbol }>).detail;
      if (detail?.owner !== owner.current) stop();
    }
    window.addEventListener(driverEvent, driver);
    return () => window.removeEventListener(driverEvent, driver);
  }, [stop]);
  useEffect(() => {
    if (!enabled) return;
    function orient(event: DeviceOrientationEvent) {
      if (!hasOrientationReading(event)) return;
      setAvailable(true);
      if (!active || !enabled) return;
      const next = orientationLook({ alpha: event.alpha, beta: event.beta, gamma: event.gamma });
      if (previous.current) callback.current(lookChange(previous.current, next));
      previous.current = next;
    }
    window.addEventListener('deviceorientation', orient);
    return () => window.removeEventListener('deviceorientation', orient);
  }, [active, enabled]);
  async function toggle() {
    if (active) { stop(); return; }
    const request = ++pending.current;
    try {
      const sensor = window.DeviceOrientationEvent as Sensor | undefined;
      if (!sensor || (sensor.requestPermission && await sensor.requestPermission() !== 'granted')) {
        if (request === pending.current) setError(true);
        return;
      }
      if (request !== pending.current || !enabled) return;
      previous.current = null; setError(false);
      announceViewDriver('gyroscope', owner.current);
      setActive(true);
    } catch { if (request === pending.current) setError(true); }
  }
  return { available: available && enabled, active, error, toggle, stop };
}
