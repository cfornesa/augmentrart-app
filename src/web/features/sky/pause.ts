import { useSyncExternalStore } from 'react';

// The visitor's "Pause sky" choice, kept in this browser only.
const key = 'augmentrart-sky-paused';
const listeners = new Set<() => void>();

function read(): boolean {
  try { return localStorage.getItem(key) === '1'; } catch { return false; }
}

let paused: boolean | undefined;

export function setSkyPaused(next: boolean) {
  paused = next;
  // A blocked store still pauses the sky for this visit.
  try { localStorage.setItem(key, next ? '1' : '0'); } catch { /* not kept */ }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useSkyPaused(): boolean {
  return useSyncExternalStore(subscribe, () => (paused ??= read()), () => false);
}
