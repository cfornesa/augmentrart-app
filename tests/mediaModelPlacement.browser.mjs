import { createServer } from 'node:http';
import { readFile, mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { applyPlacement } from '../src/core/mediaPlacement.ts';
import { inlinePieceMedia, buildPieceDownload } from '../src/core/pieceDownload.ts';

const id = 'a'.repeat(32);
const helper = await readFile('dist/vendor/media-helper.js');
const vertices = Buffer.from(new Float32Array([-1, -1, 0, 1, -1, 0, 0, 1, 0]).buffer);
const json = Buffer.from(JSON.stringify({
  asset: { version: '2.0' }, buffers: [{ byteLength: vertices.length }],
  bufferViews: [{ buffer: 0, byteLength: vertices.length }],
  accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [-1,-1,0], max: [1,1,0] }],
  meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
  nodes: [{ mesh: 0 }], scenes: [{ nodes: [0] }], scene: 0
}));
const padded = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)]);
const header = Buffer.alloc(20);
header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4);
header.writeUInt32LE(28 + padded.length + vertices.length, 8);
header.writeUInt32LE(padded.length, 12); header.writeUInt32LE(0x4e4f534a, 16);
const binHeader = Buffer.alloc(8);
binHeader.writeUInt32LE(vertices.length, 0); binHeader.writeUInt32LE(0x004e4942, 4);
const glb = Buffer.concat([header, padded, binHeader, vertices]);
const baseCode = {
  htmlCode: '<script src="/vendor/media-helper.js"></script>', cssCode: '',
  generatedCode: `(async function(){
    var model=await AugmentrMedia.loadModel('/files/${id}');
    model.position.x=2;
    var box=new THREE.Box3().setFromObject(model), center=box.getCenter(new THREE.Vector3());
    parent.postMessage({test:'model',x:center.x,z:center.z},'*');
  })();`
};
const placed = applyPlacement(baseCode, [{ fileId: id, intent: '', sortOrder: 0, placement: { layer: 'behind', x: 25, y: 50 } }]);
const inline = inlinePieceMedia(placed, new Map([[id, { contentType: 'model/gltf-binary', base64: glb.toString('base64') }]]), undefined, true, '');
const zipped = { ...placed, htmlCode: placed.htmlCode.replace('/vendor/media-helper.js', 'assets/media-helper.js'),
  generatedCode: placed.generatedCode.replace('/files/' + id, 'assets/media/' + id + '.glb') };
const documentFor = (version, singleZip) => buildPieceDownload({ title: 'Model proof', version, view: 'regular',
  pieceUrl: '', singleZip, portableFiles: ['assets/media/' + id + '.glb', 'assets/media-helper.js'] });
const server = createServer((req, res) => {
  const path = req.url.split('?')[0];
  if (path === '/vendor/media-helper.js' || path === '/assets/media-helper.js') {
    res.setHeader('Content-Type', 'text/javascript'); return res.end(helper);
  }
  if (path === '/files/' + id || path === '/assets/media/' + id + '.glb') {
    res.setHeader('Content-Type', 'model/gltf-binary'); return res.end(glb);
  }
  if (path === '/assets/portable-data.js') {
    res.setHeader('Content-Type', 'text/javascript');
    return res.end('var AugmentrFileData=' + JSON.stringify({ ['assets/media/' + id + '.glb']: glb.toString('base64'), 'assets/media-helper.js': helper.toString('base64') }) + ';');
  }
  res.setHeader('Content-Type', 'text/html');
  if (path === '/zip') return res.end(documentFor(zipped, true));
  if (path === '/collection') return res.end(documentFor(inline, false));
  res.end('<!doctype html><script src="/vendor/media-helper.js"></script>');
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.on('pageerror', error => console.error('Browser error:', error.message));
  page.on('console', message => { if (message.type() === 'error') console.error('Browser console:', message.text()); });
  await page.goto(base);
  const result = await page.evaluate(async ({ id }) => {
    const THREE = window.THREE;
    const original = await window.AugmentrMedia.loadModel('/files/' + id);
    const bounds = new THREE.Box3().setFromObject(original);
    const size = bounds.getSize(new THREE.Vector3());
    const element = document.createElement('div');
    element.id = 'augmentrart-placement';
    document.body.append(element);
    const set = placement => { element.dataset.items = JSON.stringify([{ fileId: id, placement, sortOrder: 0 }]); };
    const centerOf = group => new THREE.Box3().setFromObject(group).getCenter(new THREE.Vector3()).toArray();
    set({ layer: 'over', x: 100, y: 0 });
    const moved = await window.AugmentrMedia.loadModel('/files/' + id);
    const before = centerOf(moved);
    moved.position.x = -2;
    const after = centerOf(moved);
    const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true });
    renderer.setSize(400, 400);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    camera.position.z = 10;
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 2;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#0000ff'; ctx.fillRect(0, 0, 2, 2);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas) }));
    plane.position.z = -1; scene.add(plane);
    const red = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const pixel = () => {
      renderer.render(scene, camera);
      const gl = renderer.getContext(), out = new Uint8Array(4);
      gl.readPixels(200, 190, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, out);
      return [...out];
    };
    const colors = [];
    for (const layer of ['over', 'behind']) {
      set({ layer, x: 50, y: 50 });
      const model = await window.AugmentrMedia.loadModel('/files/' + id);
      model.traverse(object => { if (object.isMesh) object.material = red; });
      scene.add(model); colors.push(pixel()); scene.remove(model);
    }
    // The walk's word becomes visible when the model moves or goes behind the plane.
    const word = document.createElement('canvas'); word.width = 512; word.height = 128;
    const ink = word.getContext('2d');
    ink.fillStyle = '#0000ff'; ink.fillRect(0, 0, 512, 128);
    ink.fillStyle = '#ffffff'; ink.font = 'bold 80px sans-serif'; ink.textAlign = 'center';
    ink.fillText('SUNRISE', 256, 92);
    const wordPlane = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.75),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(word) }));
    wordPlane.position.z = -1;
    scene.remove(plane); scene.add(wordPlane);
    const visibleLetters = () => {
      renderer.render(scene, camera);
      const gl = renderer.getContext(), pixels = new Uint8Array(400 * 400 * 4);
      gl.readPixels(0, 0, 400, 400, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      let white = 0;
      for (let i = 0; i < pixels.length; i += 4)
        if (pixels[i] > 240 && pixels[i + 1] > 240 && pixels[i + 2] > 240) white++;
      return white;
    };
    const letters = [];
    for (const placement of [{ layer: 'over', x: 50, y: 50 }, { layer: 'over', x: 50, y: 0 }, { layer: 'behind', x: 50, y: 50 }]) {
      set(placement);
      const model = await window.AugmentrMedia.loadModel('/files/' + id);
      model.traverse(object => { if (object.isMesh) object.material = red; });
      scene.add(model); letters.push(visibleLetters()); scene.remove(model);
    }
    set({ layer: 'background', fit: 'cover' });
    const ignored = centerOf(await window.AugmentrMedia.loadModel('/files/' + id));
    set({ layer: 'over', x: 'bad', y: 50 });
    const invalid = centerOf(await window.AugmentrMedia.loadModel('/files/' + id));
    renderer.dispose();
    return { size: size.x, before, after, colors, letters, ignored, invalid };
  }, { id });
  const near = (a, b) => a.every((n, i) => Math.abs(n - b[i]) < 1e-5);
  assert.ok(Math.abs(result.size - 3) < 1e-5);
  assert.ok(near(result.before, [3, 3, 0]));
  assert.ok(near(result.after, [1, 3, 0]));
  assert.ok(result.colors[0][0] > 240 && result.colors[0][2] < 15, JSON.stringify(result.colors));
  assert.ok(result.colors[1][2] > 240 && result.colors[1][0] < 15, JSON.stringify(result.colors));
  assert.ok(result.letters[0] < result.letters[1] && result.letters[1] === result.letters[2], JSON.stringify(result.letters));
  assert.ok(near(result.ignored, [0, 0, 0]) && near(result.invalid, [0, 0, 0]));
  const preserved = await page.evaluate(() => { window.savedThree = window.THREE; return true; });
  await page.addScriptTag({ url: base + '/vendor/media-helper.js' });
  assert.ok(preserved && await page.evaluate(() => window.THREE === window.savedThree));
  const local = await mkdtemp(join(tmpdir(), 'augmentrart-model-proof-'));
  await mkdir(join(local, 'assets'));
  await writeFile(join(local, 'assets/portable-data.js'), 'var AugmentrFileData=' + JSON.stringify({
    ['assets/media/' + id + '.glb']: glb.toString('base64'), 'assets/media-helper.js': helper.toString('base64')
  }) + ';');
  await writeFile(join(local, 'piece.html'), documentFor(zipped, true));
  for (const form of [base + '/zip', base + '/collection', pathToFileURL(join(local, 'piece.html')).href]) {
    await page.addInitScript(() => window.addEventListener('message', e => { if (e.data?.test === 'model') window.modelProof = e.data; }));
    await page.goto(form);
    await page.waitForFunction(() => window.modelProof, null, { timeout: 15000 });
    const proof = await page.evaluate(() => window.modelProof);
    assert.ok(Math.abs(proof.x - 0.5) < 1e-5 && Math.abs(proof.z + 3) < 1e-5, JSON.stringify(proof));
    console.log(form + ': inlined model placement and returned group verified');
  }
  console.log('Browser passed: auto-fit, moved outer group, textured plane over/behind, invalid/background placement, existing THREE');
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
