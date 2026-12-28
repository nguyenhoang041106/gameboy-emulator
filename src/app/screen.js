// The picture of the console on the page.

export const WIDTH = 160, HEIGHT = 144;

/** The four shades, from light to dark. */
export const COLOURS = {
  green: [[224, 232, 176], [152, 174, 98], [76, 112, 66], [24, 46, 38]],
  grey: [[255, 255, 255], [170, 170, 170], [85, 85, 85], [0, 0, 0]],
};

/** Turns shades from 0 to 3 into the bytes red, green, blue and opacity. */
export function paint(shades, colours, pixels) {
  for (let i = 0, at = 0; i < shades.length; i++) {
    const [red, green, blue] = colours[shades[i]];
    pixels[at++] = red;
    pixels[at++] = green;
    pixels[at++] = blue;
    pixels[at++] = 255;
  }
}

/**
 * The size of the picture on the page: the largest one whose dots are all
 * equally large. `sharpness` is how many pixels of the display one pixel of the page has.
 */
export function fitScreen(width, height, sharpness) {
  const room = Math.min(width / WIDTH, height / HEIGHT);
  const pixels = Math.floor(room * sharpness); // of the display, for each dot
  if (pixels === 0) return { width: WIDTH * room, height: HEIGHT * room };
  return { width: WIDTH * pixels / sharpness, height: HEIGHT * pixels / sharpness };
}
