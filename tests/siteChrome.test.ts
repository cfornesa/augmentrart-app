import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import SiteHeader from '../src/web/components/SiteHeader.js';
import { MemoryRouter } from 'react-router';

test('site header exposes a home icon and a collapsed menu button', () => {
  const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(SiteHeader)));
  assert.match(html, /href="\/"/);
  assert.match(html, /augmentrart-monogram/);
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /aria-label="Menu"/);
});

test('site chrome switches to an inline menu at 860px', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../src/web/styles.css', import.meta.url), 'utf8');
  const wide = css.match(/@media \(min-width: 860px\) \{([\s\S]*?)\n\}/)?.[1];
  assert.ok(wide);
  assert.match(wide, /\.chrome-toggle\s*\{\s*display: none/);
  assert.match(wide, /\.chrome-menu,\s*\.chrome-menu\[hidden\]\s*\{[^}]*position: static;[^}]*display: flex/);
  assert.match(wide, /border: 1px solid/);
});

test('multiple headers have distinct menu references', () => {
  const html = renderToStaticMarkup(createElement(MemoryRouter, null,
    createElement('div', null, createElement(SiteHeader), createElement(SiteHeader))));
  const ids = [...html.matchAll(/<nav id="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, 2);
  assert.notEqual(ids[0], ids[1]);
  for (const id of ids) assert.ok(html.includes('aria-controls="' + id + '"'));
});
