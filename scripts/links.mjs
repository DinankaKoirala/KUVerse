import { createPhysics } from "../src/physics.ts";
import { createSite } from "../src/site.ts";
import { connections, stairLinks } from "../src/campusLayout.ts";
import fs from "node:fs";
const w = JSON.parse(fs.readFileSync("public/data/world.json")),
  site = createSite(w);
let n = 0;
const approaches = [];
const paths = connections(w.roads);
for (const link of stairLinks) {
  const parts = paths.filter((r) => r.id.startsWith(link.name + "-"));
  for (const [[id, t], tip] of [
    [link.from, parts[0].line[0]],
    [link.to, parts.at(-1).line[1]],
  ]) {
    const [a, b] = w.roads.find((r) => r.id === "road-" + id).line;
    const center = a.map((v, i) => v + (b[i] - v) * t);
    approaches.push({ id: link.name + " road " + id, line: [tip, center] });
  }
}
for (const {
  id,
  line: [a, b],
} of paths.concat(approaches)) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    d = Math.hypot(dx, dz);
  let last,
    max = 0,
    where,
    blocked;
  for (let i = 0; i <= Math.ceil(d * 10); i++) {
    const x = a[0] + (dx * i) / (10 * d),
      z = a[1] + (dz * i) / (10 * d);
    const h = site.support(x, z);
    if (!Number.isFinite(h)) blocked ??= [x, z].map(Math.round);
    if (last !== undefined && Math.abs(last - h) > max) {
      max = Math.abs(last - h);
      where = [x, z].map((v) => v.toFixed(1));
    }
    last = h;
  }
  for (const [start, end] of [
    [a, b],
    [b, a],
  ]) {
    const player = createPhysics(site, start);
    const frames = Math.ceil((d * 60) / 2.8);
    let pos;
    for (let f = 0; f < frames; f++)
      pos = player.step(
        ((end[0] - start[0]) * 60) / frames,
        ((end[1] - start[1]) * 60) / frames,
        false,
      );
    if (Math.hypot(pos.x - end[0], pos.z - end[1]) > 0.05) {
      console.log("walk failed", id, start, pos);
      n++;
    }
  }
  if (max > 0.195 || blocked) {
    n++;
    console.log(id, max.toFixed(2), where, blocked);
  }
}
console.log(site.stairs.runs.length, "flights,", n, "segments to check");
process.exitCode = n ? 1 : 0;
