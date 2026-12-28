// Lets the machine run as fast as the clock on the wall, or at another speed.

export const CYCLES_PER_SECOND = 1024 * 1024;
export const FASTEST = Infinity;

const MOST_CATCH_UP = 0.1; // seconds; after a longer stop the game goes on from where it was
const BUSY = 12;           // milliseconds of work for one picture, so that the browser stays quick
const MOST_FASTEST = 1;    // seconds of the game for one picture, even if the clock stands still
const AT_ONCE = 2000;      // machine cycles between two looks at the clock

/** Gives a function that is called for every picture, with the seconds since the last one. */
export function createRunner(gameboy, clock = () => performance.now()) {
  let owed = 0; // machine cycles; less than none if the last instruction ran over the end
  return (seconds, speed) => {
    owed += (speed === FASTEST ? MOST_FASTEST : Math.min(seconds, MOST_CATCH_UP) * speed) * CYCLES_PER_SECOND;
    const start = clock();
    while (owed > 0) {
      const wanted = Math.min(owed, AT_ONCE);
      let done = 0;
      while (done < wanted && !gameboy.cpu.locked) done += gameboy.step();
      owed -= done;
      if (gameboy.cpu.locked || (owed > 0 && clock() - start >= BUSY)) owed = 0;
    }
  };
}
