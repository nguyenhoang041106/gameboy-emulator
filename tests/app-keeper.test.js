import test from 'node:test';
import assert from 'node:assert/strict';
import { createKeeper } from '../src/app/keeper.js';

function keeper() {
  const cartridge = { unsaved: false }, kept = [];
  let now = 0;
  const keep = createKeeper(cartridge, () => kept.push(now));
  /** Looks every 100 milliseconds until a moment; the game writes at the moments that `writes` picks. */
  const until = (end, writes = () => false) => { for (; now < end; now += 100) { if (writes(now)) cartridge.unsaved = true; keep.look(now); } };
  return { cartridge, kept, until, keep };
}

test('nothing is kept as long as the game writes nothing', () => {
  const { until, kept } = keeper();
  until(20000);
  assert.deepEqual(kept, []);
});

test('a save is kept once, a second after the game has stopped writing', () => {
  const { until, kept } = keeper();
  until(10000, (t) => t >= 1000 && t <= 1500);
  assert.deepEqual(kept, [2500]);
});

test('a game that never stops writing is kept every five seconds', () => {
  const { until, kept } = keeper();
  until(12000, () => true);
  assert.deepEqual(kept, [5000, 10100]);
});

test('when the page is left, what is not kept yet is kept at once, and only that', () => {
  const { until, kept, keep, cartridge } = keeper();
  keep.now();
  assert.deepEqual(kept, []);
  cartridge.unsaved = true;
  until(300);
  keep.now();
  assert.deepEqual(kept, [300]);
  keep.now();
  until(5000);
  assert.deepEqual(kept, [300]);
  cartridge.unsaved = true; // written since the last look
  keep.now();
  assert.deepEqual(kept, [300, 5000]);
});
