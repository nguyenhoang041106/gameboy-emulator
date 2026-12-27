import { IoRegisters } from './io.js';

/**
 * Everything the processor can reach, at its place in the 64 KB of addresses.
 *
 * The processor calls exactly one of `read`, `write` and `idle` in every machine
 * cycle, and each of them first lets that cycle pass for the rest of the machine.
 */
export class Bus {
  vram = new Uint8Array(0x2000); // what the picture is made of
  wram = new Uint8Array(0x2000); // memory for the game
  oam = new Uint8Array(0xa0); // where the sprites are
  hram = new Uint8Array(0x7f); // a little more memory for the game
  io = new IoRegisters();
  interruptsOn = 0; // ffff: which interrupts the game wants

  constructor(cartridge) { this.cartridge = cartridge; }

  read(address) { this.idle(); return this.peek(address); }
  write(address, value) { this.idle(); this.poke(address, value); }

  /** One machine cycle passes. */
  idle() { this.cartridge.clock?.tick(); }

  /** Reads without any time passing. */
  peek(address) {
    if (address < 0x8000) return this.cartridge.read(address);
    if (address < 0xa000) return this.vram[address & 0x1fff];
    if (address < 0xc000) return this.cartridge.read(address);
    if (address < 0xfe00) return this.wram[address & 0x1fff]; // from e000 on it shows again
    if (address < 0xfea0) return this.oam[address & 0xff];
    if (address < 0xff00) return 0x00; // nothing is here
    if (address < 0xff80) return this.io.read(address & 0x7f);
    return address < 0xffff ? this.hram[address & 0x7f] : this.interruptsOn;
  }

  /** Writes without any time passing. */
  poke(address, value) {
    if (address < 0x8000) this.cartridge.write(address, value);
    else if (address < 0xa000) this.vram[address & 0x1fff] = value;
    else if (address < 0xc000) this.cartridge.write(address, value);
    else if (address < 0xfe00) this.wram[address & 0x1fff] = value;
    else if (address < 0xfea0) this.oam[address & 0xff] = value;
    else if (address < 0xff00) return;
    else if (address < 0xff80) this.io.write(address & 0x7f, value);
    else if (address < 0xffff) this.hram[address & 0x7f] = value;
    else this.interruptsOn = value;
  }
}
