import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPieceDocument } from '../src/core/pieceDocument.js';
import { templates } from '../src/core/templates/index.js';

test('the five library templates have exact versions and build a piece document', () => {
  const libraries = templates.filter((template) => template.library !== null);
  assert.deepEqual(libraries.map(({ id }) => id), ['threejs', 'aframe', 'svg', 'p5', 'c2']);
  for (const template of libraries) {
    assert.match(template.version ?? '', /^\d+(\.\d+)*$/);
    const document = buildPieceDocument({ title: template.label, version: {
      htmlCode: template.htmlCode, cssCode: template.cssCode, generatedCode: template.generatedCode,
    } });
    assert.match(document, /<!doctype html>/i);
    assert.ok(document.includes(template.htmlCode));
  }
  assert.deepEqual(templates.map(({ label }) => label), ['Blank', 'Three.js', 'A-Frame', 'SVG', 'p5.js', 'c2.js']);
});
