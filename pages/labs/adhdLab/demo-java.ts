// LAB: the console behind the demo section's Java mini games (demos.ts).
// The same parts as the main page's Grundlagen widget (grundlagen.ts):
// CheerpJ through java-runner.ts, the ANSI terminal from terminal.ts, the
// same per-game keypads — but one console that any of the games is started
// in, without the widget's three-column layout. Its own chunk: imported on
// the first "Start", never on page view (the Pokémon data files ride along).
//
// The programs are the bootcamp originals; their console output stays German.

import { runJava, warmUp, writeFiles, type JavaProcess } from "../../../src/projects/widgets/java-runner";
import { Terminal } from "../../../src/projects/widgets/terminal";
import { UI } from "../../../src/i18n/ui";

import pokemonRaw from "../../../java/src/Persistierung/PokemonRawData?raw";
import attackRaw from "../../../java/src/Persistierung/AttackRawData?raw";
import effectivenessRaw from "../../../java/src/Persistierung/EffectivenessRawData?raw";

// What each program accepts, nothing else (as in grundlagen.ts). max = the
// longest valid input; a word key replaces the whole line.
const KEYPADS: Record<string, { keys: string[]; max?: number; typing?: boolean }> = {
  zahlenraten: { keys: [..."1234567890"], max: 3 },
  mastermind: { keys: ["1", "2", "3", "4", "5", "6"], max: 4 },
  minesweeper: { keys: [..."ABCDEFGHIJ", ..."0123456789"], max: 2 },
  pokemon: { keys: [..."1234567890", "true", "false"], typing: true },
};

const FILES: Record<string, Record<string, string>> = {
  pokemon: {
    "Pkmn/src/Persistierung/PokemonRawData": pokemonRaw,
    "Pkmn/src/Persistierung/AttackRawData": attackRaw,
    "Pkmn/src/Persistierung/EffectivenessRawData": effectivenessRaw,
  },
};

export interface JavaConsole {
  play(id: string): void;
  stop(): void;
}

// box holds the console's markup from demos.ts: .dxj-out, .dxj-in, .dxj-keys, .dxj-status.
export function createConsole(box: HTMLElement): JavaConsole {
  const out = box.querySelector<HTMLElement>(".dxj-out")!;
  const form = box.querySelector<HTMLFormElement>(".dxj-in")!;
  const input = form.querySelector<HTMLInputElement>("input")!;
  const keys = box.querySelector<HTMLElement>(".dxj-keys")!;
  const status = box.querySelector<HTMLElement>(".dxj-status")!;
  const term = new Terminal(out);
  let process: JavaProcess | null = null;
  let active = "";
  let runId = 0;

  const setInput = (on: boolean) => {
    input.disabled = !on;
    if (!on) input.value = "";
    keys.querySelectorAll("button").forEach((b) => (b.disabled = !on));
  };

  const renderKeys = (id: string) => {
    const pad = KEYPADS[id];
    keys.hidden = !pad;
    input.inputMode = pad && !pad.typing ? "none" : "text";
    if (!pad) return;
    keys.dataset.pad = id;
    keys.innerHTML =
      pad.keys.map((k) => `<button type="button" class="gk${k.length > 1 ? " gk--word" : ""}" data-key="${k}">${k}</button>`).join("") +
      `<button type="button" class="gk gk--ctl" data-key="back" aria-label="${UI.gKeyBack}">⌫</button>` +
      `<button type="button" class="gk gk--ctl" data-key="clear">${UI.gKeyClear}</button>` +
      `<button type="button" class="gk gk--enter" data-key="enter">${UI.gKeyEnter} ↵</button>`;
    keys.querySelectorAll("button").forEach((b) => (b.disabled = input.disabled));
  };

  keys.addEventListener("click", (e) => {
    const key = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-key]")?.dataset.key;
    if (!key || input.disabled) return;
    const pad = KEYPADS[active];
    if (key === "enter") {
      if (input.value) form.requestSubmit();
      return;
    }
    if (key === "back") input.value = input.value.slice(0, -1);
    else if (key === "clear") input.value = "";
    else if (key.length > 1) input.value = key;
    else if (!pad?.max || input.value.length < pad.max) input.value += key;
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!process) return;
    const line = input.value;
    input.value = "";
    term.write(line + "\n");
    term.follow();
    process.sendLine(line);
  });

  async function play(id: string) {
    const run = ++runId;
    active = id;
    process?.stop();
    process = null;
    term.clear();
    setInput(false);
    renderKeys(id);
    box.dataset.state = "loading";
    const t0 = Date.now();
    let loading = true;
    const tick = () => {
      if (run !== runId) return done();
      status.textContent = UI.gLoading(Math.round((Date.now() - t0) / 1000));
    };
    const ticker = setInterval(tick, 1000);
    function done() {
      if (!loading) return;
      loading = false;
      clearInterval(ticker);
      if (run === runId) status.textContent = "";
    }
    tick();
    try {
      if (FILES[id]) await writeFiles(FILES[id]);
      const started = await runJava(id, {
        onOutput: (text) => {
          if (run !== runId) return;
          done();
          box.dataset.state = "running";
          term.write(text);
        },
        onExit: (code) => {
          if (run !== runId) return;
          done();
          term.write(`\n${UI.gExit(code)}\n`);
          process = null;
          setInput(false);
          box.dataset.state = "ended";
        },
      });
      if (run !== runId) {
        started.stop();
        return;
      }
      process = started;
      setInput(true);
      input.focus({ preventScroll: true });
    } catch (e) {
      done();
      if (run !== runId) return;
      status.textContent = e instanceof Error ? e.message : UI.gStartError;
      box.dataset.state = "ended";
    }
  }

  void warmUp().catch(() => {});
  return {
    play: (id) => void play(id),
    stop() {
      runId++;
      process?.stop();
      process = null;
      setInput(false);
      status.textContent = "";
      box.dataset.state = "ended";
    },
  };
}
