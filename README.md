# Game Boy emulator

An emulator of the original Game Boy (DMG, 1989) in one offline browser page. You open a `.gb` file of your own, play with the keyboard, save and load at any moment, and change the speed. No Game Boy Color and no sound.

**No games are included, and the page never downloads anything.**

## Play

Open `gameboy.html` by double-clicking it, then pick a `.gb` file or drop it on the page. The button **Guide** explains the rest.

| Key | What it does |
| --- | --- |
| Arrow keys | Directions |
| X, Z | A, B |
| Enter, Backspace | Start, Select |
| Space (held) | As fast as the computer can |
| P | Pause |
| 1 to 4 | Choose a slot |
| S, L | Save and load the moment in the chosen slot |

What a game saves on its cartridge is kept by itself, in the browser. Both this save and any moment can also go to a file and come back from it.

## What works now

The processor, a Sharp SM83:

- all 500 instructions, 256 of them after the byte `CB`, and the eleven bytes that are no instruction and hang the machine
- the four flags, also in the odd cases (`DAA`, `ADD SP,e`, the short rotations of A)
- the time of every instruction, and in which machine cycle it reads or writes memory
- `EI` with its delay of one instruction
- the five interrupts, in their order, with the time that they take and the case in which one is lost while it begins
- waking up from `HALT` and `STOP`, and the fault that makes the processor read a byte twice after `HALT`

The memory and the cartridge:

- a `.gb` file is read, and refused with a plain reason if it is too small, too large, a ZIP archive or for a cartridge that is not supported
- a warning, but no refusal, if the file is incomplete, its header is damaged or the game is for the Game Boy Color only
- cartridges without a chip and with the chips MBC1 (collections of games too), MBC2, MBC3 (with its clock) and MBC5, up to 8 MB of ROM and 128 KB of RAM
- not supported: MMM01, MBC6, MBC7, HuC1, HuC3, TAMA5 and the Pocket Camera, which only a few games use
- the whole 64 KB that the processor can reach, and the state in which the start-up program of the Game Boy leaves it, so that program is not needed

The picture:

- the background and the window with their scrolling, the 40 sprites in both sizes, turned over and in the right order, at most ten on a line
- drawn dot by dot, so a game can change the scrolling, the colours or the window between two lines or in the middle of one
- the time that each part of a line takes, which depends on the scrolling, the window and the sprites, and the memory that the game cannot reach meanwhile
- the requests for interrupts at the end of the picture and on a chosen line
- the copying of sprites by the machine itself (`ff46`), which keeps the processor off the memory

The timer and the buttons:

- the divider and the timer at its four speeds, also in the odd cases: when a game writes to them in the very cycle of an overflow, or makes the timer count by writing to the divider
- the eight buttons, which the game reads in two halves, and their interrupt
- the link cable with nobody at the other end: a game that looks for a second player finds none and goes on
- no sound is made, but a game that asks which of the four sound channels are still playing gets the right answer, so it does not wait for ever

Saving:

- a save state holds the whole machine at any moment, and the game goes on from it exactly as it would have
- a state is refused with a plain reason if it is damaged, belongs to another game or comes from another version of this emulator, and the running game is left as it was
- what a game saves on its cartridge can be kept in a `.sav` file, in the form that other emulators use, with the clock of an MBC3; the clock goes on by the time in which nobody played

The page:

- the picture as large as whole dots allow, in green or grey
- half, normal, double and fourfold speed, a pause, and full speed as long as Space is held
- four slots for each game, with pictures, and **Undo** after loading, saving over, restarting or opening another game
- two opposite directions cannot be held together, as on the real control cross
- if the browser does not let the page keep anything, it says so, and files still work

## Tests

Needs Node.js 22:

```
npm install
npm test
npm run build
```

`npm run build` puts everything into `gameboy.html`. The emulator itself uses no other packages; `jsdom`, `@napi-rs/canvas` and `fake-indexeddb` are for the tests of the page.

The arithmetic is tested with every possible input against a second way of working it out. Small programs written for the tests multiply, copy memory, call themselves and add long decimal numbers.

The cartridges in the tests are made up: numbers with a header.

`tools/compare` does the same random things here and in [mGBA](https://mgba.io), a well-known emulator, and lists every difference: `cpu.mjs` for the processor, `memory.mjs` for the memory and the cartridges, `screen.mjs` for whole pictures, `interrupts.mjs` for the timer, the interrupts and the buttons, `sound.mjs` for the state of the sound channels, `battery.mjs` for save files. It needs Linux; the steps are at the top of each file. PROGRESS.md has the results. No code of mGBA is part of this project.

## How it is put together

| File | What is in it |
| --- | --- |
| `src/cpu/registers.js` | The registers, their pairs and the flags |
| `src/cpu/alu.js` | Arithmetic, logic, shifts, and the flags they set |
| `src/cpu/instructions.js` | What each instruction does, in two tables of 256 |
| `src/cpu/cpu.js` | Fetches and runs instructions, one `step()` at a time |
| `src/cartridge/load.js` | Turns a file into a cartridge, or says why not |
| `src/cartridge/header.js` | What the header of a game says |
| `src/cartridge/cartridge.js` | A cartridge without a chip; the chips build on it |
| `src/cartridge/mbc1.js`, `mbc2.js`, `mbc3.js`, `mbc5.js` | The chips |
| `src/cartridge/clock.js` | The clock in some cartridges with an MBC3 |
| `src/cartridge/battery.js` | Reads and writes `.sav` files |
| `src/state.js` | Reads and writes save states |
| `src/crc32.js` | The checksum that tells games apart and finds damage |
| `src/io.js` | The registers at ff00 to ff7f |
| `src/ppu.js` | Draws the picture |
| `src/timer.js` | The divider and the timer |
| `src/buttons.js` | The eight buttons |
| `src/link.js` | The link cable without a partner |
| `src/sound.js` | Which sound channels are still playing |
| `src/bus.js` | Which address belongs to which part, and the copying of sprites |
| `src/gameboy.js` | The whole machine, ready to run a game |
| `src/app/main.js` | The page: what the buttons and keys do, and the picture |
| `src/app/play.js` | A game in the machine with its save |
| `src/app/runner.js` | Runs the machine at the chosen speed |
| `src/app/controls.js` | Which key is which button |
| `src/app/screen.js` | Colours and size of the picture |
| `src/app/slots.js`, `note.js`, `guide.js`, `files.js`, `page.js` | The other parts of the page |
| `src/app/keeper.js` | Notices when a game has saved |
| `src/app/store.js` | Keeps saves in the browser |
| `src/app/page.html`, `style.css` | The page with its guide, and how it looks |
| `tools/build.mjs` | Packs everything into `gameboy.html` |

The processor knows nothing about the rest of the machine. It gets a `bus` (`src/bus.js`) with four functions and calls exactly one of them in every machine cycle:

| Call | Meaning |
| --- | --- |
| `read(address)` | hands back a byte |
| `write(address, value)` | stores a byte |
| `idle()` | the processor works on its own |
| `sleep()` | the whole machine stands still after `STOP` |

So the bus is also the clock: the clock of a cartridge, the picture, the timer, the sound channels and the link cable move on by one machine cycle in each call, and after `STOP` only the clock of the cartridge.

Four more functions take no time: `interrupts()` says which interrupts wait, `acknowledge(bit)` answers one, `buttonHeld()` says whether the game sees a button, and `resetDivider()` belongs to `STOP`.

The finished picture is in `gameboy.bus.ppu.screen`: 160 times 144 bytes, one for each dot, from 0 (white) to 3 (black). `ppu.frames` counts the pictures. `gameboy.press(name)` and `gameboy.release(name)` move the buttons `right`, `left`, `up`, `down`, `a`, `b`, `select` and `start`.

`saveState(gameboy)` hands back a state as bytes, and `loadState(gameboy, bytes)` goes back to it. `saveBattery(cartridge, now)` and `loadBattery(cartridge, bytes, now)` do the same for a `.sav` file, with the time in seconds since 1970. `cartridge.unsaved` says whether there is something new to keep.

## Licence

MIT, see LICENSE.

Game Boy is a trademark of Nintendo. This project is not connected with Nintendo and contains no games, no logo and no start-up program of theirs.
