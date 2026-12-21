import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { exhibitSlots } from '../../../core/exhibitSlots.js';
import type { InstrumentBinding } from '../../../core/instrumentSignals.js';
import type { GalleryPiece } from '../../api.js';
import { RoomPiece } from '../../components/RoomPiece.js';
import WallOverlay, { ViewingEmbed, CollectionMetadata } from '../../components/WallOverlay.js';
import { createRoomSound, initialRoomSound, type RoomSoundState } from '../../components/roomSound.js';
import { loadArtistWall } from './wallData.js';
import WallDownload from './WallDownload.js';

export default function ArtistWall({ useMicrophone }: {
  useMicrophone(binding: InstrumentBinding | null, sound: RoomSoundState): {
    owner: { stop(): void; volume(value: number): void }; controls: ReactNode;
  };
}) {
  const { slug = '' } = useParams();
  const [pieces, setPieces] = useState<GalleryPiece[]>([]);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'missing'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [width, setWidth] = useState(window.innerWidth);
  const [position, setPosition] = useState(0);
  const [overlay, setOverlay] = useState<number | null>(null);
  const [sound, setSound] = useState(initialRoomSound);
  const binding = useRef<InstrumentBinding | null>(null);
  const [overlayBinding, setOverlayBinding] = useState<InstrumentBinding | null>(null);
  const { owner: microphone, controls: micControls } = useMicrophone(overlayBinding, sound);
  const track = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const closeFocus = useRef<HTMLButtonElement>(null);
  const frame = useRef<HTMLIFrameElement | null>(null);
  const audio = useRef<ReturnType<typeof createRoomSound> | null>(null);
  const slots = useMemo(() => pieces.map((piece, x) => ({ id: piece.slug, x, z: 0 })), [pieces]);
  const selection = exhibitSlots(slots, { x: position, z: 0 }, width);
  const live = new Set(overlay === null ? selection.live : []);

  useEffect(() => {
    let current = true;
    setStatus('loading'); setPieces([]); setPosition(0); setOverlay(null);
    void loadArtistWall(slug).then(result => {
      if (!current) return;
      if (!result) { setStatus('missing'); return; }
      setName(result.artist.name); setBio(result.artist.bio); setPieces(result.pieces); setStatus('ready');
    }).catch(() => { if (current) setStatus('error'); });
    return () => { current = false; };
  }, [slug, attempt]);

  useEffect(() => {
    const resize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', resize);
    audio.current = createRoomSound();
    return () => { window.removeEventListener('resize', resize); audio.current?.dispose(); audio.current = null; };
  }, []);
  const measure = useCallback(() => {
    const el = track.current;
    const first = el?.children[0] as HTMLElement | undefined;
    const second = el?.children[1] as HTMLElement | undefined;
    if (!el || !first || !second) { setPosition(0); return; }
    const center = first.offsetLeft + first.offsetWidth / 2;
    const gap = second.offsetLeft - first.offsetLeft;
    if (gap) setPosition(Math.max(0, Math.min(pieces.length - 1, (el.scrollLeft + el.clientWidth / 2 - center) / gap)));
  }, [pieces.length]);
  useLayoutEffect(() => { measure(); }, [measure, width, status]);
  useLayoutEffect(() => {
    binding.current = null; setOverlayBinding(null); microphone.stop();
    return () => microphone.stop();
  }, [overlay, slug, microphone]);
  useEffect(() => {
    if (overlay !== null) closeFocus.current?.focus();
    else if (opener.current) { opener.current.focus(); opener.current = null; }
    audio.current?.stop();
  }, [overlay]);
  useEffect(() => {
    if (overlay === null) return;
    const notes = 'asdfghjk';
    const pitches = [60, 62, 64, 65, 67, 69, 71, 72];
    function note(e: KeyboardEvent, on: boolean) {
      if (e.key === 'Escape' && on) { setOverlay(null); return; }
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? '') || (on && e.repeat)) return;
      const midi = pitches[notes.indexOf(e.key.toLowerCase())];
      if (midi === undefined || !binding.current || binding.current.instrument === 'none') return;
      audio.current?.note(midi, on, sound);
      if (sound.engineOn && !sound.muted) frame.current?.contentWindow?.postMessage({ type: 'augmentrart:note', midi, on }, '*');
    }
    const down = (e: KeyboardEvent) => note(e, true);
    const up = (e: KeyboardEvent) => note(e, false);
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [overlay, sound]);
  const register = useCallback((node: HTMLIFrameElement | null) => { frame.current = node; }, []);
  const onBinding = useCallback((value: InstrumentBinding | null) => { binding.current = value; setOverlayBinding(value); }, []);
  function move(index: number) {
    const el = track.current;
    const child = el?.children[Math.max(0, Math.min(pieces.length - 1, index))] as HTMLElement | undefined;
    if (el && child) el.scrollTo({ left: child.offsetLeft + child.offsetWidth / 2 - el.clientWidth / 2, behavior: 'smooth' });
  }
  return <main className="artist-wall">
    <header className="room-toolbar">
      <Link to={'/artist/' + encodeURIComponent(slug)}>Back to artist</Link>
      <h1>{name ? name + ' gallery wall' : 'Artist gallery wall'}</h1>
      {status === 'ready' && <WallDownload slug={slug} />}
    </header>
    {status === 'loading' && <p role="status">Loading wall</p>}
    {status === 'missing' && <p>Artist unavailable.</p>}
    {status === 'error' && <p role="alert">We could not load this wall. <button onClick={() => setAttempt(n => n + 1)}>Try again</button></p>}
    {status === 'ready' && !pieces.length && <p>No pieces yet.</p>}
    {status === 'ready' && pieces.length > 0 && <>
      <p className="artist-wall__hint">Scroll along the wall or use the arrow keys. Open a piece for full view.</p>
      <div className="artist-wall__track" ref={track} onScroll={measure} tabIndex={0} role="region" aria-label="Artist gallery wall"
        onKeyDown={e => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End') {
            e.preventDefault();
            move(e.key === 'Home' ? 0 : e.key === 'End' ? pieces.length - 1 : Math.round(position) + (e.key === 'ArrowRight' ? 1 : -1));
          }
        }}>
        {pieces.map((piece, i) => <article className="artist-wall__slot" key={piece.slug} data-live={live.has(piece.slug)} data-focused={selection.live[0] === piece.slug}>
          <div className="artist-wall__surface">
            {live.has(piece.slug) ? <RoomPiece piece={piece} passive /> :
              piece.thumbnailUrl ? <img src={piece.thumbnailUrl} alt="" /> : <span>No thumbnail</span>}
          </div>
          <button className="artist-wall__open" onClick={e => { opener.current = e.currentTarget; binding.current = null; setOverlay(i); }}>
            Open {piece.title}
          </button>
        </article>)}
      </div>
      <div className="room-toolbar">
        <button onClick={() => move(Math.round(position) - 1)} disabled={Math.round(position) === 0}>Previous position</button>
        <span role="status">{live.size} live slots</span>
        <button onClick={() => move(Math.round(position) + 1)} disabled={Math.round(position) >= pieces.length - 1}>Next position</button>
      </div>
      <ViewingEmbed slug={slug} embedPath={`/room?artist=${encodeURIComponent(slug)}`} pagePath={`/artist/${encodeURIComponent(slug)}/wall`} />
      <CollectionMetadata title={name + ' gallery wall'} count={pieces.length} artist={name} bio={bio} />
      {overlay !== null && <>
        <WallOverlay pieces={pieces} index={overlay} select={i => { binding.current = null; setOverlay(i); }}
          close={() => { binding.current = null; setOverlay(null); }} sound={sound}
          change={next => {
            microphone.volume(next.muted || !next.engineOn ? 0 : next.volume);
            if (next.muted || !next.engineOn) audio.current?.stop(); setSound(next);
          }} register={register} onBinding={onBinding} microphone={micControls} />
        <button ref={closeFocus} className="room-overlay-close-focus" tabIndex={-1} onClick={() => setOverlay(null)}>Close wall overlay</button>
      </>}
    </>}
  </main>;
}
