export function FileStatusBadge({ state, audio }: { state: 'ready' | 'draft'; audio: boolean }) {
  return <span className={`file-status file-status--${state}`}>
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      {state === 'ready' ? <><circle cx="10" cy="10" r="8" /><path d="m6 10 3 3 5-6" /></>
        : <><path d="M10 2 18 10 10 18 2 10Z" /><path d="M7 10h6" /></>}
    </svg>
    <strong>{state === 'ready' ? 'Ready' : 'Draft: needs title and alt text'}</strong>
    {audio && <span>Audio needs no confirm step</span>}
  </span>;
}
