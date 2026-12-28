import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { game, openPage } from './helpers-page.js';
import { makeRom } from './helpers-cartridge.js';
import { COLOURS } from '../src/app/screen.js';

const started = async (options, rom = game()) => { const p = openPage(options); await p.settle(); await p.open(rom); await p.run(0.1); return p; };
const green = (shade) => COLOURS.green[shade];

test('what the game saves on its cartridge is there on the next visit', async () => {
  const p = await started();
  await p.type('KeyX');
  await p.run(2);
  const later = await started({ browser: p.browser });
  assert.deepEqual(later.colour(), green(3));
  const other = await started({ browser: p.browser }, game({ title: 'OTHER' }));
  assert.deepEqual(other.colour(), green(0), 'another game has its own');
});

test('also when the page is closed, hidden or used for another game right after', async () => {
  const ways = {
    closed: (p) => p.leave(),
    hidden: (p) => {
      Object.defineProperty(p.window.document, 'visibilityState', { configurable: true, value: 'hidden' });
      p.window.document.dispatchEvent(new p.window.Event('visibilitychange'));
    },
    'used for another game': (p) => p.open(game({ title: 'OTHER' })),
  };
  for (const [how, leave] of Object.entries(ways)) {
    const p = await started();
    await p.type('KeyX');
    await leave(p);
    await p.settle();
    assert.deepEqual((await started({ browser: p.browser })).colour(), green(3), how);
  }
});

test('after a restart is undone, the newer save is kept again', async () => {
  const p = await started();
  await p.type('KeyX');
  await p.click('restart');
  await p.type('KeyZ');
  await p.run(2);
  await p.click('undo');
  await p.run(2);
  assert.deepEqual((await started({ browser: p.browser })).colour(), green(3));
});

test('a save is not lost when the game is changed before it is kept', async () => {
  const shade = async (p, rom = game()) => (await started({ browser: p.browser }, rom)).colour();
  const other = game({ title: 'OTHER' });

  const restarted = await started();
  await restarted.type('KeyX');
  await restarted.click('restart');
  await restarted.run(2);
  assert.deepEqual(await shade(restarted), green(3), 'a restart');

  const again = await started();
  await again.type('KeyX');
  await again.open(game());
  await again.run(0.1);
  assert.deepEqual(again.colour(), green(3), 'the same file once more');

  const undone = await started();
  await undone.open(other, 'Other.gb');
  await undone.type('KeyX');
  await undone.click('undo');
  await undone.run(2);
  assert.deepEqual(await shade(undone, other), green(3), 'back to the game before');
});

test('the clock of a cartridge goes on while the page is closed', async () => {
  const rom = game({ type: 0x10 });
  const p = await started({ time: 1_000_000_000_000 }, rom);
  await p.type('KeyX'); // so that something is kept
  await p.run(2);
  const later = await started({ browser: p.browser, time: 1_000_000_000_000 + 3 * 3600_000 }, rom);
  assert.equal((await later.machine()).clock.hours, 3);
});

test('a moment is saved in a slot and loaded again, by button and by key', async () => {
  const p = await started();
  await p.type('KeyX');
  assert.match(p.text('slot-info'), /Slot 1.*[Ee]mpty/);
  assert.equal(p.$('load').disabled, true);
  await p.click('save');
  assert.match(p.note(), /Saved in slot 1/);
  assert.match(p.text('slot-info'), /Slot 1.*28 Dec/);
  assert.deepEqual(p.colour(p.$('slot-1').querySelector('canvas')), green(3), 'the slot shows the picture');
  await p.type('KeyZ');
  assert.deepEqual(p.colour(), green(1));
  await p.click('load');
  assert.deepEqual(p.colour(), green(3), 'the picture is there at once');
  await p.run(0.1);
  assert.deepEqual(p.colour(), green(3));
  await p.click('slot-2');
  assert.equal(p.$('slot-2').getAttribute('aria-pressed'), 'true');
  assert.equal(p.$('slot-1').getAttribute('aria-pressed'), 'false');
  assert.equal(p.$('load').disabled, true);
  p.down('KeyL');
  assert.match(p.note(), /Slot 2 is empty/);
  await p.type('KeyZ');
  await p.type('KeyS');
  await p.type('KeyX');
  await p.type('KeyL');
  assert.deepEqual(p.colour(), green(1));
  assert.deepEqual(p.errors, []);
});

test('the number keys choose a slot', async () => {
  const p = await started();
  p.down('Digit3');
  assert.equal(p.$('slot-3').getAttribute('aria-pressed'), 'true');
  assert.match(p.text('slot-info'), /Slot 3/);
  p.down('Digit5');
  assert.equal(p.$('slot-3').getAttribute('aria-pressed'), 'true');
});

test('loading can be undone, and so can saving over an older moment', async () => {
  const p = await started();
  await p.type('KeyX');
  await p.click('save');
  assert.equal(p.shown('undo'), false, 'there was nothing in the slot');
  await p.type('KeyZ');
  await p.click('load');
  await p.click('undo');
  assert.equal(p.note(), '');
  await p.run(0.1);
  assert.deepEqual(p.colour(), green(1));
  await p.click('save'); // over the one with shade 3
  await p.click('undo');
  await p.click('load');
  assert.deepEqual(p.colour(), green(3));
  const later = await started({ browser: p.browser });
  await later.click('load');
  assert.deepEqual(later.colour(), green(3), 'the older one is kept again');
});

test('the slots are there on the next visit, each game has its own', async () => {
  const p = await started();
  await p.type('KeyX');
  await p.click('slot-4');
  await p.click('save');
  await p.settle();
  const later = await started({ browser: p.browser }, game({ title: 'OTHER' }));
  assert.match(later.text('slot-info'), /empty/i);
  later.down('Digit4');
  assert.match(later.text('slot-info'), /empty/i);
  await later.open(game());
  assert.match(later.text('slot-info'), /Slot 4.*28 Dec/);
  const picture = later.$('slot-4').querySelector('canvas');
  assert.deepEqual(later.colour(picture), green(3));
  await later.open(game({ title: 'OTHER' }));
  assert.notDeepEqual(later.colour(picture), green(3), 'an empty slot shows no picture');
  await later.open(game());
  await later.click('load');
  assert.deepEqual(later.colour(), green(3));
});

test('a moment can be kept as a file and loaded from it, but only into its own game', async () => {
  const p = await started();
  await p.type('KeyX');
  await p.click('state-out');
  assert.equal(p.downloads.at(-1).name, 'Shades.gbstate');
  const file = await p.handed();
  await p.type('KeyZ');
  await p.open(file, 'renamed.bin');
  assert.deepEqual(p.colour(), green(3));
  assert.match(p.note(), /loaded/);
  await p.click('undo');
  await p.run(0.05);
  assert.deepEqual(p.colour(), green(1));
  await p.open(game({ title: 'OTHER' }), 'Other.gb');
  await p.open(file, 'Shades.gbstate');
  assert.match(p.note(), /another game/);
  const empty = openPage();
  await empty.settle();
  await empty.open(file, 'Shades.gbstate');
  assert.match(empty.note(), /[Oo]pen the game first/);
  assert.equal(empty.shown('empty'), true);
});

test('the save of the game goes out as a .sav file and comes back', async () => {
  const p = await started();
  await p.type('KeyX');
  await p.click('save-out');
  assert.equal(p.downloads.at(-1).name, 'Shades.sav');
  const file = await p.handed();
  assert.equal(file.length, 8192);
  assert.equal(file[0], 3);
  const other = await started();
  const { cycles } = (await other.machine()).cpu;
  await other.open(file, 'SHADES.SAV');
  assert.ok((await other.machine()).cpu.cycles < cycles, 'the game starts again, as it looks at its save only then');
  await other.run(0.1);
  assert.deepEqual(other.colour(), green(3));
  await other.run(2);
  assert.deepEqual((await started({ browser: other.browser })).colour(), green(3), 'and is kept');
  await other.click('undo');
  await other.run(2);
  assert.deepEqual(other.colour(), green(0));
  assert.deepEqual((await started({ browser: other.browser })).colour(), green(0));
});

test('a .sav file that does not fit is refused and changes nothing', async () => {
  const p = await started();
  await p.type('KeyX');
  await p.open(new Uint8Array(256), 'x.sav');
  assert.match(p.note(), /too small to be a save/);
  await p.run(0.1);
  assert.deepEqual(p.colour(), green(3));
  const empty = openPage();
  await empty.settle();
  await empty.open(new Uint8Array(8192), 'x.sav');
  assert.match(empty.note(), /[Oo]pen the game first/);
});

test('a game without a battery has no save to hand out', async () => {
  const p = await started({}, makeRom({ bytes: { 0x0100: [0x18, 0xfe] } }));
  assert.equal(p.$('save-out').disabled, true);
  await p.open(game());
  assert.equal(p.$('save-out').disabled, false);
});

test('a browser that keeps nothing: the page says so and everything else works', async () => {
  const p = await started({ browser: null });
  assert.match(p.text('storage-note'), /does not keep/);
  await p.type('KeyX');
  await p.click('save');
  await p.type('KeyZ');
  await p.click('load');
  assert.deepEqual(p.colour(), green(3));
  await p.open(game({ title: 'OTHER' }), 'Other.gb');
  await p.open(game());
  await p.run(0.1);
  assert.deepEqual(p.colour(), green(3), 'until the page is closed');
  assert.deepEqual(p.errors, []);
  assert.equal((await started({ browser: new IDBFactory() })).shown('storage-note'), false);
});
