import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type Ref, type RefObject } from 'react';

export function SettingsPanel({ open, onClose, toggleRef, children, instrumentSlot }: {
  open: boolean;
  onClose: () => void;
  toggleRef?: RefObject<HTMLButtonElement | null>;
  children?: ReactNode;
  instrumentSlot?: Ref<HTMLDivElement>;
}) {
  const panel = useRef<HTMLElement>(null);
  const [top, setTop] = useState(72);
  useLayoutEffect(() => {
    if (!open || !panel.current || !toggleRef?.current) return;
    const group = toggleRef.current.closest('.scheme-button-group');
    const viewer = panel.current.offsetParent;
    if (!group || !(viewer instanceof HTMLElement)) return;
    const measure = () => {
      setTop(Math.max(0, group.getBoundingClientRect().bottom - viewer.getBoundingClientRect().top - viewer.clientTop + 8));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(group);
    observer.observe(viewer);
    return () => observer.disconnect();
  }, [open, toggleRef]);

  useEffect(() => {
    if (!open) return;
    function handleKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      onClose();
      toggleRef?.current?.focus();
    }
    document.addEventListener('keydown', handleKey, true);
    return () => document.removeEventListener('keydown', handleKey, true);
  }, [open, onClose, toggleRef]);

  if (!open) return null;
  return (
    <aside ref={panel} className="scheme-settings" aria-label="Piece controls"
      style={{ top, maxHeight: `calc(100% - ${top + 16}px)` }}>
      {children}
      {instrumentSlot && <div className="scheme-instrument-slot" ref={instrumentSlot} />}
    </aside>
  );
}

export function PanelSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="scheme-panel-section"><h3>{title}</h3>{children}</section>;
}

export function PanelRow({ name, children }: { name: string; children: ReactNode }) {
  return <label className="scheme-panel-row"><span>{name}</span>{children}</label>;
}
