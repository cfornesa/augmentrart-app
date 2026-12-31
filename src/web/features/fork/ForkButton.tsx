import { useState } from 'react';
import { localForkState } from './local.js';
import { requestJson } from '../../request.js';

export default function ForkButton({slug,html,getToken}:{slug:string; html:string; getToken:()=>Promise<string|null>}) {
  const [busy,setBusy]=useState(false);
  const [result,setResult]=useState('');
  const [error,setError]=useState('');
  async function fork() {
    setBusy(true); setError('');
    try {
      const token=await getToken();
      if (!token) throw new Error('Sign in');
      const piece=await requestJson<{slug:string}>('/api/pieces/'+encodeURIComponent(slug)+'/fork',token,'POST',localForkState(slug,html));
      setResult(piece.slug);
    } catch { setError('Could not fork this piece. Try again.'); }
    finally { setBusy(false); }
  }
  return <div className="fork-action">
    {result ? <a href={'/workspace/piece/'+encodeURIComponent(result)}>Open your fork</a> :
      <button type="button" disabled={busy} onClick={()=>void fork()}>Fork piece</button>}
    {error && <span role="alert">{error}</span>}
  </div>;
}
