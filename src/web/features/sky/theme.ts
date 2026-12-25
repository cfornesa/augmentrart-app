import { useEffect, useSyncExternalStore } from 'react';
import { skyTheme, type SkyTheme } from '../../../core/skyTheme.js';
import { requestJson } from '../../request.js';

// The owner's stored sky, read once per page load. null: not read, so no sky is drawn.
let theme: SkyTheme | null = null;
let asked = false;
const listeners = new Set<() => void>();

export function setSkyTheme(next: SkyTheme) {
  theme = next;
  listeners.forEach((listener) => listener());
}

export async function fetchSkyTheme(): Promise<SkyTheme> {
  const result = await requestJson<{ theme?: unknown }>('/api/sky-theme');
  if (!result.theme) throw new Error('no_theme');
  return skyTheme(result.theme);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useSkyTheme(wanted: boolean): SkyTheme | null {
  useEffect(() => {
    if (!wanted || asked) return;
    asked = true;
    // A save made meanwhile is newer than this answer.
    fetchSkyTheme().then((next) => { if (!theme) setSkyTheme(next); }).catch(() => { /* today's site */ });
  }, [wanted]);
  return useSyncExternalStore(subscribe, () => theme, () => null);
}
