import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { GalleryPiece } from '../api.js';
import { RoomPiece } from './RoomPiece.js';
import type { RoomSoundState } from './roomSound.js';

export function RoomSoundControls({ state, change }: { state: RoomSoundState; change(next: RoomSoundState): void }) {
  return <div className="room-sound" role="group" aria-label="Room sound">
    <button onClick={() => change({ ...state, muted: !state.muted })}>{state.muted ? 'Unmute' : 'Mute'}</button>
    <label>Volume <input type="range" min="0" max="1" step=".01" value={state.volume}
      onChange={e => change({ ...state, volume: Number(e.target.value) })} /></label>
    <button aria-pressed={state.engineOn} onClick={() => change({ ...state, engineOn: !state.engineOn })}>{state.engineOn ? 'Sound engine on' : 'Sound engine off'}</button>
  </div>;
}

export default function WallOverlay({ pieces, index, select, close, sound, change, register, onBinding, microphone }: {
  microphone?: ReactNode; pieces: GalleryPiece[]; index: number; select(index: number): void; close(): void;
  sound: RoomSoundState; change(state: RoomSoundState): void;
  register(frame: HTMLIFrameElement | null): void; onBinding: (binding: import('../../core/instrumentSignals.js').InstrumentBinding | null) => void;
}) {
  const piece = pieces[index];
  if (!piece) return null;
  return <div className="room-overlay" role="dialog" aria-modal="true" aria-label="Artwork full view">
    <div className="room-overlay__frame"><RoomPiece key={piece.slug} piece={piece} overlay sound={sound} register={register} onBinding={onBinding} onEscape={close} /></div>
    <div className="room-toolbar">
      <button onClick={() => select((index + pieces.length - 1) % pieces.length)}>Previous</button>
      <strong>{piece.title}</strong>
      <button onClick={() => select((index + 1) % pieces.length)}>Next</button>
      {piece.thumbnailUrl && <Link to={`/room/image/${encodeURIComponent(piece.slug)}`}>View image</Link>}
      <RoomSoundControls state={sound} change={change} />
      {microphone}
      <button onClick={close}>Close</button>
    </div>
  </div>;
}
