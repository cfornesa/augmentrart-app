import MediaPicker, { type PickerFile, type PickerQuery } from '../../components/MediaPicker.js';
import { type MediaRef } from '../../../core/mediaRules.js';
import { fetchCreateMedia } from './createApi.js';
import { AI_SENTENCES as sentences, ReferencePicture } from '../../aiSentences.js';
import { useAuth } from '@clerk/react';
import { AI_LIMITS, type ReferenceImage } from '../../../core/aiRules.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';

type AiStatus = { configured: boolean; remainingToday: number };
type CreateApi = {
  fetchAiStatus(token: string): Promise<AiStatus>;
  createAiPiece(token: string, prompt: string, refs?: MediaRef[], image?: ReferenceImage): Promise<{ slug: string }>;
};
function isApiError(error: unknown): error is Error & { status: number; code: string } { return error instanceof Error && 'status' in error && 'code' in error; }


const anythingElse = 'We could not do that. Try again.';

export default function CreatePage({ api }: { api: CreateApi }) {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const navigate = useNavigate();
  const [picking, setPicking] = useState(false);
  const [files, setFiles] = useState<PickerFile[] | null>(null);
  const [refs, setRefs] = useState<MediaRef[]>([]);
  const loadPage = useCallback(async (query: PickerQuery) => {
    const token = await getToken();
    if (!token) throw new Error('sign_in');
    return fetchCreateMedia(token, query);
  }, [getToken]);
  const [image, setImage] = useState<ReferenceImage>();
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
      const piece = await api.createAiPiece(token, words, refs, image);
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
  if (blocked === 'failure' || !status) return <main className="create page-shell"><p role="alert">We could not load this. Try again.</p></main>;

  const off = !status.configured;
  const message = off ? sentences.ai_not_configured : errorCode && (sentences[errorCode] ?? anythingElse);

  return (
    <main className="create page-shell">
      <Link className="create__back" to="/workspace">Back to your workspace</Link>
      <h1>Make a piece</h1>
      <button className="button--secondary" disabled={running} aria-expanded={picking} aria-controls="editor-picker"
        onClick={() => setPicking(!picking)}>Add media</button>
      {picking && <MediaPicker files={files} loadPage={loadPage} failed={false} disabled={running} refs={refs} refusal=""
        onPick={file => { setFiles(current => [...(current ?? []).filter(item => item.id !== file.id), file]);
          setRefs(current => [...current, { fileId: file.id, intent: '', sortOrder: current.length }]); }}
        onRefsChange={setRefs} onRetry={() => {}} onClose={() => setPicking(false)} onLeave={() => {}} />}
      <form className="create__form" onSubmit={(event) => void make(event)}>
        <label htmlFor="create-words">Describe the piece you want to see</label>
        <textarea id="create-words" rows={6} placeholder="A night ocean where each tap sends out a ring of light." value={words} readOnly={running} onChange={(event) => setWords(event.target.value)} />
        <ReferencePicture image={image} onChange={setImage} disabled={running} id="create-reference" />
        <button className="button" type="submit" disabled={off || running || !words.trim()}>Make it</button>
      </form>
      {running && <div className="create__waiting" role="status"><p>Making your piece. This can take a few minutes.</p><p>If you leave, it will appear in your workspace.</p></div>}
      {message && <p className="create__error" role="alert">{message}</p>}
      {!off && <p className="create__note">You have {status.remainingToday} of {AI_LIMITS.dailyPerArtist} runs left. Each run comes back 24 hours after you use it.</p>}
      <p className="create__note">The prompt and the piece code are sent to the AI service to make or change the piece.</p>
    </main>
  );
}
