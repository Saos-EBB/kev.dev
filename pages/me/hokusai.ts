// The breakers of the welle look: Hokusai's Great Wave (public domain, The
// Met, see NOTICE.md) with its paper sky cut away (tools/great-wave.py), in
// front of the shader's dusk sky (smoke.ts). It only sways a few pixels,
// slowly (hokusai.css); scrolling never moves it.
import "./hokusai.css";
import wave1400 from "../../assets/styled/great-wave-1400.webp";
import wave2400 from "../../assets/styled/great-wave-2400.webp";

export function mountHokusai() {
  const host = document.createElement("div");
  host.className = "hokusai-bg";
  host.setAttribute("aria-hidden", "true");
  host.hidden = true;
  // the picture (230-580 KB) only loads once the welle look shows it: an
  // <img> in a hidden box still downloads, so it gets its sources on the first show
  const show = (on: boolean) => {
    if (on && !host.firstChild) {
      host.innerHTML = `<img class="great-wave" src="${wave1400}" srcset="${wave1400} 1400w, ${wave2400} 2400w" sizes="max(104vw, 150vh)" alt="" decoding="async">`;
    }
    host.hidden = !on;
  };
  return { host, show };
}
