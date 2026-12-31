// Three small helpers for building the boards out of plain elements.

export const $ = (id) => document.getElementById(id);

export function make(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

/** Writes only what has changed, so a board can be kept up to date every frame. */
export function put(el, text) {
  if (el.textContent !== text) el.textContent = text;
}

export function hammerPicture(className = 'hammer-picture') {
  const holder = make('span', className);
  holder.innerHTML = `<svg viewBox="0 0 64 40" aria-hidden="true"><g transform="rotate(-24 32 20)">
    <rect x="26" y="16" width="36" height="7" rx="3" fill="#d9a867" stroke="#1a1410" stroke-width="2"/>
    <path d="M8 6h16q5 0 5 5v17q0 5-5 5H8l-5-6V12z" fill="#dfe5ea" stroke="#1a1410" stroke-width="2.4"/>
    <path d="M9 10h13" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g></svg>`;
  return holder;
}
