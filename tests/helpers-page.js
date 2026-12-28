import { after } from 'node:test';
import { JSDOM, VirtualConsole } from 'jsdom';
import { createCanvas } from '@napi-rs/canvas';
import { IDBFactory } from 'fake-indexeddb';
import { buildPage } from '../tools/build.mjs';
import { makeRom } from './helpers-cartridge.js';

/**
 * A made-up game. The whole screen has one shade: 3 after A and 1 after B, which
 * is written to the cartridge, and 2 as long as RIGHT is held. START makes it hang.
 */
export const PROGRAM = [
  0x3e, 0x0a, 0xea, 0x00, 0x00,       // switch the RAM of the cartridge on
  0x3e, 0x20, 0xe0, 0x00, 0xf0, 0x00, // loop: look at the directions
  0x2f, 0xe6, 0x01,                   // RIGHT
  0x28, 0x06,
  0x3e, 0x02, 0xe0, 0x47, 0x18, 0xef, // held: shade 2, and loop
  0xfa, 0x00, 0xa0, 0xe0, 0x47,       // else the shade on the cartridge
  0x3e, 0x10, 0xe0, 0x00, 0xf0, 0x00, // look at the other buttons
  0x2f, 0xe6, 0x0f, 0x28, 0xdf,       // none: loop
  0x47, 0xcb, 0x58, 0x28, 0x01, 0xd3, // START: a byte that is no instruction
  0xcb, 0x40, 0x3e, 0x03, 0x20, 0x06, // A: shade 3
  0xcb, 0x48, 0x28, 0xcf, 0x3e, 0x01, // B: shade 1; SELECT: loop
  0xea, 0x00, 0xa0, 0x18, 0xc8,
];
export const game = ({ title = 'SHADES', type = 0x03, ramCode = 2, ...more } = {}) =>
  makeRom({ title, type, ramCode, ...more, bytes: { 0x0100: [0x00, 0xc3, 0x50, 0x01], 0x0150: PROGRAM, ...more.bytes } });

const html = buildPage();
const windows = [];
after(() => { for (const window of windows) window.close(); }); // or their timers keep the tests from ending
/** Counts turns of the work that waits, not milliseconds, so a busy computer changes nothing. */
async function turns() {
  for (let i = 0; i < 15; i++) {
    await new Promise((done) => setTimeout(done, 0));
    for (let k = 0; k < 10; k++) await new Promise((done) => setImmediate(done));
  }
}

/**
 * Opens the built page in jsdom, with a canvas that really draws, a store like
 * that of a browser and a clock that the test moves. jsdom runs the page but
 * does not lay it out. `browser` is what stays when a page is closed.
 */
export function openPage({ width = 700, height = 600, browser = new IDBFactory(), time = Date.UTC(2026, 11, 28, 3) } = {}) {
  const errors = [], downloads = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (e) => errors.push(e));
  virtualConsole.on('error', (e) => errors.push(e));
  const surfaces = new WeakMap();
  let frame = null, now = 0, late = 0;
  const { window } = new JSDOM(html, {
    runScripts: 'dangerously', url: 'file:///C:/Users/x/gameboy.html', virtualConsole,
    beforeParse(w) {
      w.HTMLCanvasElement.prototype.getContext = function () {
        if (!surfaces.has(this)) surfaces.set(this, createCanvas(this.width, this.height));
        return surfaces.get(this).getContext('2d');
      };
      w.HTMLElement.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, width, height });
      w.requestAnimationFrame = (f) => { frame = f; return 1; };
      w.performance.now = () => now + late;
      w.Date.now = () => time + now;
      w.structuredClone ??= structuredClone;
      Object.defineProperty(w, 'indexedDB', { get() {
        if (!browser) throw new w.DOMException('denied', 'SecurityError');
        return browser;
      } });
      const blobs = new Map();
      w.URL.createObjectURL = (blob) => { blobs.set(`blob:${blobs.size}`, blob); return `blob:${blobs.size - 1}`; };
      w.URL.revokeObjectURL = () => {};
      w.HTMLAnchorElement.prototype.click = function () { downloads.push({ name: this.download, blob: blobs.get(this.href) }); };
    },
  });
  windows.push(window);
  const $ = (id) => window.document.getElementById(id);
  const tick = (ms) => { now += ms; const f = frame; frame = null; f(now); };
  /** Lets everything that waits for the store or a file come to its end. */
  const settle = async () => { await turns(); tick(0); if (errors.length) throw errors[0]; };
  const run = async (seconds) => { for (let i = 0; i < Math.round(seconds * 60); i++) tick(1000 / 60); await settle(); };
  tick(0);
  const key = (type) => (code, more = {}) => {
    const event = new window.KeyboardEvent(type, { code, bubbles: true, cancelable: true, ...more });
    (window.document.activeElement ?? window.document.body).dispatchEvent(event);
    return event;
  };
  const down = key('keydown'), up = key('keyup');
  const page = {
    window, $, errors, downloads, browser, tick, settle, run, down, up,
    type: async (code) => { down(code); await run(0.05); up(code); await run(0.05); },
    click: async (id) => { $(id).click(); await settle(); },
    open: async (bytes, name = 'Shades.gb') => {
      Object.defineProperty($('file'), 'files', { configurable: true, value: [new window.File([bytes], name)] });
      $('file').dispatchEvent(new window.Event('change'));
      await settle();
    },
    drop: async (bytes, name) => {
      const event = new window.Event('drop', { bubbles: true, cancelable: true });
      event.dataTransfer = { files: bytes ? [new window.File([bytes], name)] : [] };
      window.document.body.dispatchEvent(event);
      await settle();
      return event;
    },
    /** The browser calls the page some milliseconds after the moment of the picture. */
    late: (ms) => { late = ms; },
    /** The text that can be seen there. */
    text: (id) => (page.shown(id) ? $(id).textContent.replace(/\s+/g, ' ').trim() : ''),
    shown: (id) => { for (let e = $(id); e; e = e.parentElement) if (e.hidden) return false; return true; },
    note: () => page.text('note-text'),
    /** The colour of the dot in the middle of the picture, or of another canvas. */
    colour: (canvas = $('screen')) => [...surfaces.get(canvas).getContext('2d').getImageData(80, 72, 1, 1).data].slice(0, 3),
    picture: (canvas = $('screen')) => surfaces.get(canvas),
    /** The bytes of the last file that was handed over. */
    handed: () => new Promise((done) => {
      const reader = new window.FileReader();
      reader.onload = () => done(new Uint8Array(reader.result));
      reader.readAsArrayBuffer(downloads.at(-1).blob);
    }),
    /** The values of the machine now, out of a state that is saved to a file. */
    machine: async () => {
      $('state-out').click();
      const bytes = await page.handed(), size = new DataView(bytes.buffer).getUint32(8, true);
      return JSON.parse(new TextDecoder().decode(bytes.subarray(12, 12 + size))).parts;
    },
    /** What the browser tells a page that is closed. */
    leave: () => window.dispatchEvent(new window.Event('pagehide')),
  };
  return page;
}
