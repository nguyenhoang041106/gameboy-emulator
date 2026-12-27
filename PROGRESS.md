# Progress

| Batch | Contents | State |
| --- | --- | --- |
| 1 | Processor: registers, flags, every instruction, cycle counts | done |
| 2 | Memory map, cartridges and their memory chips (MBC) | done |
| 3 | Picture: tiles, sprites, screen | done |
| 4 | Buttons, timer, interrupts | not started |
| 5 | Save states, accuracy fixes | not started |
| 6 | Page, guide, final review | not started |

Agreed limits: original Game Boy only, no sound, no games included or downloaded.

## State after batch 3

- Version 0.3.0. 384 tests pass.
- Compared with the pictures of mGBA 0.10.2: 1600 made-up programs with random tiles, maps, sprites and registers, most of which change registers between lines. All 36.9 million dots were the same, apart from the cases listed below, which the programs leave out. The comparisons from batches 1 and 2 still give the same results.
- 591 deliberate mistakes were put into the new code: the tests notice 530. The other 61 were read one by one and change nothing that a game can notice, or only values that are set again before they are used.
- Speed: about 26 times that of a real Game Boy with 40 sprites and the window on the screen, in Node.js on the build computer.

Where this emulator differs from mGBA, on purpose, because the hardware descriptions (Pan Docs and GBEDG) say so:

- Of two overlapping sprites the one further left is in front, whatever their order in the memory. mGBA goes by the order in the memory.
- The front sprite is chosen first, and only then may it be hidden by the background. In mGBA another sprite can show instead.
- The window can appear at any line after the line `WY` has come, and starts with its first row. In mGBA it stays away if it was hidden on that line, and changing `WY` later moves it.

Only described, not compared: the length of the drawing, the requests for interrupts, changes in the middle of a line, and what the processor reads during a copy. The tests follow Pan Docs there.

Known to be simpler than the real machine, for batch 5 if it matters:

- After the screen is switched on, the first line runs like every other. On the real machine it is a little shorter and begins in another mode.
- The window with `WX` 0 while the background is scrolled by part of a tile: the descriptions name the fault but not its direction, so ours is a guess.
- The window with `WX` 166, and a window that is switched off and on again within one line, have faults on the real machine that are left out.
- Reading the memory of the sprites at the wrong moment damages it on the real machine. Here it does not.
- When exactly the start-up program hands over to the game was taken from mGBA.

## State after batch 2

- Version 0.2.0. 326 tests pass.
- Compared with the memory of mGBA 0.10.2: 90 made-up cartridges of every supported chip and size, 2.7 million reads between random writes. Every read was the same, apart from the places listed below. The comparison of the processor from batch 1 still gives the same result.
- 944 deliberate mistakes were put into the new code: the tests notice 820. The others were read one by one: so far they change nothing that a game can notice, or only values that the start-up program leaves to chance.
- Speed: 100 to 170 times that of a real Game Boy for processor and memory together, in Node.js on the build computer. The screen will take most of that.

Where this emulator differs from mGBA, on purpose, because the hardware descriptions (Pan Docs and GBEDG) say so:

- `fea0` to `feff` reads as 00, not ff.
- RAM on a cartridge without a chip needs no switching on.
- On an MBC1, 2 and 3 the RAM is on after any value that ends in `a`, and off after every other one. mGBA reacts only to 0 and `a`.
- Bank 80 on an MBC3 with 128 banks shows bank 1, not bank 0.
- The clock of an MBC3 reads as ff while the RAM is off, and keeps only the bits it has.

Where the descriptions disagree or are silent:

- The unused bits of the clock's registers read as 0 here; one source says 1.
- An MBC5 compares all eight bits when it switches the RAM on; one source says only the lower four.
- Copying the time needs a 0 and then a 1 with nothing in between.

## State after batch 1

- Version 0.1.0. 254 tests pass.
- Compared with the processor of mGBA 0.10.2: 2000 random states for each instruction and 20,000 random programs, 2.5 million instructions together. Registers, flags and cycle counts were the same every time.
- One known difference to mGBA, on purpose: `PUSH` writes to memory in its third and fourth cycle, in mGBA in its second and third. Two descriptions of the hardware (Gekkio's "Game Boy: Complete Technical Reference" and SonoSooS' notes on the processor) put the idle cycle first, as here.
- 674 deliberate mistakes were put into the code: the tests notice 670, and the other four change nothing that can happen.
- Speed: over 100 times that of a real Game Boy for the processor alone, in Node.js on the build computer.

## Not done or not known

- The picture is worked out but not shown anywhere yet, and nothing has run in a browser. The first page comes with a later batch.
- No real game and no published test program for the Game Boy has been run; those come as ROM files, and none were downloaded. Only made-up programs have run.
- The registers of the timer and the buttons are there, but what they control comes in batch 4. The picture asks for its interrupts, but the processor does not answer them yet.
- What a game saves on its cartridge is lost when the program ends. Keeping it comes with the save states in batch 5.
- The clock of an MBC3 runs with the emulated machine, so it stands still while the emulator is closed.
- `HALT` and `STOP` stop the processor, but nothing wakes it yet. Waking, the fault that makes the processor read a byte twice after `HALT`, and the jump to an interrupt belong to batch 4.
- `STOP` always skips the byte after it and takes 2 cycles. On the real machine that depends on the buttons and on waiting interrupts.
