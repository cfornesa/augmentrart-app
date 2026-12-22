import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPieceDocument } from '../src/core/pieceDocument.js';

const version = {
  versionNumber: 1,
  htmlCode: '<main>piece html</main>',
  cssCode: 'main { color: rebeccapurple; }',
  generatedCode: 'window.pieceLoaded = true;',
};

test('builds a complete page containing all three piece code fields', () => {
  const page = buildPieceDocument({ title: 'A piece', version });

  assert.match(page, /<main>piece html<\/main>/);
  assert.match(page, /main \{ color: rebeccapurple; \}/);
  assert.match(page, /window\.pieceLoaded = true;/);
});

test('places the error reporter before the piece script', () => {
  const page = buildPieceDocument({ title: 'A piece', version });

  assert.ok(page.indexOf("type: 'augmentrart:piece-error'") < page.indexOf('<script>window.pieceLoaded'));
  assert.match(page, /window\.parent\.postMessage\(\{ type: 'augmentrart:piece-error' \}, '\*'\)/);
});

test('adds the platform helper before the piece script and otherwise preserves the document', () => {
  const page = buildPieceDocument({ title: 'A piece', version });
  const helperIndex = page.indexOf('window.augmentrartPoint');
  const pieceIndex = page.indexOf('window.pieceLoaded');
  assert.ok(helperIndex >= 0 && helperIndex < pieceIndex);
  const errorReporterStart = page.indexOf("<script>\n  window.addEventListener('error'");
  const errorReporterEnd = page.indexOf('</script>', errorReporterStart) + '</script>'.length;
  const withoutHelper = page.replace(/<script>\(function\(\)\{[\s\S]*?window\.augmentrartPoint[\s\S]*?<\/script>/, '');
  assert.equal(withoutHelper, `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>A piece</title>
  <style>html,body{margin:0;min-height:100%;}*{box-sizing:border-box;}main { color: rebeccapurple; }</style>
</head>
<body>
<main>piece html</main>

${page.slice(errorReporterStart, errorReporterEnd)}
<script>window.pieceLoaded = true;</script>
</body>
</html>`);
});

test('closing script or style tags in piece code do not cut off the page', () => {
  const page = buildPieceDocument({
    title: 'A piece',
    version: {
      ...version,
      htmlCode: '<p>before</script><p>after</style>',
      cssCode: '/* </style> */ body { color: red; }',
      generatedCode: 'const text = "</script>"; window.pieceLoaded = text;',
    },
  });

  assert.ok(page.includes('<p>after</style>'));
  assert.ok(page.includes('<\\/style>'));
  assert.ok(page.includes('<\\/script>'));
  assert.match(page, /<\/html>\s*$/);
});

test('world turn messages move five degrees per step', () => {
  const page = buildPieceDocument({ title: 'A piece', version, worldSteering: true });
  assert.ok(page.includes('move(-5/0.18,0)'));
  assert.ok(page.includes('move(5/0.18,0)'));
});

test('world steering includes the shared activity and per-axis look gains', () => {
  const page = buildPieceDocument({ title: 'A piece', version, worldSteering: true });
  assert.match(page, /activity\.update/);
  assert.match(page, /activity\.value/);
  assert.match(page, /lookX\*1727\./);
  assert.match(page, /lookY\*1099\./);
});
