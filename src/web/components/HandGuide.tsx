import { useEffect, useRef, useState, type RefObject } from 'react';

export const handSteps = [
  { title: 'Look', text: 'Hold your hand open and move smoothly to turn the view. Small tracking movements are filtered.' },
  { title: 'Move', text: 'Point, pinch and hold until Move appears. Move up or down to travel and sideways to strafe.' },
  { title: 'Orbit', text: 'With an open or closed hand, pinch and hold, then sweep your hand to orbit.' },
  { title: 'Zoom', text: 'While pinched and locked, move your hand toward or away from the camera. Your palm size controls zoom.' },
  { title: 'Stop safely', text: 'Release the pinch or lower your hand out of view to stop.' },
];

export function HandIllustration({ step }: { step: number }) {
  const poses = [
    'M42 77 L31 60 Q27 52 32 49 L42 59 L39 31 Q40 25 45 28 L49 46 L49 21 Q52 16 56 21 L58 44 L61 24 Q65 20 68 26 L66 47 L73 34 Q78 32 79 38 L73 61 Q70 74 59 80 L59 91 L42 91 Z',
    'M42 79 L32 60 L36 53 L48 62 L49 29 Q53 23 57 29 L59 52 Q71 43 75 52 L72 70 L59 81 L59 91 L42 91 Z',
    'M42 80 L33 65 Q29 56 37 51 L46 48 Q52 40 59 47 Q65 43 70 49 L75 60 L69 74 L59 81 L59 91 L42 91 Z',
    'M42 79 L30 60 Q27 51 33 48 L44 57 L47 38 Q50 30 57 35 L66 45 L62 51 L54 45 L50 59 L70 49 Q77 49 77 56 L69 72 L59 81 L59 91 L42 91 Z',
    'M42 79 L31 62 Q28 54 35 50 L45 54 L45 42 Q49 36 54 42 L57 48 Q65 42 70 50 L73 63 L65 77 L59 81 L59 91 L42 91 Z'
  ];
  return <svg className="hand-illustration" viewBox="0 0 110 104" role="img" aria-label={handSteps[step]!.title + ' hand illustration'}>
    <path d={poses[step]} fill="#cdbfff" stroke="#544572" strokeWidth="2" strokeLinejoin="round" />
    <path d={['M85 28 Q98 42 87 55 M88 48 L87 55 L95 53', 'M88 28 V68 M82 35 L88 28 L94 35 M82 61 L88 68 L94 61', 'M24 33 Q55 7 87 32 M79 31 L87 32 L86 24', 'M86 37 L99 28 M91 28 L99 28 L98 36', 'M83 40 L97 54 M97 40 L83 54'][step]} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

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

export function HandGuideDialog({ close }: { close(): void }) {
  const [step, setStep] = useState(0);
  const dialog = useRef<HTMLDivElement>(null);
  useDialogFocus(dialog, close);
  return <div className="guide-backdrop">
    <div ref={dialog} className="hand-guide" role="dialog" aria-modal="true" aria-label="Hand gesture guide" tabIndex={-1}>
      <span data-focus-start tabIndex={0} aria-hidden="true" />
      <button type="button" className="guide-close" aria-label="Close guide" onClick={close}>×</button>
      <h2>Hand gesture guide</h2>
      <section aria-live="polite"><HandIllustration step={step} /><h3>{handSteps[step]!.title}</h3><p>{handSteps[step]!.text}</p></section>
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
