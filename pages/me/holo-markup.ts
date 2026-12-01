// The hologram's markup (holo.css), without the stylesheet: holo.ts uses it
// in the browser, vite.config.ts ("holo-markup") at build time to write the
// holograms straight into index.html, so the hero's 我 (the page's largest
// paint) shows with the first paint instead of after the JS.
// depth > 0 extrudes it: that many copies stacked behind the glyph, each a
// step further back and darker, so it reads as a solid block of light.
export const holoHtml = (kanji: string, depth = 0) => {
  const layers = Array.from({ length: depth }, (_, i) => `<span class="holo-layer" style="--i:${depth - i}">${kanji}</span>`).join("");
  return `<div class="holo${depth ? " holo-deep" : ""}" style="--layers:${depth}" aria-hidden="true"><div class="holo-look"><div class="holo-tilt">${layers}<span class="holo-glyph" data-k="${kanji}">${kanji}</span></div></div></div>`;
};

/** Every `<span data-holo="字" data-depth="n"></span>` in a page's HTML, swapped for its hologram. */
export const fillHoloHtml = (html: string) =>
  html.replace(/<span data-holo="([^"]+)"(?: data-depth="(\d+)")?><\/span>/g, (_, k: string, d?: string) => holoHtml(k, Number(d ?? 0)));
