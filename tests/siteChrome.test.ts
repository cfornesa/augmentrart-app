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
