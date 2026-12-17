// Runs inside the opaque-origin piece frame. Nothing here is stored in piece code.
export const THUMBNAIL_CAPTURE_SCRIPT = `
(function () {
  let pending = null;
  let failed = false;
  let loadingImage = false;
  addEventListener('error', function () { failed = true; });
  addEventListener('unhandledrejection', function () { failed = true; });
  function send(value) {
    if (!pending) return;
    parent.postMessage({type:'augmentrart:thumbnail', request:pending, image:value}, '*');
    pending = null;
  }
  function draw() {
    if (!pending || failed) return;
    try {
      const element = document.querySelector('canvas') || document.querySelector('svg') || document.querySelector('img');
      if (!element) return;
      const rect = element.getBoundingClientRect();
      const width = element.width?.baseVal?.value || element.width || rect.width;
      const height = element.height?.baseVal?.value || element.height || rect.height;
      if (!(width > 0 && height > 0)) return;
      const scale = Math.min(1, 640 / Math.max(width, height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      if (element instanceof SVGElement) {
        if (element.dataset.thumbnailLoading) return;
        element.dataset.thumbnailLoading = '1';
        const copy = element.cloneNode(true);
        copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        copy.setAttribute('width', String(canvas.width));
        copy.setAttribute('height', String(canvas.height));
        const image = new Image();
        image.onload = function () {
          delete element.dataset.thumbnailLoading;
          if (!pending) return;
          try { ctx.drawImage(image, 0, 0, canvas.width, canvas.height); send(canvas.toDataURL('image/png')); } catch {}
        };
        image.onerror = function () { delete element.dataset.thumbnailLoading; };
        image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
        return;
      }
      if (element instanceof HTMLImageElement) {
        if (loadingImage || !element.complete || !element.naturalWidth || !element.currentSrc) return;
        loadingImage = true;
        const image = new Image();
        image.crossOrigin = 'anonymous';
        image.onload = function () {
          loadingImage = false;
          if (!pending || failed) return;
          try { ctx.drawImage(image, 0, 0, canvas.width, canvas.height); send(canvas.toDataURL('image/png')); } catch {}
        };
        image.onerror = function () { loadingImage = false; };
        image.src = element.currentSrc;
        return;
      }
      ctx.drawImage(element, 0, 0, canvas.width, canvas.height);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let visible = false;
      for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) { visible = true; break; }
      if (visible) send(canvas.toDataURL('image/png'));
    } catch { /* Tainted or unavailable canvases use the tile. */ }
  }
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = function (callback) {
    return raf(function (time) { callback(time); if (pending) draw(); });
  };
  addEventListener('message', function (event) {
    if (event.source !== parent || event.data?.type !== 'augmentrart:capture' || typeof event.data.request !== 'string') return;
    pending = event.data.request;
    if (failed) { send(null); return; }
    draw();
    // WebGL buffers can be cleared between frames. The RAF wrapper also draws after render.
    let attempts = 0;
    const retry = function () {
      if (!pending) return;
      if (++attempts >= 90 || failed) { send(null); return; }
      draw(); if (pending) raf(retry);
    };
    if (pending) raf(retry);
  });
})();
`;
