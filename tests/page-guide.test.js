import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildPage } from '../tools/build.mjs';
import { game, openPage } from './helpers-page.js';

test('the guide opens over the game, which waits, and closes with its button or Escape', async () => {
  const p = openPage();
  await p.settle();
  await p.open(game());
  await p.run(0.1);
  const { cycles } = (await p.machine()).cpu;
  p.down('ArrowRight');
  await p.click('show-guide');
  assert.equal(p.shown('guide'), true);
  assert.equal(p.$('show-guide').getAttribute('aria-expanded'), 'true');
  assert.equal(p.window.document.activeElement, p.$('guide'));
  assert.equal(p.down('ArrowDown').defaultPrevented, false, 'the arrows scroll the guide');
  p.down('KeyX');
  p.down('KeyS');
  await p.run(0.5);
  assert.equal((await p.machine()).cpu.cycles, cycles);
  assert.equal(p.note(), '', 'nothing was saved');
  p.down('Escape');
  assert.equal(p.shown('guide'), false);
  assert.equal(p.window.document.activeElement, p.$('show-guide'));
  await p.run(0.1);
  const machine = await p.machine();
  assert.ok(machine.cpu.cycles > cycles);
  await p.click('show-guide');
  await p.click('close-guide');
  assert.equal(p.shown('guide'), false);
});

test('a key that is let go while the guide is open is not held afterwards', async () => {
  const p = openPage();
  await p.settle();
  await p.open(game());
  p.down('ArrowRight');
  await p.run(0.1);
  const held = p.colour();
  await p.click('show-guide');
  p.up('ArrowRight');
  await p.click('close-guide');
  await p.run(0.1);
  assert.notDeepEqual(p.colour(), held);
});

test('opening a game closes the guide, so that the game is in sight', async () => {
  const p = openPage();
  await p.settle();
  await p.click('show-guide');
  await p.open(game());
  assert.equal(p.shown('guide'), false);
  assert.equal(p.window.document.activeElement, p.$('screen'));
  p.$('guide').scrollTop = 50;
  await p.click('show-guide');
  assert.equal(p.$('guide').scrollTop, 0, 'it begins at its top');
  await p.open(new Uint8Array(3), 'x.gb');
  assert.equal(p.shown('guide'), false, 'nor does it hide what is wrong with a file');
});

test('the guide names every key, both ways of saving, the limits, and that no game is included', async () => {
  const p = openPage();
  await p.click('show-guide');
  const text = p.text('guide');
  for (const key of ['↑', '↓', '←', '→', 'X', 'Z', 'Enter', 'Backspace', 'Space', 'P', 'S', 'L', '1', '4']) {
    assert.ok([...p.window.document.querySelectorAll('#guide kbd')].some((k) => k.textContent === key), key);
  }
  for (const words of [/\.gb\b/, /\.sav\b/, /[Nn]o games? (is|are|come)/, /[Nn]o sound/, /Game Boy Color/, /[Uu]ndo/, /nothing is ever sent/]) assert.match(text, words);
});

test('the page asks for nothing from outside', () => {
  const p = openPage();
  const html = p.window.document.documentElement.outerHTML;
  assert.doesNotMatch(html, /(src|href)\s*=\s*["']?(https?:)?\/\//);
  assert.doesNotMatch(html, /url\(/);
  assert.match(p.window.document.querySelector('meta[http-equiv="Content-Security-Policy"]').content, /default-src 'none'/);
});

test('gameboy.html is what the source files make now', () => {
  assert.equal(fs.readFileSync(new URL('../gameboy.html', import.meta.url), 'utf8') === buildPage(), true, 'run npm run build');
});
