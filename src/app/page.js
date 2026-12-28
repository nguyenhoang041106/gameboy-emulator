// Short ways to the elements of the page.
export const $ = (id) => document.getElementById(id);
/** Shows a text, or nothing at all if it is empty. */
export function tell(id, text) {
  if ($(id).textContent !== text) $(id).textContent = text;
  $(id).hidden = !text;
}
/** Marks one of several buttons as the chosen one. */
export const choose = (ids, chosen) => { for (const id of ids) $(id).setAttribute('aria-pressed', id === chosen); };
