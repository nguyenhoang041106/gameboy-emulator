# Progress

| Batch | Contents | State |
| --- | --- | --- |
| 1 | Processor: registers, flags, every instruction, cycle counts | done |
| 2 | Memory map, cartridges and their memory chips (MBC) | done |
| 3 | Picture: tiles, sprites, screen | done |
| 4 | Buttons, timer, interrupts | done |
| 5 | Save states, accuracy fixes | done |
| 6 | Page, guide, final review | done |

Agreed limits: original Game Boy only, no sound, no games included or downloaded.

## State after batch 6

- Version 1.0.0. 596 tests pass.
- The whole page is one file, `gameboy.html`, about 100 KB, made by `npm run build`. It loads nothing from anywhere, and its own rules forbid the browser to do so.
- The page was tested in jsdom, a browser made for tests, with a made-up game, a made-up picture area and a made-up store for saves. The clicks, keys, files, slots, undo, the guide and coming back after closing the page all ran there.
- 320 deliberate mistakes were put into the code of the page. The first run of the tests missed 63 of them. Each of those was read, and tests were added for the ones that a player could notice. The rest change nothing that matters, such as a message that stays a thousandth of a second longer.
- All six comparisons with mGBA were run again on the finished code, some with fewer programs than before (5,000 for the interrupts, 400 for the pictures, 400 for the save files). They show no new difference.

Good to know:

- The keys go by their place on the keyboard, so on a German or French one Z and X are the two keys at the bottom left as well.
- After a pause of more than a tenth of a second, for example in a hidden tab, the game goes on from where it was and does not catch up.
- A save of the game itself is kept one second after the game has stopped writing it, and when the page is closed or hidden.

## State after batch 5

- Version 0.5.0. 522 tests pass.
- Save states: 9,683 programs of random bytes on six kinds of cartridge were saved at a random moment, loaded into a machine that had done something else, and run on. Every one ended in exactly the same state as without saving.
- Save files: 500 made-up games exchanged with mGBA 0.10.2. The RAM and the clock that a game finds were the same in both directions, apart from the cases below, which the games leave out.
- Sound channels: 2,000 made-up programs compared with mGBA, 590,000 readings, the same apart from the cases below.
- The comparisons from batches 1 to 4 were run again after the accuracy fixes and give the same results as before.
- 679 deliberate mistakes were put into the new and changed code: the tests notice 631. The other 48 were read one by one and change nothing that a game can notice.
- Speed: 20 to 27 times that of a real Game Boy, in Node.js on the build computer.

Made more accurate:

- After the screen is switched on, its first line is one machine cycle shorter, begins in mode 0 and has no sprites.
- A game that asks for the interrupt at the start of a line's sprites gets one at line 144 as well.
- The register `ff26` says which sound channels are still playing. Before, a game that waits for the end of a tone would have waited for ever.
- The window with `WX` 0 while the background is scrolled by part of a tile was right already: Pan Docs gives the direction.

Good to know:

- Loading a state also brings back the RAM and the clock of the cartridge as they were then, so what the game saved after that moment is gone.
- A save state belongs to this emulator only. Save files (`.sav`) can be exchanged with others.

Where a save file is treated differently from mGBA, on purpose, because the description of the format (bgb.bircd.org/rtcsave.html) or the hardware says so:

- The clock goes on from the time that was running, not from the one that the game last looked at.
- A clock that the game has stopped stands still.
- The mark for more than 511 days is set when they pass while nobody plays.
- The half bytes of an MBC2 take a byte each. mGBA puts two into one (its maintainer says that most emulators do not, github.com/mgba-emu/mgba/issues/2943), so save files of such games cannot be exchanged with mGBA without its converter.

Where the sound channels differ from mGBA: after the pitch slide has ended channel 1, mGBA switches it on again by itself. Here only the game does.

Left out, because the descriptions leave the details open or hardly any game depends on it: the cases under "Not settled" in batch 4, the window with `WX` 166, a window that is switched off and on again within one line, the damage to the memory of the sprites, and the short blank screen after `STOP`.

## State after batch 4

- Version 0.4.0. 436 tests pass.
- Compared with mGBA 0.10.2: 20,000 made-up programs with random settings of the timer and the interrupts, `HALT`, `EI`, `DI`, every way back from a routine, and reads of the buttons. They took 44,000 interrupts and wrote down 350,000 values, all the same, apart from the cases listed below, which the programs leave out. The comparisons from batches 1 to 3 still give the same results.
- This comparison found two faults in our timing, both of one cycle and both corrected: an interrupt that comes while the next instruction is fetched is taken before that instruction, and `HALT` ends one cycle sooner than it did.
- 440 deliberate mistakes were put into the new and changed files: the tests notice 401. The other 39 were read one by one and change nothing that a game can notice.
- Speed: about 20 times that of a real Game Boy with 40 sprites and the window on the screen, in Node.js on the build computer.

Where this emulator differs from mGBA, on purpose, because the hardware descriptions (Pan Docs, GBEDG and SonoSooS' notes on the processor) say so:

- Writing to the timer in the one cycle between its overflow and its new start calls off both the start and the interrupt. In mGBA they still happen.
- `EI` and then `HALT` while an interrupt waits: its routine comes back to `HALT`. In mGBA it comes back to the instruction after it.
- The buttons ask for their interrupt when the number of pressed buttons that the game sees goes from none to some. mGBA asks again for every further button.
- Changing the speed of the timer leaves the divider alone. In mGBA it shifts it by up to three cycles.

Not settled, because mGBA does it differently and the descriptions do not name the case:

- When the timer asks for its interrupt while another one already begins, we choose between them at the end of the fourth of the five cycles. mGBA chooses a little earlier.
- When clearing the divider makes the timer overflow, the interrupt comes one cycle sooner here than in mGBA.
- After the fault of `HALT`, mGBA takes one cycle less than we do.

Only described, not compared: `STOP`, the link cable and where the divider stands at the start.

Known to be simpler than the real machine at that time (see batch 5 for what has changed):

- After `STOP` the machine goes on at once. The real one needs a moment until its clock is steady, and its screen goes blank meanwhile.
- Opposite directions can be held together, which the cross on a real Game Boy does not allow. The page prevents it since batch 6.
- Pressing a button works at once and cleanly. On the real machine the contacts bounce.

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

Known to be simpler than the real machine at that time (see batch 5 for what has changed):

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

- The page has never been opened in a real browser. So its layout, the feel of the keys, the speed on another computer and the saves after a real close still have to be looked at.
- No real game and no published test program for the Game Boy has been run; those come as ROM files, and none were downloaded. Only made-up programs have run.
- The sound channels and save files have been compared with mGBA only, not with a real Game Boy.
- A second Game Boy on the link cable is not planned.
