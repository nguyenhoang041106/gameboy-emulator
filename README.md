# Game Boy emulator

An emulator of the original Game Boy (DMG, 1989) that will run in one offline browser page. It is being built in six batches. **So far there is only the processor; there is no page to open yet.**

Planned: you open a `.gb` file of your own, play with the keyboard, save and load at any moment, and change the speed. No Game Boy Color and no sound. No games are included, and the page will never download any.

## What works now

The processor, a Sharp SM83, complete and checked:

- all 245 instructions, the 256 more that follow the byte `CB`, and the eleven bytes that are no instruction and hang the machine
- the four flags, also in the odd cases (`DAA`, `ADD SP,e`, the short rotations of A)
- the time of every instruction, and in which machine cycle it reads or writes memory
- `EI` with its delay of one instruction

Waking up from `HALT` and `STOP`, and jumping to an interrupt, come in batch 4.

## Tests

Needs Node.js 22, nothing else:

```
npm test
```

The arithmetic is tested with every possible input against a second way of working it out. Small programs written for the tests multiply, copy memory, call themselves and add long decimal numbers.

`tools/compare` runs a million random cases on this processor and on the one of [mGBA](https://mgba.io), a well-known emulator, and lists every difference. It needs Linux; the steps are at the top of `compare.mjs`. PROGRESS.md has the result. No code of mGBA is part of this project.

## How it is put together

| File | What is in it |
| --- | --- |
| `src/cpu/registers.js` | The registers, their pairs and the flags |
| `src/cpu/alu.js` | Arithmetic, logic, shifts, and the flags they set |
| `src/cpu/instructions.js` | What each instruction does, in two tables of 256 |
| `src/cpu/cpu.js` | Fetches and runs instructions, one `step()` at a time |

The processor knows nothing about the rest of the machine. It gets a `bus` with three functions and calls exactly one of them in every machine cycle:

| Call | Meaning |
| --- | --- |
| `read(address)` | hands back a byte |
| `write(address, value)` | stores a byte |
| `idle()` | the processor works on its own |

So the bus is also the clock: the screen and the timer, once they exist, move on by one machine cycle in each call.

## Licence

MIT, see LICENSE.
