import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createSite, plaza, pool } from "../src/site.ts";
import { worlds, places, inside } from "../src/types.ts";
import { createPhysics } from "../src/physics.ts";
import { Batch } from "../src/batch.ts";
import { library, amphitheatre } from "../src/library.ts";
import { blockModel } from "../src/blocks.ts";
const data = JSON.parse(readFileSync("public/data/world.json")),
  site = createSite(data);
test("map contains all footprints, courtyards, roads and cover", () => {
  assert.deepEqual(
    [
      data.buildings.length,
      data.buildings.filter((b) => b.rings.length > 1).length,
      data.roads.length,
      data.cover.length,
    ],
    [45, 2, 172, 22],
  );
  for (const b of data.buildings)
    for (const p of b.rings.flat())
      assert.ok(inside(...p, data.boundary), b.id);
  for (const { x, z } of site.trees) assert.ok(inside(x, z, data.boundary));
});
test("all architectural detail levels have finite geometry and vertex colors", () => {
  const check = (b) => {
    assert.ok(b.positions.length > 0 && b.positions.length % 9 === 0);
    assert.equal(b.positions.length, b.colors.length);
    assert.ok(
      b.positions.every(Number.isFinite) && b.colors.every(Number.isFinite),
    );
  };
  for (const block of data.buildings)
    for (const lod of [0, 1, 2]) {
      const b = new Batch();
      (block.id === "ku-0" ? library : blockModel)(b, block, lod);
      check(b);
    }
  const b = new Batch();
  amphitheatre(b, ...plaza, 15);
  check(b);
});
test("all destinations land on terrain and unsafe teleports leave the player in place", () => {
  const phy = createPhysics(site, worlds.grounds.route[0]);
  assert.equal(places.length, 13);
  for (const {
    name,
    pos: [x, z],
  } of places) {
    phy.step(0, 0, true);
    assert.ok(phy.teleport(x, z), name);
    assert.deepEqual(phy.step(0, 0, false), { x, z, y: site.height(x, z) });
  }
  const p = phy.step(0, 0, false);
  for (const [x, z] of [
    plaza,
    pool,
    [86, -85],
    [500, 500],
    ...site.trees.map((t) => [t.x, t.z]),
  ]) {
    assert.equal(phy.teleport(x, z), false);
    assert.deepEqual(phy.step(0, 0, false), p);
  }
});
test("maximum sprint cannot cross the library wall", () => {
  const phy = createPhysics(site, places[0].pos);
  let p;
  for (let i = 0; i < 70; i++) p = phy.step(0, 68.4, false);
  assert.ok(p.z < -99.722 && p.z > -101 && site.clear(p.x, p.z));
});
for (const w of Object.values(worlds))
  for (const speed of [2.8, 5.7, 68.4])
    test(w.course + " at " + speed + " m/s", () => {
      const phy = createPhysics(site, w.route[0]);
      let p = phy.step(0, 0, false);
      for (const [x, z] of w.route.slice(1)) {
        let k = 800;
        while (k--) {
          const d = Math.hypot(x - p.x, z - p.z);
          if (d < w.radius) break;
          p = phy.step(((x - p.x) / d) * speed, ((z - p.z) / d) * speed, false);
          assert.ok(Math.abs(site.height(p.x, p.z) - p.y) < 0.001);
        }
        assert.ok(k > 0, "unreachable checkpoint " + x + "," + z);
      }
    });
test("Administration entrance has seven walkable treads", () => {
  const phy = createPhysics(site, [87.9, -162.4]);
  const rise = new Set();
  let p;
  for (let i = 0; i < 75; i++) {
    p = phy.step(0, 2.8, false);
    if (p.z >= -162.055) rise.add(p.y.toFixed(3));
  }
  assert.equal(rise.size, 7);
  assert.ok(p.z < -159.85 && p.z > -160);
});
