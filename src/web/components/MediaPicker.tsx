import { Link } from 'react-router';
import type { MouseEvent } from 'react';
import { MAX_MEDIA_INTENT, MAX_MEDIA_REFS, type MediaRef } from '../../core/mediaRules.js';

export type PickerFile = {
  id: string; name: string; role: 'image' | 'model' | 'audio'; access: string;
  title: string | null; altText: string | null; state: 'draft' | 'ready';
};
export type MediaPickerProps = {
  files: PickerFile[] | null; failed: boolean; disabled: boolean; refs: MediaRef[]; refusal: string;
  onPick: (file: PickerFile) => void; onRefsChange: (refs: MediaRef[]) => void;
  onRetry: () => void; onClose: () => void; onLeave: (event: MouseEvent<HTMLAnchorElement>) => void;
};

export default function MediaPicker({ files, failed, disabled, refs, refusal, onPick, onRefsChange, onRetry, onClose, onLeave }: MediaPickerProps) {
  const ready = (files ?? []).filter(file => file.role !== 'audio' && file.state === 'ready');
  const waiting = (files ?? []).filter(file => file.role !== 'audio' && file.state === 'draft').length;
  function change(next: MediaRef[]) { onRefsChange(next.map((ref, sortOrder) => ({ ...ref, sortOrder }))); }
  function move(index: number, direction: number) {
    const next = [...refs], other = index + direction;
    if (other < 0 || other >= next.length) return;
    [next[index], next[other]] = [next[other]!, next[index]!];
    change(next);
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
      return <li key={ref.fileId}>
        <strong>{name}</strong>
        <label>What is it for? <input value={ref.intent} maxLength={MAX_MEDIA_INTENT} disabled={disabled} onChange={event => change(refs.map(item => item.fileId === ref.fileId ? { ...item, intent: event.target.value } : item))} /></label>
        <div className="media-picker__actions">
          <button className="button--secondary" disabled={disabled || index === 0} onClick={() => move(index, -1)} aria-label={`Move up ${name}`}>Move up</button>
          <button className="button--secondary" disabled={disabled || index === refs.length - 1} onClick={() => move(index, 1)} aria-label={`Move down ${name}`}>Move down</button>
          <button className="button--secondary" disabled={disabled} onClick={() => change(refs.filter(item => item.fileId !== ref.fileId))} aria-label={`Remove ${name} from list`}>Remove</button>
        </div>
      </li>;
    })}</ul>}
  </section>;
}
