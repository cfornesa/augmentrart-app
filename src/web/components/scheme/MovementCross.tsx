import { useCallback, useEffect, useRef, type PointerEvent } from 'react';

export const TURN_REPEAT_MS = 90;
export type Direction = 'forward' | 'back' | 'left' | 'right';
type PressHandlers = { onPressStart: () => void; onPressEnd: () => void };

function PressButton({ name, className, icon, onPressStart, onPressEnd }: PressHandlers & {
  name: string; className: string; icon: string;
}) {
  const active = useRef<{ id: number; button: HTMLButtonElement } | null>(null);
  const keyboard = useRef(false);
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
      onLostPointerCapture={end} onPointerLeave={finish} onBlur={() => {
        end();
        if (keyboard.current) { keyboard.current = false; handlers.current.onPressEnd(); }
      }}
      onKeyDown={event => {
        if (event.key !== ' ' && event.key !== 'Enter') return;
        event.preventDefault();
        if (!keyboard.current) { keyboard.current = true; handlers.current.onPressStart(); }
      }}
      onKeyUp={event => {
        if (event.key !== ' ' && event.key !== 'Enter') return;
        event.preventDefault();
        if (keyboard.current) { keyboard.current = false; handlers.current.onPressEnd(); }
      }}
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

export function floatAmount(elapsed: number) {
  return Math.min(4, 1 + Math.max(0, elapsed) / 600);
}

// Repeat immediately, then accelerate held floating up to a fixed step size.
export function useFloatRepeat(cadence: number, move: (direction: number, amount: number) => void) {
  const timer = useRef<number | null>(null);
  const latest = useRef(move); latest.current = move;
  const stop = useCallback(() => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
  }, []);
  useEffect(() => {
    window.addEventListener('blur', stop);
    return () => { stop(); window.removeEventListener('blur', stop); };
  }, [stop]);
  function start(direction: number) {
    stop();
    const began = performance.now();
    const tick = () => latest.current(direction, floatAmount(performance.now() - began));
    tick();
    timer.current = window.setInterval(tick, cadence);
  }
  return { start, stop };
}

function TurnButton({ name, icon, turn }: { name: string; icon: string; turn: () => void }) {
  const repeat = useFloatRepeat(TURN_REPEAT_MS, () => turn());
  return <PressButton name={name} className="" icon={icon}
    onPressStart={() => repeat.start(1)} onPressEnd={repeat.stop} />;
}

export function MovementCross({ onPressStart, onPressEnd, floatUp, floatDown, turnLeft, turnRight, reset }: {
  onPressStart?: (direction: Direction) => void;
  onPressEnd?: (direction: Direction) => void;
  floatUp?: PressHandlers;
  floatDown?: PressHandlers;
  turnLeft?: () => void; turnRight?: () => void; reset?: () => void;
}) {
  return (
    <div className="scheme-movement">
      <div className="scheme-cross">
        {onPressStart && onPressEnd && directions.map(({ direction, name, icon }) => (
          <PressButton key={direction} name={name} className={`scheme-cross--${direction}`} icon={icon}
            onPressStart={() => onPressStart(direction)} onPressEnd={() => onPressEnd(direction)} />
        ))}
      </div>
      {(turnLeft || turnRight || reset) && <div className="scheme-float">
        {turnLeft && <TurnButton name="Turn left" icon="M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 12" turn={turnLeft} />}
        {reset && <button type="button" className="scheme-press-button" aria-label="Reset view" onClick={reset}>⌂</button>}
        {turnRight && <TurnButton name="Turn right" icon="m16 5 5 5-5 5m5-5H10a6 6 0 0 0 0 12" turn={turnRight} />}
      </div>}
      {(floatUp || floatDown) && <div className="scheme-float">
        {floatUp && <PressButton name="Float up" className="" icon="M5 16l7-8 7 8" {...floatUp} />}
        {floatDown && <PressButton name="Float down" className="" icon="M5 8l7 8 7-8" {...floatDown} />}
      </div>}
    </div>
  );
}
