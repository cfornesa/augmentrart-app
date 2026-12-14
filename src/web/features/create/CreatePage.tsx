import { useAuth } from '@clerk/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';

type AiStatus = { configured: boolean; remainingToday: number };
type CreateApi = {
  fetchAiStatus(token: string): Promise<AiStatus>;
  createAiPiece(token: string, prompt: string): Promise<{ slug: string }>;
};
function isApiError(error: unknown): error is Error & { status: number; code: string } { return error instanceof Error && 'status' in error && 'code' in error; }

const sentences: Record<string, string> = {
  ai_not_configured: 'Making with AI is not available right now.',
  daily_limit: 'You have used your runs for today. Try again tomorrow.',
  app_limit: "AugmentrART has used all of today's AI runs. Try again tomorrow.",
  busy: 'The AI is busy. Try again in a minute.',
  run_in_progress: 'You already have a run going. Wait for it to finish.',
  invalid: 'Keep your description under 1,000 characters.',
  ai_refused: 'The AI would not make that. Try describing it another way.',
  ai_unavailable: 'We could not reach the AI. Nothing was saved. Try again.',
  ai_timeout: 'That took too long, so nothing was saved. Try something simpler.',
  ai_bad_output: 'The AI did not send back a piece. Nothing was saved. Try again.',
  ai_empty: 'The AI did not send back a piece. Nothing was saved. Try again.',
  ai_too_long: 'That came out too big to finish. Ask for something smaller.',
  connection: 'We lost the connection. Check your workspace before trying again.',
};
const anythingElse = 'We could not do that. Try again.';

export default function CreatePage({ api }: { api: CreateApi }) {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const navigate = useNavigate();
  const [words, setWords] = useState('');
  const [running, setRunning] = useState(false);
  const [errorCode, setErrorCode] = useState('');
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [blocked, setBlocked] = useState<'' | 'no_artist' | 'deleted' | 'failure'>('');
  // A run goes on after the artist leaves; its answer must not move them.
  const here = useRef(false);
  useEffect(() => {
    here.current = true;
    return () => { here.current = false; };
  }, []);

  // True when the answer is about the account, not about this run.
  const leftForAccount = useCallback((cause: unknown) => {
    if (!isApiError(cause)) return false;
    if (cause.status === 401) navigate('/sign-in');
    else if (cause.status === 404 && cause.code === 'no_artist') setBlocked('no_artist');
    else if (cause.status === 410) setBlocked('deleted');
    else return false;
    return true;
  }, [navigate]);

  const readStatus = useCallback(async () => {
    const token = await getToken();
    if (!token) { navigate('/sign-in'); return; }
    const next = await api.fetchAiStatus(token);
    if (here.current) setStatus(next);
  }, [api, getToken, navigate]);

  const load = useCallback(async () => {
    setLoading(true); setBlocked('');
    try { await readStatus(); }
    catch (cause) { if (here.current && !leftForAccount(cause)) setBlocked('failure'); }
    finally { setLoading(false); }
  }, [leftForAccount, readStatus]);

  useEffect(() => {
    if (isLoaded && !isSignedIn) navigate('/sign-in');
    else if (isLoaded && isSignedIn) void load();
  }, [isLoaded, isSignedIn, load, navigate]);

  async function make(event: FormEvent) {
    event.preventDefault();
    if (running || !words.trim()) return;
    setRunning(true); setErrorCode('');
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      const piece = await api.createAiPiece(token, words);
      if (here.current) navigate(`/workspace/piece/${encodeURIComponent(piece.slug)}`);
    } catch (cause) {
      if (!here.current || leftForAccount(cause)) return;
      setErrorCode(isApiError(cause) ? cause.code : 'request_failed');
      setRunning(false);
      // A failed run may have counted. The old number stays if this read fails.
      await readStatus().catch(() => {});
    }
  }

  if (!isLoaded || loading) return <main className="create page-shell"><p className="state-message" role="status">Loading</p></main>;
  if (!isSignedIn) return null;
  if (blocked === 'no_artist') return <main className="create page-shell"><p role="status">Set up your artist page first.</p><Link className="button--secondary" to="/account">Go to your account</Link></main>;
  if (blocked === 'deleted') return <main className="create page-shell"><p role="status">Your account was deleted. Contact the admin to bring it back.</p></main>;
  if (blocked === 'failure' || !status) return <main className="create page-shell"><p role="alert">We could not load this. Try again.</p><button className="button--secondary" onClick={() => void load()}>Try again</button></main>;

  const off = !status.configured;
  const message = off ? sentences.ai_not_configured : errorCode && (sentences[errorCode] ?? anythingElse);

  return (
    <main className="create page-shell">
      <Link className="create__back" to="/workspace">Back to your workspace</Link>
      <h1>Make a piece</h1>
      <form className="create__form" onSubmit={(event) => void make(event)}>
        <label htmlFor="create-words">Describe the piece you want to see</label>
        <textarea id="create-words" rows={6} placeholder="A night ocean where each tap sends out a ring of light." value={words} readOnly={running} onChange={(event) => setWords(event.target.value)} />
        <button className="button" type="submit" disabled={off || running || !words.trim()}>Make it</button>
      </form>
      {running && <div className="create__waiting" role="status"><p>Making your piece. This can take a few minutes.</p><p>If you leave, it will appear in your workspace.</p></div>}
      {message && <p className="create__error" role="alert">{message}</p>}
      {!off && <p className="create__note">You have {status.remainingToday} {status.remainingToday === 1 ? 'run' : 'runs'} left today.</p>}
      <p className="create__note">The prompt and the piece code are sent to the AI service to make or change the piece.</p>
    </main>
  );
}
