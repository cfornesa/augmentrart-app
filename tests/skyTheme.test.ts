import assert from 'node:assert/strict';
import test from 'node:test';
import { SKY_DEFAULTS, contrastMessage, lowContrast, onAccent, skyContrast, skyTheme, validSkyTheme } from '../src/core/skyTheme.js';

test('writes take only complete, in-range themes with no unknown key', () => {
  assert.equal(validSkyTheme(SKY_DEFAULTS), true);
  assert.equal(validSkyTheme({ ...SKY_DEFAULTS, enabled: false, starCount: 0, starTurnSeconds: 0, galaxyTurnSeconds: 900, nebulaSeconds: 20 }), true);
  const { grid: _grid, ...noGrid } = SKY_DEFAULTS.sky;
  for (const bad of [
    null, [], {}, { ...SKY_DEFAULTS, css: 'body{}' }, { ...SKY_DEFAULTS, sky: { ...SKY_DEFAULTS.sky, extra: '#000000' } },
    { ...SKY_DEFAULTS, sky: noGrid }, { ...SKY_DEFAULTS, enabled: 'yes' }, { ...SKY_DEFAULTS, shootingStars: 1 },
    { ...SKY_DEFAULTS, starCount: 121 }, { ...SKY_DEFAULTS, starCount: -1 }, { ...SKY_DEFAULTS, starCount: 1.5 },
    { ...SKY_DEFAULTS, starTurnSeconds: 29 }, { ...SKY_DEFAULTS, galaxyTurnSeconds: 901 }, { ...SKY_DEFAULTS, nebulaSeconds: 19 },
    { ...SKY_DEFAULTS, sky: { ...SKY_DEFAULTS.sky, background: 'red' } },
    { ...SKY_DEFAULTS, sky: { ...SKY_DEFAULTS.sky, nebula: ['#000000', '#000000'] } },
    { ...SKY_DEFAULTS, sky: { ...SKY_DEFAULTS.sky, stars: [...SKY_DEFAULTS.sky.stars, '#000000'] } },
  ]) assert.equal(validSkyTheme(bad), false, JSON.stringify(bad));
});

test('reads fall back field by field', () => {
  assert.deepEqual(skyTheme(undefined), SKY_DEFAULTS);
  assert.deepEqual(skyTheme('nonsense'), SKY_DEFAULTS);
  const read = skyTheme({ enabled: false, starCount: 500, nebulaSeconds: 0, starTurnSeconds: 90,
    sky: { background: '#112233', stars: ['#010101', 'bad'] }, unknown: 1 });
  assert.equal(validSkyTheme(read), true);
  assert.deepEqual(read, { ...SKY_DEFAULTS, enabled: false, nebulaSeconds: 0, starTurnSeconds: 90, sky: {
    ...SKY_DEFAULTS.sky, background: '#112233', stars: ['#010101', ...SKY_DEFAULTS.sky.stars.slice(1)],
  } });
});

test('contrast is measured on the worst-case ground of the plan', () => {
  // Plan section 6: on #0d0b14 the washes reach about #544557, where #aaa4b8 is 3.7:1.
  const planned = { ...SKY_DEFAULTS, sky: { ...SKY_DEFAULTS.sky, background: '#0d0b14' } };
  assert.equal(skyContrast(planned, '#aaa4b8').toFixed(1), '3.7');
  assert.equal(skyContrast(planned, '#544557').toFixed(2), '1.00');
});

test('writes take only the closed font choices and whole page colours', () => {
  assert.equal(validSkyTheme({ ...SKY_DEFAULTS, fonts: { heading: 'system', body: 'system', code: 'system' } }), true);
  const { panel: _panel, ...noPanel } = SKY_DEFAULTS.page;
  for (const bad of [
    { ...SKY_DEFAULTS, page: noPanel }, { ...SKY_DEFAULTS, page: { ...SKY_DEFAULTS.page, css: '#000000' } },
    { ...SKY_DEFAULTS, page: { ...SKY_DEFAULTS.page, text: 'white' } },
    { ...SKY_DEFAULTS, fonts: { ...SKY_DEFAULTS.fonts, body: 'pinyon' } },
    { ...SKY_DEFAULTS, fonts: { ...SKY_DEFAULTS.fonts, code: 'monospace' } },
    { ...SKY_DEFAULTS, fonts: { ...SKY_DEFAULTS.fonts, extra: 'lora' } },
  ]) assert.equal(validSkyTheme(bad), false, JSON.stringify(bad));
});

test('page colours and fonts fall back value by value', () => {
  const read = skyTheme({ page: { text: '#010203', muted: 'bad' }, fonts: { heading: 'lora', body: 'comic' } });
  assert.deepEqual(read.page, { ...SKY_DEFAULTS.page, text: '#010203' });
  assert.deepEqual(read.fonts, { ...SKY_DEFAULTS.fonts, heading: 'lora' });
});

test('the defaults pass the floor, and each failing pair is named', () => {
  assert.equal(lowContrast(SKY_DEFAULTS), null);
  const page = (next: object) => ({ ...SKY_DEFAULTS, page: { ...SKY_DEFAULTS.page, ...next } });
  assert.equal(lowContrast(page({ text: '#777777' }))?.pair, 'Text colour');
  // The Augment Humankind muted and accent values fall short, which is why the defaults are lighter.
  assert.equal(lowContrast(page({ muted: '#bba681' }))?.pair, 'Muted text colour');
  assert.equal(lowContrast(page({ accent: '#c49440' }))?.pair, 'Accent colour (links and focus)');
  // A lighter sky can pass the owner's three colours and still drown an artist's accent.
  const light = { ...page({ text: '#ffffff', muted: '#ffffff', accent: '#ffffff' }), sky: { ...SKY_DEFAULTS.sky, background: '#333333' } };
  assert.match(lowContrast(light)!.pair, /^Artist accent /);
  assert.equal(contrastMessage({ pair: 'Text colour', ratio: 4.499 }),
    'Text colour on the sky is 4.49:1; it needs at least 4.5:1. Nothing was saved.');
  assert.equal(onAccent(SKY_DEFAULTS.page.accent), '#000000');
  assert.equal(onAccent('#1a237e'), '#ffffff');
});
