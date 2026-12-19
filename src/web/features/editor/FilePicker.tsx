import { Link } from 'react-router';
import type { MouseEvent } from 'react';

type PickableFile = { id: string; name: string; access: string };
const words = {
  image: { heading: 'Your pictures', empty: 'You have no pictures yet.' },
  audio: { heading: 'Your audio files', empty: 'You have no audio files yet.' },
  model: { heading: 'Your 3D models', empty: 'You have no 3D models yet.' },
};
type Props<T extends PickableFile> = {
  role: 'image' | 'model' | 'audio';
  files: T[] | null;
  failed: boolean;
  disabled: boolean;
  onAdd: (file: T) => void;
  onRetry: () => void;
  onClose: () => void;
  onLeave: (event: MouseEvent<HTMLAnchorElement>) => void;
};

export default function FilePicker<T extends PickableFile>({ role, files, failed, disabled, onAdd, onRetry, onClose, onLeave }: Props<T>) {
  return <section id="editor-picker" className="editor__picker" aria-labelledby="editor-picker-heading">
    <div className="editor__picker-head"><h2 id="editor-picker-heading">{words[role].heading}</h2><button className="button--secondary" onClick={onClose}>Close</button></div>
    {failed ? <div role="alert"><p>We could not load this. Try again.</p><button className="button--secondary" onClick={onRetry}>Try again</button></div>
      : !files ? <p role="status">Loading</p>
        : files.length === 0 ? <><p>{words[role].empty}</p><Link className="button--secondary" to="/workspace/uploads" onClick={onLeave}>Upload a file</Link></>
          : <ul>{files.map((file) => <li key={file.id}>
            {role === 'image' && <img src={`/files/${encodeURIComponent(file.id)}?access=${encodeURIComponent(file.access)}`} alt="" />}
            <span>{file.name}</span>
            <button className="button--secondary" aria-label={`Add ${file.name}`} disabled={disabled} onClick={() => onAdd(file)}>Add</button>
          </li>)}</ul>}
  </section>;
}
