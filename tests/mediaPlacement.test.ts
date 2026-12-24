import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMediaRefs } from '../src/core/mediaRules.js';
import { applyPlacement, stripManagedPlacement } from '../src/core/mediaPlacement.js';
import { inlinePieceMedia } from '../src/core/pieceDownload.js';
import { invalidVersionField } from '../src/core/versionRules.js';

const a = 'a'.repeat(32), b = 'b'.repeat(32);
const code = { htmlCode: `<main><img src="/files/${a}"><model-viewer src="/files/${b}"></model-viewer></main>`, cssCode: '', generatedCode: '' };
const ref = (fileId: string, placement?: unknown) => ({ fileId, intent: '', ...(placement === undefined ? {} : { placement }) });

test('placement accepts only the two bounded shapes', () => {
  for (const placement of [{ layer: 'over', x: 0, y: 100 }, { layer: 'behind', x: 50, y: 50 }, { layer: 'background', fit: 'contain' }, { layer: 'background', fit: 'cover' }])
    assert.deepEqual(parseMediaRefs([ref(a, placement)])?.[0]?.placement, placement);
  for (const placement of [null, {}, { layer: 'other', x: 0, y: 0 }, { layer: 'over', x: -1, y: 0 }, { layer: 'behind', x: 0, y: 101 }, { layer: 'over', x: 1.5, y: 0 }, { layer: 'over', x: '5', y: 0 }, { layer: 'background', fit: 'stretch' }, { layer: 'background', fit: 'cover', x: 1 }])
    assert.equal(parseMediaRefs([ref(a, placement)]), null);
});

test('unplaced code is unchanged and placed code is rebuilt idempotently', () => {
  assert.deepEqual(applyPlacement(code, parseMediaRefs([ref(a)])!), code);
  const refs = parseMediaRefs([ref(a, { layer: 'over', x: 25, y: 75 }), ref(b, { layer: 'behind', x: 50, y: 50 })])!;
  const placed = applyPlacement(code, refs);
  assert.match(placed.htmlCode, new RegExp(`data-media-id="${a}"`));
  assert.match(placed.htmlCode, new RegExp(`data-media-id="${b}"`));
  assert.match(placed.htmlCode, /left:25%/);
  assert.match(placed.htmlCode, /top:75%/);
  assert.match(placed.htmlCode, /behind/);
  assert.match(placed.htmlCode, /overwritten/i);
  assert.doesNotMatch(placed.htmlCode.slice(placed.htmlCode.indexOf('<!-- augmentrart-placement:start -->')), /\/files\//);
  assert.deepEqual(applyPlacement(placed, refs), placed);
  assert.equal(stripManagedPlacement(placed.htmlCode), code.htmlCode);
  assert.deepEqual(applyPlacement(placed, []), code);
});

test('background fit and list order determine styles; size includes the managed block', () => {
  const refs = parseMediaRefs([ref(b, { layer: 'over', x: 50, y: 50 }), ref(a, { layer: 'background', fit: 'cover' })])!;
  const placed = applyPlacement(code, refs);
  assert.match(placed.htmlCode, /object-fit:cover/);
  assert.match(placed.htmlCode, /z-index:100/);
  const ordered = applyPlacement(code, parseMediaRefs([ref(b, { layer: 'over', x: 50, y: 50 }), ref(a, { layer: 'over', x: 50, y: 50 })])!);
  assert.match(ordered.htmlCode, new RegExp(`data-media-id="${a}"]\\{[^}]*z-index:101`));
  const reversed = applyPlacement(code, [...refs].reverse().map((item, sortOrder) => ({ ...item, sortOrder })));
  assert.notEqual(placed.htmlCode, reversed.htmlCode);
  const large = { ...code, htmlCode: 'x'.repeat(100_000) };
  assert.equal(invalidVersionField(large), null);
  assert.equal(invalidVersionField(applyPlacement(large, refs)), 'htmlCode');
});

test('portable media retains placement tags and the managed block', () => {
  const refs = parseMediaRefs([ref(a, { layer: 'background', fit: 'contain' })])!;
  const placed = applyPlacement(code, refs);
  const portable = inlinePieceMedia(placed, new Map([[a, { contentType: 'image/png', base64: 'AAAA' }]]));
  assert.match(portable.htmlCode, /src="data:image\/png;base64,AAAA"/);
  assert.ok(portable.htmlCode.includes(`data-media-id="${a}"`));
  assert.ok(portable.htmlCode.includes('object-fit:contain'));
  assert.ok(portable.htmlCode.includes('augmentrart-placement:start'));
});

test('self-closing image tags remain valid when tagged', () => {
  const placed = applyPlacement({ ...code, htmlCode: `<img src="/files/${a}" />` }, parseMediaRefs([ref(a, { layer: 'over', x: 50, y: 50 })])!);
  assert.ok(placed.htmlCode.startsWith(`<img src="/files/${a}" data-media-id="${a}"/>`));
});

test('placement leaves image-like script strings unchanged', () => {
  const source = `<script>const sample = "<img src='/files/${a}'>"; window.sample = sample;</script><img src="/files/${a}">`;
  const placed = applyPlacement({ ...code, htmlCode: source }, parseMediaRefs([ref(a, { layer: 'over', x: 50, y: 50 })])!);
  assert.ok(placed.htmlCode.includes(`<script>const sample = "<img src='/files/${a}'>"; window.sample = sample;</script>`));
  assert.match(placed.htmlCode, /window\.sample = sample/);
});

test('a missing placement end marker preserves following user text across two saves', () => {
  const source = `<img src="/files/${a}"><!-- augmentrart-placement:start -->\nuser-authored-after-marker`;
  const refs = parseMediaRefs([ref(a, { layer: 'over', x: 50, y: 50 })])!;
  const firstSave = applyPlacement({ ...code, htmlCode: source }, refs);
  const secondSave = applyPlacement(firstSave, refs);
  assert.ok(secondSave.htmlCode.includes('user-authored-after-marker'));
});
