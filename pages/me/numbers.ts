// Every number of the #projekte section in one place (konzept-projekte.md 5a).
// Source: docs/numbers-recon.md (and the step-1 handoff), nothing estimated.
//
// Rules (konzept 5b/5c), applied by projects.ts:
// - live, only status "belegt" is shown; in `npm run dev` the rest appears
//   as a marked placeholder
// - a panel's number bar (X-ray layer) needs at least 2 "belegt" values,
//   otherwise it is left out entirely
// - a panel's teaser (manga layer) is its first "belegt" number in this
//   array, otherwise its SFX word (panels.ts)
// - `mangaBar`: the entry also shows in the manga layer, under the teaser, as
//   a small before → after bar pair (fills the room the narrow panels have
//   next to a big one). Only "belegt", never the teaser itself, and only when
//   `from` and `value` both read as numbers ("~75" counts, "3–4 min" doesn't)
//   in units that can be compared (MB vs KB yes, ms vs req/s no). It stays in
//   the X-ray number bar as well.
// - under every number in the X-ray layer: date + environment, small
//
// The order in the array is the display order. A panel id that has no panel
// in index.html simply shows nothing until the panel exists.
import type { Key } from "./i18n";

/** A number (formatted per language, never rounded) or a text shown verbatim ("~75", "3–4 min"). */
export type Amount = number | string;

export type Status = "belegt" | "widersprüchlich" | "fehlt";

export type NumberEntry = {
  id: string;
  /** data-panel of the panel it belongs to (index.html) */
  panel: string;
  /** what the number is, a dictionary key (num.*) */
  labelKey: Key;
  /** before → after: the "before" side; leave out for a single value */
  from?: Amount;
  /** unit of `from` when it differs from `unit` (34 MB → 11 KB) */
  fromUnit?: string;
  /** the value (after); null while it is missing */
  value: Amount | null;
  /** "39 of 71": the total */
  of?: number;
  /** unit as written, language-neutral (req/s, ms, s, %, Bytes …); "" for none */
  unit: string;
  /** where the number comes from (commit, file:line), shown as a tooltip in dev only */
  source: string;
  /** when it was measured or counted, as written in the recon */
  date: string;
  /** where it was measured, a dictionary key (num.env.*) */
  env: Key;
  status: Status;
  /** only the teaser, not part of the panel's number bar */
  teaserOnly?: boolean;
  /** also a before → after bar pair in the manga layer, under the teaser (rules above) */
  mangaBar?: true;
};

export const NUMBERS: NumberEntry[] = [
  // --- YourBrand double page: the teaser under its title ---
  {
    id: "yb-concurrent", panel: "yourbrand", labelKey: "num.concurrent", teaserOnly: true,
    from: 7000, value: 22500, unit: "User",
    source: "YBalt backend/scripts/loadtest/k6/k6-logs/compare-20261201-032959 (phases.log, sweetspot-*/results.tsv); docs/perf/2026-12-01-lasttest-gleichzeitige-user.md; Branch perf/scale-10k @ e12a7c2 (nicht gemergt)",
    date: "2026-12-01", env: "num.env.laptopK6Branch", status: "belegt",
  },
  {
    id: "yb-capacity", panel: "yourbrand", labelKey: "num.ybCapacity", teaserOnly: true,
    from: 500, value: 1400, unit: "req/s",
    source: "YBalt audit.html:90-91; a587999; 785f347",
    date: "2026-10-27 → 2026-10-28", env: "num.env.laptopSameHost", status: "belegt",
  },

  // --- Baukasten ---
  {
    id: "yb-commits", panel: "baukasten", labelKey: "num.commits",
    value: 600, unit: "",
    source: "git log (YBalt), recon Baukasten/Commit-Historie",
    date: "2026-11-30", env: "num.env.open", status: "belegt",
  },
  {
    id: "yb-endpoints", panel: "baukasten", labelKey: "num.endpoints",
    value: 198, unit: "",
    source: "Route-Decorators auf d5c628f",
    date: "2026-11-28", env: "num.env.open", status: "belegt",
  },
  {
    id: "yb-admin-routes", panel: "baukasten", labelKey: "num.adminRoutes",
    value: 16, unit: "",
    source: "201df20",
    date: "2026-08-03", env: "num.env.ltStack", status: "belegt",
  },

  // --- DB & SQL ---
  {
    id: "db-notifications", panel: "db", labelKey: "num.notifications",
    from: 20, value: 0.7, unit: "ms",
    source: "8e3771e",
    date: "2026-10-28", env: "num.env.ltStack", status: "belegt",
  },
  {
    id: "db-fk-index", panel: "db", labelKey: "num.fkNoIndex", mangaBar: true,
    from: 39, value: 0, of: 71, unit: "",
    source: "backend/README.md:830 (Audit 2026-10-27); backend/migrations/014_fk_missing_indexes.sql (0904cd0)",
    date: "2026-10-27", env: "num.env.open", status: "belegt",
  },
  {
    id: "db-media-pending", panel: "db", labelKey: "num.mediaPending", mangaBar: true,
    from: 34, fromUnit: "MB", value: 11, unit: "KB",
    source: "0904cd0",
    date: "2026-10-27", env: "num.env.testRows", status: "belegt",
  },

  // --- Lastgenerator ---
  {
    id: "lt-generator", panel: "loadtest", labelKey: "num.generator",
    from: "~75", value: 1400, unit: "req/s",
    source: "LT engine/cpp/README.md:3-8; YB1 loadtest/series-5.9.md:48",
    date: "2026-10-22 → 2026-11-13", env: "num.env.laptop", status: "belegt",
  },
  {
    id: "lt-stack", panel: "loadtest", labelKey: "num.stack", mangaBar: true,
    from: 500, value: 1400, unit: "req/s",
    source: "YBalt audit.html:90-91; a587999; 785f347",
    date: "2026-10-27 → 2026-10-28", env: "num.env.laptopSameHost", status: "belegt",
  },
  {
    id: "lt-concurrent", panel: "loadtest", labelKey: "num.concurrent", mangaBar: true,
    from: 7000, value: 22500, unit: "User",
    source: "YBalt backend/scripts/loadtest/k6/k6-logs/compare-20261201-032959 (phases.log, sweetspot-*/results.tsv); docs/perf/2026-12-01-lasttest-gleichzeitige-user.md; Branch perf/scale-10k @ e12a7c2 (nicht gemergt)",
    date: "2026-12-01", env: "num.env.laptopK6Branch", status: "belegt",
  },
  {
    id: "lt-under-load", panel: "loadtest", labelKey: "num.underLoad",
    value: 100, of: 198, unit: "",
    source: "data/graphs/baukasten.json (YourBrand d5c628f × loadtest endpoints.tsv)",
    date: "2026-10-23", env: "num.env.codeVsCatalog", status: "belegt",
  },
  {
    id: "lt-budgets", panel: "loadtest", labelKey: "num.budgets",
    value: "100 / 500 / 1500", unit: "ms",
    source: "LT targets/yourbrand/target.sh:75-78",
    date: "[KEVIN: Datum]", env: "num.env.open", status: "belegt",
  },

  // --- TschoBBo ---
  // vorher: Datum des Commits fc16903 in JoBBoT, der „~3-4 Min“ ins README brachte (README.md:79-82); kein eigenes Messdatum.
  {
    id: "tb-per-application-before", panel: "tschobbo", labelKey: "num.perApplicationBefore", teaserOnly: true,
    from: "3–4 min", value: 57.84, unit: "s",
    source: "JB README.md:82; IJ data/fullsend-monitor-2026-11-15",
    date: "2026-07-04 → 2026-11-15", env: "num.env.tschobboBefore", status: "belegt",
  },
  {
    id: "tb-per-application", panel: "tschobbo", labelKey: "num.perApplication",
    value: 57.84, unit: "s",
    source: "IJ data/fullsend-monitor-2026-11-15 (ereignisse.log, verlauf.log)",
    date: "2026-11-15", env: "num.env.tschobboGemma", status: "belegt",
  },
  {
    id: "tb-sent", panel: "tschobbo", labelKey: "num.sent",
    value: 464, unit: "",
    source: "jq status \"gesendet\" über IJ data/jobs",
    date: "2026-11-30", env: "num.env.local", status: "belegt",
  },
  {
    id: "tb-filter", panel: "tschobbo", labelKey: "num.filter",
    value: 92, unit: "%",
    source: "IJ data/filter-bench/results.md:19-21",
    date: "2026-10-19/20", env: "num.env.nimble", status: "belegt",
  },

  // Kevin's own figures (2026-12-01), not derivable from files. Teaser-only so
  // the number bar keeps its 3 values (konzept 4a). Backed by files:
  // 535 cover letters (instantJobbot data/anschreiben/*.md without test/, pdf/,
  // log, backup-*; lower bound, older ones were overwritten) and 4 models
  // (Gemma 4 26B, Mistral Small 3.2 24B, Qwen3-0.6B, Bespoke Nimble 9B;
  // config/llama-models.ini, data/*bench*/results.md, docs/build-log.md).
  {
    id: "tb-letters", panel: "tschobbo", labelKey: "num.letters", teaserOnly: true,
    value: 800, unit: "",
    source: "Kevin, 2026-12-01 (eigene Angabe)",
    date: "2026-12-01", env: "num.env.local", status: "belegt",
  },
  {
    id: "tb-models", panel: "tschobbo", labelKey: "num.models", teaserOnly: true,
    value: 6, unit: "",
    source: "Kevin, 2026-12-01 (eigene Angabe)",
    date: "2026-12-01", env: "num.env.local", status: "belegt",
  },
  {
    id: "tb-fullsend", panel: "tschobbo", labelKey: "num.fullsend", teaserOnly: true,
    value: 79, unit: "",
    source: "IJ data/fullsend-monitor-2026-11-15 (verlauf.log \"Ende: 79 gesendet/Postausgang\", gesendet.log 79 Zeilen)",
    date: "2026-11-15", env: "num.env.local", status: "belegt",
  },

  // --- kev.dev ---
  {
    id: "kd-cloth", panel: "kevdev", labelKey: "num.cloth",
    from: 33, value: 16.8, unit: "ms",
    source: "1e4ac88",
    date: "2026-10-28", env: "num.env.desktopProfile", status: "belegt",
  },
  {
    id: "kd-skull", panel: "kevdev", labelKey: "num.skull",
    from: 1928000, value: 361179, unit: "Bytes",
    source: "7fcbab0",
    date: "2026-10-31", env: "num.env.open", status: "belegt",
  },
  // Core Web Vitals of /me: measured in step 7
  { id: "kd-lcp", panel: "kevdev", labelKey: "num.lcp", value: null, unit: "s", source: "", date: "[KEVIN: Datum]", env: "num.env.open", status: "fehlt" },
  { id: "kd-cls", panel: "kevdev", labelKey: "num.cls", value: null, unit: "", source: "", date: "[KEVIN: Datum]", env: "num.env.open", status: "fehlt" },
  { id: "kd-inp", panel: "kevdev", labelKey: "num.inp", value: null, unit: "ms", source: "", date: "[KEVIN: Datum]", env: "num.env.open", status: "fehlt" },
];

/** A text that is still an open placeholder for Kevin. */
export const isOpen = (s: string) => s.includes("[KEVIN");

/** All entries of a panel, in display order. */
const ofPanel = (panel: string) => NUMBERS.filter((n) => n.panel === panel);

/** The panel's teaser: its first "belegt" number, or null (then the SFX word). */
export const teaserOf = (panel: string) => ofPanel(panel).find((n) => n.status === "belegt") ?? null;

// --- the bar pairs in the manga layer (`mangaBar`) ---

/** An amount as a plain number for a bar length: "~75" → 75; text that isn't a number → null. */
export const numeric = (a: Amount | null | undefined) => {
  if (a === null || a === undefined) return null;
  if (typeof a === "number") return a;
  const n = Number(a.replace("~", "").trim());
  return a.trim() !== "" && Number.isFinite(n) ? n : null;
};

/** Units that only differ by a factor, to compare 34 MB with 11 KB (decimal prefixes). */
const UNIT_FACTOR: Record<string, number> = { Bytes: 1, B: 1, KB: 1e3, MB: 1e6, GB: 1e9, µs: 1e-3, ms: 1, s: 1e3 };

/** Before and after in the same base unit, or null when they can't be compared. */
export function barPair(n: NumberEntry): { from: number; to: number } | null {
  const from = numeric(n.from), to = numeric(n.value);
  if (from === null || to === null) return null;
  const fromUnit = n.fromUnit ?? n.unit;
  if (fromUnit === n.unit) return { from, to }; // same unit: nothing to convert
  const a = UNIT_FACTOR[fromUnit], b = UNIT_FACTOR[n.unit];
  return a && b ? { from: from * a, to: to * b } : null;
}

/** The manga layer's bar pairs: flagged, "belegt", comparable, and not already the teaser. */
export const mangaBarsOf = (panel: string) => {
  const teaser = teaserOf(panel);
  return ofPanel(panel).filter((n) => n.mangaBar && n.status === "belegt" && n !== teaser && barPair(n));
};

/** The entries of the panel's number bar: live only "belegt", in dev all (the others get marked). */
export const barOf = (panel: string, dev: boolean) =>
  ofPanel(panel).filter((n) => !n.teaserOnly && (dev || n.status === "belegt"));

/** Minimum rule: the bar shows up only from 2 "belegt" values on. */
export const MIN_BAR = 2;
export const barIsLive = (panel: string) => barOf(panel, false).length >= MIN_BAR;
