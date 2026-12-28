import test from 'node:test';
import assert from 'node:assert/strict';
import { GameBoy } from '../src/gameboy.js';
import { loadCartridge } from '../src/cartridge/load.js';
import { game } from './helpers-page.js';

test('the made-up game of the page tests does what it should', () => {
  const gameboy = new GameBoy(loadCartridge(game()));
  const shade = () => { for (let i = 0; i < 40000; i++) gameboy.step(); return gameboy.bus.ppu.screen[0]; };
  const push = (button) => { gameboy.press(button); shade(); gameboy.release(button); return shade(); };
  assert.equal(shade(), 0);
  gameboy.press('right');
  assert.equal(shade(), 2);
  gameboy.release('right');
  assert.equal(shade(), 0);
  assert.equal(push('a'), 3);
  assert.equal(push('b'), 1);
  assert.equal(push('select'), 1);
  assert.equal(gameboy.cpu.locked, false);
  push('start');
  assert.equal(gameboy.cpu.locked, true);
});
