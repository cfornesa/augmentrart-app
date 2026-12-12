import assert from 'node:assert/strict';
import test from 'node:test';
import { ARTIST_ACCENTS, isArtistAccent } from '../src/core/artistAccent.js';

test('artist accent list and membership check are fixed', () => {
  assert.deepEqual(ARTIST_ACCENTS.map(({ id, name }) => [id, name]), [
    ['violet', 'Violet'], ['coral', 'Coral'], ['amber', 'Amber'],
    ['mint', 'Mint'], ['sky', 'Sky'], ['rose', 'Rose'],
  ]);
  for (const { id } of ARTIST_ACCENTS) assert.equal(isArtistAccent(id), true);
  for (const value of [null, undefined, '', 'black', '#ffffff', 1]) assert.equal(isArtistAccent(value), false);
});

test('each accent contrast against #0d0b14 meets 4.5:1', () => {
  const luminance = (hex: string) => {
    const channels = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255)
      .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
    return channels[0]! * 0.2126 + channels[1]! * 0.7152 + channels[2]! * 0.0722;
  };
  const ground = luminance('#0d0b14');
  const measured = Object.fromEntries(ARTIST_ACCENTS.map(({ id, color }) => [id, Number(((luminance(color) + 0.05) / (ground + 0.05)).toFixed(2))]));
  assert.deepEqual(measured, { violet: 11.62, coral: 9.88, amber: 13.72, mint: 12.95, sky: 12.43, rose: 11.31 });
  for (const ratio of Object.values(measured)) assert.ok(ratio >= 4.5, `${ratio}:1 is below 4.5:1`);
});
