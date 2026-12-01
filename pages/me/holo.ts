// A kanji as a hologram (holo.css): markup only (holo-markup.ts), the caller
// places it. The build already writes the holograms of index.html into the
// page (vite.config.ts, "holo-markup"); this fills whatever placeholder is left.
import "./holo.css";
import { holoHtml } from "./holo-markup";

/** Swaps every <span data-holo="字" data-depth="n"> placeholder still in the page for its hologram. */
export function fillHolos(root: ParentNode) {
  root.querySelectorAll<HTMLElement>("[data-holo]").forEach((el) => {
    el.outerHTML = holoHtml(el.dataset.holo!, Number(el.dataset.depth ?? 0));
  });
}
