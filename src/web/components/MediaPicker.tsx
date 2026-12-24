import { Link } from 'react-router';
import type { MouseEvent } from 'react';
import { useEffect, useState } from 'react';
import { requestJson } from '../request.js';
import { hasPageMediaElement } from '../../core/mediaPlacement.js';
import type { VersionCode } from '../../core/versionRules.js';
import type { Placement } from '../../core/mediaRules.js';
import { MAX_MEDIA_INTENT, MAX_MEDIA_REFS, type MediaRef } from '../../core/mediaRules.js';

export type PickerFile = {
  id: string; name: string; role: 'image' | 'model' | 'audio'; access: string;
  title: string | null; altText: string | null; state: 'draft' | 'ready';
};
export type PickerQuery = {
  kind?: 'image' | 'model' | 'audio' | 'image,model'; state?: 'ready' | 'draft';
  q?: string; offset?: number; ids?: string[]; limit?: 100;
};
export type PickerPage = { files: PickerFile[]; total: number };
export type LoadPickerPage = (query: PickerQuery) => Promise<PickerPage>;
export async function fetchPickerPage(token: string, query: PickerQuery): Promise<PickerPage> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(key, Array.isArray(value) ? value.join(',') : String(value));
  }
  const result = await requestJson<PickerPage>(`/api/uploads?${params}`, token);
  if (!Array.isArray(result.files) || !Number.isSafeInteger(result.total) || result.total < 0) throw new Error('invalid_response');
  return result;
}
export async function resolvePickerFiles(load: LoadPickerPage, ids: string[]): Promise<PickerFile[]> {
  const unique = [...new Set(ids)];
  const found: PickerFile[] = [];
  for (let i = 0; i < unique.length; i += 100) found.push(...(await load({ ids: unique.slice(i, i + 100) })).files);
  return found;
}
export type MediaPickerProps = {
  files: PickerFile[] | null; failed: boolean; disabled: boolean; refs: MediaRef[]; refusal: string;
  loadPage: LoadPickerPage;
  placementCode?: VersionCode;
  onPick: (file: PickerFile) => void; onRefsChange: (refs: MediaRef[]) => void;
  onRetry: () => void; onClose: () => void; onLeave: (event: MouseEvent<HTMLAnchorElement>) => void;
};

export default function MediaPicker({ files, loadPage, failed, disabled, refs, refusal, onPick, onRefsChange, onRetry, onClose, onLeave, placementCode }: MediaPickerProps) {
  const [announcement, announce] = useState('');
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState<'image,model' | 'image' | 'model'>('image,model');
  const [offset, setOffset] = useState(0);
  const [page, setPage] = useState<PickerPage | null>(null);
  const [waiting, setWaiting] = useState<number | null>(null);
  const [pageFailed, setPageFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [picked, setPicked] = useState<PickerFile[]>([]);
  useEffect(() => {
    let live = true;
    setPage(null); setPageFailed(false);
    const timer = window.setTimeout(() => {
      void Promise.all([loadPage({ kind, state: 'ready', q: search, offset }),
        loadPage({ kind: 'image,model', state: 'draft' })]).then(([next, drafts]) => {
        if (live) { setPage(next); setWaiting(drafts.total); }
      }).catch(() => { if (live) setPageFailed(true); });
    }, 150);
    return () => { live = false; window.clearTimeout(timer); };
  }, [loadPage, kind, search, offset, retry]);
  const ready = page?.files ?? [];
  function change(next: MediaRef[]) { onRefsChange(next.map((ref, sortOrder) => ({ ...ref, sortOrder }))); }
  function place(id: string, placement?: Placement) {
    change(refs.map(ref => {
      if (ref.fileId !== id) return ref;
      const { placement: _old, ...rest } = ref;
      return placement ? { ...rest, placement } : rest;
    }));
    announce('Placement changed. Save to keep it.');
  }
  function move(index: number, direction: number) {
    const next = [...refs], other = index + direction;
    if (other < 0 || other >= next.length) return;
    [next[index], next[other]] = [next[other]!, next[index]!];
    change(next);
    announce('Order changed. Save to keep it.');
  }
  return <section id="editor-picker" className="editor__picker" aria-labelledby="media-picker-heading">
    <div className="editor__picker-head"><h2 id="media-picker-heading">Media</h2><button className="button--secondary" onClick={onClose}>Close</button></div>
    <p>{waiting === null ? 'Loading confirm count.' : <>{waiting} {waiting === 1 ? 'file waits' : 'files wait'} for confirm.</>} <Link to="/workspace/uploads" onClick={onLeave}>Media library</Link></p>
    <div className="media-picker__filters">
      <label>Search files <input type="search" maxLength={120} value={search} onChange={event => { setSearch(event.target.value); setOffset(0); }} /></label>
      <label>File kind <select value={kind} onChange={event => { setKind(event.target.value as typeof kind); setOffset(0); }}>
        <option value="image,model">Pictures and 3D models</option><option value="image">Pictures</option><option value="model">3D models</option>
      </select></label>
    </div>
    {refusal && <p className="editor__edit-error" role="alert">{refusal}</p>}
    {failed && <p role="alert">We could not load this. <button className="button--secondary" onClick={onRetry}>Try again</button></p>}
    {pageFailed && <p role="alert">We could not load this. <button className="button--secondary" onClick={() => setRetry(n => n + 1)}>Try again</button></p>}
    {!page && !pageFailed && <p role="status">Loading</p>}
    {page && <p role="status">{page.total} matching files</p>}
    {page && !ready.length && <p>No matching ready pictures or models.</p>}
    <ul aria-label="Available media">{ready.map(file => <li key={file.id}>
      {file.role === 'image' && <img src={`/files/${encodeURIComponent(file.id)}?access=${encodeURIComponent(file.access)}`} alt="" />}
      <span>{file.title ?? file.name} · {file.role === 'image' ? 'Picture' : '3D model'}</span>
      <button className="button--secondary" aria-label={`Add ${file.title ?? file.name}`} disabled={disabled || refs.length >= MAX_MEDIA_REFS || refs.some(ref => ref.fileId === file.id)} onClick={() => { setPicked(current => [...current.filter(item => item.id !== file.id), file]); onPick(file); }}>Add</button>
    </li>)}</ul>
    {page && <nav aria-label="Media pages" className="media-picker__actions">
      <button className="button--secondary" disabled={offset === 0} onClick={() => setOffset(n => Math.max(0, n - 24))}>Previous</button>
      <button className="button--secondary" disabled={offset + 24 >= page.total} onClick={() => setOffset(n => n + 24)}>Next</button>
    </nav>}
    {refs.length > 0 && <ul className="media-picker__selected" aria-label="Selected media">{refs.map((ref, index) => {
      const file = files?.find(item => item.id === ref.fileId) ?? picked.find(item => item.id === ref.fileId);
      const name = file?.title ?? file?.name ?? 'Unavailable file';
      const placement = ref.placement;
      const texture = Boolean(placementCode && file?.role === 'image' &&
        !hasPageMediaElement(placementCode.htmlCode, ref.fileId) &&
        (placementCode.htmlCode + placementCode.cssCode + placementCode.generatedCode).includes('loadTexture') &&
        (placementCode.htmlCode + placementCode.cssCode + placementCode.generatedCode).includes('/files/' + ref.fileId));
      return <li key={ref.fileId}>
        <strong>{name}</strong>
        <label>What is it for? <input value={ref.intent} maxLength={MAX_MEDIA_INTENT} disabled={disabled} onChange={event => change(refs.map(item => item.fileId === ref.fileId ? { ...item, intent: event.target.value } : item))} /></label>
        {placementCode && <div className="media-picker__placement">
          {texture ? <p>Placed by the piece code.</p> : <>
            <fieldset><legend>Placement for {name}</legend>
              {([['over', 'Over the piece'], ['behind', 'Behind the piece'], ...(file?.role === 'image' ? [['background', 'Background']] : [])] as [Placement['layer'], string][]).map(([layer, label]) =>
                <label className="media-picker__radio" key={layer}>
                  <input type="radio" aria-label={`${label} for ${name}`} name={`placement-${ref.fileId}`} checked={placement?.layer === layer} disabled={disabled}
                    onChange={() => place(ref.fileId, layer === 'background' ? { layer, fit: 'contain' } :
                      { layer, x: placement && placement.layer !== 'background' ? placement.x : 50, y: placement && placement.layer !== 'background' ? placement.y : 50 })} />
                  {label}
                </label>)}
            </fieldset>
            {placement && placement.layer !== 'background' && <>
              <div className="media-picker__grid" role="group" aria-label={`Position for ${name}`}>
                {['Top left', 'Top centre', 'Top right', 'Middle left', 'Centre', 'Middle right', 'Bottom left', 'Bottom centre', 'Bottom right'].map((label, i) =>
                  <button key={label} className="button--secondary" disabled={disabled} aria-label={`${label} for ${name}`}
                    aria-pressed={placement.x === (i % 3) * 50 && placement.y === Math.floor(i / 3) * 50}
                    onClick={() => place(ref.fileId, { ...placement, x: (i % 3) * 50, y: Math.floor(i / 3) * 50 })}>{label}</button>)}
              </div>
              <div className="media-picker__actions">
                {([['Left', -5, 0], ['Right', 5, 0], ['Up', 0, -5], ['Down', 0, 5]] as const).map(([label, dx, dy]) =>
                  <button key={label} className="button--secondary" disabled={disabled || (dx < 0 && placement.x === 0) || (dx > 0 && placement.x === 100) || (dy < 0 && placement.y === 0) || (dy > 0 && placement.y === 100)}
                    aria-label={`${label} 5% for ${name}`} onClick={() => place(ref.fileId, { ...placement,
                      x: Math.max(0, Math.min(100, placement.x + dx)), y: Math.max(0, Math.min(100, placement.y + dy)) })}>{label} 5%</button>)}
              </div>
            </>}
            {placement?.layer === 'background' && <fieldset><legend>Background fit for {name}</legend>
              {(['contain', 'cover'] as const).map(fit => <label className="media-picker__radio" key={fit}>
                <input type="radio" aria-label={`${fit === 'contain' ? 'Show whole picture' : 'Fill the frame'} for ${name}`} name={`fit-${ref.fileId}`} checked={placement.fit === fit} disabled={disabled}
                  onChange={() => place(ref.fileId, { layer: 'background', fit })} />
                {fit === 'contain' ? 'Show whole picture' : 'Fill the frame'}
              </label>)}
            </fieldset>}
            <p>Nothing shows from behind a solid canvas.</p>
            {file?.role === 'model' && <p>Scene positions follow the scene’s directions. A turned camera changes how they look.</p>}
          </>}
          {placement && <button className="button--secondary" disabled={disabled} aria-label={`Clear placement for ${name}`} onClick={() => place(ref.fileId)}>Clear placement</button>}
        </div>}
        <div className="media-picker__actions">
          <button className="button--secondary" disabled={disabled || index === 0} onClick={() => move(index, -1)} aria-label={`${placementCode ? 'Send back' : 'Move up'} ${name}`}>{placementCode ? 'Send back' : 'Move up'}</button>
          <button className="button--secondary" disabled={disabled || index === refs.length - 1} onClick={() => move(index, 1)} aria-label={`${placementCode ? 'Bring forward' : 'Move down'} ${name}`}>{placementCode ? 'Bring forward' : 'Move down'}</button>
          <button className="button--secondary" disabled={disabled} onClick={() => change(refs.filter(item => item.fileId !== ref.fileId))} aria-label={`Remove ${name} from list`}>Remove</button>
        </div>
      </li>;
    })}</ul>}
    <p aria-live="polite">{announcement}</p>
  </section>;
}
