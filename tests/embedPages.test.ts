import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Pool } from 'pg';
import EmbedCode from '../src/web/features/embed/EmbedCode.js';
import { Metadata } from '../src/web/components/WallOverlay.js';
import { readSetting, writeSetting } from '../src/core/pieceRegistry.js';
import { PostgresStore } from '../src/server/db/store.js';

test('regular embed has one embed pill, a page link and a selectable field', () => {
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { location: { origin: 'https://example.test' } } });
  const html = renderToStaticMarkup(createElement(EmbedCode, { slug: 'piece' }));
  assert.match(html, /aria-label="Copy embed code"/);
  assert.match(html, /Copy page link/);
  assert.match(html, /allow=&quot;gyroscope; accelerometer&quot;/);
  assert.match(html, /Selectable embed code/);
  assert.match(html, />Copy embed code<\/button>/);
  assert.doesNotMatch(html, /Copy embed code \(CMS\)/);
});

test('immersive embed offers both requested pills without a CMS query', () => {
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { location: { origin: 'https://example.test' } } });
  const html = renderToStaticMarkup(createElement(EmbedCode, { slug: 'piece', immersive: true }));
  assert.match(html, />Copy embed code \(Custom\)<\/button>/);
  assert.match(html, />Copy embed code \(CMS\)<\/button>/);
  assert.match(html, /Copy page link/);
  assert.match(html, /https:\/\/example.test\/embed\/piece/);
  assert.doesNotMatch(html, /cms=1/);
});

test('metadata omits missing and blank values and retains zero', () => {
  const html = renderToStaticMarkup(createElement(Metadata, { fields: [
    ['Engine', 'p5'], ['AI Profile', null], ['AI Persona', '  '], ['Works count', 0],
  ] }));
  assert.match(html, /Engine/);
  assert.match(html, /Works count/);
  assert.doesNotMatch(html, /AI Profile|AI Persona/);
});

test('creative prompt visibility defaults off and round trips in version HTML', () => {
  const legacy = '<div id="augmentrart-settings" data-download="off" hidden></div>';
  assert.equal(readSetting(legacy, 'public-creative-prompt'), 'off');
  const enabled = writeSetting(legacy, 'on', 'public-creative-prompt');
  assert.equal(readSetting(enabled, 'public-creative-prompt'), 'on');
  assert.equal(readSetting(enabled, 'download'), 'off');
  assert.equal(readSetting(writeSetting(enabled, 'off', 'public-creative-prompt'), 'public-creative-prompt'), 'off');
});

test('public read never selects a prompt for an old or disabled piece', async () => {
  for (const enabled of [false, true]) {
    const queries: string[] = [];
    const html = enabled ? writeSetting('', 'on', 'public-creative-prompt') : '<p>legacy</p>';
    const pool = { query: async (sql: string) => {
      queries.push(sql);
      if (sql.startsWith('SELECT prompt')) return { rows: [{ prompt: 'Private direction' }] };
      return { rows: [{ slug: 'piece', title: 'Piece', description: '', artist_slug: 'artist', artist_name: 'Artist',
        updated_at: new Date(), version_id: 5, version_number: 2, html_code: html, css_code: '', generated_code: '', thumbnail_file_id: null }] };
    } } as unknown as Pool;
    const piece = await new PostgresStore(pool).getPublicPieceBySlug('piece');
    assert.equal(piece?.version.prompt, enabled ? 'Private direction' : undefined);
    assert.equal(queries.filter(sql => /SELECT prompt/i.test(sql)).length, enabled ? 1 : 0);
  }
});
