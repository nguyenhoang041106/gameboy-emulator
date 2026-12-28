import test from 'node:test';
import assert from 'node:assert/strict';
import { GameBoy } from '../src/gameboy.js';
import { createRunner, CYCLES_PER_SECOND, FASTEST } from '../src/app/runner.js';
import { makeCartridge } from './helpers-cartridge.js';

/** A machine whose game only jumps to itself, and a clock that the test moves. */
function runner({ cost = 0, code = [0x18, 0xfe] } = {}) {
  const gameboy = new GameBoy(makeCartridge({ bytes: { 0x0100: code } }));
  let now = 5000; // the page has been open for a while
  const step = gameboy.step.bind(gameboy);
  gameboy.step = () => { now += cost; return step(); };
  return { gameboy, run: createRunner(gameboy, () => now), cycles: () => gameboy.cpu.cycles };
}
const near = (actual, wanted) => assert.ok(Math.abs(actual - wanted) <= 6, `${actual} instead of ${wanted}`);

test('at normal speed a sixtieth of a second takes as long in the game', () => {
  assert.equal(CYCLES_PER_SECOND, 4194304 / 4); // the crystal of the console and its machine cycle
  const { run, cycles } = runner();
  run(1 / 60, 1);
  near(cycles(), CYCLES_PER_SECOND / 60);
});

test('half and fourfold speed', () => {
  for (const speed of [0.5, 4]) {
    const { run, cycles } = runner();
    run(1 / 60, speed);
    near(cycles(), CYCLES_PER_SECOND / 60 * speed);
  }
});

test('what one call runs too far, the next ones run less: no time is won or lost', () => {
  const { run, cycles } = runner();
  for (let i = 0; i < 600; i++) run(1 / 60, 1);
  near(cycles(), CYCLES_PER_SECOND * 10);
});

test('after a long stop the game goes on from where it was instead of racing to catch up', () => {
  const { run, cycles } = runner();
  run(30, 1);
  near(cycles(), CYCLES_PER_SECOND / 10);
});

test('a computer that is too slow gives up the rest instead of owing more and more', () => {
  const { run, cycles } = runner({ cost: 0.01 }); // milliseconds for each instruction
  run(1 / 60, 4);
  const first = cycles();
  assert.ok(first < CYCLES_PER_SECOND / 60 * 4 / 2, 'it stopped early');
  run(0, 4);
  assert.equal(cycles(), first);
});

test('the fastest speed fills most of the time between two pictures, and leaves some', () => {
  let now = 0;
  const { gameboy } = runner();
  const step = gameboy.step.bind(gameboy);
  gameboy.step = () => { now += 0.001; return step(); };
  createRunner(gameboy, () => now)(1 / 60, FASTEST);
  assert.ok(now > 10 && now < 15, `${now} ms`);
});

test('a game that hangs is not run any more', () => {
  const { run, gameboy } = runner({ code: [0xd3] }); // no instruction has this number
  run(1 / 60, 1);
  assert.equal(gameboy.cpu.locked, true);
  const { cycles } = gameboy.cpu;
  run(1 / 60, FASTEST);
  assert.equal(gameboy.cpu.cycles, cycles);
});

test('the fastest speed ends even if the clock of the browser stands still', () => {
  const { run, cycles } = runner();
  run(1 / 60, FASTEST);
  near(cycles(), CYCLES_PER_SECOND);
});
