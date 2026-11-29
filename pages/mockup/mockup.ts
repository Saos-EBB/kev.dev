// /mockup: the same page as /me (pages/me/main.ts), with the living background behind
// it (bg.ts) and every block on a plate so it stays readable over it.
import { mountBackground } from "./bg";

// before main: main skips the smoke on the mockup
document.documentElement.classList.add("mock");
await import("../me/main");
mountBackground();
