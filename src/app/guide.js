// The guide that lies over the picture while it is open.
import { $ } from './page.js';

export function createGuide() {
  const guide = $('guide'), opener = $('show-guide');
  let byMouse = false; // then the keys go back to the game, if there is one
  function turn(open) {
    guide.hidden = !open;
    opener.setAttribute('aria-expanded', open);
    if (open) guide.scrollTop = 0;
    (open ? guide : byMouse && !$('screen').hidden ? $('screen') : opener).focus();
  }
  opener.addEventListener('click', (e) => {
    byMouse = e.detail > 0;
    turn(guide.hidden);
  });
  $('close-guide').addEventListener('click', () => turn(false));
  window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && !guide.hidden) turn(false); });
  return { get open() { return !guide.hidden; }, close() { if (!guide.hidden) turn(false); } };
}
