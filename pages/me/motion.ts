// Motion switch for /me and /mockup, same idea as FORCE_MOTION_EVERYWHERE on
// the old page (pages/lessAdhd/main.ts): with FORCE_MOTION on, every visitor
// gets the motion and the OS "reduce motion" setting is ignored. Off: always
// on in `npm run dev`, in production only with `?motion` in the URL, so the
// OS setting is respected again. html.force-motion switches off the CSS
// reduced-motion fallbacks (scoped with :root:not(.force-motion)).
const FORCE_MOTION = true;

const forced = FORCE_MOTION || import.meta.env.DEV || new URLSearchParams(location.search).has("motion");
if (forced) document.documentElement.classList.add("force-motion");

/** true: keep still (the visitor asked for reduced motion and nothing overrides it) */
export const calm = !forced && matchMedia("(prefers-reduced-motion: reduce)").matches;
