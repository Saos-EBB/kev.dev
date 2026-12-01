// The three blocks at the end of the Baukasten panel's X-ray layer (they fill
// what its text leaves next to the taller db + loadtest column):
//
// - "endpoints": a horizontal bar per module of data/graphs/baukasten.json,
//   its length = the module's endpoints, the accent part = those the load
//   generator hits (routes[].underLoad), the rest muted; "x / y" as text.
// - "tenants": which tenant has which feature module switched on, a real
//   <table> from data/graphs/tenants.json.
// - "security": the security branch of YourBrand, counted per area as bars
//   (data/graphs/security.json, areas[].commits) plus a short list
//   "layer: what was wrong → how it is now" (items[]; the texts are i18n
//   keys xc.sec.<id>.*, the sources of every item sit in the JSON only).
//
// Loaded like graphs.ts: projects.ts imports this module only once the X-ray
// is switched on or the panel comes near, and each JSON is its own lazy chunk.
// Without JS the hosts stay empty (like the graph hosts). Every text sits in
// a [data-i18n] span, so a language switch (applyLang) updates them in place
// and nothing has to be re-rendered.
//
// tenants.json comes from scripts/graph-tenants.py (local, gitignored): it
// reads, at the same YourBrand commit as baukasten.json (public repo
// github.com/Saos-EBB/YourBrand, `git show <commit>:<path>`, tracked files
// only), TIER_MODULES in backend/src/common/tenant/tenant.types.ts, every
// tenants/<slug>/tenant.json (tier + "modules" overrides, resolved like
// tenant-config.loader.ts: tier defaults, then overrides) and the
// @RequiresModule controllers, whose route prefixes name the matching
// Baukasten nodes (so a row reads "Chat" like the bar chart, not "chat").
import { isKey, tHtml, type Key } from "./i18n";

// a text that follows the language switch (same as graph.ts's i18n())
const i18n = (key: Key) => `<span data-i18n="${key}">${tHtml(key)}</span>`;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
// read by screen readers only (the visible sign is aria-hidden)
const sr = (key: Key) => `<span class="xc-sr" data-i18n="${key}">${tHtml(key)}</span>`;

// --- endpoints per module ---

type BaukastenJson = {
  meta: { routeCount: number; underLoadCount: number };
  nodes: { label: string; count: number; routes: { underLoad: boolean }[] }[];
};

function endpoints({ meta, nodes }: BaukastenJson) {
  const rows = nodes
    .map((n) => ({ label: n.label, count: n.count, load: n.routes.filter((r) => r.underLoad).length }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  const max = rows[0]?.count ?? 1;
  // the track is as long as the module (against the biggest), the fill is
  // the tested share of that track; anything above 0 keeps 2px visible
  const pct = (v: number, of: number) => (v <= 0 ? "0px" : `max(2px, ${(v / of) * 100}%)`);
  const items = rows.map(
    (r) => `<li class="xc-bar">
      <span class="xc-bar-name">${esc(r.label)}</span>
      <span class="xc-bar-cell" aria-hidden="true"><span class="xc-bar-track" style="--w: ${pct(r.count, max)}"><span class="xc-bar-fill" style="--w: ${pct(r.load, r.count)}"></span></span></span>
      <span class="xc-bar-val">${r.load}<span aria-hidden="true"> / </span>${sr("num.of")}${r.count}</span>
    </li>`,
  );
  return `<h5>${i18n("xc.endpoints.title")}</h5>
    <p class="xc-cap"><b>${meta.routeCount}</b> ${i18n("xc.endpoints.total")} <b>${meta.underLoadCount}</b> ${i18n("xc.endpoints.load")}</p>
    <p class="xc-legend" aria-hidden="true"><span class="xc-key xc-key--load"></span>${i18n("xc.legend.load")} <span class="xc-key"></span>${i18n("xc.legend.rest")}</p>
    <ul class="xc-bars" aria-label="${tHtml("xc.endpoints.list")}" data-i18n-attr="aria-label:xc.endpoints.list">${items.join("")}</ul>`;
}

// --- which tenant uses which module ---

type TenantsJson = {
  modules: { id: string; nodes: string[] }[];
  tenants: { slug: string; name: string; tier: string; modules: string[] }[];
};

function tenants({ modules, tenants }: TenantsJson) {
  const head = tenants.map((t) => `<th scope="col">${esc(t.name)}<small>${esc(t.tier)}</small></th>`).join("");
  const rows = modules.map((m) => {
    // a feature module that spans several Baukasten nodes ("hidden": Badge,
    // Beef, Coin, Teeth) lists them all, its config key small below
    const name = m.nodes.length ? m.nodes.map(esc).join(" · ") : esc(m.id);
    const key = m.nodes.length > 1 || !m.nodes.length ? `<small>${esc(m.id)}</small>` : "";
    const cells = tenants
      .map((t) => (t.modules.includes(m.id)
        ? `<td class="is-on"><span aria-hidden="true">✓</span>${sr("xc.yes")}</td>`
        : `<td><span aria-hidden="true">–</span>${sr("xc.no")}</td>`))
      .join("");
    return `<tr><th scope="row">${name}${key}</th>${cells}</tr>`;
  });
  // the scroll box takes focus so a keyboard can scroll it on a phone
  return `<h5 id="xc-tenants-title">${i18n("xc.tenants.title")}</h5>
    <div class="xc-scroll" role="region" tabindex="0" aria-labelledby="xc-tenants-title">
      <table class="xc-matrix">
        <thead><tr><th scope="col">${i18n("xc.tenants.module")}</th>${head}</tr></thead>
        <tbody>${rows.join("")}</tbody>
      </table>
    </div>
    <p class="xc-note">${i18n("xc.tenants.note")}</p>`;
}

// --- security ---

// security.json is written by hand (no script): every area lists its commit
// hashes, every item its file:line / commit sources. Source is the public
// repo github.com/Saos-EBB/YourBrand, branch origin/fix/security-from-myweblib
// at d5c628f (the commit the other two blocks use), compared to origin/main before the merge (18c19df); merged into main on 2026-12-01.
// Only fixed findings are on it, described as "what was wrong → the fix".
type SecurityJson = {
  areas: { id: string; commits: string[] }[];
  items: { id: string; sources: string[] }[];
};

function security({ areas, items }: SecurityJson) {
  // the count is the length of the hash list, so the JSON can't disagree with itself
  const rows = areas.map((a) => ({ id: a.id, count: a.commits.length })).sort((a, b) => b.count - a.count);
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  const max = rows[0]?.count ?? 1;
  // same bar row as "endpoints" (one track per area, length against the
  // biggest), but the whole track is filled: there's no second share here
  const bars = rows.map(
    (r) => `<li class="xc-bar">
      <span class="xc-bar-name">${i18n(`xc.sec.area.${r.id}` as Key)}</span>
      <span class="xc-bar-cell" aria-hidden="true"><span class="xc-bar-track" style="--w: ${(r.count / max) * 100}%"><span class="xc-bar-fill" style="--w: 100%"></span></span></span>
      <span class="xc-bar-val">${r.count}</span>
    </li>`,
  );
  // an item without a "was" key is a measure, not a fixed finding: then
  // only the fix shows (rate limits, browser headers, uploads)
  const list = items.map(({ id }) => {
    const was = isKey(`xc.sec.${id}.was`)
      ? `<span class="xc-was">${i18n(`xc.sec.${id}.was` as Key)}</span> <span class="dec-arrow" aria-hidden="true">→</span> `
      : "";
    return `<div><dt>${i18n(`xc.sec.${id}.layer` as Key)}</dt><dd>${was}<b>${i18n(`xc.sec.${id}.fix` as Key)}</b></dd></div>`;
  });
  return `<h5>${i18n("xc.sec.title")}</h5>
    <p class="xc-cap"><b>${total}</b> ${i18n("xc.sec.commits")}</p>
    <ul class="xc-bars xc-bars--tight" aria-label="${tHtml("xc.sec.list")}" data-i18n-attr="aria-label:xc.sec.list">${bars.join("")}</ul>
    <p class="xc-sub">${i18n("xc.sec.fixes")}</p>
    <dl class="xc-sec">${list.join("")}</dl>
    <p class="xc-note">${i18n("xc.sec.note")}</p>`;
}

/** name (data-chart) → loads its JSON and builds the markup */
const CHARTS: Record<string, () => Promise<string>> = {
  endpoints: async () => endpoints((await import("../../data/graphs/baukasten.json")).default as BaukastenJson),
  tenants: async () => tenants((await import("../../data/graphs/tenants.json")).default as TenantsJson),
  security: async () => security((await import("../../data/graphs/security.json")).default as SecurityJson),
};

/** Fills a host <div data-chart="…">; once (a second call does nothing). */
export async function loadChart(host: HTMLElement) {
  if (host.dataset.chartState) return;
  const build = CHARTS[host.dataset.chart!];
  if (!build) return;
  host.dataset.chartState = "loading";
  host.innerHTML = await build();
  host.dataset.chartState = "done";
}
