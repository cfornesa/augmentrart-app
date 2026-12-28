import type { VersionCode } from './versionRules.js';
import type { MediaRef } from './mediaRules.js';

export function photoPiece(fileId: string, altText: string): { code: VersionCode; mediaRefs: MediaRef[] } {
  if (!/^[a-f0-9]{32}$/.test(fileId)) throw new Error('invalid_file_id');
  const alt = altText.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return {
    code: {
      htmlCode: `<div hidden id="augmentrart-settings" data-piece-type="photo" data-drawing="anyone"></div>
<img id="photo-piece" src="/files/${fileId}" alt="${alt}" style="position:fixed;inset:0;width:100%;height:100%;object-fit:contain">`,
      cssCode: '', generatedCode: '',
    },
    mediaRefs: [{ fileId, intent: '', sortOrder: 0 }],
  };
}

export function changePiecePhoto(code: VersionCode, oldId: string, fileId: string, altText: string): VersionCode {
  const replacement = photoPiece(fileId, altText).code.htmlCode.split('\n')[1]!;
  if (!/^[a-f0-9]{32}$/.test(oldId)) throw new Error('invalid_file_id');
  const pattern = /<img\b[^>]*\bid="photo-piece"[^>]*>/;
  if (!pattern.test(code.htmlCode) || !code.htmlCode.match(pattern)?.[0].includes('/files/' + oldId)) throw new Error('invalid_photo');
  return { ...code, htmlCode: code.htmlCode.replace(pattern, () => replacement) };
}

// Installed only in a photo frame that supports page-level screenshot capture.
export const PHOTO_CAPTURE_SCRIPT = `
(function () {
  addEventListener('message', function (event) {
    if (event.source !== parent || event.data?.type !== 'augmentrart:capture' ||
        typeof event.data.request !== 'string') return;
    const request = event.data.request;
    function answer(image) {
      parent.postMessage({ type: 'augmentrart:thumbnail', request, image }, '*');
    }
    const photo = document.querySelector('img#photo-piece');
    if (!photo || !photo.currentSrc) { answer(null); return; }
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = function () {
      try {
        const width = window.innerWidth, height = window.innerHeight;
        if (!width || !height) { answer(null); return; }
        const fit = Math.min(width / image.naturalWidth, height / image.naturalHeight);
        const scale = Math.min(1 / fit, 1600 / Math.max(width, height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) { answer(null); return; }
        const transparent = function (colour) { return !colour || colour === 'transparent' || colour === 'rgba(0, 0, 0, 0)'; };
        const root = getComputedStyle(document.documentElement).backgroundColor;
        const body = getComputedStyle(document.body).backgroundColor;
        ctx.fillStyle = transparent(root) ? '#ffffff' : root;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        if (!transparent(body)) { ctx.fillStyle = body; ctx.fillRect(0, 0, canvas.width, canvas.height); }
        const w = image.naturalWidth * fit * scale, h = image.naturalHeight * fit * scale;
        ctx.drawImage(image, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
        answer(canvas.toDataURL('image/png'));
      } catch { answer(null); }
    };
    image.onerror = function () { answer(null); };
    image.src = photo.currentSrc;
  });
})();
`;
