import test from 'node:test';
import assert from 'node:assert/strict';
import { COLOURS, fitScreen, paint } from '../src/app/screen.js';

test('every shade becomes the colour of the set, and nothing shines through', () => {
  const set = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [10, 11, 12]];
  const pixels = new Uint8ClampedArray(16);
  paint(new Uint8Array([3, 0, 2, 1]), set, pixels);
  assert.deepEqual([...pixels], [10, 11, 12, 255, 1, 2, 3, 255, 7, 8, 9, 255, 4, 5, 6, 255]);
});

test('each set goes from light to dark', () => {
  for (const [name, set] of Object.entries(COLOURS)) {
    const light = set.map(([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b);
    for (let i = 1; i < 4; i++) assert.ok(light[i - 1] - light[i] > 25, name);
  }
  assert.deepEqual(COLOURS.grey, [[255, 255, 255], [170, 170, 170], [85, 85, 85], [0, 0, 0]]);
});

test('the picture is as large as whole dots allow', () => {
  assert.deepEqual(fitScreen(1000, 700, 1), { width: 640, height: 576 }); // 4 times: the height decides
  assert.deepEqual(fitScreen(500, 900, 1), { width: 480, height: 432 }); // 3 times: the width decides
  assert.deepEqual(fitScreen(480, 432, 1), { width: 480, height: 432 });
});

test('on a sharper display the dots are counted in the pixels of the display', () => {
  assert.deepEqual(fitScreen(1000, 700, 1.5), { width: 1120 / 1.5, height: 1008 / 1.5 }); // 7 times
});

test('a window that is too small for the picture shrinks it', () => {
  assert.deepEqual(fitScreen(80, 700, 1), { width: 80, height: 72 });
  assert.deepEqual(fitScreen(0, 0, 1), { width: 0, height: 0 });
});
