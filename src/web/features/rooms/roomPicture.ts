import { useRef, useState, type RefObject } from 'react';
import { captureSceneFrame, drawCamera } from '../../components/WallOverlay.js';

type Point = { x: number; y: number; z: number };
type Vertex = Point & { u: number; v: number; w: number };

// Clip in homogeneous coordinates before dividing by w at the eye plane.
export function clipEye(vertices: Vertex[]): Vertex[] {
  const result: Vertex[] = [];
  const near = .05;
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i]!, b = vertices[(i + 1) % vertices.length]!;
    if (a.w >= near) result.push(a);
    if ((a.w >= near) !== (b.w >= near)) {
      const t = (near - a.w) / (b.w - a.w);
      result.push({ x: a.x + (b.x-a.x)*t, y: a.y + (b.y-a.y)*t, z: a.z + (b.z-a.z)*t,
        u: a.u + (b.u-a.u)*t, v: a.v + (b.v-a.v)*t, w: near });
    }
  }
  return result;
}

// A positive projected winding is the front of a slot in screen coordinates.
export function facesViewer(vertices: Vertex[]) {
  const clipped = clipEye(vertices);
  return clipped.length >= 3 && clipped.reduce((sum, a, i) => {
    const b = clipped[(i+1)%clipped.length]!;
    return sum + a.x/a.w*b.y/b.w-b.x/b.w*a.y/a.w;
  }, 0) > 0;
}

export function farToNear(a: { depth: number; kind?: string }, b: { depth: number; kind?: string }) {
  // The back wall supports the slots. Its centre can be nearer than a slot
  // when the room turns, so paint it before the other room planes.
  if (a.kind === 'wall' && b.kind !== 'wall') return -1;
  if (b.kind === 'wall' && a.kind !== 'wall') return 1;
  return a.depth - b.depth;
}

function transform(element: HTMLElement, parent: DOMMatrix) {
  const style = getComputedStyle(element);
  const origin = style.transformOrigin.split(' ').map(parseFloat);
  const x = origin[0] || 0, y = origin[1] || 0, z = origin[2] || 0;
  const matrix = style.transform === 'none' ? new DOMMatrix() : new DOMMatrix(style.transform);
  const offsetParent = element.offsetParent as HTMLElement | null;
  return parent.translate(element.offsetLeft + (offsetParent?.clientLeft || 0),
    element.offsetTop + (offsetParent?.clientTop || 0))
    .translate(x, y, z).multiply(matrix).translate(-x, -y, -z);
}

function vertex(matrix: DOMMatrix, u: number, v: number, width: number, height: number,
  cx: number, cy: number, perspective: number): Vertex {
  const p = matrix.transformPoint({ x: u * width, y: v * height });
  const w = 1 - p.z / perspective;
  return { x: p.x - cx * (1-w), y: p.y - cy * (1-w), z: p.z, w, u, v };
}

function triangle(ctx: CanvasRenderingContext2D, texture: HTMLCanvasElement,
  points: Vertex[]) {
  if (points.length < 3) return;
  for (let i = 1; i < points.length - 1; i++) {
    const p = [points[0]!, points[i]!, points[i+1]!];
    const [a,b,c] = p.map(q => ({ x: q.x/q.w, y: q.y/q.w }));
    const [s,t,r] = p.map(q => ({ x: q.u*texture.width, y: q.v*texture.height }));
    if (!a || !b || !c || !s || !t || !r) continue;
    const det = (t.x-s.x)*(r.y-s.y)-(r.x-s.x)*(t.y-s.y);
    if (Math.abs(det) < 1e-8) continue;
    const aa = ((b.x-a.x)*(r.y-s.y)-(c.x-a.x)*(t.y-s.y))/det;
    const bb = ((b.y-a.y)*(r.y-s.y)-(c.y-a.y)*(t.y-s.y))/det;
    const cc = ((c.x-a.x)*(t.x-s.x)-(b.x-a.x)*(r.x-s.x))/det;
    const dd = ((c.y-a.y)*(t.x-s.x)-(b.y-a.y)*(r.x-s.x))/det;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.lineTo(c.x,c.y); ctx.closePath(); ctx.clip();
    ctx.transform(aa,bb,cc,dd,a.x-aa*s.x-cc*s.y,a.y-bb*s.x-dd*s.y);
    ctx.drawImage(texture,0,0); ctx.restore();
  }
}

function textureFor(element: HTMLElement, image?: CanvasImageSource, kind = '') {
  const style = getComputedStyle(element);
  const width = element.offsetWidth, height = element.offsetHeight;
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 2048 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);
  const border = parseFloat(style.borderLeftWidth) || 0;
  ctx.fillStyle = style.backgroundColor;
  if (kind === 'wall' || kind === 'image-wall') {
    const gradient = ctx.createRadialGradient(width/2,height/2,0,width/2,height/2,Math.max(width,height)*.65);
    const colors = style.backgroundImage.match(/rgba?\([^)]+\)/g);
    gradient.addColorStop(0, colors?.[0] || '#615b72');
    gradient.addColorStop(1, colors?.[1] || '#302d3c');
    ctx.fillStyle = gradient;
  }
  if (kind === 'floor') {
    const colors = style.backgroundImage.match(/rgba?\([^)]+\)/g);
    ctx.fillStyle = colors?.at(-1) || '#564954';
  }
  if (kind === 'rear') ctx.fillStyle = style.getPropertyValue('--room-wall').trim() || '#615b72';
  ctx.fillRect(0,0,width,height);
  if (kind === 'floor') {
    ctx.fillStyle = '#413746';
    for (let x = 0; x < width; x += 90) ctx.fillRect(x,0,2,height);
  }
  if (border) {
    ctx.strokeStyle = style.borderLeftColor;
    ctx.lineWidth = border;
    ctx.strokeRect(border/2,border/2,width-border,height-border);
  }
  if (image) {
    const source = image as HTMLImageElement;
    const iw = source.naturalWidth || source.width, ih = source.naturalHeight || source.height;
    if (iw && ih) {
      const w = width-2*border, h = height-2*border;
      const fit = (image instanceof HTMLImageElement && getComputedStyle(image).objectFit === 'contain') ? Math.min(w/iw,h/ih) : Math.max(w/iw,h/ih);
      ctx.save(); ctx.beginPath(); ctx.rect(border,border,w,h); ctx.clip();
      ctx.drawImage(image,border+(w-iw*fit)/2,border+(h-ih*fit)/2,iw*fit,ih*fit); ctx.restore();
    }
  }
  if (kind === 'title') {
    ctx.font = style.font || `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.fillStyle = style.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(element.textContent || '',width/2,height/2,width-4);
  }
  return canvas;
}

type Plane = { element: HTMLElement; matrix: DOMMatrix; kind: string; image?: CanvasImageSource; depth: number };

export async function renderRoomPicture(scene: HTMLElement): Promise<Blob | null> {
  const bounds = scene.getBoundingClientRect();
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bounds.width); canvas.height = Math.round(bounds.height);
  const ctx = canvas.getContext('2d');
  if (!ctx || !canvas.width || !canvas.height) return null;
  const style = getComputedStyle(scene);
  const perspective = parseFloat(style.perspective) || 850;
  const origin = style.perspectiveOrigin.split(' ').map(parseFloat);
  const cx = origin[0] ?? canvas.width/2, cy = origin[1] ?? canvas.height/2;
  ctx.fillStyle = style.backgroundColor; ctx.fillRect(0,0,canvas.width,canvas.height);
  const world = scene.querySelector<HTMLElement>('.room-world, .image-room__walls');
  if (!world) return null;
  const wm = transform(world, new DOMMatrix());
  const planes: Plane[] = [];
  function add(element: HTMLElement, matrix: DOMMatrix, kind: string, image?: CanvasImageSource) {
    const center = matrix.transformPoint({ x: element.offsetWidth/2, y: element.offsetHeight/2 });
    planes.push({ element, matrix, kind, ...(image ? { image } : {}), depth: center.z });
  }
  const imageView = world.classList.contains('image-room__walls');
  if (imageView) {
    add(world, wm, 'image-wall');
    const art = world.querySelector<HTMLElement>('.image-room__art');
    if (art) add(art, transform(art, wm), 'art', art.querySelector('img') || undefined);
  } else {
    const video = scene.querySelector<HTMLVideoElement>('.room-camera-wall video');
    let feed = false;
    if (video?.videoWidth && video.videoHeight) {
      try {
        await drawCamera(ctx, video, { x: 0, y: 0, width: canvas.width, height: canvas.height },
          Number(getComputedStyle(video).opacity));
        feed = true;
      } catch { /* Paint the walls if the camera cannot be read. */ }
    }
    for (const element of world.querySelectorAll<HTMLElement>('.room-back-wall, .room-rear-wall, .room-floor, .room-ceiling, .room-end')) {
      if (feed && (element.classList.contains('room-back-wall') || element.classList.contains('room-rear-wall'))) continue;
      const kind = element.classList.contains('room-back-wall') ? 'wall' :
        element.classList.contains('room-floor') ? 'floor' :
        element.classList.contains('room-rear-wall') ? 'rear' : 'surface';
      add(element, transform(element, wm), kind);
    }
    const requests: Promise<void>[] = [];
    for (const slot of world.querySelectorAll<HTMLElement>('.room-slot')) {
      const sm = transform(slot, wm);
      const corners = [[0,0],[1,0],[1,1],[0,1]].map(([u,v]) =>
        vertex(sm,u!,v!,slot.offsetWidth,slot.offsetHeight,cx,cy,perspective));
      if (!facesViewer(corners)) continue;
      const surface = slot.querySelector<HTMLElement>('.room-slot__surface');
      const frame = surface?.querySelector('iframe');
      const img = surface?.querySelector('img') || undefined;
      const planeIndex = planes.length;
      add(slot, sm, 'frame', img);
      if (frame) requests.push(captureSceneFrame(frame).then(async src => {
        if (!src) return;
        const picture = new Image(); picture.src = src;
        try { await picture.decode(); planes[planeIndex]!.image = picture; } catch { /* Leave the frame empty. */ }
      }));
      const title = slot.querySelector<HTMLElement>('.room-slot__open');
      if (title) add(title, transform(title, sm), 'title');
    }
    await Promise.all(requests);
  }
  planes.sort(farToNear);
  for (const plane of planes) {
    const { element, matrix } = plane;
    const width = element.offsetWidth, height = element.offsetHeight;
    if (!width || !height) continue;
    const texture = textureFor(element, plane.image, plane.kind);
    const point = (u: number,v: number) => vertex(matrix,u,v,width,height,cx,cy,perspective);
    // Subdivide the plane so artwork and text follow perspective.
    const steps = 8;
    for (let y=0;y<steps;y++) for (let x=0;x<steps;x++) {
      const a=point(x/steps,y/steps), b=point((x+1)/steps,y/steps);
      const c=point((x+1)/steps,(y+1)/steps), d=point(x/steps,(y+1)/steps);
      triangle(ctx,texture,clipEye([a,b,c])); triangle(ctx,texture,clipEye([a,c,d]));
    }
  }
  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
}

export function useRoomCapture(scene: RefObject<HTMLElement | null>, route: 'room' | 'exhibit', filename = 'room-view.png') {
  const [capturing, setCapturing] = useState(false);
  const [captureFailed, setCaptureFailed] = useState(false);
  const pending = useRef(false);
  async function capture() {
    if (pending.current) return;
    if (route !== 'room' || !scene.current) { setCaptureFailed(true); return; }
    pending.current = true; setCapturing(true); setCaptureFailed(false);
    try {
      const blob = await renderRoomPicture(scene.current);
      if (!blob) { setCaptureFailed(true); return; }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = filename;
      document.body.append(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch { setCaptureFailed(true); }
    finally { pending.current = false; setCapturing(false); }
  }
  return { capture, capturing, captureFailed };
}
