import test from "node:test";
import assert from "node:assert/strict";

const values = new Map();
globalThis.localStorage = {
  getItem: (key) => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, value),
};
values.set(
  "kuverse.settings.v1",
  JSON.stringify({ character: "aadi", camera: "first", stats: true }),
);
const {
  useSettings,
  patch,
  reset,
  command,
  defaults,
  presets,
  population,
  validateSettings,
} = await import("../src/settings.ts");

test("earlier human-only builds start as the dog and keep unrelated preferences", () => {
  assert.equal(useSettings.getState().character, "dog");
  assert.equal(useSettings.getState().camera, "third");
  assert.equal(useSettings.getState().stats, true);
});
test("defaults and reset are deterministic and persisted", () => {
  reset();
  assert.deepEqual(useSettings.getState(), defaults);
  assert.equal(defaults.preset, "low");
  assert.equal(defaults.auto, true);
  assert.equal(defaults.camera, "third");
  assert.equal(defaults.character, "dog");
  assert.equal(defaults.stats, false);
  patch({ character: "student", camera: "overhead", stats: true });
  assert.equal(
    JSON.parse(values.get("kuverse.settings.v3")).character,
    "student",
  );
  reset();
  assert.deepEqual(useSettings.getState(), defaults);
});

test("preset applies its quality settings and manual changes lock auto quality", () => {
  reset();
  patch({ preset: "potato" });
  const state = useSettings.getState();
  for (const [key, value] of Object.entries(presets.potato))
    assert.equal(state[key], value);
  assert.equal(state.auto, false);
  patch({ resolution: 0.7 });
  assert.equal(useSettings.getState().preset, "custom");
  assert.equal(useSettings.getState().auto, false);
  patch({ auto: true });
  assert.equal(useSettings.getState().auto, true);
});

test("schema rejects unexpected values and clamps finite numeric inputs", () => {
  assert.deepEqual(
    validateSettings({
      character: "bad",
      stats: "true",
      fpsLimit: 12,
      distance: NaN,
      unknown: 42,
    }),
    {},
  );
  assert.deepEqual(validateSettings({ resolution: 8, distance: -10 }), {
    resolution: 1,
    distance: 30,
  });
  assert.deepEqual(validateSettings(null), {});
  assert.deepEqual(validateSettings([]), {});
});

test("commands change supported settings and reject unknown or malformed commands", () => {
  reset();
  assert.match(command("/graphics high"), /high/);
  assert.equal(useSettings.getState().preset, "high");
  command("/shadows off");
  assert.equal(useSettings.getState().shadows, "off");
  command("/lighting basic");
  assert.equal(useSettings.getState().lighting, "basic");
  command("/fps on");
  assert.equal(useSettings.getState().stats, true);
  command("/fpslimit unlimited");
  assert.equal(useSettings.getState().fpsLimit, 0);
  command("/resolution 0.6");
  assert.equal(useSettings.getState().resolution, 0.6);
  command("/renderdistance 80");
  assert.equal(useSettings.getState().distance, 80);
  const before = { ...useSettings.getState() };
  assert.match(command("/npc count 31"), /Usage/);
  assert.match(command("/resolution NaN"), /Usage/);
  assert.match(command("/graphics high extra"), /Usage/);
  assert.match(command("/eval alert(1)"), /Unknown/);
  assert.match(command("/constructor"), /Unknown/);
  assert.deepEqual(useSettings.getState(), before);
  command("/reset settings");
  assert.deepEqual(useSettings.getState(), defaults);
});

test("rehydration validates persisted data and recovers from malformed JSON", async () => {
  values.set(
    "kuverse.settings.v3",
    JSON.stringify({
      character: "student",
      resolution: 999,
      camera: "invalid",
      stats: "yes",
    }),
  );
  const loaded = await import("../src/settings.ts?rehydration=valid");
  assert.equal(loaded.useSettings.getState().character, "student");
  assert.equal(loaded.useSettings.getState().resolution, 1);
  assert.equal(loaded.useSettings.getState().camera, "third");
  assert.equal(loaded.useSettings.getState().stats, false);
  values.set("kuverse.settings.v3", "{broken");
  const broken = await import("../src/settings.ts?rehydration=broken");
  assert.deepEqual(broken.useSettings.getState(), defaults);
  values.clear();
});
test("speed bounds, persistence and reset", () => {
  reset();
  patch({ speed: 70 });
  assert.equal(useSettings.getState().speed, 12);
  assert.equal(JSON.parse(values.get("kuverse.settings.v3")).speed, 12);
  patch({ speed: 0 });
  assert.equal(useSettings.getState().speed, 0.5);
  reset();
  assert.equal(useSettings.getState().speed, 1);
});
test("walkers are opt-in with preset limits, command control and persisted appearance", () => {
  reset();
  const n = () => population(useSettings.getState());
  assert.equal(n(), 0);
  command("/npc count 25");
  assert.equal(n(), 25);
  patch({ preset: "medium" });
  assert.equal(n(), 10);
  patch({ preset: "high" });
  assert.equal(n(), 25);
  command("/npc off");
  assert.equal(n(), 0);
  command("/npc on");
  assert.equal(n(), 25);
  patch({ preset: "potato" });
  assert.equal(n(), 0);
  patch({ character: "student" });
  assert.equal(
    JSON.parse(values.get("kuverse.settings.v3")).character,
    "student",
  );
  reset();
});
