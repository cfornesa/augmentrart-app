import assert from 'node:assert/strict';
import test from 'node:test';
import { layoutPlanets } from '../src/web/universeLayout';

test('planet layout is repeatable and adding later pieces preserves earlier slots', () => {
  const slugs = Array.from({ length: 48 }, (_, index) => `piece-${index}`);
  assert.deepEqual(layoutPlanets(slugs, 343), layoutPlanets(slugs, 343));
  assert.deepEqual(layoutPlanets(slugs, 1200), layoutPlanets(slugs, 1200));
  assert.deepEqual(layoutPlanets(slugs, 343), layoutPlanets([...slugs, 'piece-48'], 343).slice(0, slugs.length));
  assert.deepEqual(layoutPlanets(slugs, 1200), layoutPlanets([...slugs, 'piece-48'], 1200).slice(0, slugs.length));
});

test('planet and label boxes do not overlap at phone or desktop widths', () => {
  for (const width of [343, 1200]) {
    const planets = layoutPlanets(Array.from({ length: 48 }, (_, index) => `piece-${index}`), width);
    const columns = width < 700 ? 2 : Math.max(3, Math.min(6, Math.floor(width / 190)));
    const cellWidth = width / columns;
    const boxes = planets.map((planet) => ({
      left: planet.column * cellWidth + 8 + planet.offsetX,
      right: (planet.column + 1) * cellWidth - 8 + planet.offsetX,
      top: planet.row * 184 + 4 + planet.offsetY,
      bottom: planet.row * 184 + 180 + planet.offsetY,
    }));

    for (let first = 0; first < boxes.length; first += 1) {
      for (let second = first + 1; second < boxes.length; second += 1) {
        const a = boxes[first];
        const b = boxes[second];
        const overlaps = a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        assert.equal(overlaps, false, `boxes ${first} and ${second} overlap at ${width}px`);
      }
    }
  }
});
