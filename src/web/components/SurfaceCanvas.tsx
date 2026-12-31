import { useEffect, useRef } from 'react';
import type { PublicSurface } from '../../core/pieceSurface.js';

export function SurfaceCanvas({ surface }: { surface?: PublicSurface | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!surface) return;
    const canvas = ref.current;
    if (!canvas) return;
    const image = new Image();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0,0,1600,1200);
    ctx.globalAlpha = surface.record.background.opacity / 100;
    ctx.fillStyle = surface.record.background.colour; ctx.fillRect(0,0,1600,1200); ctx.globalAlpha = 1;
    image.onload = () => ctx.drawImage(image,0,0,1600,1200);
    image.src = 'data:image/png;base64,' + surface.png;
    return () => { image.onload = null; };
  }, [surface]);
  return surface ? <canvas ref={ref} width={1600} height={1200} aria-hidden="true"
    data-augmentrart-surface="page" style={{position:'absolute',inset:0,width:'100%',height:'100%',
      objectFit:'contain',pointerEvents:'none',zIndex:1}} /> : null;
}
