// Header and footer (base.css): shown at the start and the end of the page,
// and while pointed at, tabbed into, or (touch, no hover) while scrolling
// back up. Otherwise they step aside. Hidden only visually, never removed:
// imprint and privacy stay one click (or one edge hover) away.
export function initBars() {
  const html = document.documentElement;
  let lastY = scrollY;
  const touch = matchMedia("(hover: none), (pointer: coarse)").matches;
  const update = () => {
    const y = scrollY;
    const atStart = y < 40;
    const atEnd = y + innerHeight >= document.documentElement.scrollHeight - 40;
    const goingUp = touch && y < lastY - 4;
    const goingDown = y > lastY + 4;
    if (atStart || atEnd || goingUp) html.classList.add("bars-on");
    else if (goingDown || !touch) html.classList.remove("bars-on");
    lastY = y;
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
}
