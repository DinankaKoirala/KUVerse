import { create } from "zustand";

export type Settings = {
  atmosphere: boolean;
  pbr: boolean;
  speed: number;
  jumpHeight: number;
  walkers: boolean;
  count: number;
  preset: "potato" | "low" | "medium" | "high" | "custom";
  palette: "Classic" | "Anime" | "Sunset" | "Mist";
  student: "Shino" | "Fumi";
  character: "dog" | "student" | "jetpack";
  camera: "third" | "first" | "overhead";
  auto: boolean;
  fpsLimit: number;
  stats: boolean;
  resolution: number;
  distance: number;
  lighting: "basic" | "dynamic";
  shadows: "off" | "low" | "high";
  animations: "basic" | "full";
};

type Preset = Exclude<Settings["preset"], "custom">;
type Quality = Pick<
  Settings,
  "fpsLimit" | "resolution" | "distance" | "lighting" | "shadows" | "animations"
>;

export const presets: Record<Preset, Quality> = {
  potato: {
    fpsLimit: 30,
    resolution: 0.5,
    distance: 60,
    lighting: "basic",
    shadows: "off",
    animations: "basic",
  },
  low: {
    fpsLimit: 30,
    resolution: 0.85,
    distance: 115,
    lighting: "basic",
    shadows: "low",
    animations: "basic",
  },
  medium: {
    fpsLimit: 45,
    resolution: 0.95,
    distance: 160,
    lighting: "dynamic",
    shadows: "low",
    animations: "full",
  },
  high: {
    fpsLimit: 60,
    resolution: 1,
    distance: 300,
    lighting: "dynamic",
    shadows: "high",
    animations: "full",
  },
};

export const defaults: Settings = {
  atmosphere: true,
  pbr: true,
  speed: 1,
  jumpHeight: 1,
  walkers: false,
  count: 8,
  preset: "low",
  palette: "Anime",
  student: "Shino",
  character: "dog",
  camera: "third",
  auto: true,
  stats: false,
  ...presets.low,
};

const storageKey = "kuverse.settings.v3";
const qualityKeys = [
  "fpsLimit",
  "resolution",
  "distance",
  "lighting",
  "shadows",
  "animations",
] as const;
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));

// Validate untrusted storage and runtime callers with the same schema.
export function validateSettings(input: unknown): Partial<Settings> {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const source = input as Record<string, unknown>;
  const result: Partial<Settings> = {};
  const choices: Record<string, readonly string[]> = {
    preset: ["potato", "low", "medium", "high", "custom"],
    palette: ["Classic", "Anime", "Sunset", "Mist"],
    student: ["Shino", "Fumi"],
    character: ["dog", "student", "jetpack"],
    camera: ["third", "first", "overhead"],
    lighting: ["basic", "dynamic"],
    shadows: ["off", "low", "high"],
    animations: ["basic", "full"],
  };
  for (const [key, allowed] of Object.entries(choices)) {
    if (typeof source[key] === "string" && allowed.includes(source[key]))
      Object.assign(result, { [key]: source[key] });
  }
  for (const key of [
    "auto",
    "stats",
    "walkers",
    "atmosphere",
    "pbr",
  ] as const) {
    if (typeof source[key] === "boolean") result[key] = source[key];
  }
  if (
    typeof source.fpsLimit === "number" &&
    [0, 30, 45, 60].includes(source.fpsLimit)
  )
    result.fpsLimit = source.fpsLimit;
  for (const [key, min, max] of [
    ["resolution", 0.4, 1],
    ["distance", 30, 500],
    ["speed", 0.5, 12],
    ["jumpHeight", 1, 24],
    ["count", 1, 30],
  ] as const) {
    const n = source[key];
    if (typeof n === "number" && Number.isFinite(n))
      result[key] = clamp(key === "count" ? Math.round(n) : n, min, max);
  }
  return result;
}

function loadSettings(): Settings {
  try {
    if (typeof localStorage === "undefined") return { ...defaults };
    const saved = localStorage.getItem(storageKey);
    if (!saved) {
      const old = localStorage.getItem("kuverse.settings.v1");
      if (old)
        return {
          ...defaults,
          ...validateSettings(JSON.parse(old)),
          character: "dog",
          camera: "third",
        };
    }
    return saved
      ? { ...defaults, ...validateSettings(JSON.parse(saved)) }
      : { ...defaults };
  } catch {
    return { ...defaults };
  }
}

export function population(s: Settings) {
  return !s.walkers || s.preset === "low" || s.preset === "potato"
    ? 0
    : Math.min(s.count, s.preset === "medium" ? 10 : 30);
}
export const useSettings = create<Settings>(() => loadSettings());

useSettings.subscribe((settings) => {
  try {
    if (typeof localStorage !== "undefined")
      localStorage.setItem(storageKey, JSON.stringify(settings));
  } catch {
    // Storage can be unavailable or full. Settings still work for this session.
  }
});

export function patch(partial: Partial<Settings>): void {
  const valid = validateSettings(partial);
  if (
    valid.walkers &&
    !valid.preset &&
    ["low", "potato"].includes(useSettings.getState().preset)
  )
    valid.preset = "custom";
  const selected = valid.preset;
  if (selected === "low" || selected === "potato") valid.walkers = false;
  if (selected && selected !== "custom") {
    useSettings.setState({
      ...valid,
      ...presets[selected],
      preset: selected,
      auto: valid.auto ?? false,
    });
  } else if (qualityKeys.some((key) => key in valid)) {
    useSettings.setState({
      ...valid,
      preset: "custom",
      auto: valid.auto ?? false,
    });
  } else {
    useSettings.setState(valid);
  }
}

export function reset(): void {
  useSettings.setState({ ...defaults }, true);
}

type Handler = (args: string[]) => string;
const invalid = (usage: string) => `Usage: ${usage}`;
const handlers: Record<string, Handler> = {
  graphics: (args) => {
    const value = args[0];
    if (
      args.length !== 1 ||
      !["potato", "low", "medium", "high"].includes(value)
    )
      return invalid("/graphics potato|low|medium|high");
    patch({ preset: value as Preset });
    return `Graphics: ${value}`;
  },
  npc: (args) => {
    if (args.length === 1 && ["on", "off"].includes(args[0]))
      patch({ walkers: args[0] === "on" });
    else if (
      args.length === 2 &&
      args[0] === "count" &&
      /^\d+$/.test(args[1]) &&
      Number(args[1]) >= 1 &&
      Number(args[1]) <= 30
    )
      patch({ walkers: true, count: Number(args[1]) });
    else return invalid("/npc on|off|count 1–30");
    return "Active pedestrian limit: " + population(useSettings.getState());
  },
  shadows: (args) => {
    if (args.length !== 1 || !["off", "low", "high"].includes(args[0]))
      return invalid("/shadows off|low|high");
    patch({ shadows: args[0] as Settings["shadows"] });
    return `Shadows: ${args[0]}`;
  },
  lighting: (args) => {
    if (args.length !== 1 || !["basic", "dynamic"].includes(args[0]))
      return invalid("/lighting basic|dynamic");
    patch({ lighting: args[0] as Settings["lighting"] });
    return `Lighting: ${args[0]}`;
  },
  fps: (args) => {
    if (args.length !== 1 || !["on", "off"].includes(args[0]))
      return invalid("/fps on|off");
    patch({ stats: args[0] === "on" });
    return `Statistics: ${args[0]}`;
  },
  fpslimit: (args) => {
    if (
      args.length !== 1 ||
      !["0", "30", "45", "60", "unlimited"].includes(args[0])
    )
      return invalid("/fpslimit 30|45|60|unlimited");
    const limit = args[0] === "unlimited" ? 0 : Number(args[0]);
    patch({ fpsLimit: limit });
    return `FPS limit: ${limit || "unlimited"}`;
  },
  renderdistance: (args) =>
    numericCommand(args, "distance", "/renderdistance metres"),
  resolution: (args) => numericCommand(args, "resolution", "/resolution scale"),
  reset: (args) => {
    if (args.length !== 1 || args[0] !== "settings")
      return invalid("/reset settings");
    reset();
    return "Settings reset.";
  },
};

function numericCommand(
  args: string[],
  key: "distance" | "resolution",
  usage: string,
): string {
  if (args.length !== 1 || !Number.isFinite(Number(args[0])))
    return invalid(usage);
  patch({ [key]: Number(args[0]) });
  return `${key}: ${useSettings.getState()[key]}`;
}

export function command(text: string): string {
  const [name, ...args] = text.trim().toLowerCase().split(/\s+/);
  if (!name?.startsWith("/")) return "Commands must start with /.";
  const key = name.slice(1);
  if (!Object.hasOwn(handlers, key)) return `Unknown command: ${name}`;
  return handlers[key](args);
}
