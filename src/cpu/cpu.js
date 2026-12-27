import { Registers } from './registers.js';
import { INSTRUCTIONS } from './instructions.js';

/**
 * The processor of the Game Boy, a Sharp SM83.
 *
 * It sees the rest of the machine only through `bus`, and calls it exactly
 * once in every machine cycle: `read(address)`, `write(address, value)`, or
 * `idle()` when the processor works on its own. So the bus is also the clock.
 */
export class Cpu {
  r = new Registers();
  cycles = 0; // machine cycles since the start
  ime = false; // whether interrupts are allowed ("interrupt master enable")
  imeSoon = false; // EI has run, and allows them only after the next instruction
  halted = false; // waiting after HALT
  stopped = false; // waiting after STOP
  locked = false; // hung up on a byte that is no instruction

  constructor(bus) { this.bus = bus; }

  /** Runs one instruction and hands back the machine cycles it took. */
  step() {
    const before = this.cycles;
    if (this.halted || this.stopped || this.locked) this.idle();
    else {
      if (this.imeSoon) { this.imeSoon = false; this.ime = true; }
      INSTRUCTIONS[this.next()](this);
    }
    return this.cycles - before;
  }

  read(address) { this.cycles++; return this.bus.read(address); }
  write(address, value) { this.cycles++; this.bus.write(address, value); }
  idle() { this.cycles++; this.bus.idle(); }

  /** The next byte of the program. */
  next() {
    const value = this.read(this.r.pc);
    this.r.pc = (this.r.pc + 1) & 0xffff;
    return value;
  }

  /** The next two bytes of the program, low byte first. */
  nextWord() {
    const low = this.next();
    return low | (this.next() << 8);
  }

  push(value) {
    this.r.sp = (this.r.sp - 1) & 0xffff;
    this.write(this.r.sp, value >> 8);
    this.r.sp = (this.r.sp - 1) & 0xffff;
    this.write(this.r.sp, value & 0xff);
  }

  pop() {
    const low = this.read(this.r.sp);
    this.r.sp = (this.r.sp + 1) & 0xffff;
    const high = this.read(this.r.sp);
    this.r.sp = (this.r.sp + 1) & 0xffff;
    return low | (high << 8);
  }
}
