// Journey tree (#weg), step 5: which i18n texts a node's info card shows.
// The old manga panels' texts (what + why, pages/me/i18n journey.*) moved onto
// the nodes they're about; a few keys hold the sentences still missing
// ("[KEVIN: …]", live invisible, see card.ts). The texts live in i18n (de +
// en), not in history.json: the data stays research, the page's words stay
// translatable in one place.
//   satz: the card's sentence; without one the card falls back to the node's
//         `satz` from history.json (today all placeholders → live nothing)
//   why:  the card's WARUM; without one the slot stays empty
// Node-safe like data.ts (no DOM, no import.meta), card.ts reads it.
import type { Key } from "../i18n/de";
import { tr, type Lang } from "./data";

interface NodeTexts {
  satz?: Key;
  why?: Key;
}

const TEXTS: Record<string, NodeTexts> = {
  // the panel "Okt 2025, Bootcamp": its why asks for the first Hello World
  // *and* why he started; it stays with the bootcamp it was written for
  "bootcamp-start": { satz: "journey.bootcamp.what", why: "journey.bootcamp.why" },
  // the panel "first projects" named PW-Cracker, Tamagotchi app and Unity in
  // one sentence; that sentence fits no single node and isn't split up. Only
  // its open why goes to the first of them in the tree.
  "pw-cracker": { why: "journey.first.why" },
  "p-yourbrand": { satz: "journey.yourbrand.what", why: "journey.yourbrand.why" },
  // the panel's sentence was the title itself ("Zertifikat Junior Developer."):
  // only its why moves
  zertifikat: { why: "journey.cert.why" },
  "p-loadtest": { satz: "journey.loadtest.what", why: "journey.loadtest.why" },
  // includes "Dazu der Oskalizer für meinen Sohn" as it was written
  "kevdev-01": { satz: "journey.kevdev.what", why: "journey.kevdev.why" },
  // "heute": /me is the newest node, what's being worked on now
  me: { satz: "journey.today.what", why: "journey.today.why" },
  // still missing: one sentence per phase and per node before Git
  webstuff: { satz: "journey.webstuff.what" },
  db: { satz: "journey.db.what" },
  "coffee-db": { satz: "journey.coffeeDb.what" },
  unity: { satz: "journey.unity.what" },
  "browser-game": { satz: "journey.browserGame.what" },
};

/** The card's sentence from i18n, or undefined: then the data's own `satz` counts. */
export const satzKeyText = (id: string, lang: Lang): string | undefined => {
  const k = TEXTS[id]?.satz;
  return k ? tr(lang, k) : undefined;
};

/** The card's WARUM text, or null (no slot). */
export const whyText = (id: string, lang: Lang): string | null => {
  const k = TEXTS[id]?.why;
  return k ? tr(lang, k) : null;
};
