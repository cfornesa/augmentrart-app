export function Toast({ message }: { message: string }) {
  return <div className="scheme-toast-region" role="status" aria-live="polite" aria-atomic="true">
    {message && <span className="scheme-toast">{message}</span>}
  </div>;
}
