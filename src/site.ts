import { stairways } from "./stairs.ts";
import { terrainGrid } from "./terrain.ts";
import {
  inside,
  segment,
  places,
  worlds,
  random,
  type Blueprint,
  type P,
} from "./types.ts";
import type { Vector3 } from "three";

export const plaza: P = [86.27, -51.02],
  pool: P = [94.16, 6.03];
export type Plant = {
  x: number;
  z: number;
  h: number;
  r: number;
  variant: number;
};
export const lamps: P[] = [
  [-13.2, 28],
  [-2.4, 24],
  [-8, 11],
  [2, 9],
  [-4, -3],
  [8, -17],
  [-0.6, -30],
  [10, -43],
  ...[14, 36, 55, 74].map((x) => [x, x * 0.066 - 2.8] as P),
];
export function createSite(w: Blueprint) {
  const terrain = terrainGrid(w.buildings, w.roads),
    stairs = stairways(w.roads, terrain),
    blocks = w.buildings.map(terrain.anchor);
  const boxes = blocks.map((b) => {
    const ring = b.rings[0],
      xs = ring.map((p) => p[0]),
      zs = ring.map((p) => p[1]);
    return {
      b,
      x0: Math.min(...xs) - 2,
      x1: Math.max(...xs) + 2,
      z0: Math.min(...zs) - 2,
      z1: Math.max(...zs) + 2,
    };
  });
  function nearRing(x: number, z: number, ring: P[], width: number) {
    return ring.some(
      (p, i) => segment(x, z, p, ring[(i + 1) % ring.length]) < width,
    );
  }
  function block(x: number, z: number, margin: number) {
    for (const { b, x0, x1, z0, z1 } of boxes) {
      if (x < x0 || x > x1 || z < z0 || z > z1) continue;
      if (
        b.rings.some((r) => nearRing(x, z, r, margin)) ||
        (inside(x, z, b.rings[0]) &&
          !b.rings.slice(1).some((r) => inside(x, z, r)))
      )
        return b;
    }
  }
  const admin = blocks.find((b) => b.id === "ku-1");
  function height(x: number, z: number) {
    const step = stairs.sample(x, z);
    if (step !== undefined) return step;
    const y = terrain.height(x, z),
      u = x - plaza[0],
      v = z - plaza[1],
      r = Math.hypot(u, v);
    // Match the seven north treads and three south treads created by blockModel.
    if (admin && z < -145 && z > -163) {
      const [a, b, c] = admin.rings[0],
        gap = Math.abs(x - (a[0] + b[0]) / 2);
      const north = z < a[1],
        count = north ? 7 : 3,
        distance = north ? a[1] - z : z - c[1];
      const j = count - 1 - Math.max(0, Math.round((distance - 0.42) / 0.32));
      if (
        distance >= 0.24 &&
        j >= 0 &&
        gap < ((b[0] - a[0]) / 9) * 1.65 - 0.0475 * j
      )
        return Math.max(y, admin.baseY + 0.096 * (j + 1));
    }
    if (r >= 15) return y;
    const q = (Math.floor((Math.atan2(u, -v) * 48) / Math.PI) + 96) % 48;
    return (
      y +
      0.047 +
      (r < 11.1 || q < 2 || q > 45 || q === 8 || q === 9 || q === 38 || q === 39
        ? 0
        : Math.min(5, 1 + Math.floor((r - 11.1) / 0.78)) * 0.117)
    );
  }
  const trees: Plant[] = [],
    bins = new Map<number, Plant[]>(),
    rng = random(1822);
  const key = (x: number, z: number) =>
    Math.floor(x / 6) * 1024 + Math.floor(z / 6);
  const obstacles = [
    ...lamps.map(([x, z]) => ({ x, z, r: 0.12, h: 4.6 })),
    { x: pool[0], z: pool[1], r: 2.8, h: 0.54 },
    { x: plaza[0], z: plaza[1], r: 4.65, h: 0.28 },
  ];
  function nearby(x: number, z: number, gap: number) {
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const list = bins.get(key(x, z) + a * 1024 + b);
        if (list)
          for (const p of list)
            if ((p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + gap) ** 2) return true;
      }
    return false;
  }
  function plant(x: number, z: number, h: number, variant: number) {
    const r = h * 0.018;
    if (
      !inside(x, z, w.boundary) ||
      nearRing(x, z, w.boundary, h * 0.34) ||
      block(x, z, 1.95) ||
      nearby(x, z, 2.8)
    )
      return;
    if (
      (x > 64 && x < 107 && z < -34 && z > -163) ||
      Math.hypot(x - pool[0], z - pool[1]) < 7
    )
      return;
    if (
      places.some(
        (p) =>
          Math.hypot(x - p.pos[0], z - p.pos[1]) < 4.5 ||
          segment(x, z, p.pos, p.look) < 2.65,
      )
    )
      return;
    if (
      w.roads.some(
        (e) => segment(x, z, e.line[0], e.line[1]) < e.width / 2 + 1.25,
      )
    )
      return;
    if (
      Object.values(worlds).some((w) =>
        w.route.slice(1).some((p, i) => segment(x, z, w.route[i], p) < 3),
      )
    )
      return;
    if (
      w.cover.some(
        (c) =>
          c.kind !== "forest" && c.kind !== "green" && inside(x, z, c.rings[0]),
      )
    )
      return;
    const obj = { x, z, h, r, variant };
    const k = key(x, z);
    if (!bins.has(k)) bins.set(k, []);
    bins.get(k)!.push(obj);
    trees.push(obj);
  }
  for (const i of [-1, 1]) {
    for (let j = 0; j < 10; j++)
      plant(7 + j * 8, (7 + j * 8) * 0.064 + i * 5.2, 6 + rng() * 3, j % 4);
    for (let j = 0; j < 22; j++) {
      const z = 34 - j * 8;
      plant(
        (z > 0 ? -0.3 * z : 3) + i * (6.4 + rng() * 2),
        z,
        7 + rng() * 5,
        j % 4,
      );
    }
    for (let j = 0; j < 10; j++)
      plant(86 + i * 23, -53 - j * 10, 8 + rng() * 3, j % 4);
  }
  for (let i = 0; i < 5200; i++) {
    const x = rng() * 590 - 315,
      z = rng() * 410 - 270;
    const forest = w.cover.some(
      (q) => q.kind === "forest" && inside(x, z, q.rings[0]),
    );
    if (!forest && rng() > 0.245) continue;
    plant(x, z, (forest ? 6 : 5) + rng() * 6, Math.floor(rng() * 4));
  }
  for (const x of [69.9, 105])
    for (let i = 0; i <= 10; i++)
      obstacles.push({ x, z: -144 + 4 * i, r: 0.17, h: 2.86 });
  const lakes = w.cover.filter(
    (c) => c.kind === "water" && c.rings[0].length !== 16,
  );
  function clear(x: number, z: number, margin = 0.32) {
    return (
      inside(x, z, w.boundary) &&
      !nearRing(x, z, w.boundary, margin) &&
      !block(x, z, margin) &&
      !stairs.blocked(x, z, margin) &&
      !nearby(x, z, margin) &&
      !obstacles.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + margin) &&
      !lakes.some((l) => inside(x, z, l.rings[0]))
    );
  }
  function raycast(a: Vector3, b: Vector3) {
    const length = a.distanceTo(b),
      steps = Math.ceil(length / 0.24);
    for (let i = 1; i < steps; i++) {
      const f = i / steps,
        x = a.x + (b.x - a.x) * f,
        z = a.z + (b.z - a.z) * f,
        y = a.y + (b.y - a.y) * f;
      if (y < height(x, z) + 0.08) return f * length;
      const hit = block(x, z, 0.08);
      if (hit && y < hit.baseY + hit.height + 2) return f * length;
    }
    return length;
  }
  return { terrain, stairs, height, raycast, clear, blocks, trees, plan: w };
}
export type Surface = ReturnType<typeof createSite>;
