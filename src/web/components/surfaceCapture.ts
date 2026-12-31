import { captureImageData } from '../imageAnswer.js';

type Wash = { colour: string; opacity: number };
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

export async function composeCodeSurface(image: string, frame: HTMLIFrameElement, ink: HTMLCanvasElement, wash: Wash) {
  const base = await loadImage(image);
  const bounds = frame.getBoundingClientRect(), area = ink.getBoundingClientRect();
  if (!bounds.width || !bounds.height) throw new Error('No frame');
  const canvas = document.createElement('canvas');
  canvas.width = base.width; canvas.height = base.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No canvas');
  const x = (area.left - bounds.left) * canvas.width / bounds.width;
  const y = (area.top - bounds.top) * canvas.height / bounds.height;
  const w = area.width * canvas.width / bounds.width, h = area.height * canvas.height / bounds.height;
  ctx.drawImage(base, 0, 0);
  ctx.globalAlpha = wash.opacity / 100; ctx.fillStyle = wash.colour; ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 1; ctx.drawImage(ink, x, y, w, h);
  return canvas;
}

export async function captureSurfaceThumbnail(frame: HTMLIFrameElement, ink: HTMLCanvasElement, wash: Wash): Promise<string> {
  const source = frame.contentWindow;
  if (!source) throw new Error('No frame');
  const request = crypto.randomUUID();
  const image = await new Promise<string>((resolve, reject) => {
    const timer = window.setTimeout(() => { window.removeEventListener('message', receive); reject(new Error('Capture timed out')); }, 12000);
    async function receive(event: MessageEvent) {
      if (event.source !== source) return;
      if (event.data?.type === 'augmentrart:thumbnail-image' && Number.isSafeInteger(event.data.id) && typeof event.data.url === 'string') {
        const data = await captureImageData(event.data.url);
        source!.postMessage({ type: 'augmentrart:thumbnail-image-result', id: event.data.id, data }, '*');
      }
      if (event.data?.type !== 'augmentrart:thumbnail' || event.data.request !== request) return;
      clearTimeout(timer); window.removeEventListener('message', receive);
      if (typeof event.data.image === 'string' && event.data.image.startsWith('data:image/png;base64,') && event.data.image.length <= 32000000)
        resolve(event.data.image);
      else reject(new Error('Capture failed'));
    }
    window.addEventListener('message', receive);
    source.postMessage({ type: 'augmentrart:capture', request, view: true }, '*');
  });
  const composed = await composeCodeSurface(image, frame, ink, wash);
  const bounds = frame.getBoundingClientRect(), area = ink.getBoundingClientRect();
  const thumb = document.createElement('canvas'); thumb.width = 640; thumb.height = 480;
  const ctx = thumb.getContext('2d');
  if (!ctx) throw new Error('No canvas');
  ctx.drawImage(composed, (area.left - bounds.left) * composed.width / bounds.width,
    (area.top - bounds.top) * composed.height / bounds.height,
    area.width * composed.width / bounds.width, area.height * composed.height / bounds.height, 0, 0, 640, 480);
  return thumb.toDataURL('image/png').split(',')[1]!;
}
