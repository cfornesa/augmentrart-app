import { Link } from 'react-router';
import type { MouseEvent } from 'react';
import { useState } from 'react';
import { hasPageMediaElement } from '../../core/mediaPlacement.js';
import type { VersionCode } from '../../core/versionRules.js';
import type { Placement } from '../../core/mediaRules.js';
import { MAX_MEDIA_INTENT, MAX_MEDIA_REFS, type MediaRef } from '../../core/mediaRules.js';

export type PickerFile = {
  id: string; name: string; role: 'image' | 'model' | 'audio'; access: string;
  title: string | null; altText: string | null; state: 'draft' | 'ready';
};
export type MediaPickerProps = {
  files: PickerFile[] | null; failed: boolean; disabled: boolean; refs: MediaRef[]; refusal: string;
  placementCode?: VersionCode;
  onPick: (file: PickerFile) => void; onRefsChange: (refs: MediaRef[]) => void;
  onRetry: () => void; onClose: () => void; onLeave: (event: MouseEvent<HTMLAnchorElement>) => void;
};

export default function MediaPicker({ files, failed, disabled, refs, refusal, onPick, onRefsChange, onRetry, onClose, onLeave, placementCode }: MediaPickerProps) {
  const [announcement, announce] = useState('');
  const ready = (files ?? []).filter(file => file.role !== 'audio' && file.state === 'ready');
  const waiting = (files ?? []).filter(file => file.role !== 'audio' && file.state === 'draft').length;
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
    <p>{waiting} {waiting === 1 ? 'file waits' : 'files wait'} for confirm. <Link to="/workspace/uploads" onClick={onLeave}>Uploads</Link></p>
    {refusal && <p className="editor__edit-error" role="alert">{refusal}</p>}
    {failed && <p role="alert">We could not load this. <button className="button--secondary" onClick={onRetry}>Try again</button></p>}
    {!files && !failed && <p role="status">Loading</p>}
    {files && !ready.length && <p>No confirmed pictures or models yet.</p>}
    <ul aria-label="Available media">{ready.map(file => <li key={file.id}>
      {file.role === 'image' && <img src={`/files/${encodeURIComponent(file.id)}?access=${encodeURIComponent(file.access)}`} alt="" />}
      <span>{file.title ?? file.name} · {file.role === 'image' ? 'Picture' : '3D model'}</span>
      <button className="button--secondary" aria-label={`Add ${file.title ?? file.name}`} disabled={disabled || refs.length >= MAX_MEDIA_REFS || refs.some(ref => ref.fileId === file.id)} onClick={() => onPick(file)}>Add</button>
    </li>)}</ul>
    {refs.length > 0 && <ul className="media-picker__selected" aria-label="Selected media">{refs.map((ref, index) => {
      const file = files?.find(item => item.id === ref.fileId);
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
