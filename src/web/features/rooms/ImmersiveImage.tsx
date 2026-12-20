import { HandGuideButton } from '../../components/HandGuide.js';
import { useEffect, useRef, useState } from 'react';
import { fetchGallery, type GalleryPiece } from '../../api.js';
import { Link, useParams } from 'react-router';
import { cloneRoomScene } from '../../components/WallOverlay.js';
import { ButtonGroup, IconButton, MovementCross, ZoomSlider, SettingsPanel, PanelSection, type Direction } from '../../components/scheme/index.js';

export default function ImmersiveImage() {
  const { slug = '' } = useParams();
  const [piece, setPiece] = useState<GalleryPiece | null>(null);
  const [loading, setLoading] = useState(true);
  const [angle, setAngle] = useState({ x: 0, y: 0 });
  const [embed, setEmbed] = useState(false);
  const scene = useRef<HTMLElement>(null);
  const [zoom, setZoom] = useState(.5);
  const [panel, setPanel] = useState(false);
  const [shotFailed, setShotFailed] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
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
    repeat.current = window.setInterval(() => orbit(direction), 90);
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
  const code = `<iframe src="${window.location.origin}/room/image/${encodeURIComponent(slug)}?embed=1" title="AugmentrART image" width="100%" height="480" style="border:0" loading="lazy"></iframe>`;
  if (loading) return <main className="room-page">Loading</main>;
  if (!piece?.thumbnailUrl) return <main className="room-page"><p>Image unavailable.</p><Link to="/room">Back to room</Link></main>;
  const embedded = new URLSearchParams(window.location.search).has('embed');
  return <main className="room-page image-room">
    <section className="image-room__scene immersive-surface" ref={scene} tabIndex={0} aria-label="Image room. Drag or use arrow keys to orbit."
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
      <div className="image-room__walls" style={{ transform: `scale(${.5 + zoom}) rotateX(${angle.x}deg) rotateY(${angle.y}deg)` }}>
        <div className="image-room__art"><img src={piece.thumbnailUrl} alt={piece.title} draggable={false} /></div>
      </div>
      <ButtonGroup side="left">
        {!embedded && <Link className="scheme-back" to="/room">Back to room</Link>}
        <IconButton name="Take screenshot" icon={<span>▣</span>} onClick={() => void capture()} />
      </ButtonGroup>
      {shotFailed && <span className="piece-shot-status" role="status">No picture could be taken.</span>}
      <ButtonGroup side="right">
        <IconButton name="Image controls" icon={<span>⚙</span>} buttonRef={toggle} pressed={panel} onClick={() => setPanel(v => !v)} />
        <HandGuideButton />
        <IconButton name="Fullscreen" icon={<span>⛶</span>} onClick={() => {
          if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
          else void scene.current?.requestFullscreen().catch(() => {});
        }} />
      </ButtonGroup>
      <div className="immersive-tools">
        <MovementCross onPressStart={start} onPressEnd={stop} />
        <ZoomSlider value={zoom} onChange={setZoom} />
      </div>
      <SettingsPanel open={panel} onClose={() => setPanel(false)} toggleRef={toggle}>
        <PanelSection title="View">
          <button type="button" onClick={() => { setAngle({ x: 0, y: 0 }); setZoom(.5); }}>Reset view</button>
          <button type="button" onClick={() => setEmbed(!embed)}>Embed code</button>
          {embed && <label className="room-embed">Embed this image view<textarea readOnly value={code} onFocus={e => e.currentTarget.select()} /></label>}
        </PanelSection>
      </SettingsPanel>
    </section>
  </main>;
}
