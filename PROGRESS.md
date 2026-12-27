# Progress

| Batch | Contents | State |
| --- | --- | --- |
| 1 | Processor: registers, flags, every instruction, cycle counts | done |
| 2 | Memory map, cartridges and their memory chips (MBC) | not started |
| 3 | Picture: tiles, sprites, screen | not started |
| 4 | Buttons, timer, interrupts | not started |
| 5 | Save states, accuracy fixes | not started |
| 6 | Page, guide, final review | not started |

Agreed limits: original Game Boy only, no sound, no games included or downloaded.

## State after batch 1

- Version 0.1.0. 254 tests pass.
- Compared with the processor of mGBA 0.10.2: 2000 random states for each instruction and 20,000 random programs, 2.5 million instructions together. Registers, flags and cycle counts were the same every time.
- One known difference to mGBA, on purpose: `PUSH` writes to memory in its third and fourth cycle, in mGBA in its second and third. Two descriptions of the hardware (Gekkio's "Game Boy: Complete Technical Reference" and SonoSooS' notes on the processor) put the idle cycle first, as here.
- 674 deliberate mistakes were put into the code: the tests notice 670, and the other four change nothing that can happen.
- Speed: over 100 times that of a real Game Boy for the processor alone, in Node.js on the build computer.

## Not done or not known

- Nothing to see yet, and nothing has run in a browser. The first page comes with a later batch.
- No published test program for the Game Boy has been run; those come as ROM files, and none were downloaded.
- `HALT` and `STOP` stop the processor, but nothing wakes it yet. Waking, the fault that makes the processor read a byte twice after `HALT`, and the jump to an interrupt belong to batch 4.
- `STOP` always skips the byte after it and takes 2 cycles. On the real machine that depends on the buttons and on waiting interrupts.
