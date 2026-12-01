// What the manga layer of each #projekte panel shows besides its text
// (konzept-projekte.md 1d, 2b): a scene (a real illustration; until step 6
// an empty placeholder frame) or a big kanji, and the SFX word that stands
// in for the teaser when the panel has no "belegt" number (numbers.ts).
//
// Keys are the panels' data-panel (index.html). Everything left open here
// shows up only in `npm run dev`, as a marked placeholder; live it's left out.
import type { Key } from "./i18n";

/** a picture in the scene's place: its file, size (no layout shift) and alt text (dictionary key) */
export type SceneShot = { src: string; w: number; h: number; alt: Key };
export type PanelArt = { scene: true } | { shot: SceneShot } | { kanji?: string };

export type Panel = {
  /** scene frame or kanji; none: the panel lives inside a scene of its group */
  art?: PanelArt;
  /** onomatopoeia shown instead of a teaser number; undefined = not chosen yet */
  sfx?: string;
};

export const PANELS: Record<string, Panel> = {
  // YourBrand double page: one scene over Baukasten, DB and Lastgenerator,
  // it sits in the big panel (where the speedlines already were)
  yourbrand: {},
  // no scene: the screens gallery fills that place (index.html, gallery.ts)
  baukasten: {},
  db: {},
  loadtest: {},
  // the mascot from the JoBBoT README stands in the scene's place
  tschobbo: { art: { shot: { src: "/projects/jobbot/tschobbo.webp", w: 1024, h: 559, alt: "proj.tschobbo.mascot" } } },
  // the last panel: the page itself (a still of the earlier kev.dev's cloth hero)
  kevdev: { art: { shot: { src: "/lab/kevdev-scroll-poster.webp", w: 1024, h: 640, alt: "proj.kevdev.shot" } } },
  // the small panels: big kanji + screentone; where kanji or SFX are left
  // out, they're not chosen yet
  agenttile: { art: { kanji: "窓" } }, // mado, window: everything in one window
  // no kanji: a screens gallery fills that place (index.html, gallery.ts)
  userscripts: {},
  oskalizer: { art: {} },
  labs: {},
};
