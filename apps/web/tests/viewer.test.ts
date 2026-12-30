import { expect, test } from 'vitest';
import {
  CLOSEST,
  fittedZoom,
  hashOf,
  held,
  nextStep,
  pictureAt,
  pressedZoom,
  previousStep,
  splitName,
} from '../src/lib/viewer';

test.each([
  ['the-stack.png', 'the-stack', '.png'],
  ['v1.2.final.webp', 'v1.2.final', '.webp'],
  ['no-extension', 'no-extension', ''],
  ['.png', '.png', ''],
])('splits %s before its extension', (file, name, extension) => {
  expect(splitName(file)).toEqual([name, extension]);
});

const files = ['the-stack.png', 'Écran d’accueil.webp', 'the-stack.jpg', '日本語.png'];

test('every picture has an address, which leads back to it', () => {
  const hashes = files.map((_, i) => hashOf(files, i));
  expect(hashes).toEqual(['#image-1-the-stack', '#image-2-ecran-d-accueil', '#image-3-the-stack', '#image-4']);
  expect(hashes.map((hash) => pictureAt(files, hash))).toEqual([0, 1, 2, 3]);
});

test('an old link follows a picture that moved, else opens the one in its place', () => {
  expect(pictureAt(['new.png', 'the-stack.png'], '#image-1-the-stack')).toBe(1);
  expect(pictureAt(files, '#image-2-renamed-since')).toBe(1);
  expect(pictureAt(files, '#image-9-removed-since')).toBe(-1);
});

test.each(['', '#design', '#image', '#image-', '#image-0', '#image-two', '#image-1the-stack'])(
  '%j leads to no picture',
  (hash) => {
    expect(pictureAt(files, hash)).toBe(-1);
  },
);

test('a picture shows at its own size where it fits, at 1600 px wide at most', () => {
  const room = { width: 1920, height: 1200 };
  expect(fittedZoom({ width: 800, height: 600 }, room)).toBe(1);
  expect(fittedZoom({ width: 2400, height: 1200 }, room) * 2400).toBeCloseTo(1600);
  expect(fittedZoom({ width: 1000, height: 2400 }, room)).toBe(0.5);
  expect(fittedZoom({ width: 2400, height: 1200 }, { width: 390, height: 600 }) * 2400).toBeCloseTo(390);
});

test('the zoom goes from step to step, and no further than the screen or the closest', () => {
  expect([0.47, 0.5, 1, 2].map(nextStep)).toEqual([0.5, 0.75, 1.5, 3]);
  expect(nextStep(CLOSEST)).toBe(CLOSEST);
  expect([3, 1, 0.6, 0.5, 0.47].map((zoom) => previousStep(zoom, 0.47))).toEqual([2, 0.75, 0.5, 0.47, 0.47]);
});

test('a click shows the picture’s own size, a tap comes at least twice closer', () => {
  expect(pressedZoom(0.47, false)).toBe(1);
  expect(pressedZoom(1, false)).toBe(1.5);
  expect([0.16, 0.25, 0.4, 1].map((fitted) => pressedZoom(fitted, true))).toEqual([0.5, 0.5, 1, 2]);
});

test('a zoomed picture never leaves a gap at its edges', () => {
  expect(held(500, 1600, 1000)).toBe(300);
  expect(held(-500, 1600, 1000)).toBe(-300);
  expect(held(120, 1600, 1000)).toBe(120);
  expect(held(120, 800, 1000)).toBe(0);
});
