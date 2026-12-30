import { test } from "node:test";
import assert from "node:assert/strict";
import { daylight } from "../src/daylight.ts";
import { microSurface } from "../src/surfaces.ts";
import { pedestrians } from "../src/pedestrians.ts";
import { Scene, Vector3, HalfFloatType } from "three";
import { createSite } from "../src/site.ts";
import { readFileSync } from "node:fs";
test("HDR sky has a sun above unit radiance and distinct ground and sky irradiance", () => {
  const { map, probe, sky, peak } = daylight();
  assert.equal(map.type, HalfFloatType);
  assert.ok(peak > 2);
  const up = probe.sh.getIrradianceAt(new Vector3(0, 1, 0), new Vector3());
  const down = probe.sh.getIrradianceAt(new Vector3(0, -1, 0), new Vector3());
  assert.ok(up.z > down.z && down.x > 0);
  const packed = microSurface();
  assert.equal(packed.image.data.length, 256 * 256 * 4);
  assert.ok(packed.image.data.some((v, i) => i % 4 === 3 && v < 220));
  packed.dispose();
  map.dispose();
  sky.geometry.dispose();
  sky.material.dispose();
});
test("disabled pedestrians leave no scene object or simulation and reuse the pool", () => {
  const scene = new Scene(),
    site = createSite(JSON.parse(readFileSync("public/data/world.json")));
  const crowd = pedestrians(scene, site);
  crowd.setCount(10);
  assert.ok(crowd.update(0.25, 0, 0) > 0);
  const mesh = scene.children[0];
  crowd.setCount(0);
  assert.equal(scene.children.length, 0);
  crowd.update(10, 0, 0);
  assert.equal(crowd.elapsed, 0.25);
  crowd.setCount(3);
  assert.equal(scene.children[0], mesh);
  crowd.dispose();
});
