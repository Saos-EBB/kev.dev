// Palettes to compare, picked with ?look= (default "sumi"). Read once at load:
// the scenes take their colors when they're built.
export type Look = { bg: number; line: number; accent: number; smokeA: number; smokeB: number; css: Record<string, string> };

const LOOKS: Record<string, Look> = {
  // ink on paper, one blood red (sumi-e, red seal)
  sumi: {
    bg: 0xece6d6, line: 0x141414, accent: 0xa3192b, smokeA: 0x161616, smokeB: 0x8c8782,
    css: { "--bg": "#ece6d6", "--paper": "#f8f4ea", "--ink": "#141414", "--kanji": "#141414", "--seal": "#a3192b", "--hl": "#a3192b", "--label-ink": "#141414" },
  },
  // crimson monochrome, bone white
  blut: {
    bg: 0x1c0609, line: 0xe8d6cf, accent: 0xd0324a, smokeA: 0x6e1324, smokeB: 0xb8475a,
    css: { "--bg": "#1c0609", "--paper": "#e8d6cf", "--ink": "#1c0609", "--kanji": "#e8d6cf", "--seal": "#d0324a", "--hl": "#d0324a", "--label-ink": "#1c0609" },
  },
  // night sea, waves in blue, red sun
  welle: {
    bg: 0x0d1626, line: 0xeae3d2, accent: 0xe8553f, smokeA: 0x2f6db5, smokeB: 0x9b2c3f,
    css: { "--bg": "#0d1626", "--paper": "#eae3d2", "--ink": "#0d1626", "--kanji": "#eae3d2", "--seal": "#e8553f", "--hl": "#2f6db5", "--label-ink": "#0d1626" },
  },
  // the poster from before: black, mint, magenta
  gift: {
    bg: 0x0b0b0c, line: 0xe9e4d6, accent: 0x3be8b0, smokeA: 0x3be8b0, smokeB: 0xc43bd6,
    css: { "--bg": "#0b0b0c", "--paper": "#ece6d6", "--ink": "#121212", "--kanji": "#3be8b0", "--seal": "#e8553f", "--hl": "#3be8b0", "--label-ink": "#121212" },
  },
};

export const LOOK_NAME = (() => {
  const q = new URLSearchParams(location.search).get("look") ?? "";
  return q in LOOKS ? q : "sumi";
})();
export const LOOK = LOOKS[LOOK_NAME];
export const LOOK_NAMES = Object.keys(LOOKS);
