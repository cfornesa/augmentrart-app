// Runs inside the opaque-origin piece frame. Nothing here is stored in piece code.
export const THUMBNAIL_CAPTURE_SCRIPT = `
(function () {
  let pending = null;
  let failed = false;
  let loadingImage = false;
  let loadingDocument = false;
  let documentFailed = false;
  let sceneReady = false;
  let roomCapture = false;
  let viewCapture = false;
  let placedCapture = false;
  const imageRequests = new Map();
  let nextImageRequest = 0;
  let approaching = false, resumeAfterCapture = false;
  const webglCanvases = new WeakSet();
  let renderedCanvas = null;
  for (const type of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!type) continue;
    for (const method of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      const original = type.prototype[method];
      if (typeof original !== 'function') continue;
      type.prototype[method] = function () {
        webglCanvases.add(this.canvas);
        if (pending) renderedCanvas = this.canvas;
        return original.apply(this, arguments);
      };
    }
  }
  addEventListener('message', function (e) {
    if (e.source !== parent) return;
    if (e.data?.type === 'augmentrart:approach') approaching = e.data.play === true;
    if (e.data?.type === 'augmentrart:thumbnail-image-result') {
      const finish = imageRequests.get(e.data.id);
      if (finish) { imageRequests.delete(e.data.id); finish(e.data.data); }
    }
  });
  let composing = false;
  let captureCause = 'No readable image';
  addEventListener('augmentrart:thumbnail-ready', function () { sceneReady = true; if (pending) draw(); });
  for (const event of ['load', 'loaded', 'model-loaded']) {
    document.addEventListener(event, function () { if (pending) draw(); }, true);
  }
  addEventListener('error', function () { failed = true; });
  addEventListener('unhandledrejection', function () { failed = true; });
  function send(value, cause) {
    if (!pending) return;
    if (composing) return;
    const overlay = document.querySelector('canvas[data-augmentrart-additions="layer"]');
    if (value && overlay) {
      composing = true;
      const request = pending;
      const snapshot = overlay.toDataURL('image/png');
      const base = new Image(), layer = new Image();
      Promise.all([new Promise(function(resolve,reject){base.onload=resolve;base.onerror=reject;base.src=value}),
        new Promise(function(resolve,reject){layer.onload=resolve;layer.onerror=reject;layer.src=snapshot})]).then(function(){
        if (pending !== request) return;
        const out = document.createElement('canvas'); out.width=base.width; out.height=base.height;
        const ctx=out.getContext('2d'); ctx.drawImage(base,0,0); ctx.drawImage(layer,0,0,out.width,out.height);
        sendComposite(out.toDataURL('image/png'), cause);
      }).catch(function(){ if (pending === request) sendComposite(null,'Addition layer could not be captured'); });
      return;
    }
    sendComposite(value,cause);
  }
  function sendComposite(value,cause) {
    if (!value || !window.augmentrartSurfaceImage) { deliver(value,cause); return; }
    composing = true;
    const request = pending, base = new Image(), surface = new Image();
    Promise.all([new Promise(function(resolve,reject){base.onload=resolve;base.onerror=reject;base.src=value}),
      new Promise(function(resolve,reject){surface.onload=resolve;surface.onerror=reject;surface.src=window.augmentrartSurfaceImage})]).then(function(){
      if (pending !== request) return;
      const out=document.createElement('canvas'); out.width=base.width; out.height=base.height;
      const ctx=out.getContext('2d'); ctx.drawImage(base,0,0);
      const scale=Math.min(out.width/1600,out.height/1200), w=1600*scale, h=1200*scale;
      const wash=window.augmentrartSurfaceWash;
      if(wash){ctx.globalAlpha=wash.opacity/100;ctx.fillStyle=wash.colour;ctx.fillRect((out.width-w)/2,(out.height-h)/2,w,h);ctx.globalAlpha=1;}
      ctx.drawImage(surface,(out.width-w)/2,(out.height-h)/2,w,h);
      deliver(out.toDataURL('image/png'),cause);
    }).catch(function(){if(pending===request) deliver(null,'Surface could not be captured')});
  }
  function deliver(value,cause) {
    composing = false;
    if (!pending) return;
    parent.postMessage({type:'augmentrart:thumbnail', request:pending, image:value, cause:cause}, '*');
    pending = null;
    if (resumeAfterCapture) {
      resumeAfterCapture = false;
      dispatchEvent(new MessageEvent('message', {source:parent, data:{type:'augmentrart:approach',play:false}}));
    }
  }
  function embedImage(url) {
    if (url.startsWith('data:')) return Promise.resolve(url);
    return new Promise(function (resolve) {
      const id = ++nextImageRequest;
      const timer = setTimeout(function () { imageRequests.delete(id); resolve(url); }, 5000);
      imageRequests.set(id, function (data) { clearTimeout(timer); resolve(data || url); });
      parent.postMessage({type:'augmentrart:thumbnail-image', id:id, url:url}, '*');
    });
  }
  async function drawDocument() {
    if (loadingDocument || documentFailed || !document.body) return;
    loadingDocument = true;
    try {
      const copy = document.documentElement.cloneNode(true);
      const originals = [document.documentElement, ...document.documentElement.querySelectorAll('*')];
      const copies = [copy, ...copy.querySelectorAll('*')];
      const images = [];
      originals.forEach(function (element, index) {
        const style = getComputedStyle(element), target = copies[index];
        if (element instanceof HTMLCanvasElement && (element.dataset.augmentrartAdditions === 'layer' || element.dataset.augmentrartSurface)) { target.remove(); return; }
        for (let i = 0; i < style.length; i++) {
          const key = style[i];
          const value = style.getPropertyValue(key);
          target.style.setProperty(key, value);
          if (value.includes('url(')) {
            const urls = [...value.matchAll(/url\\(["']?(.*?)["']?\\)/g)];
            if (urls.length) images.push(Promise.all(urls.map(function (match) { return embedImage(match[1]); })).then(function (data) {
              let rewritten = value;
              urls.forEach(function (match, i) { rewritten = rewritten.replace(match[0], 'url("' + data[i] + '")'); });
              target.style.setProperty(key, rewritten);
            }));
          }
        }
        target.style.setProperty('animation', 'none');
        target.style.setProperty('transition', 'none');
        if ((roomCapture || viewCapture || placedCapture) && (element instanceof HTMLCanvasElement || element.localName === 'model-viewer')) {
          const image = document.createElement('img');
          image.style.cssText = target.style.cssText;
          image.src = element.toDataURL('image/png');
          target.replaceWith(image);
        }
      });
      for (const element of originals) {
        if (element instanceof HTMLImageElement && element.currentSrc) {
          const target = copies[originals.indexOf(element)];
          images.push(embedImage(element.currentSrc).then(function (data) {
            target.removeAttribute('srcset'); target.setAttribute('src', data);
          }));
        }
      }
      await Promise.all(images);
      if (!pending) { loadingDocument = false; return; }
      copy.querySelectorAll('script,link,style').forEach(function (node) { node.remove(); });
      copy.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
      const rules = [];
      for (const sheet of document.styleSheets) {
        try { for (const rule of sheet.cssRules) rules.push(rule.cssText); } catch {}
      }
      const style = document.createElement('style');
      style.textContent = rules.join('\\n');
      copy.querySelector('head')?.appendChild(style);
      const width = roomCapture || viewCapture || placedCapture ? Math.max(1, window.innerWidth) : 640;
      const height = roomCapture || viewCapture || placedCapture ? Math.max(1, window.innerHeight) : 480;
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '"><foreignObject width="' + width + '" height="' + height + '">' +
        new XMLSerializer().serializeToString(copy) + '</foreignObject></svg>';
      const image = new Image();
      image.onload = function () {
        loadingDocument = false;
        if (!pending || failed) return;
        try {
          const canvas = document.createElement('canvas');
          canvas.width = width; canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) { documentFailed = true; return; }
          ctx.drawImage(image, 0, 0);
          const pixels = ctx.getImageData(0, 0, width, height).data;
          for (let i = 3; i < pixels.length; i += 4) {
            if (pixels[i]) { send(canvas.toDataURL('image/png')); return; }
          }
          // An explicitly zero-size canvas has a valid transparent document.
          const emptyCanvas = document.querySelector('canvas:not([data-augmentrart-additions]):not([data-augmentrart-surface])');
          if (roomCapture && emptyCanvas && (!emptyCanvas.width || !emptyCanvas.height)) {
            send(canvas.toDataURL('image/png')); return;
          }
          documentFailed = true;
        } catch { documentFailed = true; captureCause = 'Document image could not be read'; }
      };
      image.onerror = function () { loadingDocument = false; documentFailed = true; captureCause = 'Document image could not be loaded'; };
      image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    } catch { loadingDocument = false; documentFailed = true; captureCause = 'Document could not be serialized'; }
  }
  function draw() {
    if (!pending || failed) return;
    try {
      if (document.querySelector('[data-thumbnail-wait]') && !sceneReady) return;
      const model = document.querySelector('model-viewer');
      if (model) {
        if (placedCapture) { if (model.loaded && typeof model.toDataURL === 'function') drawDocument(); return; }
        if (model.loaded && typeof model.toDataURL === 'function') {
          if (roomCapture || viewCapture) { drawDocument(); return; }
          const image = model.toDataURL('image/png');
          if (!image.startsWith('data:image/png;base64,') || loadingImage) return;
          loadingImage = true;
          const decoded = new Image();
          decoded.onload = function () {
            loadingImage = false;
            if (!pending) return;
            const scale = Math.min(1, 640 / Math.max(decoded.width, decoded.height));
            if (scale === 1) { send(image); return; }
            try {
              const canvas = document.createElement('canvas');
              canvas.width = Math.max(1, Math.round(decoded.width * scale));
              canvas.height = Math.max(1, Math.round(decoded.height * scale));
              const ctx = canvas.getContext('2d');
              if (ctx) { ctx.drawImage(decoded, 0, 0, canvas.width, canvas.height); send(canvas.toDataURL('image/png')); }
            } catch { captureCause = 'Image or canvas could not be read'; }
          };
          decoded.onerror = function () { loadingImage = false; captureCause = 'Image could not be loaded'; };
          decoded.src = image;
        }
        return;
      }
      const scene = document.querySelector('a-scene');
      if (scene && !scene.hasLoaded) return;
      if (scene && Array.from(scene.querySelectorAll('[gltf-model]')).some(function (item) {
        return !item.getObject3D || !item.getObject3D('mesh');
      })) return;
      if (placedCapture) { drawDocument(); return; }
      const liveCanvas = document.querySelector('canvas:not([data-augmentrart-additions]):not([data-augmentrart-surface])');
      if ((roomCapture || viewCapture) && liveCanvas) {
        if (webglCanvases.has(liveCanvas) && renderedCanvas !== liveCanvas) return;
        const rect = liveCanvas.getBoundingClientRect();
        if (!liveCanvas.width || !liveCanvas.height || !rect.width || !rect.height) return;
        const output = document.createElement('canvas');
        output.width = Math.max(1, window.innerWidth); output.height = Math.max(1, window.innerHeight);
        const context = output.getContext('2d');
        if (!context) return;
        context.drawImage(liveCanvas, rect.x, rect.y, rect.width, rect.height);
        const data = context.getImageData(0, 0, output.width, output.height).data;
        for (let i = 3; i < data.length; i += 4) {
          if (data[i]) { send(output.toDataURL('image/png')); return; }
        }
        return;
      }
      if (roomCapture || viewCapture) { drawDocument(); return; }
      // A room image must include the entire DOM at the frame's actual viewport.
      if (roomCapture && !scene && !document.querySelector('canvas:not([data-augmentrart-additions]):not([data-augmentrart-surface])')) { drawDocument(); return; }
      // A zero-size canvas paints nothing. Capture its surrounding document.
      const canvasElement = document.querySelector('canvas:not([data-augmentrart-additions]):not([data-augmentrart-surface])');
      if (roomCapture && !scene && canvasElement && (!canvasElement.width || !canvasElement.height)) {
        drawDocument(); return;
      }
      if ([document.documentElement, ...document.querySelectorAll('body *')].some(function (element) {
        return getComputedStyle(element).backgroundImage.includes('url(');
      })) { drawDocument(); return; }
      const element = document.querySelector('canvas:not([data-augmentrart-additions]):not([data-augmentrart-surface])') || document.querySelector('svg') || document.querySelector('img');
      if (!element) { drawDocument(); return; }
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
    } catch { captureCause = 'Image or canvas could not be read'; }
  }
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = function (callback) {
    return raf(function (time) { renderedCanvas = null; callback(time); if (pending) draw(); });
  };
  addEventListener('message', function (event) {
    if (event.source !== parent || event.data?.type !== 'augmentrart:capture' || typeof event.data.request !== 'string') return;
    pending = event.data.request;
    roomCapture = event.data.room === true;
    viewCapture = event.data.view === true;
    placedCapture = event.data.placed === true;
    if (failed) { send(null, 'Piece encountered an error'); return; }
    // A distant room can have its animation callbacks paused. Allow a render
    // while capturing, then restore the room's previous pause state.
    if (roomCapture && !approaching && document.querySelector('canvas:not([data-augmentrart-additions]):not([data-augmentrart-surface])')) {
      resumeAfterCapture = true;
      dispatchEvent(new MessageEvent('message', {source:parent, data:{type:'augmentrart:approach',play:true}}));
    }
    // Canvas pixels must be read immediately after the piece's render callback.
    draw();
    // WebGL buffers can be cleared between frames. The RAF wrapper also draws after render.
    let attempts = 0;
    const started = Date.now();
    const retry = function () {
      if (!pending) return;
      const waiting = document.querySelector('model-viewer,a-scene,[data-thumbnail-wait]');
      if ((waiting ? Date.now() - started >= 9000 : !imageRequests.size && ++attempts >= 90) || failed) {
        send(null, failed ? 'Piece encountered an error' : waiting ? 'Scene did not become ready or readable' : captureCause); return;
      }
      draw(); if (pending) raf(retry);
    };
    if (pending) raf(retry);
  });
})();
`;
