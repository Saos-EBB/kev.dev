// LAB: the combo page (mockups/combo.html, made real). Three things the room's
// pages are built from here:
//
// - the projects page as a show: proof numbers, the big three in a pinned
//   carousel with the main page's real cards and shared phone (big-cards.ts),
//   demo windows, kev.dev Casual, then everything by layer;
// - the case study: everything a card knows, with its screenshots, in the
//   page's overlay (.ai-more);
// - the contact page as on the main page: letters falling in, mail, icons and
//   the GitHub graph.
//
// The carousel is driven by the page's own scroll (.ai-page scrolls, not the
// window), so not by carousel.ts: each card gets a stretch of it, slides in,
// rides (the same "ride" events carousel.ts sends) and slides out.
import { projectCards } from "../../../src/projects/projects-data";
import { esc, type ProjectCard } from "../../../src/projects/project-cards";
import { mountGithubGraph } from "../../../src/contact/github-graph";
import { engHref, hasEngineering } from "../../../src/engineering";
import { UI } from "../../../src/i18n/ui";
import { live } from "../../../src/i18n";
import { demosHtml } from "./demos";
import "./show.css";

const T = live({
  de: {
    proofHead: "Ich bau Sachen,", proofEm: "die laufen.",
    projects: "Projekte, alle öffentlich", ybHours: "in YourBrand, solo", faster: "schnellere Anschreiben nach Modellwechsel", contrib: "GitHub-Contributions im letzten Jahr",
    big: "My favorites", story: "Ganze Story + Screens", storyShort: "Ganze Story", graph: "Graph & Code",
    casualKind: "Produktseiten · eigenes Angebot", casualClaim: "3D und Scroll-Animation für Produkte. Die Seite ist selbst wie eine Produktseite gebaut, die Demos zeigen erfundene Produkte.", casualOpen: "Casual öffnen ↗",
    shelfHead: "Web, Backend,", shelfEm: "Datenbank.", shelfLead: "Alles nochmal nach Ebene sortiert. Mit ★ sind die Favoriten von oben markiert.",
    tryLive: "▶ live ausprobieren", tryPlay: "▶ Mini-Games spielen",
    what: "Was es ist", why: "Warum", learned: "Gelernt", decisions: "Entscheidungen", hard: "Was schwer war", origin: "Wie es entstand", screens: "Screens", tenants: "Screens · ein Code, viele Marken",
    close: "Schließen",
    hours: "Wann ich committe", hoursSpan: "letzte 6 Monate · Wien", peak: (h: string, n: number) => `meist um ${h} · ${n} Commits`,
  },
  en: {
    proofHead: "I build things", proofEm: "that run.",
    projects: "projects, all public", ybHours: "in YourBrand, solo", faster: "faster cover letters after switching models", contrib: "GitHub contributions last year",
    big: "My favorites", story: "Full story + screens", storyShort: "Full story", graph: "Graph & code",
    casualKind: "Product pages · my offer", casualClaim: "3D and scroll animation for products. The page is built like a product page itself, the demos show made-up products.", casualOpen: "Open Casual ↗",
    shelfHead: "Web, backend,", shelfEm: "database.", shelfLead: "Everything again, sorted by layer. ★ marks the favorites from above.",
    tryLive: "▶ try it live", tryPlay: "▶ play the mini games",
    what: "What it is", why: "Why", learned: "Learned", decisions: "Decisions", hard: "What was hard", origin: "How it came about", screens: "Screens", tenants: "Screens · one codebase, many brands",
    close: "Close",
    hours: "When I commit", hoursSpan: "last 6 months · Vienna", peak: (h: string, n: number) => `peak at ${h} · ${n} commits`,
  },
});

const BIG = ["yourbrand", "tschobbo", "kevdev"];
const byId = (id: string) => projectCards.find((c) => c.id === id)!;

// kev.dev Casual: the product-page offer, its own site, with three demos.
const CASUAL = "https://kevdev-casual.vercel.app";
type CasualPage = { id: string; path: string; name: string; line: string; chips: string[] };
type CasualGroup = { name: string; lead: string; pages: CasualPage[] };
const CASUAL_GROUPS = live<CasualGroup[]>({
  de: [
    { name: "Produktseiten ohne Shop", lead: "Drei erfundene Produkte, das Produkt ist der Star.", pages: [
      { id: "kern", path: "demos/#kern", name: "Kern 14 · Laptop", line: "Beim Scrollen zerlegt sich der Laptop, jedes Teil wird einzeln erklärt.", chips: ["3D-Explosionsansicht", "Callouts"] },
      { id: "halde", path: "demos/#halde", name: "Halde · Kaffeefilter", line: "Filter und Becher fahren auseinander, dann tropft der Kaffee. Die Glasur wählst du.", chips: ["3D-Animation", "Farbwahl"] },
      { id: "zirbn", path: "demos/#zirbn", name: "Zirbn · Limo", line: "Die Dose dreht sich, pro Sorte wechseln Etikett und Farbe der ganzen Seite.", chips: ["Sortenwechsel", "Laufband"] },
    ] },
    { name: "Betriebe mit Inhaber-Bereich", lead: "Seiten, die der Betrieb selbst pflegt. Sortiert nach Umfang.", pages: [
      { id: "schneiderei", path: "demos/schneiderei.html", name: "Nadel & Kreide · Schneiderei", line: "Maßanzug mit verknüpften Anproben buchen, Aufträge bis zur Abholung verfolgen.", chips: ["Termine", "Inhaber-Bereich"] },
      { id: "parkett", path: "demos/parkett.html", name: "Lindner · Parkett", line: "Fischgrät live gezeichnet, Aufmaß online buchen, Pflegemittel bestellen.", chips: ["Termine", "Shop mit Testzahlung", "Preisrechner"] },
      { id: "supra", path: "demos/supra.html", name: "Supra · Restaurant", line: "Speisekarte mit Allergenen, Lieferung nach PLZ, ein Board für eingehende Bestellungen.", chips: ["Bestellung mit Testzahlung", "Liefergebiet", "Admin-Bereich"] },
    ] },
  ],
  en: [
    { name: "Product pages, no shop", lead: "Three made-up products, the product is the star.", pages: [
      { id: "kern", path: "demos/#kern", name: "Kern 14 · laptop", line: "As you scroll the laptop comes apart, every part explained on its own.", chips: ["3D exploded view", "Callouts"] },
      { id: "halde", path: "demos/#halde", name: "Halde · coffee filter", line: "Filter and cup move apart, then the coffee drips. You pick the glaze.", chips: ["3D animation", "Colour pick"] },
      { id: "zirbn", path: "demos/#zirbn", name: "Zirbn · soda", line: "The can spins; each flavour changes the label and the colour of the whole page.", chips: ["Flavour switch", "Ticker"] },
    ] },
    { name: "Businesses with an owner area", lead: "Pages the business keeps up itself. Sorted by scope.", pages: [
      { id: "schneiderei", path: "demos/schneiderei.html", name: "Nadel & Kreide · tailor", line: "Book a made-to-measure suit with linked fittings, track orders until pickup.", chips: ["Appointments", "Owner area"] },
      { id: "parkett", path: "demos/parkett.html", name: "Lindner · parquet", line: "Herringbone drawn live, book a measuring visit online, order care products.", chips: ["Appointments", "Shop with test payment", "Price calculator"] },
      { id: "supra", path: "demos/supra.html", name: "Supra · restaurant", line: "Menu with allergens, delivery by postcode, a board for incoming orders.", chips: ["Ordering with test payment", "Delivery area", "Admin area"] },
    ] },
  ],
});

// Every project once more, by layer: what it does there, in one line.
type LayerRow = { id: string; note: string; tags: string };
type Layer = { name: string; rows: LayerRow[] };
const LAYERS = live<Layer[]>({
  de: [
    { name: "Web & Frontend", rows: [
      { id: "kevdev", note: "Vanilla TypeScript, GSAP, eigene Tuch-Physik auf Canvas", tags: "TypeScript · Vite · Canvas 2D" },
      { id: "renderer", note: "3D auf einem 2D-Canvas, Projektion und Tiefe selbst gerechnet", tags: "JavaScript · 3D-Mathematik" },
      { id: "facedots", note: "Kopf freistellen lokal im Browser, raus als Punkte oder ASCII", tags: "TypeScript · MediaPipe" },
      { id: "aniscript", note: "Userscript, komplett neu: ~1000 statt ~5000 Zeilen", tags: "JavaScript · DOM" },
    ] },
    { name: "Backend & Infra", rows: [
      { id: "yourbrand", note: "Multi-tenant: Marke und Module aus einer Config", tags: "NestJS · WebSockets" },
      { id: "tschobbo", note: "Scrapt Jobbörsen, schreibt Anschreiben lokal mit llama.cpp", tags: "Node.js · Playwright" },
      { id: "shop", note: "Stripe reserviert nur, Auffälliges wartet auf einen Menschen", tags: "NestJS · Stripe · BullMQ" },
      { id: "loadtest", note: "Eigener Lastgenerator in C++17, 101 Endpunkte unter Last", tags: "C++17 · epoll · Docker" },
    ] },
    { name: "Datenbank & Daten", rows: [
      { id: "yourbrand", note: "Eigene Datenbank pro Mandant, Row-Level Security", tags: "PostgreSQL · PostGIS" },
      { id: "shop", note: "Lückenlose Rechnungsnummern, ein Protokoll, das sich nicht ändern lässt", tags: "PostgreSQL · Redis" },
      { id: "releasewatcher", note: "Vier APIs, eine Watchlist", tags: "Bun · SQLite" },
    ] },
    { name: "Und sonst", rows: [
      { id: "oskalizer", note: "Tastatur-Spielplatz für meinen Sohn, übernimmt Tastatur und Maus", tags: "Python · pygame" },
      { id: "grundlagen", note: "Java, OOP, SQL aus dem Bootcamp, läuft im Browser", tags: "Java · CheerpJ" },
    ] },
  ],
  en: [
    { name: "Web & frontend", rows: [
      { id: "kevdev", note: "Vanilla TypeScript, GSAP, own cloth physics on canvas", tags: "TypeScript · Vite · Canvas 2D" },
      { id: "renderer", note: "3D on a 2D canvas, projection and depth done by hand", tags: "JavaScript · 3D math" },
      { id: "facedots", note: "Cuts out the head locally in the browser, out as dots or ASCII", tags: "TypeScript · MediaPipe" },
      { id: "aniscript", note: "Userscript, rewritten: ~1000 instead of ~5000 lines", tags: "JavaScript · DOM" },
    ] },
    { name: "Backend & infra", rows: [
      { id: "yourbrand", note: "Multi-tenant: brand and modules from one config", tags: "NestJS · WebSockets" },
      { id: "tschobbo", note: "Scrapes job boards, writes cover letters locally with llama.cpp", tags: "Node.js · Playwright" },
      { id: "shop", note: "Stripe only reserves, anything odd waits for a human", tags: "NestJS · Stripe · BullMQ" },
      { id: "loadtest", note: "Own load generator in C++17, 101 endpoints under load", tags: "C++17 · epoll · Docker" },
    ] },
    { name: "Database & data", rows: [
      { id: "yourbrand", note: "A database per tenant, row-level security", tags: "PostgreSQL · PostGIS" },
      { id: "shop", note: "Gapless invoice numbers, a log that can't be changed", tags: "PostgreSQL · Redis" },
      { id: "releasewatcher", note: "Four APIs, one watchlist", tags: "Bun · SQLite" },
    ] },
    { name: "And also", rows: [
      { id: "oskalizer", note: "Keyboard playground for my son, takes over keyboard and mouse", tags: "Python · pygame" },
      { id: "grundlagen", note: "Java, OOP, SQL from the bootcamp, runs in the browser", tags: "Java · CheerpJ" },
    ] },
  ],
});

const graphLink = (c: ProjectCard) => (c.graph && hasEngineering(c.graph) ? `<a class="lab-pill" href="${engHref(c.graph)}">${T.graph}</a>` : "");

// The browser window each big one plays in: its real app, as video or screens.
const SITE = "kev-dev-gamma.vercel.app";
const browser = (c: ProjectCard) => {
  let screen = "", foot = "", url = SITE;
  if (c.tenants?.length) {
    const t = c.tenants[0];
    url = `${SITE}/yourbrand · ${t.name}`;
    screen = `<video muted playsinline loop preload="none" poster="${esc(t.video?.poster ?? "")}" src="${esc(t.video?.src ?? "")}"></video>`;
    foot = `<div class="lab-chips">${c.tenants.map((t, i) => `<button type="button" data-shot="${i}" style="--c:${t.color}"${i ? "" : ' class="is-on"'}>${esc(t.name)}</button>`).join("")}</div>`;
  } else if (c.screenshots?.length) {
    url = `localhost · ${c.title.toLowerCase()}`;
    screen = c.screenshots.map((x, i) => `<img src="${esc(x.src)}" alt="${esc(x.alt)}" loading="lazy" decoding="async"${i ? "" : ' class="is-on"'}>`).join("");
    foot = `<p class="lab-shot-cap">${esc(c.screenshots[0].alt)}</p>`;
  } else if (c.id === "kevdev") {
    screen = `<video muted playsinline loop preload="none" poster="/lab/kevdev-scroll-poster.webp" src="/lab/kevdev-scroll.mp4"></video>`;
  }
  return `
    <div class="lab-browser">
      <div class="lab-chrome"><i></i><i></i><i></i><span class="lab-url">${esc(url)}</span></div>
      <div class="lab-screen">${screen}</div>
      ${foot}
    </div>`;
};

// One big project: what it is on the left, the running thing on the right.
const caseCard = (c: ProjectCard, i: number) => `
  <article class="lab-case" data-card="${c.id}" style="--pc:${c.accent}">
    <div class="lab-case-text">
      <p class="lab-kind"><b>0${i + 1}</b> · ${esc(c.kind)}</p>
      <h3>${esc(c.title)}</h3>
      <p class="lab-claim">${esc(c.claim)}</p>
      ${c.points?.length ? `<ul class="lab-points">${c.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
      ${c.tags?.length ? `<p class="lab-tags">${c.tags.slice(0, 6).map((t) => `<span>${esc(t)}</span>`).join("")}</p>` : ""}
      <div class="lab-ctas"><button class="lab-pill lab-pill--solid" type="button" data-story="${c.id}">${c.screenshots?.length || c.tenants?.length ? T.story : T.storyShort}</button>${graphLink(c)}</div>
    </div>
    ${browser(c)}
  </article>`;

// Rows whose program also runs in the playground (demos.ts): a button jumps to its tab.
const TRY: Record<string, string> = { renderer: "renderer", facedots: "dots", grundlagen: "games" };

export function showHtml(phone: boolean) {
  const big = BIG.map(byId);
  const hours = "650+ h";
  return `
    <h1>${UI.navProjects}</h1>
    <section class="lab-proof">
      <h2 class="lab-display">${T.proofHead} <em>${T.proofEm}</em></h2>
      <div class="lab-stats">
        <div><b>${projectCards.length}</b><span>${T.projects}</span></div>
        <div><b>${hours}</b><span>${T.ybHours}</span></div>
        <div><b>4×</b><span>${T.faster}</span></div>
        <div><b class="lab-contrib-total">…</b><span>${T.contrib}</span></div>
      </div>
      <a class="lab-contrib" href="https://github.com/Saos-EBB" target="_blank" rel="noopener noreferrer" aria-label="GitHub"></a>
      <figure class="lab-hours" hidden>
        <figcaption><b>${T.hours}</b><span>${T.hoursSpan}</span><span class="lab-hours-peak"></span></figcaption>
        <div class="lab-hours-bars"></div>
      </figure>
    </section>

    ${phone
      ? `<section class="lab-flats"><h2 class="lab-display">${T.big}</h2>${big.map(caseCard).join("")}</section>`
      : `<section class="lab-show" style="--n:${big.length}">
          <div class="lab-pin">
            <div class="lab-show-head">
              <h2 class="lab-display">${T.big}</h2>
              <div class="lab-rail">${big.map((c, i) => `<button type="button" data-go="${i}" style="--c:${c.accent}">${esc(c.title)}<i></i></button>`).join("")}</div>
            </div>
            <div class="lab-track">${big.map((c, i) => `<div class="lab-slide" data-project="${c.id}">${caseCard(c, i)}</div>`).join("")}</div>
          </div>
        </section>`}

    <section class="lab-casual-wrap">
      <article class="lab-casual">
        <header class="lab-casual-head">
          <div>
            <p class="lab-kind">${T.casualKind}</p>
            <h3>kev.dev Casual</h3>
            <p class="lab-claim">${T.casualClaim}</p>
          </div>
          <a class="lab-pill lab-pill--solid" href="${CASUAL}" target="_blank" rel="noopener noreferrer">${T.casualOpen}</a>
        </header>
        ${CASUAL_GROUPS.map((g) => `
          <p class="lab-casual-sub"><b>${esc(g.name)}</b> ${esc(g.lead)}</p>
          <div class="lab-casual-grid">
            ${g.pages.map((d) => `
              <a class="lab-cas" href="${CASUAL}/${d.path}" target="_blank" rel="noopener noreferrer">
                <span class="lab-chrome"><i></i><i></i><i></i><span>/${esc(d.path.replace("demos/", "").replace(".html", "").replace("#", ""))}</span></span>
                <span class="lab-cas-shot"><img src="/lab/casual/${d.id}.webp" alt="" loading="lazy" decoding="async"></span>
                <span class="lab-cas-body">
                  <strong>${esc(d.name)} <b aria-hidden="true">↗</b></strong>
                  <span>${esc(d.line)}</span>
                  <span class="lab-cas-chips">${d.chips.map((c) => `<i>${esc(c)}</i>`).join("")}</span>
                </span>
              </a>`).join("")}
          </div>`).join("")}
      </article>
    </section>

    ${demosHtml(phone)}

    <section class="lab-shelf">
      <div class="lab-sec-h"><h2 class="lab-display">${T.shelfHead}<br><em>${T.shelfEm}</em></h2><p>${T.shelfLead}</p></div>
      <div class="lab-layers">
        ${LAYERS.map((l, n) => `
          <div class="lab-layer">
            <h3><span>0${n + 1}</span>${esc(l.name)}</h3>
            <ol class="lab-list">
              ${l.rows.map((r) => { const c = byId(r.id); return `
                <li><button class="lab-lrow" type="button" data-story="${c.id}" style="--c:${c.accent}">
                  <strong>${esc(c.title)}${BIG.includes(c.id) ? ' <em aria-label="Favorit">★</em>' : ""}</strong>
                  <span class="lab-lrow-note">${esc(r.note)}</span>
                  <span class="lab-row-tags">${esc(r.tags)}</span>
                  <span class="lab-row-go" aria-hidden="true">→</span>
                </button>${TRY[c.id] ? `<button class="lab-try" type="button" data-try="${TRY[c.id]}">${c.id === "grundlagen" ? T.tryPlay : T.tryLive}</button>` : ""}</li>`; }).join("")}
            </ol>
          </div>`).join("")}
      </div>
    </section>`;
}

// A big card's window: plays while it's the current one, and the scroll
// (or a click on a chip) walks its tenants or screens.
function caseMedia(el: HTMLElement) {
  const c = byId(el.dataset.card!);
  const video = el.querySelector<HTMLVideoElement>("video");
  const imgs = [...el.querySelectorAll<HTMLImageElement>(".lab-screen img")];
  const chips = [...el.querySelectorAll<HTMLElement>("[data-shot]")];
  const url = el.querySelector(".lab-url"), cap = el.querySelector(".lab-shot-cap");
  let at = 0, on = false, held = false;
  const pick = (i: number) => {
    if (i === at) return;
    at = i;
    chips.forEach((b, k) => b.classList.toggle("is-on", k === i));
    imgs.forEach((im, k) => im.classList.toggle("is-on", k === i));
    if (cap && c.screenshots) cap.textContent = c.screenshots[i].alt;
    const t = c.tenants?.[i];
    if (t?.video && video) {
      video.poster = t.video.poster;
      video.src = t.video.src;
      if (url) url.textContent = `${SITE}/yourbrand · ${t.name}`;
      if (on) void video.play().catch(() => {});
    }
  };
  chips.forEach((b) => b.addEventListener("click", () => { held = true; pick(Number(b.dataset.shot)); }));
  const count = chips.length || imgs.length;
  return {
    el,
    play(yes: boolean) {
      on = yes;
      if (!yes) held = false;
      if (!video) return;
      if (yes) { video.preload = "auto"; void video.play().catch(() => {}); } else video.pause();
    },
    // A click on a chip wins until the card is left.
    ride(p: number) {
      if (count > 1 && !held) pick(Math.min(Math.floor(p * count), count - 1));
    },
  };
}

// Live data and the carousel, once the page is real (is-open).
export function mountShow(page: HTMLElement, scrollTo: (y: number) => void) {
  // The contributions: the number in the proof row and the same graph as contact.
  const graph = page.querySelector<HTMLAnchorElement>(".lab-contrib");
  if (graph) {
    void mountGithubGraph(graph);
    fetch("/api/contributions").then((r) => r.json()).then((d) => {
      const el = page.querySelector(".lab-contrib-total");
      if (el && d?.total) el.textContent = d.total.toLocaleString("de-AT");
    }).catch(() => {});
  }

  const hours = page.querySelector<HTMLElement>(".lab-hours");
  if (hours) {
    fetch("/api/hours").then((r) => r.json()).then((d: { hours: number[]; peak: number }) => {
      if (!d?.hours?.length) return;
      const max = Math.max(...d.hours);
      const hh = (i: number) => `${String(i).padStart(2, "0")}:00`;
      hours.querySelector(".lab-hours-bars")!.innerHTML = d.hours
        .map((n, i) => `<span class="${i === d.peak ? "is-peak" : ""}" style="--h:${((n / max) * 100).toFixed(1)}%;--i:${i}" title="${hh(i)} · ${n}"><b></b><i>${i % 3 ? "" : i}</i></span>`)
        .join("");
      hours.querySelector(".lab-hours-peak")!.textContent = T.peak(hh(d.peak), d.hours[d.peak]);
      hours.hidden = false;
    }).catch(() => {});
  }

  const cases = [...page.querySelectorAll<HTMLElement>(".lab-case")].map(caseMedia);
  const show = page.querySelector<HTMLElement>(".lab-show");
  if (!show) {
    // Phones: no carousel, each window plays while it's on screen.
    const io = new IntersectionObserver((es) => es.forEach((e) => cases.find((m) => m.el === e.target)?.play(e.isIntersecting)), { threshold: 0.4 });
    cases.forEach((m) => io.observe(m.el));
    return { stop: () => io.disconnect(), goTo() { return false; } };
  }
  const slides = [...show.querySelectorAll<HTMLElement>(".lab-slide")];
  const rail = [...show.querySelectorAll<HTMLElement>("[data-go]")];
  const n = slides.length;
  const MOVE = 0.14; // of a card's stretch: sliding in, and again sliding out
  let current = -1, frame = 0;
  const progress = () => {
    const r = show.getBoundingClientRect(), p = page.getBoundingClientRect();
    const run = show.offsetHeight - page.clientHeight;
    return Math.min(Math.max((p.top - r.top) / run, 0), 0.99999);
  };
  const update = () => {
    frame = 0;
    const f = progress() * n, i = Math.floor(f), local = f - i;
    slides.forEach((slide, k) => {
      let x = k < i ? -110 : k > i ? 110 : 0;
      if (k === i && local < MOVE && i > 0) x = (1 - local / MOVE) * 110;
      if (k === i && local > 1 - MOVE && i < n - 1) x = -((local - (1 - MOVE)) / MOVE) * 110;
      if (k === i + 1 && local > 1 - MOVE) x = (1 - (local - (1 - MOVE)) / MOVE) * 110;
      if (k === i - 1 && local < MOVE && i > 0) x = -(local / MOVE) * 110;
      slide.style.transform = `translateX(${x.toFixed(2)}vw)`;
      slide.classList.toggle("is-on", k === i);
    });
    if (i !== current) {
      current = i;
      cases.forEach((m, k) => m.play(k === i));
    }
    // The ride: the card's stretch between sliding in and out walks its screens.
    cases[i].ride(Math.min(Math.max((local - MOVE) / (1 - 2 * MOVE), 0), 1));
    rail.forEach((b, k) => {
      b.classList.toggle("is-on", k === i);
      b.style.setProperty("--p", `${k < i ? 100 : k === i ? local * 100 : 0}%`);
    });
  };
  const onScroll = () => { frame ||= requestAnimationFrame(update); };
  page.addEventListener("scroll", onScroll, { passive: true });
  update();

  // Where the page has to stand for card i (the middle of its ride).
  const topFor = (i: number) => show.offsetTop + ((i + 0.5) / n) * (show.offsetHeight - page.clientHeight);
  rail.forEach((b) => b.addEventListener("click", () => scrollTo(topFor(Number(b.dataset.go)))));

  // Tab into a card that's waiting off to the side: the browser would scroll the
  // clipped track sideways to show it, and the cards land on top of each other.
  // Keep the track still and ride the page to that card instead.
  const track = show.querySelector<HTMLElement>(".lab-track")!;
  const pin = show.querySelector<HTMLElement>(".lab-pin")!;
  const unslide = () => { track.scrollLeft = 0; pin.scrollLeft = 0; };
  track.addEventListener("scroll", unslide, { passive: true });
  pin.addEventListener("scroll", unslide, { passive: true });
  const onFocus = (e: FocusEvent) => {
    const k = slides.indexOf((e.target as HTMLElement).closest<HTMLElement>(".lab-slide")!);
    unslide();
    if (k >= 0 && k !== current) scrollTo(topFor(k));
  };
  show.addEventListener("focusin", onFocus);
  return {
    stop: () => { page.removeEventListener("scroll", onScroll); show.removeEventListener("focusin", onFocus); },
    // For the tour and deep links: the page position of a big project, if it's one.
    goTo: (id: string) => (BIG.includes(id) ? topFor(BIG.indexOf(id)) : false),
  };
}

// ── the case study ──
const fig = (x: { src: string; alt: string }) =>
  `<figure data-full="${esc(x.src)}" data-alt="${esc(x.alt)}"><img src="${esc(x.src)}" alt="${esc(x.alt)}" loading="lazy" decoding="async"><figcaption>${esc(x.alt)}</figcaption></figure>`;

export function tenantHtml(c: ProjectCard, i: number) {
  const t = c.tenants![i];
  return `<p class="lab-tenant-about"><b style="color:${t.color}">${esc(t.name)}</b> · ${esc(t.kind)} · ${esc(t.tier)} — ${esc(t.about)}</p>
    <video class="lab-video" src="${esc(t.video.src)}" poster="${esc(t.video.poster)}" controls muted playsinline preload="none"></video>
    <div class="lab-gallery">${t.screenshots.map(fig).join("")}</div>`;
}

export function storyHtml(id: string) {
  const c = byId(id);
  const secs: [string, string, string][] = [];
  const sec = (key: string, title: string, body?: string | false | 0) => { if (body) secs.push([key, title, body]); };
  sec("what", T.what, c.what && `${c.mascot ? `<img class="lab-mascot" src="${esc(c.mascot.src)}" alt="${esc(c.mascot.alt)}">` : ""}<p>${esc(c.what)}</p>`);
  sec("why", T.why, c.learnGoal && `<p class="lab-quote">${esc(c.learnGoal)}</p>`);
  sec("dec", T.decisions, c.decisions?.length && `<ol class="lab-dec">${c.decisions.map((d) => `<li>${esc(d)}</li>`).join("")}</ol>`);
  sec("hard", T.hard, c.challenge && `<p>${esc(c.challenge)}</p>`);
  sec("origin", T.origin, c.origin && `<p>${esc(c.origin)}</p>`);
  if (c.tenants?.length) {
    sec("screens", T.tenants, `${c.tenantsIntro ? `<p>${esc(c.tenantsIntro)}</p>` : ""}
      <div class="lab-tenants">${c.tenants.map((t, i) => `<button type="button" data-tenant="${i}" style="--t:${t.color}" class="${i ? "" : "is-on"}"><i></i>${esc(t.name)}</button>`).join("")}</div>
      <div class="lab-tenant">${tenantHtml(c, 0)}</div>`);
  } else sec("screens", T.screens, c.screenshots?.length && `<div class="lab-gallery">${c.screenshots.map(fig).join("")}</div>`);
  const links = (c.links ?? []).filter((l) => l.href).map((l) => `<a class="lab-pill" href="${esc(l.href!)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ↗</a>`).join("");
  return `
    <button class="ai-more-close" type="button" aria-label="${T.close}">✕</button>
    <div class="lab-story" data-story-id="${c.id}" style="--c:${c.accent}">
      <header class="lab-story-hero">
        <p class="lab-kind">${esc(c.kind)}</p>
        <h1>${esc(c.title)}</h1>
        <p class="lab-claim">${esc(c.claim)}</p>
        ${c.meta ? `<p class="lab-meta">${esc(c.meta)}</p>` : ""}
        ${c.tags?.length ? `<p class="lab-tags">${c.tags.map((t) => `<span>${esc(t)}</span>`).join("")}</p>` : ""}
        <div class="lab-ctas">${graphLink(c).replace("lab-pill", "lab-pill lab-pill--solid")}${links}</div>
      </header>
      <div class="lab-story-body">
        <nav class="lab-toc">${secs.map(([k, t]) => `<a href="#lab-${k}" data-toc="${k}">${t}</a>`).join("")}</nav>
        <div>${secs.map(([k, t, b]) => `<section class="lab-sec" id="lab-${k}"><h2>${t}</h2>${b}</section>`).join("")}</div>
      </div>
    </div>
    <div class="lab-lightbox" hidden><img alt=""><p></p></div>`;
}

// Clicks inside the case study: tenant tabs, the table of contents, the lightbox.
export function storyClick(more: HTMLElement, t: HTMLElement, scrollTo: (y: number) => void) {
  const box = more.querySelector<HTMLElement>(".lab-lightbox");
  if (box && !box.hidden) { box.hidden = true; return true; }
  const tenant = t.closest<HTMLElement>("[data-tenant]");
  if (tenant) {
    const id = more.querySelector<HTMLElement>("[data-story-id]")!.dataset.storyId!;
    more.querySelectorAll("[data-tenant]").forEach((b) => b.classList.toggle("is-on", b === tenant));
    more.querySelector(".lab-tenant")!.innerHTML = tenantHtml(byId(id), Number(tenant.dataset.tenant));
    return true;
  }
  const toc = t.closest<HTMLAnchorElement>("[data-toc]");
  if (toc) {
    const target = more.querySelector<HTMLElement>(`#lab-${toc.dataset.toc}`);
    if (target) scrollTo(more.scrollTop + target.getBoundingClientRect().top - 24);
    return true;
  }
  const full = t.closest<HTMLElement>("[data-full]");
  if (full && box) {
    box.querySelector("img")!.src = full.dataset.full!;
    box.querySelector("p")!.textContent = full.dataset.alt!;
    box.hidden = false;
    return true;
  }
  return false;
}
