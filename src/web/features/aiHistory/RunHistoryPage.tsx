import { useAuth } from '@clerk/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { apiFetch, requestJson } from '../../request.js';

type Run = { id: number; startedAt: string; prompt: string; status: string; error: string | null };

function runName(run: Run): string {
  return `${new Date(run.startedAt).toLocaleString()} — ${run.prompt.slice(0, 48)} (#${run.id})`;
}

function Picture({ run, token }: { run: Run; token: string }) {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    let objectUrl = '';
    void (async () => {
      const response = await apiFetch(`/api/ai/runs/${run.id}/picture`, token);
      if (!response.ok) throw new Error('Picture unavailable');
      const blob = await response.blob();
      if (!live) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    })().catch(() => { if (live) setFailed(true); });
    return () => { live = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [run.id, token]);
  return url ? <img className="run-history__picture" src={url} alt={`Reference picture for ${runName(run)}`} /> :
    <p>{failed ? 'Picture unavailable' : 'Loading picture'}</p>;
}

export default function RunHistoryPage() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const navigate = useNavigate();
  const [runs, setRuns] = useState<Run[]>([]);
  const [token, setToken] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const buttons = useRef(new Map<number, HTMLButtonElement>());
  const heading = useRef<HTMLHeadingElement>(null);
  const focusAfterDelete = useRef<number | null | undefined>(undefined);

  const load = useCallback(async () => {
    try {
      const currentToken = await getToken();
      if (!currentToken) { navigate('/sign-in'); return; }
      const result = await requestJson<{ runs: Run[] }>('/api/ai/runs', currentToken);
      setToken(currentToken);
      setRuns(result.runs);
    } catch { setMessage('Could not load your AI pictures.'); }
    finally { setLoading(false); }
  }, [getToken, navigate]);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) navigate('/sign-in');
    else void load();
  }, [isLoaded, isSignedIn, load]);

  useEffect(() => {
    if (focusAfterDelete.current === undefined) return;
    const next = focusAfterDelete.current;
    focusAfterDelete.current = undefined;
    if (next !== null && buttons.current.has(next)) buttons.current.get(next)?.focus();
    else heading.current?.focus();
  }, [runs]);

  async function remove(run: Run) {
    if (!window.confirm('Delete this stored prompt and picture? This cannot be undone.')) return;
    setBusy(true);
    try {
      const currentToken = await getToken();
      if (!currentToken) { navigate('/sign-in'); return; }
      await requestJson(`/api/ai/runs/${run.id}`, currentToken, 'DELETE');
      const index = runs.findIndex(item => item.id === run.id);
      focusAfterDelete.current = runs[index + 1]?.id ?? runs[index - 1]?.id ?? null;
      setRuns(items => items.filter(item => item.id !== run.id));
      setMessage('Stored prompt and picture deleted.');
    } catch { setMessage('Could not delete the stored picture.'); }
    finally { setBusy(false); }
  }

  if (!isLoaded || !isSignedIn) return null;
  return <main className="page-shell run-history">
    <h1 ref={heading} tabIndex={-1}>AI pictures you sent</h1>
    <Link to="/workspace">Back to workspace</Link>
    <p role="status">{message}</p>
    {loading ? <p>Loading</p> : !runs.length ? <p>No stored AI pictures.</p> :
      <ul className="run-history__list" aria-label="AI picture runs">
        {runs.map(run => <li key={run.id} className="run-history__row">
          <div>
            <time dateTime={run.startedAt}>{new Date(run.startedAt).toLocaleString()}</time>
            <p className="run-history__prompt">{run.prompt}</p>
            <p>Result: {run.status.replace('_', ' ')}{run.error ? ` (${run.error})` : ''}</p>
            <button type="button" disabled={busy} aria-label={`Delete ${runName(run)}`}
              ref={element => { if (element) buttons.current.set(run.id, element); else buttons.current.delete(run.id); }}
              onClick={() => void remove(run)}>Delete</button>
          </div>
          <Picture run={run} token={token} />
        </li>)}
      </ul>}
  </main>;
}
