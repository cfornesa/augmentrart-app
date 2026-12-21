export function Toast({ message }: { message: string }) {
  return <div className="scheme-toast-region" role="status" aria-live="polite" aria-atomic="true">
    {message && <span className="scheme-toast">{message}</span>}
  </div>;
}

export type HandStatus = 'preparing' | 'ready' | 'off';
export function HandStatusPill({ status, gesture }: { status: HandStatus; gesture?: string | null }) {
  if (status === 'off') return null;
  return <div className="hand-status-pill" role="status" aria-live="polite">
    {status === 'preparing' ? 'PREPARING HAND STEERING' : 'HAND STEERING READY'}
    {status === 'ready' && gesture && <span className="hand-gesture-name">{gesture}</span>}
  </div>;
}
