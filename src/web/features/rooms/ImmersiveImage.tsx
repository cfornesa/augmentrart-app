import { useGyroscope, gyroIcon } from '../../components/useGyroscope.js';
import { useFloatRepeat } from '../../components/scheme/MovementCross.js';
import { HandGuideDialog } from '../../components/HandGuide.js';
import { useEffect, useRef, useState } from 'react';
import { fetchGallery, type GalleryPiece } from '../../api.js';
import { Link, useParams } from 'react-router';
import { cloneRoomScene, ViewingEmbed, Metadata, useViewFullscreen, OverlayDialogPanel, type OverlayDialog } from '../../components/WallOverlay.js';
import { ButtonGroup, IconButton, MovementCross, ZoomSlider, PanelSection, type Direction } from '../../components/scheme/index.js';

const IMAGE_REPEAT_MS = 90;

export default function ImmersiveImage() {
  const { slug = '' } = useParams();
  const [piece, setPiece] = useState<GalleryPiece | null>(null);
  const [loading, setLoading] = useState(true);
  const [angle, setAngle] = useState({ x: 0, y: 0 });
  const gyro = useGyroscope(({ yaw, pitch }) => setAngle(a => ({
    x: Math.max(-35, Math.min(35, a.x + pitch)),
    y: Math.max(-55, Math.min(55, a.y - yaw)),
  })));
  const scene = useRef<HTMLElement>(null);
  const [zoom, setZoom] = useState(.5);
  const [openDialog, setOpenDialog] = useState<OverlayDialog>(null);
  const { fullscreen, expanded, toggle } = useViewFullscreen(scene);
  const [height, setHeight] = useState(0);
  const floating = useFloatRepeat(90, (direction, amount) => setHeight(h => Math.max(-100, Math.min(100, h + direction * amount * 5))));
  const [shotFailed, setShotFailed] = useState(false);

  const repeat = useRef<number | null>(null);
  function stop() {
    if (repeat.current !== null) window.clearInterval(repeat.current);
    repeat.current = null;
  }
  useEffect(() => () => stop(), []);
  function orbit(direction: Direction) {
    setAngle(a => ({
      x: Math.max(-35, Math.min(35, a.x + (direction === 'forward' ? -5 : direction === 'back' ? 5 : 0))),
      y: Math.max(-55, Math.min(55, a.y + (direction === 'left' ? -5 : direction === 'right' ? 5 : 0))),
    }));
  }
  function start(direction: Direction) {
    stop(); orbit(direction);
    repeat.current = window.setInterval(() => orbit(direction), IMAGE_REPEAT_MS);
  }
  const drag = useRef<{ x: number; y: number } | null>(null);
  async function capture() {
    if (!scene.current) return;
    setShotFailed(false);
    try {
      const rect = scene.current.getBoundingClientRect();
      const width = Math.round(rect.width), height = Math.round(rect.height);
      const copy = cloneRoomScene(scene.current);
      copy.querySelectorAll('.scheme-button-group, .immersive-tools, .scheme-settings, [role="status"]').forEach(node => node.remove());
      const img = copy.querySelector('img');
      if (!img) throw new Error('Missing image');
      const response = await fetch(img.src);
      if (!response.ok) throw new Error('Image unavailable');
      const blob = await response.blob();
      img.src = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result)); reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      copy.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height +
        '"><foreignObject width="' + width + '" height="' + height + '">' +
        new XMLSerializer().serializeToString(copy) + '</foreignObject></svg>';
      const rendered = new Image();
      await new Promise<void>((resolve, reject) => {
        rendered.onload = () => resolve(); rendered.onerror = reject;
        rendered.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      });
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas unavailable');
      context.drawImage(rendered, 0, 0);
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png'); link.download = slug + '.png'; link.click();
    } catch { setShotFailed(true); }
  }
  useEffect(() => {
    let current = true;
    setLoading(true); setPiece(null);
    void (async () => {
      try {
        for (let offset = 0; current; ) {
          const page = await fetchGallery(100, offset);
          const found = page.pieces.find(p => p.slug === slug);
          if (found) { if (current) setPiece(found); break; }
          offset += page.pieces.length;
          if (!page.pieces.length || offset >= page.total) break;
        }
      } catch { /* show unavailable */ } finally { if (current) setLoading(false); }
    })();
    return () => { current = false; };
  }, [slug]);
  if (loading) return <main className="room-page">Loading</main>;
  if (!piece?.thumbnailUrl) return <main className="room-page"><p>Image unavailable.</p><Link to="/room">Back to room</Link></main>;
  const embedded = new URLSearchParams(window.location.search).has('embed');
  return <main className="room-page image-room">
    <section className={`image-room__scene immersive-surface${expanded ? ' room-scene--expanded' : ''}`} ref={scene} tabIndex={0} aria-label="Image room. Drag or use arrow keys to orbit."
      onPointerDown={e => {
        if ((e.target as HTMLElement).closest('button, a, input, textarea, aside, .immersive-tools, .scheme-button-group')) return;
        drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={e => { if (!drag.current) return; const p = drag.current;
        setAngle(a => ({ x: Math.max(-35, Math.min(35, a.x + (e.clientY-p.y)*.2)), y: Math.max(-55, Math.min(55, a.y + (e.clientX-p.x)*.2)) }));
        drag.current = { x: e.clientX, y: e.clientY }; }}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
      onLostPointerCapture={() => { drag.current = null; }}
      onKeyDown={e => {
        if (e.target !== e.currentTarget) return;
        const directions: Record<string, Direction> = { ArrowUp: 'forward', ArrowDown: 'back', ArrowLeft: 'left', ArrowRight: 'right' };
        const direction = directions[e.key];
        if (direction) { e.preventDefault(); orbit(direction); }
      }}>
      <div className="image-room__walls" style={{ transform: `translateY(${height}px) scale(${.5 + zoom}) rotateX(${angle.x}deg) rotateY(${angle.y}deg)` }}>
        <div className="image-room__art"><img src={piece.thumbnailUrl} alt={piece.title} draggable={false} /></div>
      </div>
      <ButtonGroup side="left">
        <IconButton name="Gyroscope" icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d={gyroIcon} /></svg>}
          pressed={gyro.active} onClick={gyro.available ? () => void gyro.toggle() : undefined} />
        {!embedded && <Link className="scheme-back" to="/room">Back to room</Link>}
        <IconButton name="Take screenshot" icon={<span>▣</span>} onClick={() => void capture()} />
      </ButtonGroup>
      {gyro.error && <span role="status">Gyroscope permission unavailable.</span>}
      {shotFailed && <span className="piece-shot-status" role="status">No picture could be taken.</span>}
      <ButtonGroup side="right">
        <IconButton name="Image controls" icon={<span>⚙</span>} pressed={openDialog === 'settings'} onClick={() => setOpenDialog(openDialog === 'settings' ? null : 'settings')} />
        <IconButton name="Hand gesture guide" icon={<span>?</span>} onClick={() => setOpenDialog('guide')} />
        <IconButton name="Fullscreen" icon={<span>⛶</span>} pressed={fullscreen} onClick={() => { setOpenDialog(null); void toggle(); }} />
      </ButtonGroup>
      <div className="immersive-tools">
        <MovementCross onPressStart={start} onPressEnd={stop}
          turnLeft={() => orbit('left')} turnRight={() => orbit('right')}
          reset={() => { stop(); setAngle({ x: 0, y: 0 }); setZoom(.5); setHeight(0); }}
          floatUp={{ onPressStart: () => floating.start(1), onPressEnd: floating.stop }}
          floatDown={{ onPressStart: () => floating.start(-1), onPressEnd: floating.stop }} />
        <ZoomSlider value={zoom} onChange={setZoom} />
      </div>
      {openDialog === 'guide' && <HandGuideDialog close={() => setOpenDialog(null)} />}
      {openDialog === 'settings' && <OverlayDialogPanel title="Image controls" close={() => setOpenDialog(null)}>
        <PanelSection title="View">
          <ViewingEmbed slug={slug} immersive embedPath={`/room/image/${encodeURIComponent(slug)}?embed=1`}
            pagePath={`/room/image/${encodeURIComponent(slug)}`} />
        </PanelSection>
      </OverlayDialogPanel>}
    </section>
    {!embedded && <ViewingEmbed slug={slug} immersive embedPath={`/room/image/${encodeURIComponent(slug)}?embed=1`}
      pagePath={`/room/image/${encodeURIComponent(slug)}`} />}
    {!embedded && <section className="piece-info-card"><h1>{piece.title}</h1>
      <Metadata fields={[[ 'About this piece', piece.description ], [ 'Artist', piece.artist.name ]]} /></section>}
  </main>;
}
