import test from 'node:test';
import assert from 'node:assert/strict';
import { game, openPage } from './helpers-page.js';
import { COLOURS } from '../src/app/screen.js';

const started = async (options, rom = game()) => { const p = openPage(options); await p.settle(); await p.open(rom); await p.run(0.1); return p; };
const green = (shade) => COLOURS.green[shade];

test('the page opens without a game and says what to do', async () => {
  const p = openPage();
  await p.settle();
  assert.deepEqual(p.errors, []);
  assert.equal(p.shown('empty'), true);
  assert.match(p.text('empty'), /Open a game.*\.gb/);
  for (const id of ['screen', 'controls', 'note', 'overlay', 'guide']) assert.equal(p.shown(id), false, id);
  p.down('KeyS'); p.down('KeyL'); p.down('KeyP'); p.down('Space'); // nothing to do them with
  await p.run(0.1);
  assert.deepEqual(p.errors, []);
});

test('a game is opened, shows its picture and can be played', async () => {
  const p = await started();
  assert.deepEqual(p.errors, []);
  assert.equal(p.shown('empty'), false);
  assert.equal(p.shown('screen'), true);
  assert.equal(p.text('game'), 'Shades');
  assert.match(p.window.document.title, /^Shades/);
  assert.equal(p.window.document.activeElement, p.$('screen'), 'the keys go to the game');
  assert.deepEqual(p.colour(), green(0));
  p.down('ArrowRight');
  await p.run(0.05);
  assert.deepEqual(p.colour(), green(2));
  p.up('ArrowRight');
  await p.run(0.05);
  assert.deepEqual(p.colour(), green(0));
  await p.type('KeyX');
  assert.deepEqual(p.colour(), green(3));
  await p.type('KeyZ');
  assert.deepEqual(p.colour(), green(1));
});

test('a game is opened by dropping its file on the page', async () => {
  const p = openPage();
  await p.settle();
  const event = await p.drop(game(), 'dropped.gb');
  assert.equal(event.defaultPrevented, true, 'the browser does not open the file itself');
  assert.equal(p.text('game'), 'dropped');
  await p.drop(null); // some text, not a file
  assert.deepEqual(p.errors, []);
  const over = new p.window.Event('dragover', { bubbles: true, cancelable: true });
  p.window.document.body.dispatchEvent(over);
  assert.equal(over.defaultPrevented, true);
});

test('a file that is no game is refused with the reason, and the game that runs stays', async () => {
  const p = openPage();
  await p.settle();
  await p.open(new Uint8Array(10), 'x.txt');
  assert.match(p.note(), /too small to be a Game Boy game/);
  assert.equal(p.shown('empty'), true);
  await p.open(game());
  assert.equal(p.note(), '', 'the old message goes');
  await p.open(new Uint8Array(10), 'x.txt');
  assert.match(p.note(), /too small/);
  assert.equal(p.text('game'), 'Shades');
});

test('doubts about a file stay in sight under the name of the game', async () => {
  const p = await started({}, game({ bytes: { 0x014d: 0x00 } }));
  assert.match(p.text('warnings'), /checksum in the header is wrong/);
  await p.open(game(), 'good.gb');
  assert.equal(p.shown('warnings'), false);
});

test('the browser does not act on the keys of the game, but keeps its own', async () => {
  const p = await started();
  for (const code of ['ArrowDown', 'Backspace', 'Enter', 'Space', 'KeyX']) {
    assert.equal(p.down(code).defaultPrevented, true, code);
    p.up(code);
  }
  for (const more of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }]) {
    for (const code of ['KeyS', 'KeyP', 'KeyX', 'ArrowLeft']) assert.equal(p.down(code, more).defaultPrevented, false);
  }
  assert.equal(p.down('F5').defaultPrevented, false);
  await p.run(0.1);
  assert.deepEqual(p.colour(), green(0));
  assert.equal(p.shown('overlay'), false);
});

test('on a button that was reached with the keyboard, Enter and Space press that button', async () => {
  const p = await started();
  p.$('pause').focus();
  for (const code of ['Enter', 'Space']) assert.equal(p.down(code).defaultPrevented, false, code);
  await p.run(0.1);
  assert.equal((await p.machine()).cpu.locked, false, 'the game got no START');
  p.down('KeyX'); // the other keys still play
  await p.run(0.05);
  assert.deepEqual(p.colour(), green(3));
});

test('after a click on a button the keys go to the game again', async () => {
  const p = await started();
  p.$('speed-2').focus();
  p.$('speed-2').dispatchEvent(new p.window.MouseEvent('click', { bubbles: true, detail: 1 }));
  assert.equal(p.window.document.activeElement, p.$('screen'));
  p.$('speed-1').focus();
  p.$('speed-1').dispatchEvent(new p.window.MouseEvent('click', { bubbles: true, detail: 0 })); // from the keyboard
  assert.equal(p.window.document.activeElement, p.$('speed-1'));
});

test('keys that are held when the window is left are let go', async () => {
  const p = await started();
  p.down('ArrowRight');
  p.down('Space');
  await p.run(0.05);
  p.window.dispatchEvent(new p.window.Event('blur'));
  await p.run(0.05);
  assert.deepEqual(p.colour(), green(0));
  const before = (await p.machine()).cpu.cycles;
  await p.run(0.5);
  const passed = (await p.machine()).cpu.cycles - before;
  assert.ok(Math.abs(passed - 0.5 * 1024 * 1024) < 1000, 'normal speed');
});

test('pause and going on, by button and by key', async () => {
  const p = await started();
  await p.click('pause');
  assert.equal(p.text('pause'), 'Continue');
  assert.match(p.text('overlay'), /Paused/);
  const before = (await p.machine()).cpu.cycles;
  await p.run(0.5);
  assert.equal((await p.machine()).cpu.cycles, before);
  p.down('KeyP');
  p.down('KeyP', { repeat: true });
  await p.run(0.1);
  assert.equal(p.text('pause'), 'Pause');
  assert.equal(p.shown('overlay'), false);
  assert.ok((await p.machine()).cpu.cycles > before);
});

test('the speeds, and Space for the fastest as long as it is held', async () => {
  const p = await started();
  const passed = async (seconds) => { const { cycles } = (await p.machine()).cpu; await p.run(seconds); return ((await p.machine()).cpu.cycles - cycles) / 1024 / 1024 / seconds; };
  const near = (value, wanted) => assert.ok(Math.abs(value - wanted) < 0.01, `${value} instead of ${wanted}`);
  near(await passed(0.5), 1);
  assert.equal(p.$('speed-1').getAttribute('aria-pressed'), 'true');
  for (const [id, speed] of [['speed-half', 0.5], ['speed-2', 2], ['speed-4', 4]]) {
    await p.click(id);
    assert.equal(p.$(id).getAttribute('aria-pressed'), 'true');
    assert.equal(p.window.document.querySelectorAll('#speeds [aria-pressed="true"]').length, 1);
    near(await passed(0.2), speed);
  }
  await p.click('speed-1');
  near(await passed(0.2), 1);
  p.down('Space');
  assert.ok(await passed(0.05) > 10);
  p.up('KeyX');
  assert.ok(await passed(0.05) > 10, 'another key changes nothing');
  p.up('Space');
  near(await passed(0.2), 1);
});

test('a game that hangs says so, and can be started again', async () => {
  const p = await started();
  p.down('Enter');
  await p.run(0.1);
  p.up('Enter');
  assert.match(p.text('overlay'), /stopped.*[Rr]estart/);
  await p.click('restart');
  await p.run(0.1);
  assert.equal(p.shown('overlay'), false);
  assert.equal((await p.machine()).cpu.locked, false);
});

test('restart begins from the start with what the cartridge keeps, and can be undone', async () => {
  const p = await started();
  await p.type('KeyX');
  await p.run(1);
  const before = (await p.machine()).cpu.cycles;
  await p.click('restart');
  await p.run(0.1);
  assert.ok((await p.machine()).cpu.cycles < before / 2);
  assert.deepEqual(p.colour(), green(3), 'the save on the cartridge is still there');
  assert.match(p.note(), /started again/);
  await p.click('undo');
  assert.ok((await p.machine()).cpu.cycles >= before);
  assert.equal(p.note(), '');
});

test('another game can be undone, too', async () => {
  const p = await started();
  await p.type('KeyX');
  await p.open(game({ title: 'OTHER' }), 'Other.gb');
  await p.run(0.1);
  assert.equal(p.text('game'), 'Other');
  assert.deepEqual(p.colour(), green(0));
  assert.match(p.note(), /Shades/);
  await p.click('undo');
  await p.run(0.1);
  assert.equal(p.text('game'), 'Shades');
  assert.deepEqual(p.colour(), green(3));
});

test('a message goes after a while', async () => {
  const p = await started();
  await p.click('restart');
  await p.run(10);
  assert.notEqual(p.note(), '');
  await p.run(15);
  for (const id of ['note', 'undo']) assert.equal(p.shown(id), false, id);
});

test('Undo is there only for the message that it belongs to', async () => {
  const p = await started();
  await p.click('restart');
  assert.equal(p.shown('undo'), true);
  await p.type('KeyL');
  assert.match(p.note(), /empty/);
  assert.equal(p.shown('undo'), false);
});

test('a game that comes in goes on at once, and no button stays pressed in the one that left', async () => {
  const p = await started();
  p.down('ArrowRight');
  await p.run(0.05);
  await p.click('pause');
  await p.open(game({ title: 'OTHER' }), 'Other.gb');
  assert.equal(p.text('pause'), 'Pause');
  await p.run(0.05);
  assert.deepEqual(p.colour(), green(0));
  p.up('ArrowRight');
  await p.click('undo');
  await p.run(0.05);
  assert.deepEqual(p.colour(), green(0));
});

test('a file that cannot be read, such as a folder, is refused', async () => {
  const p = await started();
  p.window.FileReader.prototype.readAsArrayBuffer = function () { setTimeout(() => this.onerror(), 0); };
  await p.open(game({ title: 'OTHER' }), 'Other.gb');
  assert.match(p.note(), /could not be opened/);
  assert.equal(p.text('game'), 'Shades');
});

test('the colours are chosen and remembered', async () => {
  const p = await started();
  await p.click('colours-grey');
  assert.deepEqual(p.colour(), [255, 255, 255]);
  assert.equal(p.$('colours-grey').getAttribute('aria-pressed'), 'true');
  assert.equal(p.$('colours-green').getAttribute('aria-pressed'), 'false');
  const later = await started({ browser: p.browser });
  assert.deepEqual(later.colour(), [255, 255, 255]);
  assert.equal(later.$('colours-grey').getAttribute('aria-pressed'), 'true');
  await later.click('pause');
  await later.click('colours-green');
  assert.deepEqual(later.colour(), green(0), 'also while the game is paused');
});

test('the picture is as large as whole dots allow, and follows the window', async () => {
  const p = await started({ width: 700, height: 600 });
  assert.equal(p.$('screen').style.width, '640px');
  assert.equal(p.$('screen').style.height, '576px');
  p.window.HTMLElement.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, width: 330, height: 600 });
  await p.run(0.05);
  assert.equal(p.$('screen').style.width, '320px');
});

test('pictures follow each other evenly, even if the browser calls the page now earlier, now later', async () => {
  const p = await started();
  let before = (await p.machine()).cpu.cycles;
  for (const late of [3, 0, 5, 1, 4]) {
    p.late(late);
    p.tick(1000 / 60);
    const { cycles } = (await p.machine()).cpu;
    assert.ok(Math.abs(cycles - before - 1024 * 1024 / 60) < 10, `${cycles - before}`);
    before = cycles;
  }
});

test('a guide that was opened with the mouse gives the keys back to the game', async () => {
  const p = await started();
  p.$('show-guide').dispatchEvent(new p.window.MouseEvent('click', { bubbles: true, detail: 1 }));
  assert.equal(p.shown('guide'), true);
  p.down('Escape');
  assert.equal(p.window.document.activeElement, p.$('screen'));
});
