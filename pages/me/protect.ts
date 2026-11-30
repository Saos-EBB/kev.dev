// Keeps my pictures on the page: no context menu ("save image / video as"),
// no dragging them out, no long-press menu on phones (CSS in base.css), for
// every image and video of the page. Only a hurdle: whatever a browser shows
// can be saved (devtools, screenshots); this takes away the one-click ways.
const MEDIA = "img, picture, video, .art";

export function protectMedia() {
  const hit = (e: Event) => (e.target as Element | null)?.closest?.(MEDIA);
  document.addEventListener("contextmenu", (e) => { if (hit(e)) e.preventDefault(); });
  document.addEventListener("dragstart", (e) => { if (hit(e)) e.preventDefault(); });
}
