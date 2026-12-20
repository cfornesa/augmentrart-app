import { useRef, type PointerEvent } from 'react';

export function ZoomSlider({ value, onChange }: { value: number; onChange?: (value: number) => void }) {
  const pointer = useRef<number | null>(null);
  if (!onChange) return null;
  function update(event: PointerEvent<HTMLInputElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const inset = 10;
    const fraction = (rect.bottom - inset - event.clientY) / (rect.height - inset * 2);
    onChange?.(Math.max(0, Math.min(1, fraction)));
  }
  return (
    <div className="scheme-zoom">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="10" cy="10" r="6" /><path d="m15 15 6 6" />
      </svg>
      <input type="range" aria-label="Zoom" min="0" max="1" step="any" value={Math.max(0, Math.min(1, value))}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.focus();
          pointer.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
          update(event);
        }}
        onPointerMove={(event) => { if (pointer.current === event.pointerId) update(event); }}
        onPointerUp={() => { pointer.current = null; }}
        onPointerCancel={() => { pointer.current = null; }}
        onLostPointerCapture={() => { pointer.current = null; }} />
    </div>
  );
}
