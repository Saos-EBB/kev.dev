// Section 3 "Journey": from the first Hello World to today. The head (kicker,
// title, lead) and the "Bruch" into manga style are markup in index.html
// (styles in sections.css); the path itself is the journey tree
// (journey-tree/, docs/konzept-journey.md). Its info cards carry the texts
// the old manga panels had (step 5, journey-tree/texts.ts).
// The thread: I learn, I build to understand, I build because I love it.
import "./sections.css";
import { mountJourneyTree } from "./journey-tree/render";

export function mountJourney(root: HTMLElement) {
  const tree = root.querySelector<HTMLElement>(".jtree");
  if (tree) mountJourneyTree(tree);
}
