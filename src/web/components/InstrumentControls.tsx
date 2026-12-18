import { useEffect, useRef, type RefObject } from 'react';
import type { InstrumentBinding, InstrumentAssets as Assets } from '../../core/instrumentSignals';




declare global {
  interface Window {
    AugmentrInstruments?: { mountInstrument(host: HTMLElement, viewer: HTMLElement, binding: InstrumentBinding, assets: Assets): () => void };
  }
}
let engine: Promise<NonNullable<Window['AugmentrInstruments']>> | undefined;
function loadEngine() {
  return engine ??= new Promise((resolve, reject) => {
    if (window.AugmentrInstruments) return resolve(window.AugmentrInstruments);
    const script = document.createElement('script'); script.src = '/vendor/instruments/engine.js';
    script.onload = () => window.AugmentrInstruments ? resolve(window.AugmentrInstruments) : reject(new Error('Engine unavailable'));
    script.onerror = () => reject(new Error('Engine unavailable')); document.head.append(script);
  });
}
export function InstrumentControls({ viewer, binding, sound }: { sound?: import('./roomSound').RoomSoundState; viewer: RefObject<HTMLDivElement | null>; binding: InstrumentBinding & { controls?: import('../../core/exhibitControls').ExhibitControls } }) {
  const host = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(binding);
  const soundRef = useRef(sound); soundRef.current = sound;
  useEffect(() => {
    let cancelled = false, cleanup: (() => void) | undefined;
    void loadEngine().then(engine => {
      if (!cancelled && host.current && viewer.current) {
        cleanup = engine.mountInstrument(host.current, viewer.current, JSON.parse(key), {
        wasm: '/vendor/instruments/wasm', model: '/vendor/instruments/model.task'
        });
        if (soundRef.current) host.current.dispatchEvent(new CustomEvent('exhibit-sound', { detail: soundRef.current }));
      }
    }).catch(() => { if (!cancelled && host.current) host.current.textContent = 'Instruments could not load.'; });
    return () => { cancelled = true; cleanup?.(); };
  }, [viewer, key]);
  useEffect(() => { if (sound) host.current?.dispatchEvent(new CustomEvent('exhibit-sound', { detail: sound })); }, [sound]);
  return <div ref={host} style={{ display: 'contents' }} />;
}
