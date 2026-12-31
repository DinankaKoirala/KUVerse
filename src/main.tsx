import { keys, matches } from "./shortcuts";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  Timer,
  MapPin,
  Settings2,
  UserRound,
  PawPrint,
  Map as MapIcon,
  Video,
  Expand,
  ArrowUp,
  ArrowDown,
  Rocket,
  Footprints,
  ChevronDown,
  Check,
  Terminal,
  RotateCcw,
  X,
  Route,
  Mouse,
  ChevronRight,
  Layers,
} from "lucide-react";
import { start } from "./engine";
import { CampusMap } from "./Map";
import { command, patch, reset, useSettings } from "./settings";
import { worlds, places, type Place } from "./types";
import type { World, Player, Stats } from "./types";
import "@fontsource-variable/manrope";
import "./style.css";
import "./interface.css";
type Panel = "Map" | "Character" | "Settings" | "Console" | null;
type Engine = Awaited<ReturnType<typeof start>>;
function nextCamera() {
  const camera = useSettings.getState().camera;
  patch({
    camera:
      camera === "third" ? "first" : camera === "first" ? "overhead" : "third",
  });
}
function Compass({ yaw }: { yaw: number }) {
  const deg = (yaw * 180) / Math.PI;
  return (
    <div className="compass">
      {Array.from({ length: 19 }, (_, i) => {
        const n = Math.round(deg / 7.5) + i - 9,
          angle = n * 7.5 - deg,
          label = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][
            (((n % 48) + 48) % 48) / 6
          ];
        return (
          <span key={n} style={{ left: 50 + angle * 0.87 + "%" }}>
            {label || <i />}
          </span>
        );
      })}
      <b />
    </div>
  );
}
function SpeedControl() {
  const jumpHeight = useSettings((s) => s.jumpHeight);
  const speed = useSettings((s) => s.speed);
  return (
    <div className="speedControl">
      <label>
        Movement speed <strong>{speed}×</strong>
        <input
          aria-label="Movement speed"
          type="range"
          min=".5"
          max="12"
          step=".5"
          value={speed}
          onChange={(e) => patch({ speed: +e.target.value })}
        />
      </label>
      <div className="choices">
        {[1, 2, 4, 8, 12].map((v) => (
          <button
            key={v}
            aria-pressed={speed === v}
            onClick={() => patch({ speed: v })}
          >
            {v}×
          </button>
        ))}
      </div>
      <label>
        Jump height <strong>{jumpHeight}×</strong>
        <input
          aria-label="Jump height"
          type="range"
          min="1"
          max="24"
          step=".5"
          value={jumpHeight}
          onChange={(e) => patch({ jumpHeight: +e.target.value })}
        />
      </label>
      <p>Best times count at 1× speed and 1× jump height.</p>
    </div>
  );
}
function Options({
  open,
  home,
}: {
  open: (s: Panel) => void;
  home: () => void;
}) {
  const s = useSettings();
  const toggle = (
    label: string,
    k: "auto" | "stats" | "walkers" | "atmosphere" | "pbr",
  ) => (
    <label>
      {label}
      <input
        type="checkbox"
        checked={s[k]}
        onChange={(e) => patch({ [k]: e.target.checked })}
      />
    </label>
  );
  const slider = (
    label: string,
    k: "distance" | "resolution" | "count",
    min: number,
    max: number,
    step: number,
    unit: string,
  ) => (
    <label className="slider">
      <div>
        {label}
        <strong>
          {Math.round(s[k] * (k === "resolution" ? 100 : 1))}
          {unit}
        </strong>
      </div>
      <input
        type="range"
        {...{ min, max, step }}
        value={s[k]}
        onChange={(e) => patch({ [k]: Number(e.target.value) })}
      />
    </label>
  );
  const select = (
    label: string,
    k: "fpsLimit" | "lighting" | "shadows" | "animations",
    values: (string | number)[],
  ) => (
    <label>
      {label}
      <select
        value={s[k]}
        onChange={(e) =>
          patch({ [k]: k === "fpsLimit" ? +e.target.value : e.target.value })
        }
      >
        {values.map((v) => (
          <option key={v} value={v}>
            {v || "Unlimited"}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <>
      <div className="prefHeading">
        <h3>Color mode</h3>
        <button className="action" onClick={reset}>
          <RotateCcw />
          Reset settings
        </button>
      </div>
      <div className="choices">
        {(["Classic", "Anime", "Sunset", "Mist"] as const).map((palette) => (
          <button
            key={palette}
            aria-pressed={s.palette === palette}
            onClick={() => patch({ palette })}
          >
            {palette}
          </button>
        ))}
      </div>
      {toggle("Campus pedestrians", "walkers")}
      {s.walkers && (
        <>
          {slider("Pedestrian limit", "count", 1, 30, 1, "")}{" "}
          {s.preset === "medium" && s.count > 10 && (
            <p>Medium shows up to 10 pedestrians.</p>
          )}
        </>
      )}
      <SpeedControl />
      <h3>Graphics</h3>
      <div className="choices">
        {(["potato", "low", "medium", "high", "custom"] as const).map((v) => (
          <button
            key={v}
            aria-pressed={s.preset === v}
            onClick={() => patch({ preset: v, auto: false })}
          >
            {v === "potato" ? "Basic" : v}
          </button>
        ))}
      </div>
      {s.preset === "potato" ? (
        <p>Basic uses basic lighting and surfaces.</p>
      ) : (
        <>
          {toggle("Daylight and haze", "atmosphere")}
          {toggle("Detailed surfaces", "pbr")}
        </>
      )}
      {toggle("Auto quality", "auto")}
      {toggle("Performance stats", "stats")}
      {select("Frame limit", "fpsLimit", [30, 45, 60, 0])}
      {slider("Resolution", "resolution", 0.4, 1, 0.05, "%")}
      {slider("View distance", "distance", 30, 300, 10, " m")}
      {select("Lighting", "lighting", ["basic", "dynamic"])}
      {select("Shadows", "shadows", ["off", "low", "high"])}
      {select("Animations", "animations", ["basic", "full"])}
      <button className="action" onClick={() => open("Console")}>
        <Terminal /> Developer console <ChevronRight />
      </button>
      <button className="action" onClick={home}>
        <MapPin />
        Restart course
      </button>
      <p>
        Buildings are based on campus photographs. The KU topographic sheet sets
        their positions.
      </p>
    </>
  );
}
function Console() {
  const [log, set] = useState([
    "Try /graphics potato, /fps on or /reset settings.",
  ]);
  return (
    <>
      <div className="log">
        {log.map((l, i) => (
          <div key={i}>{l}</div>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget.elements.namedItem(
            "cmd",
          ) as HTMLInputElement;
          set([...log.slice(-4), f.value, command(f.value)]);
          f.value = "";
        }}
      >
        <input
          name="cmd"
          aria-label="Command"
          autoFocus
          autoComplete="off"
          placeholder="/graphics low"
        />
        <button>Run</button>
      </form>
    </>
  );
}
const w = !location.search.includes("grounds")
  ? worlds.library
  : worlds.grounds;
const other = w.id === "library" ? worlds.grounds : worlds.library;
function swap() {
  const u = new URL(location.href);
  u.search = "?area=" + other.id;
  location.assign(u.href);
}
function clock(value: number) {
  return (
    Math.floor(value / 60) +
    ":" +
    String(Math.floor(value % 60)).padStart(2, "0") +
    "." +
    (Math.floor(value * 10) % 10)
  );
}
const portrait: Place = {
  name: "Library portrait",
  pos: [86.5, -122],
  look: [86, -98],
};
function App() {
  const [destination, setDestination] = useState<Place>();
  const [error, setError] = useState("");
  const [intro, setIntro] = useState(true);
  const play = (roam = false) => {
    game.current?.play(roam);
    setIntro(false);
  };
  const ref = useRef<HTMLCanvasElement>(null),
    game = useRef<Engine | null>(null);
  const [data, setData] = useState<{ w: World; p: Player; s: Stats }>(),
    [panel, open] = useState<Panel>(null);
  const settings = useSettings(),
    p = data?.p,
    s = data?.s;
  useEffect(() => {
    let active = true;
    const shell = document.getElementById("boot")!;
    const panel = document.getElementById("root")!;
    const label = document.getElementById("stage")!;
    const pc = document.getElementById("pc")!;
    const meter = shell.querySelector<HTMLElement>(".meter")!;
    const bar = meter.querySelector("i")!;
    const progress = async (value: number, text: string) => {
      if (!active) return;
      label.textContent = text;
      pc.textContent = value + "%";
      bar.style.width = value + "%";
      meter.setAttribute("aria-valuenow", String(value));
      // Let the browser present the milestone before starting the next GPU or CPU job.
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
    };
    async function load() {
      await progress(6, "Starting 3D graphics");
      if (!active) return;
      const engine = await start(
        ref.current!,
        w,
        (p, s) => {
          if (active) setData({ w, p, s });
        },
        progress,
      );
      if (!active) {
        engine.dispose();
        return;
      }
      game.current = engine;
      engine.pause(true);
      await progress(100, "Ready");
      if (!active) return;
      // Keep the handoff legible on warm starts. Progress reflects completed work.
      const motion = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!motion)
        await new Promise((resolve) =>
          setTimeout(resolve, Math.max(120, 1200 - performance.now())),
        );
      if (!active) return;
      shell.classList.add("done");
      panel.inert = false;
      patch({ character: "dog", camera: "third" });
      if (!location.search.includes("area=")) {
        play(true);
        engine.teleport(portrait);
      }
      engine.pause(false);
      setTimeout(() => shell.remove(), motion ? 0 : 460);
    }
    load().catch((error) => {
      if (!active) return;
      console.error(error);
      label.textContent = String(error).match(/WebGL/i)
        ? "Enable WebGL 2 or try another browser."
        : "Reopen the KUVerse game file and try again.";
      pc.hidden = meter.hidden = true;
      shell.querySelector<HTMLElement>(".hint")!.hidden = true;
      const retry = document.getElementById("retry")!;
      retry.hidden = false;
      retry.focus();
    });
    return () => {
      active = false;
      game.current?.dispose();
    };
  }, []);
  useEffect(() => {
    game.current?.pause(!!panel);
    function key(e: KeyboardEvent) {
      if (document.getElementById("root")?.inert) return;
      if (intro) {
        if (e.code === "Enter" && !e.repeat && e.target === document.body)
          play(false);
        return;
      }
      if (e.code === "Escape") {
        open(null);
        return;
      }
      if (
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      )
        return;
      const target =
        e.code === "Backquote"
          ? "Console"
          : (["Map", "Character", "Settings"] as const).find((p) =>
              matches(e.code, p),
            );
      if (target) {
        e.preventDefault();
        open(panel === target ? null : target);
      }
      if (!panel && matches(e.code, "view")) nextCamera();
      if (!panel && matches(e.code, "restart")) game.current?.respawn();
      if (
        !panel &&
        ["Equal", "Minus", "NumpadAdd", "NumpadSubtract"].includes(e.code)
      ) {
        const s = useSettings.getState().speed;
        patch({
          speed:
            s +
            (e.code === "Equal" || e.code === "NumpadAdd" ? 1 : -1) *
              (s < 2 ? 0.5 : 1),
        });
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [panel, intro]);
  const icon = (
    label: string,
    key: string,
    node: ReactNode,
    fn: () => void,
  ) => (
    <button
      className="icon glass"
      aria-label={label}
      aria-keyshortcuts={key}
      title={label + (key ? " (" + key + ")" : "")}
      onClick={fn}
    >
      {node}
      {key && <kbd>{key}</kbd>}
    </button>
  );
  const finished = p && p.checkpoint === w.route.length;
  const free = p?.checkpoint === 0;
  const go = (target: Place) => {
    if (game.current?.teleport(target)) {
      setDestination(undefined);
      setError("");
      open(null);
    } else setError("Choose open ground inside the campus boundary.");
  };
  const restart = () => {
    game.current?.respawn();
    open(null);
  };
  const roam = () => {
    game.current?.free();
    open(null);
  };
  return (
    <main className={intro ? "intro" : ""}>
      {intro && (
        <section className="lobby">
          <div className="identity">
            KU<span>Verse</span>
          </div>
          <div className="launch">
            <strong>KATHMANDU UNIVERSITY &nbsp; / &nbsp; DHULIKHEL</strong>
            <h1>{w.course}</h1>
            <div className="line">
              <Route size={18} />
              {w.names.length} checkpoints <i />{" "}
              {Math.round(
                w.route
                  .slice(1)
                  .reduce(
                    (acc, [x, z], i) =>
                      acc + Math.hypot(x - w.route[i][0], z - w.route[i][1]),
                    0,
                  ),
              )}{" "}
              m{" "}
              {!!p?.best && (
                <span>{p.best > 0 ? " · Best " + clock(p.best) : ""}</span>
              )}
            </div>
            <div className="launchActions">
              <button onClick={() => play(false)}>
                Start run <ChevronRight size={20} />
              </button>
              <button onClick={() => play(true)}>Free roam</button>
            </div>
            <button
              className="location"
              onClick={() => {
                patch({ character: "student" });
                play(true);
              }}
            >
              <PawPrint />
              Walk with dog
            </button>
            <button className="location" onClick={swap}>
              <Layers size={17} /> Switch to {other.title}
            </button>
          </div>
          <small>Dhulikhel, Nepal &nbsp; / &nbsp; Kathmandu University</small>
        </section>
      )}
      <canvas className="scene" ref={ref} aria-label="3D campus walkthrough" />
      <div id="aerial-player" hidden aria-label="Your position" />
      <div id="waypoint" hidden>
        <span />
        <b>
          <ChevronDown size={27} strokeWidth={3} />
        </b>
      </div>
      <header>
        <div className="brand">
          KU<span>Verse</span>
        </div>
        <div className="place">
          <MapPin size={14} aria-hidden="true" />
          {(p &&
            places.find((q) =>
              q.name.startsWith("Block 8")
                ? Math.hypot(p.x - 110, p.z + 211) < 12
                : q.name === "Administration"
                  ? Math.abs(p.x - 87.9) < 16 && p.z >= -185 && p.z <= -146
                  : Math.hypot(p.x - q.pos[0], p.z - q.pos[1]) < 8,
            )?.name) ||
            (p ? "Dhulikhel campus" : w.title)}
        </div>
      </header>
      {(panel || intro) && <Compass yaw={p?.yaw || 0} />}
      <nav>
        {icon("Change view", keys.view, <Video />, nextCamera)}
        {icon(
          "Character",
          keys.Character,
          settings.character === "dog" ? <PawPrint /> : <UserRound />,
          () => open("Character"),
        )}
        {icon("Map", keys.Map, <MapIcon />, () => open("Map"))}
        {icon("Settings", keys.Settings, <Settings2 />, () => open("Settings"))}
      </nav>
      {data && (
        <button
          className="mini"
          aria-label="Expand minimap"
          onClick={() => open("Map")}
        >
          <CampusMap site={game.current?.site} world={data.w} player={data.p} />
          <i>N</i>
          <b>
            <Expand size={16} />
          </b>
        </button>
      )}
      <div className="hints glass">
        <div>
          <kbd>W</kbd>
          <kbd>A</kbd>
          <kbd>S</kbd>
          <kbd>D</kbd>Move
        </div>
        <div>
          <kbd>Shift</kbd>Run
        </div>
        <div>
          <kbd>Space</kbd>
          {settings.character === "jetpack" ? (
            <>
              Up <kbd>X</kbd> Down
            </>
          ) : (
            "Jump"
          )}
        </div>
        <div>
          <Mouse size={17} />
          Drag to look · Scroll to zoom
        </div>
      </div>
      <div className="touch">
        <div id="stick" aria-label="Walk">
          <i />
        </div>
        <button id="run" aria-label="Toggle run">
          <Footprints />
        </button>
        <button
          id="descend"
          aria-label="Descend"
          hidden={settings.character !== "jetpack"}
        >
          <ArrowDown />
        </button>
        <button id="jump" aria-label="Jump">
          <ArrowUp />
        </button>
      </div>
      <div className="corner">
        <button
          className="race glass"
          aria-label="Course"
          title="Open map and routes"
          onClick={() => open("Map")}
        >
          <div className="courseTitle">
            <Route size={16} />
            {free ? "Free roam" : w.course}
          </div>
          {!free && p && (
            <>
              <div className="readout">
                <Timer size={14} />
                {clock(p.time)}
                <em />
                {Math.min(p.checkpoint - 1, w.names.length)} / {w.names.length}
              </div>
              <div className="splits">
                {w.names.map((n, i) => (
                  <i key={i} className={i < p.checkpoint - 1 ? "passed" : ""} />
                ))}
              </div>
            </>
          )}
        </button>
        <button
          className="switch"
          aria-label="Speed"
          title="Movement speed and jump height"
          onClick={() => open("Settings")}
        >
          <Footprints size={16} />
          {settings.speed}× <span className="divider" /> <ArrowUp size={16} />{" "}
          {settings.jumpHeight}×
        </button>
      </div>
      {finished && p && (
        <div className="finish glass">
          <b>Course complete</b>
          <div>
            {clock(p.time)}
            {p.best > 0 ? " · Best " + clock(p.best) : ""}
          </div>
          <button onClick={restart}>Run again</button>
          <button onClick={roam}>Free roam</button>
        </div>
      )}
      {settings.stats && s && (
        <output>
          p50 {s.p50.toFixed(1)} · p95 {s.p95.toFixed(1)} ms
          <br />
          {s.fps} FPS · {s.calls} calls · {s.triangles.toLocaleString()} tris
          <br />
          {s.chunks} visible sections · {s.npcs} pedestrians
          <br />
          {(s.scale * 100).toFixed()}% scale ·{" "}
          {s.heap ? Math.round(s.heap / 1048576) + " MB heap" : "heap n/a"}
        </output>
      )}
      {panel && data && (
        <div className="backdrop" onClick={() => open(null)}>
          <aside
            role="dialog"
            aria-label={panel}
            onClick={(e) => e.stopPropagation()}
            className={panel}
          >
            <div className="title">
              <h2>{panel === "Map" ? "Campus map" : panel}</h2>
              <button
                aria-label="Close"
                title="Close (Esc)"
                onClick={() => open(null)}
              >
                <kbd>Esc</kbd>
                <X />
              </button>
            </div>
            {panel === "Map" && (
              <>
                <div className="large">
                  <CampusMap
                    site={game.current?.site}
                    world={data.w}
                    player={data.p}
                    large
                    destination={destination}
                    select={(p) => {
                      setError("");
                      setDestination(p);
                    }}
                    go={go}
                  />
                </div>
                <section className="courseInfo">
                  <h3>Teleport</h3>
                  <p>Select a pin or open ground for free roam.</p>
                  {destination && (
                    <button
                      className="action swap"
                      onClick={() => go(destination)}
                    >
                      Teleport here
                    </button>
                  )}
                  {error && <p role="alert">{error}</p>}
                  <div className="destinations">
                    {places.map((pt, i) => (
                      <button key={pt.name} onClick={() => go(pt)}>
                        <b>{i + 1}</b>
                        {pt.name}
                      </button>
                    ))}
                  </div>
                  <div className="travel">
                    <button className="action" onClick={restart}>
                      <RotateCcw />
                      Restart course
                    </button>
                    <button className="action" onClick={roam}>
                      <MapPin />
                      Free roam
                    </button>
                  </div>
                  <button className="action swap" onClick={swap}>
                    <Layers />
                    Go to {other.title}
                  </button>
                </section>
              </>
            )}
            {panel === "Character" && (
              <>
                <h3>Choose your character</h3>
                <div className="avatars">
                  {(["dog", "student", "jetpack"] as const).map((id) => (
                    <button
                      key={id}
                      aria-pressed={settings.character === id}
                      onClick={() => {
                        patch({ character: id });
                        open(null);
                      }}
                    >
                      {id === "jetpack" ? (
                        <Rocket />
                      ) : id === "dog" ? (
                        <PawPrint />
                      ) : (
                        <UserRound />
                      )}
                      {id}
                      {settings.character === id && <Check size={16} />}
                    </button>
                  ))}
                </div>
              </>
            )}
            {panel === "Character" && (
              <>
                <p>
                  Choose Student to walk with your dog. Choose Dog to explore on
                  four paws. Jetpack equips both pilots. Hold Space to climb or
                  X to descend. Release to hover.
                </p>
                {settings.palette !== "Classic" && (
                  <>
                    <h3>Student & pilot</h3>
                    <div className="choices">
                      {(["Shino", "Fumi"] as const).map((student) => (
                        <button
                          key={student}
                          aria-pressed={settings.student === student}
                          onClick={() => patch({ student })}
                        >
                          {student}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <SpeedControl />
              </>
            )}
            {panel === "Settings" && (
              <Options
                open={open}
                home={() => {
                  game.current?.respawn();
                  open(null);
                }}
              />
            )}
            {panel === "Console" && <Console />}
          </aside>
        </div>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
