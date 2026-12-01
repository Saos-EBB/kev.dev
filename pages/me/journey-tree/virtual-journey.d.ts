// "virtual:journey": data/journey/history.json, sanitized (vite.config.ts,
// plugin "journey-tree"; shape: JourneyData in ./data.ts, cast in render.ts).
declare module "virtual:journey" {
  const data: unknown;
  export default data;
}
