import test from 'node:test';
import assert from 'node:assert/strict';
import { createControls } from '../src/app/controls.js';

function controls() {
  const held = new Set();
  const c = createControls({ press: (b) => held.add(b), release: (b) => held.delete(b) });
  return { ...c, held: () => [...held].sort().join(' ') };
}

test('every key of the console', () => {
  const keys = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyX: 'a', KeyZ: 'b', Enter: 'start', Backspace: 'select' };
  for (const [key, button] of Object.entries(keys)) {
    const c = controls();
    assert.equal(c.down(key), true);
    assert.equal(c.held(), button);
    c.up(key);
    assert.equal(c.held(), '');
  }
});

test('a key that is no button is left to others', () => {
  const c = controls();
  assert.equal(c.down('KeyQ'), false);
  assert.equal(c.held(), '');
});

test('several at a time', () => {
  const c = controls();
  for (const key of ['ArrowRight', 'KeyX', 'KeyZ']) c.down(key);
  assert.equal(c.held(), 'a b right');
});

test('of two opposite directions the later one counts, as a real console cannot hold both', () => {
  for (const [first, second, one, other] of [['ArrowLeft', 'ArrowRight', 'left', 'right'], ['ArrowRight', 'ArrowLeft', 'right', 'left'], ['ArrowUp', 'ArrowDown', 'up', 'down'], ['ArrowDown', 'ArrowUp', 'down', 'up']]) {
    const c = controls();
    c.down(first);
    c.down(second);
    assert.equal(c.held(), other);
    c.up(second);
    assert.equal(c.held(), one, 'the first one is still held');
    c.up(first);
    assert.equal(c.held(), '');
  }
});

test('letting go of the earlier direction leaves the later one', () => {
  const c = controls();
  c.down('ArrowLeft');
  c.down('ArrowRight');
  c.up('ArrowLeft');
  assert.equal(c.held(), 'right');
});

test('a key that repeats while it is held does not become the later one', () => {
  const c = controls();
  c.down('ArrowLeft');
  c.down('ArrowRight');
  c.down('ArrowLeft');
  assert.equal(c.held(), 'right');
});

test('everything is let go at once', () => {
  const c = controls();
  for (const key of ['ArrowLeft', 'ArrowRight', 'KeyX']) c.down(key);
  c.releaseAll();
  assert.equal(c.held(), '');
  c.down('ArrowLeft');
  assert.equal(c.held(), 'left');
});
