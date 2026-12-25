import assert from 'node:assert/strict';
import test from 'node:test';
import { SKY_DEFAULTS, skyContrast, skyTheme, validSkyTheme } from '../src/core/skyTheme.js';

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
