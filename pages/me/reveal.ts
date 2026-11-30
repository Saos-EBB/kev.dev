// One scroll reveal for the whole page (journey panels, project panels):
// each element gets the class `is-in` once about 30 % of it (or `threshold`) is on
// screen, then it isn't watched any more. The hidden start state is the
// component's own CSS, written under html.reveal-on (set here), e.g.
//   .reveal-on .journey-step:not(.is-in) { opacity: 0; }
// So without JS, or with `calm`, nothing is ever hidden.
import { calm } from "./motion";

export function reveal(elements: Iterable<Element>, { threshold = 0.3 } = {}) {
  if (calm) return;
  document.documentElement.classList.add("reveal-on");
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      }
    },
    { threshold },
  );
  for (const el of elements) io.observe(el);
}
