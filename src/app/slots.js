// The four places for saved moments, each with its picture.
import { $, choose } from './page.js';
import { paint } from './screen.js';

export const SLOTS = [1, 2, 3, 4];
const ids = SLOTS.map((slot) => `slot-${slot}`);
const time = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Shows what is in the slots: for each a moment { screen, when } or null. */
export function showSlots(moments, chosen, colours) {
  choose(ids, `slot-${chosen}`);
  for (const slot of SLOTS) {
    const canvas = $(`slot-${slot}`).querySelector('canvas'), ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (moments[slot]) drawScreen(canvas, moments[slot].screen, colours);
  }
  const moment = moments[chosen];
  $('slot-info').textContent = `Slot ${chosen}: ${moment ? time.format(moment.when) : 'empty'}`;
  $('load').disabled = !moment;
}

export function drawScreen(canvas, shades, colours) {
  const ctx = canvas.getContext('2d'), image = ctx.createImageData(canvas.width, canvas.height);
  paint(shades, colours, image.data);
  ctx.putImageData(image, 0, 0);
}
