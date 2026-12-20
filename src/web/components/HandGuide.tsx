import { useEffect, useRef, useState, type RefObject } from 'react';

export const handSteps = [
  { title: 'Look', text: 'Hold your hand open without pinching and move it to turn the view.' },
  { title: 'Move', text: 'Pinch and hold until it locks, then move.' },
  { title: 'Orbit', text: 'In a 3D piece, Look and Move turn the model.' },
  { title: 'Zoom', text: 'While pinched and locked, move your hand toward or away from the camera. Your palm size controls zoom.' },
  { title: 'Stop safely', text: 'Release the pinch or lower your hand out of view to stop.' },
];

// Sentinels also catch Tab leaving a sandboxed frame.
export function useDialogFocus(ref: RefObject<HTMLElement | null>, close: () => void) {
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const opener = document.activeElement as HTMLElement | null;
    const items = () => Array.from(root.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), iframe, [tabindex="0"]'))
      .filter(el => !el.hasAttribute('data-focus-start') && !el.hasAttribute('data-focus-end') && !el.hidden && el.getClientRects().length > 0);
    const first = () => items()[0]?.focus();
    const last = () => items().at(-1)?.focus();
    const start = root.querySelector<HTMLElement>('[data-focus-start]');
    const end = root.querySelector<HTMLElement>('[data-focus-end]');
    start?.addEventListener('focus', last);
    end?.addEventListener('focus', first);
    function key(event: KeyboardEvent) {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); latest.current(); }
      if (event.key === 'Tab') {
        const list = items();
        if (!list.length) { event.preventDefault(); root?.focus(); }
        else if (event.shiftKey && document.activeElement === list[0]) { event.preventDefault(); last(); }
        else if (!event.shiftKey && document.activeElement === list.at(-1)) { event.preventDefault(); first(); }
      }
    }
    function contain(event: FocusEvent) {
      if (event.target instanceof Node && !root?.contains(event.target)) {
        (root?.querySelector<HTMLElement>('[data-dialog-initial]') ?? items()[0])?.focus();
      }
    }
    document.addEventListener('focusin', contain);
    root.addEventListener('keydown', key);
    (root.querySelector<HTMLElement>('[data-dialog-initial]') ?? items()[0])?.focus();
    return () => {
      document.removeEventListener('focusin', contain);
      root.removeEventListener('keydown', key);
      start?.removeEventListener('focus', last);
      end?.removeEventListener('focus', first);
      if (opener?.isConnected) opener.focus();
    };
  }, [ref]);
}

export function FocusEdges() {
  return <><span data-focus-start tabIndex={0} aria-hidden="true" /><span data-focus-end tabIndex={0} aria-hidden="true" /></>;
}

function HandGuideDialog({ close }: { close(): void }) {
  const [step, setStep] = useState(0);
  const dialog = useRef<HTMLDivElement>(null);
  useDialogFocus(dialog, close);
  return <div className="guide-backdrop">
    <div ref={dialog} className="hand-guide" role="dialog" aria-modal="true" aria-label="Hand gesture guide" tabIndex={-1}>
      <span data-focus-start tabIndex={0} aria-hidden="true" />
      <button type="button" className="guide-close" aria-label="Close guide" onClick={close}>×</button>
      <h2>Hand gesture guide</h2>
      <section aria-live="polite"><h3>{handSteps[step]!.title}</h3><p>{handSteps[step]!.text}</p></section>
      <div className="guide-dots" aria-label={`Step ${step + 1} of ${handSteps.length}`}>
        {handSteps.map((s, i) => <span key={s.title} data-current={i === step} />)}
      </div>
      <div className="guide-actions">
        <button disabled={step === 0} onClick={() => setStep(n => n - 1)}>Previous</button>
        <button disabled={step === handSteps.length - 1} onClick={() => setStep(n => n + 1)}>Next</button>
      </div>
      <p>The camera is optional, off by default, and on only while in use.</p>
      <span data-focus-end tabIndex={0} aria-hidden="true" />
    </div>
  </div>;
}

export function HandGuideButton() {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="scheme-icon-button" aria-label="Hand gesture guide" title="Hand gesture guide" onClick={() => setOpen(true)}>
      <span className="scheme-icon" aria-hidden="true">?</span><span className="scheme-icon-label" aria-hidden="true">Hand gesture guide</span>
    </button>
    {open && <HandGuideDialog close={() => setOpen(false)} />}
  </>;
}
