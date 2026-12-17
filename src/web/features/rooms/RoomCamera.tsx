import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { HandSample } from '../../../core/handGrammar.js';

export default function RoomCamera({ wall, onSample }: { wall: HTMLDivElement | null; onSample(sample: HandSample, now: number): void }) {
  const video = useRef<HTMLVideoElement>(null);
  const callback = useRef(onSample); callback.current = onSample;
  const [active, setActive] = useState(false);
  const [hand, setHand] = useState(false);
  const [opacity, setOpacity] = useState(100);
  const [error, setError] = useState('');
  const stream = useRef<MediaStream | null>(null);
  const [starting, setStarting] = useState(false);
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    void (async () => {
      try {
        const acquired = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
        if (cancelled) { acquired.getTracks().forEach(t => t.stop()); return; }
        stream.current = acquired;
        if (video.current) { video.current.srcObject = acquired; await video.current.play(); }
      } catch { if (!cancelled) { setError('Camera unavailable. Keys and touch still work.'); setActive(false); } }
      finally { if (!cancelled) setStarting(false); }
    })();
    return () => { cancelled = true; stream.current?.getTracks().forEach(t => t.stop()); stream.current = null; };
  }, [active]);
  useEffect(() => {
    if (!active || !hand) return;
    let cancelled = false, animation = 0, last = -1;
    let tracker: import('@mediapipe/tasks-vision').HandLandmarker | undefined;
    void (async () => {
      try {
        const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision');
        const files = await FilesetResolver.forVisionTasks('/vendor/instruments/wasm');
        const result = await HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: '/vendor/instruments/model.task', delegate: 'CPU' }, runningMode: 'VIDEO', numHands: 1 });
        if (cancelled) { result.close(); return; }
        tracker = result;
        const tick = () => {
          const v = video.current;
          if (!v || cancelled) return;
          if (v.readyState >= 2 && v.currentTime !== last) {
            last = v.currentTime;
            const points = result.detectForVideo(v, performance.now()).landmarks[0];
            const distance = (a: number, b: number) => {
              const p = points?.[a], q = points?.[b];
              return p && q ? Math.hypot(p.x-q.x, p.y-q.y, p.z-q.z) : 0;
            };
            const wrist = points?.[0], scale = distance(0, 9);
            callback.current({ present: Boolean(wrist), x: wrist ? 1-wrist.x : 0, y: wrist?.y ?? 0,
              palmScale: scale, pinch: scale > 0 && distance(4, 8)/scale < .3 }, performance.now());
          }
          animation = requestAnimationFrame(tick);
        };
        animation = requestAnimationFrame(tick);
      } catch { if (!cancelled) { setError('Hand navigation unavailable. Keys and touch still work.'); setHand(false); } }
    })();
    return () => { cancelled = true; cancelAnimationFrame(animation); tracker?.close();
      callback.current({ present: false, x: 0, y: 0, palmScale: 0, pinch: false }, performance.now()); };
  }, [active, hand]);
  return <>
    {wall && createPortal(<div className="room-camera-wall" aria-hidden="true">
      {active && <video ref={video} muted playsInline style={{ opacity: opacity / 100 }} />}
    </div>, wall)}
    <div className="room-camera-controls">
      <button type="button" disabled={starting} onClick={() => { setError(''); if (active) { setHand(false); setActive(false); } else { setStarting(true); setActive(true); } }}>{active ? 'Stop camera' : 'Start camera'}</button>
      {active && <><label>Camera opacity <input type="range" min="0" max="100" value={opacity} onChange={e => setOpacity(Number(e.target.value))} /></label>
        <button type="button" aria-pressed={hand} onClick={() => setHand(!hand)}>{hand ? 'Stop hand navigation' : 'Start hand navigation'}</button></>}
      <small>Your camera stays on this device.</small><span role="status">{error}</span>
    </div>
  </>;
}
