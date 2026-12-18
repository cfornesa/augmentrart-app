import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';

const icon = new URL('../augmentrart-monogram.svg?no-inline', import.meta.url).href;

export default function SiteHeader({ children }: { children?: ReactNode }) {
  const [open, setOpen] = useState(false);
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
    document.addEventListener('keydown', keydown);
    document.addEventListener('pointerdown', pointerdown);
    return () => {
      document.removeEventListener('keydown', keydown);
      document.removeEventListener('pointerdown', pointerdown);
    };
  }, [open]);

  return <header className="chrome-header">
    <Link className="chrome-home" to="/" aria-label="AugmentrART home" onClick={() => { if (open) close(); }}>
      <img src={icon} alt="" />
    </Link>
    <button className="chrome-toggle" type="button" ref={button} aria-label="Menu" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}>
      <span aria-hidden="true">☰</span>
    </button>
    <nav id="site-menu" ref={menu} className="chrome-menu" aria-label="Site" hidden={!open} onClick={(event) => {
      if ((event.target as Element).closest('a, button')) close();
    }}>
      <Link to="/artists">Artists</Link>
      <Link to="/feed">Feed</Link>
      {children}
    </nav>
  </header>;
}
