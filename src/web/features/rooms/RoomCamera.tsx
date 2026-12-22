import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { HandSample } from '../../../core/handGrammar.js';
import type { HandStatus } from '../../components/scheme/Toast.js';
import { announceViewDriver } from '../../components/useGyroscope.js';
import { sharedTracking } from '../../sharedTracking.js';

export default function RoomCamera({ wall, controlsHost, onSample, onTrackingChange }: { wall: HTMLDivElement | null; controlsHost: HTMLDivElement | null; onSample(sample: HandSample, now: number): void; onTrackingChange(active: HandStatus): void }) {
  const video = useRef<HTMLVideoElement>(null);
  const callback = useRef(onSample); callback.current = onSample;
  const [active, setActive] = useState(false);
  const [hand, setHand] = useState(false);
  const [opacity, setOpacity] = useState(100);
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);
  useEffect(() => {
    function driver(event: Event) {
      if ((event as CustomEvent<{ driver: string }>).detail.driver === 'gyroscope') setHand(false);
    }
    window.addEventListener('augmentrart:view-driver', driver);
    return () => window.removeEventListener('augmentrart:view-driver', driver);
  }, []);
  const stream = useRef<MediaStream | null>(null);
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    void (async () => {
      try {
        const acquired = await sharedTracking.camera.acquire('room');
        if (cancelled) return;
        stream.current = acquired;
        if (video.current) { video.current.srcObject = acquired; await video.current.play(); }
      } catch { if (!cancelled) { setError('Camera unavailable. Keys and touch still work.'); setActive(false); } }
      finally { if (!cancelled) setStarting(false); }
    })();
    return () => { cancelled = true; stream.current = null; sharedTracking.camera.release('room'); };
  }, [active]);
  useEffect(() => {
    if (!active || !hand) return;
    onTrackingChange('preparing');
    let cancelled = false, release: (() => void) | undefined;
    void (async () => {
      try {
        const acquired = await sharedTracking.camera.acquire('room-tracking');
        if (cancelled) return;
        const unsubscribe = await sharedTracking.subscribe(acquired, { wasm: '/vendor/instruments/wasm', model: '/vendor/instruments/model.task' }, ({ points, palmScale, pinch, pinchRatio, pointing, now }) => {
          const wrist = points?.[0];
          callback.current({ present: Boolean(wrist), x: wrist ? 1-wrist.x : 0, y: wrist?.y ?? 0, palmScale, pinch, pinchRatio, pointing }, now);
        });
        if (cancelled) unsubscribe(); else { release = unsubscribe; onTrackingChange('ready'); }
      } catch { if (!cancelled) { setError('Hand navigation unavailable. Keys and touch still work.'); setHand(false); } }
    })();
    return () => {
      cancelled = true; onTrackingChange('off'); release?.(); sharedTracking.camera.release('room-tracking');
      callback.current({ present: false, x: 0, y: 0, palmScale: 0, pinch: false }, performance.now());
    };
  }, [active, hand, onTrackingChange]);
  return <>
    {wall && createPortal(<div className="room-camera-wall" aria-hidden="true">
      {active && <video ref={video} muted playsInline style={{ opacity: opacity / 100 }} />}
    </div>, wall)}
    {controlsHost && createPortal(<div className="room-camera-controls">
      <button type="button" disabled={starting} onClick={() => { setError(''); if (active) { setHand(false); setActive(false); } else { setStarting(true); setActive(true); } }}>{active ? 'Stop camera' : 'Start camera'}</button>
      {active && <><label>Camera opacity <input type="range" min="0" max="100" value={opacity} onChange={e => setOpacity(Number(e.target.value))} /></label>
        <button type="button" aria-pressed={hand} onClick={() => { if (!hand) announceViewDriver('hand'); setHand(!hand); }}>{hand ? 'Stop hand navigation' : 'Start hand navigation'}</button></>}
      <small>Your camera stays on this device.</small><span role="status">{error}</span>
    </div>, controlsHost)}
  </>;
}
