// A kanji as a hologram (holo.css): markup only, the caller places it.
// depth > 0 extrudes it: that many copies stacked behind the glyph, each a
// step further back and darker, so it reads as a solid block of light.
import "./holo.css";

export const holo = (kanji: string, depth = 0) => {
  const layers = Array.from({ length: depth }, (_, i) => `<span class="holo-layer" style="--i:${depth - i}">${kanji}</span>`).join("");
  return `<div class="holo${depth ? " holo-deep" : ""}" style="--layers:${depth}" aria-hidden="true"><div class="holo-look"><div class="holo-tilt">${layers}<span class="holo-glyph" data-k="${kanji}">${kanji}</span></div></div></div>`;
};

/** Swaps every <span data-holo="字" data-depth="n"> placeholder in index.html for its hologram. */
export function fillHolos(root: ParentNode) {
  root.querySelectorAll<HTMLElement>("[data-holo]").forEach((el) => {
    el.outerHTML = holo(el.dataset.holo!, Number(el.dataset.depth ?? 0));
  });
}
