import { LIBRARY_PAGE_SIZE, FILE_ID_BATCH_SIZE, FILE_SEARCH_LIMIT } from '../../core/uploadRules.js';
import { Link } from 'react-router';
import type { MouseEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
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
  q?: string; offset?: number; ids?: string[]; limit?: typeof FILE_ID_BATCH_SIZE;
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
  for (let i = 0; i < unique.length; i += FILE_ID_BATCH_SIZE) found.push(...(await load({ ids: unique.slice(i, i + FILE_ID_BATCH_SIZE) })).files);
  return found;
}
export type MediaPickerProps = {
  files: PickerFile[] | null; failed: boolean; disabled: boolean; refs: MediaRef[]; refusal: string;
  loadPage: LoadPickerPage;
  placementCode?: VersionCode; moving?: string | null; onMove?: (id: string | null) => void;
  onPick: (file: PickerFile) => void; onRefsChange: (refs: MediaRef[]) => void;
  onRetry: () => void; onClose: () => void; onLeave: (event: MouseEvent<HTMLAnchorElement>) => void;
};

export default function MediaPicker({ files, loadPage, failed, disabled, refs, refusal, onPick, onRefsChange, onRetry, onClose, onLeave, placementCode, moving, onMove }: MediaPickerProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [announcement, announce] = useState('');
  const [changeNumber, setChangeNumber] = useState(0);
  function say(message: string) { setChangeNumber(n => n + 1); announce(message); }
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
    const point = placement && placement.layer !== 'background' ? ` Position ${placement.x}% across, ${placement.y}% down.` : '';
    say(`Placement changed.${point} Save to keep it.`);
  }
  function move(index: number, direction: number) {
    const next = [...refs], other = index + direction;
    if (other < 0 || other >= next.length) return;
    [next[index], next[other]] = [next[other]!, next[index]!];
    change(next);
    say('Order changed. Save to keep it.');
  }
  return <section ref={sectionRef} id="editor-picker" className="editor__picker" aria-labelledby="media-picker-heading">
    <div className="editor__picker-head"><h2 id="media-picker-heading">Media</h2><button className="button--secondary" onClick={() => { document.querySelector<HTMLButtonElement>('button[aria-controls="editor-picker"]')?.focus(); onClose(); }}>Close</button></div>
    <p>{waiting === null ? 'Loading confirm count.' : <>{waiting} {waiting === 1 ? 'file waits' : 'files wait'} for confirm.</>} <Link to="/workspace/uploads" onClick={onLeave}>Confirm files in the media library</Link></p>
    <div className="media-picker__filters">
      <label>Search files <input type="search" maxLength={FILE_SEARCH_LIMIT} value={search} onChange={event => { setSearch(event.target.value); setOffset(0); }} /></label>
      <label>Kind <select value={kind} onChange={event => { setKind(event.target.value as typeof kind); setOffset(0); }}>
        <option value="image,model">Pictures and 3D models</option><option value="image">Pictures</option><option value="model">3D models</option>
      </select></label>
    </div>
    {refusal && <p className="editor__edit-error" role="alert">{refusal}</p>}
    {failed && <p role="alert">We could not load this. <button className="button--secondary" onClick={onRetry}>Try again</button></p>}
    {pageFailed && <p role="alert">We could not load this. <button className="button--secondary" onClick={() => setRetry(n => n + 1)}>Try again</button></p>}
    <p aria-live="polite" aria-atomic="true">{page ? `${page.total} matching ${page.total === 1 ? 'file' : 'files'}` : pageFailed ? '' : 'Loading'}</p>
    {page && !ready.length && <p>No matching ready pictures or models.</p>}
    <ul aria-label="Available media">{ready.map(file => <li key={file.id}>
      {file.role === 'image' && <img src={`/files/${encodeURIComponent(file.id)}?access=${encodeURIComponent(file.access)}`} alt="" />}
      <span>{file.title ?? file.name} · {file.role === 'image' ? 'Picture' : '3D model'}</span>
      <button className="button--secondary" aria-label={`Add ${file.title ?? file.name}`} disabled={disabled || refs.length >= MAX_MEDIA_REFS || refs.some(ref => ref.fileId === file.id)} onClick={() => { setPicked(current => [...current.filter(item => item.id !== file.id), file]); onPick(file); say('File added to the list.'); }}>Add</button>
    </li>)}</ul>
    {(page || offset > 0) && <nav aria-label="Media pages" className="media-picker__actions">
      <button className="button--secondary" disabled={disabled} aria-disabled={offset === 0} onClick={() => setOffset(n => Math.max(0, n - LIBRARY_PAGE_SIZE))}>Previous</button>
      <button className="button--secondary" disabled={disabled} aria-disabled={!page || offset + LIBRARY_PAGE_SIZE >= page.total} onClick={() => { if (page && offset + LIBRARY_PAGE_SIZE < page.total) setOffset(n => n + LIBRARY_PAGE_SIZE); }}>Next</button>
    </nav>}
    {refs.length > 0 && <ul className="media-picker__selected" aria-label="Selected media">{refs.map((ref, index) => {
      const file = files?.find(item => item.id === ref.fileId) ?? picked.find(item => item.id === ref.fileId);
      const name = file?.title ?? file?.name ?? 'Unavailable file';
      const placement = ref.placement;
      const texture = Boolean(placementCode && file?.role === 'image' &&
        !hasPageMediaElement(placementCode.htmlCode, ref.fileId) &&
        (placementCode.htmlCode + placementCode.cssCode + placementCode.generatedCode).includes('loadTexture') &&
        (placementCode.htmlCode + placementCode.cssCode + placementCode.generatedCode).includes('/files/' + ref.fileId));
      const code = placementCode && (placementCode.htmlCode + placementCode.cssCode + placementCode.generatedCode);
      const unsupported = Boolean(placementCode && file && !hasPageMediaElement(placementCode.htmlCode, ref.fileId) &&
        !(file.role === 'model' && code?.includes('loadModel') && code.includes('/files/' + ref.fileId)));
      return <li key={ref.fileId}>
        <strong>{name}</strong>
        <label>What is it for? <input id={'intent-media-' + ref.fileId} value={ref.intent} maxLength={MAX_MEDIA_INTENT} disabled={disabled} onChange={event => change(refs.map(item => item.fileId === ref.fileId ? { ...item, intent: event.target.value } : item))} /></label>
        {placementCode && <div className="media-picker__placement">
          {unsupported ? <p>{texture ? 'Placed by the piece code. This picture cannot be moved here.' : 'This file cannot be moved here. Its position is controlled by the piece code.'}</p> : <>
            <fieldset><legend>Placement for {name}</legend>
              {([['over', 'Over the piece'], ['behind', 'Behind the piece'], ...(file?.role === 'image' ? [['background', 'Background']] : [])] as [Placement['layer'], string][]).map(([layer, label]) =>
                <label className="media-picker__radio" key={layer}>
                  <input id={layer === 'over' ? 'over-media-' + ref.fileId : undefined} type="radio" aria-label={`${label} for ${name}`} name={`placement-${ref.fileId}`} checked={placement?.layer === layer} disabled={disabled}
                    onChange={() => { onMove?.(null); place(ref.fileId, layer === 'background' ? { layer, fit: 'contain' } :
                      { layer, x: placement && placement.layer !== 'background' ? placement.x : 50, y: placement && placement.layer !== 'background' ? placement.y : 50 }); }} />
                  {label}
                </label>)}
            </fieldset>
            {placement && placement.layer !== 'background' && <>
              <button id={'move-media-' + ref.fileId} className="button--secondary" disabled={disabled}
                aria-label={`Move on the piece for ${name}`} aria-pressed={moving === ref.fileId}
                onKeyDown={event => {
                  if (moving !== ref.fileId) return;
                  if (event.key === 'Escape') { event.preventDefault(); onMove?.(null); say('Move cancelled.'); return; }
                  const delta: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
                  const direction = delta[event.key];
                  if (!direction) return;
                  event.preventDefault();
                  const x = Math.max(0, Math.min(100, placement.x + direction[0]));
                  const y = Math.max(0, Math.min(100, placement.y + direction[1]));
                  if (x !== placement.x || y !== placement.y) place(ref.fileId, { ...placement, x, y });
                }}
                onClick={() => { onMove?.(moving === ref.fileId ? null : ref.fileId); say(moving === ref.fileId ? 'Move cancelled.' : 'Choose a point on the preview, or use the position buttons.'); }}>Move on the piece</button>
              {moving === ref.fileId && <p>Tap the preview, or use the arrow keys on Move on the piece to move 1% at a time. Press Escape to finish.</p>}
              <p>Position buttons place the centre of the file inside the frame.</p>
              <div className="media-picker__grid" role="group" aria-label={`Position for ${name}`}>
                {['Top left', 'Top centre', 'Top right', 'Middle left', 'Centre', 'Middle right', 'Bottom left', 'Bottom centre', 'Bottom right'].map((label, i) =>
                  <button key={label} className="button--secondary" disabled={disabled} aria-label={`${label} for ${name}`}
                    aria-pressed={placement.x === 25 + (i % 3) * 25 && placement.y === 25 + Math.floor(i / 3) * 25}
                    onClick={() => place(ref.fileId, { ...placement, x: 25 + (i % 3) * 25, y: 25 + Math.floor(i / 3) * 25 })}>{label}</button>)}
              </div>
              <div className="media-picker__actions">
                {([['Left', -5, 0], ['Right', 5, 0], ['Up', 0, -5], ['Down', 0, 5]] as const).map(([label, dx, dy]) =>
                  <button key={label} className="button--secondary" disabled={disabled} aria-disabled={(dx < 0 && placement.x === 0) || (dx > 0 && placement.x === 100) || (dy < 0 && placement.y === 0) || (dy > 0 && placement.y === 100)}
                    aria-label={`${label} 5% for ${name}`} onClick={() => {
                      const x = Math.max(0, Math.min(100, placement.x + dx)), y = Math.max(0, Math.min(100, placement.y + dy));
                      if (x !== placement.x || y !== placement.y) place(ref.fileId, { ...placement, x, y });
                    }}>{label} 5%</button>)}
              </div>
            </>}
            {placement?.layer === 'background' && <fieldset><legend>Background fit for {name}</legend>
              {(['contain', 'cover'] as const).map(fit => <label className="media-picker__radio" key={fit}>
                <input type="radio" aria-label={`${fit === 'contain' ? 'Show whole picture' : 'Fill the frame'} for ${name}`} name={`fit-${ref.fileId}`} checked={placement.fit === fit} disabled={disabled}
                  onChange={() => place(ref.fileId, { layer: 'background', fit })} />
                {fit === 'contain' ? 'Show whole picture' : 'Fill the frame'}
              </label>)}
            </fieldset>}
            <p>Files behind the piece or in the background can be hidden by a solid canvas or a full-size element.</p>
            {file?.role === 'model' && <p>Scene positions follow the scene’s directions. A turned camera changes how they look.</p>}
          </>}
          {placement && <button className="button--secondary" disabled={disabled} aria-label={`Clear placement for ${name}`} onClick={() => {
            onMove?.(null); place(ref.fileId); (document.getElementById('over-media-' + ref.fileId) ?? document.getElementById('intent-media-' + ref.fileId))?.focus();
          }}>Clear placement</button>}
        </div>}
        <div className="media-picker__actions">
          <button className="button--secondary" disabled={disabled} aria-disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move up ${name}`}>Move up</button>
          <button className="button--secondary" disabled={disabled} aria-disabled={index === refs.length - 1} onClick={() => move(index, 1)} aria-label={`Move down ${name}`}>Move down</button>
          <button className="button--secondary" disabled={disabled} onClick={() => {
            onMove?.(null); change(refs.filter(item => item.fileId !== ref.fileId)); say('File removed from the list.');
            sectionRef.current?.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
          }} aria-label={`Remove ${name} from list`}>Remove</button>
        </div>
      </li>;
    })}</ul>}
    <p aria-live="polite" aria-atomic="true">{announcement && <span key={changeNumber}>Change {changeNumber}. {announcement}</span>}</p>
  </section>;
}
