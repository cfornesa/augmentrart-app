import { useEffect, useRef, type PointerEvent } from 'react';

export type Direction = 'forward' | 'back' | 'left' | 'right';
type PressHandlers = { onPressStart: () => void; onPressEnd: () => void };

function PressButton({ name, className, icon, onPressStart, onPressEnd }: PressHandlers & {
  name: string; className: string; icon: string;
}) {
  const active = useRef<{ id: number; button: HTMLButtonElement } | null>(null);
  const handlers = useRef({ onPressStart, onPressEnd });
  handlers.current = { onPressStart, onPressEnd };

  function end() {
    if (active.current === null) return;
    const { id, button } = active.current;
    active.current = null;
    if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
    handlers.current.onPressEnd();
  }

  useEffect(() => () => {
    if (active.current !== null) {
      const { id, button } = active.current;
      active.current = null;
      if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
      handlers.current.onPressEnd();
    }
  }, []);

  function start(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || active.current !== null) return;
    active.current = { id: event.pointerId, button: event.currentTarget };
    event.currentTarget.setPointerCapture(event.pointerId);
    handlers.current.onPressStart();
  }

  function finish(event: PointerEvent<HTMLButtonElement>) {
    if (active.current?.id !== event.pointerId) return;
    end();
  }

  return (
    <button type="button" className={`scheme-press-button ${className}`} aria-label={name}
      onPointerDown={start} onPointerUp={finish} onPointerCancel={finish}
      onLostPointerCapture={end} onPointerLeave={finish} onBlur={end}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) finish(event);
      }}
      onClick={(event) => {
        if (event.detail === 0) {
          handlers.current.onPressStart();
          handlers.current.onPressEnd();
        }
      }}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg>
    </button>
  );
}

const directions: Array<{ direction: Direction; name: string; icon: string }> = [
  { direction: 'forward', name: 'Forward', icon: 'M12 20V4m-7 7 7-7 7 7' },
  { direction: 'left', name: 'Left', icon: 'M20 12H4m7-7-7 7 7 7' },
  { direction: 'right', name: 'Right', icon: 'M4 12h16m-7-7 7 7-7 7' },
  { direction: 'back', name: 'Back', icon: 'M12 4v16m-7-7 7 7 7-7' },
];

export function MovementCross({ onPressStart, onPressEnd, floatUp, floatDown }: {
  onPressStart?: (direction: Direction) => void;
  onPressEnd?: (direction: Direction) => void;
  floatUp?: PressHandlers;
  floatDown?: PressHandlers;
}) {
  return (
    <div className="scheme-movement">
      <div className="scheme-cross">
        {onPressStart && onPressEnd && directions.map(({ direction, name, icon }) => (
          <PressButton key={direction} name={name} className={`scheme-cross--${direction}`} icon={icon}
            onPressStart={() => onPressStart(direction)} onPressEnd={() => onPressEnd(direction)} />
        ))}
      </div>
      {(floatUp || floatDown) && <div className="scheme-float">
        {floatUp && <PressButton name="Float up" className="" icon="M5 16l7-8 7 8" {...floatUp} />}
        {floatDown && <PressButton name="Float down" className="" icon="M5 8l7 8 7-8" {...floatDown} />}
      </div>}
    </div>
  );
}
