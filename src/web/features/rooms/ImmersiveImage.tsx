import { useEffect, useRef, useState } from 'react';
import { fetchGallery, type GalleryPiece } from '../../api.js';
import { Link, useParams } from 'react-router';

export default function ImmersiveImage() {
  const { slug = '' } = useParams();
  const [piece, setPiece] = useState<GalleryPiece | null>(null);
  const [loading, setLoading] = useState(true);
  const [angle, setAngle] = useState({ x: 0, y: 0 });
  const [embed, setEmbed] = useState(false);
  const scene = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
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
    {!embedded && <nav><Link to="/room">Back to room</Link></nav>}
    <div className="image-room__scene" ref={scene} tabIndex={0} aria-label="Image room. Drag or use arrow keys to orbit."
      onPointerDown={e => { drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={e => { if (!drag.current) return; const p = drag.current;
        setAngle(a => ({ x: Math.max(-35, Math.min(35, a.x + (e.clientY-p.y)*.2)), y: Math.max(-55, Math.min(55, a.y + (e.clientX-p.x)*.2)) }));
        drag.current = { x: e.clientX, y: e.clientY }; }}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
      onKeyDown={e => { if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return; e.preventDefault();
        setAngle(a => ({ x: Math.max(-35, Math.min(35, a.x + (e.key === 'ArrowUp' ? -5 : e.key === 'ArrowDown' ? 5 : 0))), y: Math.max(-55, Math.min(55, a.y + (e.key === 'ArrowLeft' ? -5 : e.key === 'ArrowRight' ? 5 : 0))) })); }}>
      <div className="image-room__walls" style={{ transform: `rotateX(${angle.x}deg) rotateY(${angle.y}deg)` }}>
        <div className="image-room__art"><img src={piece.thumbnailUrl} alt={piece.title} draggable={false} /></div>
      </div>
    </div>
    <div className="room-toolbar"><strong>{piece.title}</strong>
      <button onClick={() => void scene.current?.requestFullscreen().catch(() => {})}>Fullscreen</button>
      <button onClick={() => setEmbed(!embed)}>Embed code</button>
    </div>
    {embed && <label className="room-embed">Embed this image view<textarea readOnly value={code} onFocus={e => e.currentTarget.select()} /></label>}
  </main>;
}
