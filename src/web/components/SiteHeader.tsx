import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';

const icon = new URL('../augmentrart-monogram.svg?no-inline', import.meta.url).href;

export default function SiteHeader({ children, onNavigate }: { children?: ReactNode; onNavigate?(): void }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const header = useRef<HTMLElement>(null);
  const menu = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  function close() {
    setOpen(false);
    button.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    function keydown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        button.current?.focus();
      }
    }
    function pointerdown(event: PointerEvent) {
      if (event.target instanceof Node && !menu.current?.contains(event.target) && !button.current?.contains(event.target)) {
        setOpen(false);
        window.setTimeout(() => button.current?.focus(), 0);
      }
    }
    const element = header.current;
    element?.addEventListener('keydown', keydown);
    document.addEventListener('pointerdown', pointerdown);
    return () => {
      element?.removeEventListener('keydown', keydown);
      document.removeEventListener('pointerdown', pointerdown);
    };
  }, [open]);

  return <header ref={header} className="chrome-header">
    <Link className="chrome-home" to="/" aria-label="AugmentrART home" onClick={() => { if (open) close(); onNavigate?.(); }}>
      <img src={icon} alt="" />
    </Link>
    <button className="chrome-toggle" type="button" ref={button} aria-label="Menu" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
      <span aria-hidden="true">☰</span>
    </button>
    <nav id={id} ref={menu} className="chrome-menu" aria-label="Site" hidden={!open} onClick={(event) => {
      // A switch keeps the menu open, so its new state can be seen.
      if ((event.target as Element).closest('a, button:not([role="switch"])')) close();
      if ((event.target as Element).closest('a')) onNavigate?.();
    }}>
      <Link to="/artists">Artists</Link>
      <Link to="/feed">Feed</Link>
      {children}
    </nav>
  </header>;
}
