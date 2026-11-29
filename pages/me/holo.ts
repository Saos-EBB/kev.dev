// A kanji as a hologram (holo.css): markup only, the caller places it.
import "./holo.css";

export const holo = (kanji: string) =>
  `<div class="holo" aria-hidden="true"><div class="holo-tilt"><span class="holo-glyph" data-k="${kanji}">${kanji}</span></div></div>`;
