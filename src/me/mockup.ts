// /mockup: the same page as /me (main.ts), with the living background behind
// it (bg.ts) and every block on a plate so it stays readable over it.
import "./main";
import { mountBackground } from "./bg";

document.documentElement.classList.add("mock");
mountBackground();
