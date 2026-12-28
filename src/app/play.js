// A game in the machine, together with what belongs to it on the page.
import { GameBoy } from '../gameboy.js';
import { loadCartridge } from '../cartridge/load.js';
import { loadBattery, saveBattery } from '../cartridge/battery.js';
import { createControls } from './controls.js';
import { createKeeper } from './keeper.js';
import { createRunner } from './runner.js';

const seconds = () => Date.now() / 1000;

/**
 * Switches the console on with a game. `save` is what its cartridge keeps.
 * `keep` is called with the bytes whenever there is something new to keep.
 */
export function play({ file, name, save = null, keep }) {
  const cartridge = loadCartridge(file);
  if (save) loadBattery(cartridge, save, seconds());
  const gameboy = new GameBoy(cartridge);
  const saved = () => saveBattery(cartridge, seconds());
  return {
    file, name, keep, gameboy, saved,
    key: cartridge.id.toString(16).padStart(8, '0'),
    warnings: cartridge.warnings,
    run: createRunner(gameboy),
    controls: createControls(gameboy),
    keeper: createKeeper(cartridge, () => { const bytes = saved(); if (bytes) keep(bytes); }),
    /** The same game from its start, with what its cartridge keeps now or with another save. */
    again: (other) => play({ file, name, keep, save: other ?? saved() }),
  };
}
