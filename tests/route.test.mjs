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
  assert.equal(places.length, 20);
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
test("Administration entrance has thirty walkable treads", () => {
  const phy = createPhysics(site, [87.9, -176]);
  const rise = new Set();
  let p;
  for (let i = 0; i < 340; i++) {
    p = phy.step(0, 2.8, false);
    if (p.z >= -175.54) rise.add(p.y.toFixed(3));
  }
  assert.equal(rise.size, 30);
  assert.ok(p.z < -161 && p.z > -161.5);
});
test("Every mapped stairway has a stone deck and can be walked both ways", () => {
  const { runs, draw, cutMesh } = site.stairs;
  assert.deepEqual(
    new Set(runs.map((s) => s.road)),
    new Set([
      "Field-1",
      "Sports hall-0",
      "North return-0",
      "North return-2",
      "North return-4",
      "North return-5",
      "TTC-0",
      "TTC-2",
      "Civil-0",
      "Civil-1",
      "Civil-2",
      "Pharmacy-0",
      "Pharmacy-2",
      "East return-0",
      "East return-1",
      "East return-2",
      "East return-3",
    ]),
  );
  const b = new Batch();
  draw(b);
  assert.ok(b.positions.length > 1000 && b.positions.every(Number.isFinite));
  const mesh = cutMesh();
  assert.ok(mesh.vertices.every(Number.isFinite));
  assert.ok(mesh.indices.every((i) => 3 * i < mesh.vertices.length));
  for (const r of runs) {
    for (const tread of r.treads) {
      const t = (tread.start + tread.end) / 2;
      assert.equal(site.height(r.x + t * r.dx, r.z + t * r.dz), tread.y);
    }
    for (const dir of [-1, 1]) {
      const t = dir > 0 ? -0.22 : r.length + 0.22;
      const phy = createPhysics(site, [r.x + t * r.dx, r.z + t * r.dz]);
      let p;
      for (let i = 0; i < Math.ceil((60 * (r.length + 0.45)) / 2.8); i++)
        p = phy.step(dir * 2.8 * r.dx, dir * 2.8 * r.dz, false);
      assert.ok(
        Math.abs(
          (p.x - r.x) * r.dx + (p.z - r.z) * r.dz - (dir > 0 ? r.length : 0),
        ) < 0.5,
        r.road,
      );
    }
  }
});

test("High jump lands on the library roof and permits walking", () => {
  const p = createPhysics(site, [86, -108]);
  for (let i = 0; i < 220; i++) p.step(0, i < 184 ? 5.7 : 0, i === 0, 24);
  const landing = p.step(0, 0, false);
  assert.ok(landing.y > site.blocks[0].baseY + 9);
  assert.ok(Math.abs(landing.y - p.floor()) < 0.01);
  let q;
  for (let i = 0; i < 60; i++) q = p.step(2.8, 0, false);
  assert.ok(q.x > 88.7 && q.y > site.blocks[0].baseY + 9);
  assert.equal(site.blocks[0].baseY, site.blocks[1].baseY);
});

test("flight climbs, hovers, travels and lands", () => {
  const p = createPhysics(site, places[11].pos),
    start = p.floor();
  for (let i = 0; i < 120; i++) p.step(0, 0, false, 1, 1);
  let state;
  for (let i = 0; i < 60; i++) state = p.step(-9, 0, false, 1, 0);
  assert.ok(Math.abs(state.y - start - 18) < 0.01);
  assert.ok(Math.abs(state.x + 53) < 0.01);
  for (let i = 0; i < 180; i++) state = p.step(0, 0, false, 1, -1);
  assert.equal(state.y, p.floor());
});
