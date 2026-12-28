import { loadState, saveState, StateError } from '../state.js';
import { BatteryError } from '../cartridge/battery.js';
import { CartridgeError } from '../cartridge/load.js';
import { download, fileName, readBytes } from './files.js';
import { createGuide } from './guide.js';
import { createNote } from './note.js';
import { $, choose, tell } from './page.js';
import { play } from './play.js';
import { FASTEST } from './runner.js';
import { COLOURS, fitScreen } from './screen.js';
import { drawScreen, showSlots, SLOTS } from './slots.js';
import { createStore } from './store.js';

const SPEEDS = { 'speed-half': 0.5, 'speed-1': 1, 'speed-2': 2, 'speed-4': 4 };
const HUNG = 'The game has stopped: it ran into something that is no instruction. Press Restart or load a saved moment. If it happens again, the file may be damaged.';

const store = createStore(() => window.indexedDB);
const note = createNote(), guide = createGuide();
let game = null; // what play() gives
let paused = false, speed = 1, fast = false;
let colours = 'green';
let slot = 1, moments = {}; // the saved moments of this game, by slot

// --- What the browser keeps ----------------------------------------------------

async function kept(action) {
  const result = await action;
  $('storage-note').hidden = store.lasting;
  return result;
}
const saveKey = (key) => `save/${key}`;
const slotKey = (key, number) => `state/${key}/${number}`;

// --- Games ---------------------------------------------------------------------

/** Puts a game on the screen, which is a new one or one that ran before. */
function use(next) {
  game?.controls.releaseAll();
  if (game?.key !== next.key) {
    moments = {};
    readSlots(next.key);
  }
  game = next;
  tell('game', game.name);
  tell('warnings', game.warnings.join(' '));
  document.title = `${game.name}, Game Boy emulator`;
  $('empty').hidden = true;
  $('screen').hidden = $('controls').hidden = false;
  $('save-out').disabled = !game.saved();
  pause(false);
  note.clear();
  show();
  $('screen').focus();
}
/** Goes back to a game that ran before, with its own save. */
function back(before) {
  game.keeper.now();
  before.gameboy.cartridge.unsaved = true;
  use(before);
}
/** Replaces the game that runs, if there is one, and offers the way back. */
function replace(next, text) {
  const before = game;
  before?.keeper.now();
  use(next);
  if (before) note.say(text, () => back(before));
}

async function openGame(file, name) {
  const fresh = play({ file, name }); // refuses a file that cannot be played
  const key = fresh.key;
  game?.keeper.now();
  const save = await kept(store.get(saveKey(key)));
  const keep = (bytes) => kept(store.put(saveKey(key), { bytes, when: Date.now() }));
  replace(play({ file, name, save: save?.bytes, keep }), game && `${game.name} was closed.`);
}
function openSave(bytes) {
  const next = game.again(bytes);
  replace(next, 'The save was put on the cartridge, and the game started again.');
  next.gameboy.cartridge.unsaved = true;
}
function openMoment(bytes, from) {
  const { gameboy } = game, before = saveState(gameboy);
  loadState(gameboy, bytes);
  show();
  note.say(`${from} was loaded.`, () => { loadState(gameboy, before); show(); });
}

const isMoment = (bytes) => String.fromCharCode(...bytes.subarray(0, 4)) === 'GBST';
const isSave = (name) => /\.(sav|srm)$/i.test(name);

async function openFile(file) {
  guide.close();
  try {
    const bytes = await readBytes(file);
    if (!game && (isMoment(bytes) || isSave(file.name))) note.say('This is a saved game. Open the game first, then this file.');
    else if (isMoment(bytes)) openMoment(bytes, 'The moment in the file');
    else if (isSave(file.name)) openSave(bytes);
    else await openGame(bytes, file.name.replace(/\.[^.]*$/, '') || file.name);
  } catch (e) {
    const known = [CartridgeError, StateError, BatteryError].some((kind) => e instanceof kind);
    note.say(known ? e.message : 'This file could not be opened.');
  }
}
for (const id of ['open', 'open-first']) $(id).addEventListener('click', () => $('file').click());
$('file').addEventListener('change', () => {
  const [file] = $('file').files;
  if (file) openFile(file);
  $('file').value = ''; // the same file may be opened again
});
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => {
  e.preventDefault();
  const [file] = e.dataTransfer.files;
  if (file) openFile(file);
});

function leave() { game?.keeper.now(); }
window.addEventListener('pagehide', leave);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') leave(); });

// --- Pause, restart, speed -------------------------------------------------------

function pause(on) {
  paused = on;
  $('pause').textContent = paused ? 'Continue' : 'Pause';
}
$('pause').addEventListener('click', () => pause(!paused));
$('restart').addEventListener('click', () => replace(game.again(), 'The game was started again.'));
for (const [id, value] of Object.entries(SPEEDS)) {
  $(id).addEventListener('click', () => { speed = value; choose(Object.keys(SPEEDS), id); });
}

// --- Saved moments ---------------------------------------------------------------

async function readSlots(key) {
  const mine = moments;
  for (const number of SLOTS) {
    const moment = await kept(store.get(slotKey(key, number)));
    if (!(number in mine)) mine[number] = moment; // something may have been saved there meanwhile
  }
  if (mine === moments) refreshSlots();
}
const refreshSlots = () => showSlots(moments, slot, COLOURS[colours]);

function pickSlot(number) {
  slot = number;
  refreshSlots();
}
for (const number of SLOTS) $(`slot-${number}`).addEventListener('click', () => pickSlot(number));

function putMoment(key, number, moment) {
  if (key === game.key) moments[number] = moment;
  kept(moment ? store.put(slotKey(key, number), moment) : store.remove(slotKey(key, number)));
  refreshSlots();
}
function saveMoment() {
  const { gameboy, key } = game, number = slot, old = moments[number];
  putMoment(key, number, { bytes: saveState(gameboy), screen: gameboy.bus.ppu.screen.slice(), when: Date.now() });
  note.say(`Saved in slot ${number}.`, old && (() => putMoment(key, number, old)));
}
function loadMoment() {
  const moment = moments[slot];
  if (!moment) return note.say(`Slot ${slot} is empty.`);
  try { openMoment(moment.bytes, `Slot ${slot}`); } catch (e) { note.say(e.message); }
}
$('save').addEventListener('click', saveMoment);
$('load').addEventListener('click', loadMoment);
$('state-out').addEventListener('click', () => download(fileName(game.name, '.gbstate'), saveState(game.gameboy)));
$('save-out').addEventListener('click', () => download(fileName(game.name, '.sav'), game.saved()));

// --- Keys --------------------------------------------------------------------------

const KEYS = { KeyP: () => pause(!paused), KeyS: saveMoment, KeyL: loadMoment };
for (const number of SLOTS) KEYS[`Digit${number}`] = () => pickSlot(number);

window.addEventListener('keydown', (e) => {
  if (!game || guide.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if ((e.code === 'Enter' || e.code === 'Space') && e.target.closest?.('button')) return; // it presses the button
  if (game.controls.down(e.code)) { /* a button of the console */ }
  else if (e.code === 'Space') fast = true;
  else if (KEYS[e.code]) { if (!e.repeat) KEYS[e.code](); }
  else return;
  e.preventDefault();
});
window.addEventListener('keyup', (e) => {
  game?.controls.up(e.code);
  if (e.code === 'Space') fast = false;
});
window.addEventListener('blur', () => {
  game?.controls.releaseAll();
  fast = false;
});
// After a click with the mouse the keys go to the game again. `detail` is 0 for a click from the keyboard.
document.addEventListener('click', (e) => { if (game && !guide.open && e.detail > 0 && e.target.closest('button')) $('screen').focus(); });

// --- The picture ---------------------------------------------------------------------

function useColours(name) {
  colours = name;
  choose(['colours-green', 'colours-grey'], `colours-${name}`);
  if (game) { show(); refreshSlots(); }
}
for (const name of Object.keys(COLOURS)) {
  $(`colours-${name}`).addEventListener('click', () => { useColours(name); kept(store.put('colours', name)); });
}
kept(store.get('colours')).then((name) => { if (name in COLOURS) useColours(name); });

function show() {
  drawScreen($('screen'), game.gameboy.bus.ppu.screen, COLOURS[colours]);
}
function resize() {
  const room = $('stage').getBoundingClientRect(), { width, height } = fitScreen(room.width, room.height, window.devicePixelRatio || 1);
  $('screen').style.width = `${width}px`;
  $('screen').style.height = `${height}px`;
}

let last = null;
/** `now` is the moment of the picture. That comes more evenly than the calls, so the game runs evenly, too. */
function frame(now) {
  const passed = (now - (last ?? now)) / 1000;
  last = now;
  note.look(now);
  if (game) {
    resize();
    if (!paused && !guide.open) {
      game.run(passed, fast ? FASTEST : speed);
      show();
    }
    game.keeper.look(now);
    tell('overlay', game.gameboy.cpu.locked ? HUNG : paused ? 'Paused. Press P to go on.' : '');
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
