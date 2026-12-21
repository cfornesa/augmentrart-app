import test from 'node:test';
import assert from 'node:assert/strict';
import { drawCamera, paintPieceLayers, composePieceCamera, replaceRoomCameraVideo } from '../src/web/components/WallOverlay.js';

test('camera cover crop is mirrored and painted at the requested opacity', () => {
  const calls: unknown[][] = [];
  const ctx = {
    globalAlpha: 1,
    save() { calls.push(['save']); },
    beginPath() {}, rect(...args: number[]) { calls.push(['rect', ...args]); }, clip() {},
    translate(...args: number[]) { calls.push(['translate', ...args]); },
    scale(...args: number[]) { calls.push(['scale', ...args]); },
    drawImage(...args: unknown[]) { calls.push(['draw', this.globalAlpha, ...args]); },
    restore() { calls.push(['restore']); }
  };
  const video = { videoWidth: 640, videoHeight: 480 };
  drawCamera(ctx as unknown as CanvasRenderingContext2D, video as HTMLVideoElement,
    { x: 10, y: 20, width: 100, height: 100 }, .35);
  assert.deepEqual(calls, [['save'], ['rect', 10, 20, 100, 100], ['translate', 120, 0],
    ['scale', -1, 1], ['draw', .35, video, 10 + (100 - 640 * (100 / 480)) / 2, 20, 640 * (100 / 480), 100], ['restore']]);
});

for (const background of [true, false]) test('piece placement order ' + background, () => {
  const calls: string[] = [];
  paintPieceLayers(background, () => calls.push('piece'), () => calls.push('camera'));
  assert.deepEqual(calls, background ? ['camera', 'piece'] : ['piece', 'camera']);
});

test('camera off preserves original PNG bytes', async () => {
  const bytes = Buffer.from([137, 80, 78, 71, 0, 255]);
  const blob = await composePieceCamera('data:image/png;base64,' + bytes.toString('base64'), null);
  assert.deepEqual(Buffer.from(await blob.arrayBuffer()), bytes);
});

test('room camera replacement stays in the wall and retains opacity', () => {
  const image = { style: { cssText: '', transform: '', objectFit: '' }, src: '', alt: '' };
  let replacement: unknown;
  const video = {
    style: { cssText: 'opacity: 0.35; transform: scaleX(-1);' },
    replaceWith(node: unknown) { replacement = node; }
  };
  const copy = {
    querySelector(selector: string) {
      assert.equal(selector, '.room-camera-wall video');
      return video;
    },
    ownerDocument: { createElement(tag: string) { assert.equal(tag, 'img'); return image; } }
  };
  replaceRoomCameraVideo(copy as unknown as HTMLElement, 'data:image/png;base64,frame');
  assert.equal(replacement, image);
  assert.equal(image.style.cssText, video.style.cssText);
  assert.equal(image.style.transform, 'none');
  assert.equal(image.src, 'data:image/png;base64,frame');
});
