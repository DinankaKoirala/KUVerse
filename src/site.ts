import { roofSampler } from "./roofs.ts";
import { clearApron, doorstep, obstacle } from "./block8.ts";
import { approach, facadeOrigin, entry } from "./administration.ts";
import { connections } from "./campusLayout.ts";
import { poolTop, poolBlocked } from "./fountain.ts";
import { fixtureTop, fixturesBlocked, libraryRise } from "./precinct.ts";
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
  w = {
    ...w,
    roads: [
      ...w.roads.filter((r) => r.name !== "Steps"),
      ...connections(w.roads),
    ],
  };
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
  const steps = admin && approach(admin, terrain.height);
  const origin = admin && facadeOrigin(admin);
  function height(x: number, z: number) {
    const rise = doorstep(x, z);
    if (rise) return terrain.height(x, z) + rise;
    const step = stairs.sample(x, z);
    if (step !== undefined) return step;
    const y = terrain.height(x, z),
      u = x - plaza[0],
      v = z - plaza[1],
      r = Math.hypot(u, v);
    const front = steps?.height(x, z);
    if (front !== undefined) return front;
    // South entrance.
    if (admin && z < -145 && z > -163) {
      const [a, b, c] = admin.rings[0],
        gap = Math.abs(x - (a[0] + b[0]) / 2);
      if (z < a[1]) return y;
      const count = 3,
        distance = z - c[1];
      const j = count - 1 - Math.max(0, Math.round((distance - 0.42) / 0.32));
      if (
        distance >= 0.24 &&
        j >= 0 &&
        gap < ((b[0] - a[0]) / 9) * 1.65 - 0.0475 * j
      )
        return Math.max(y, admin.baseY + 0.096 * (j + 1));
    }
    if (r >= 15) {
      if (
        z >= -145 &&
        z <= -103 &&
        (Math.abs(x - 69.9) < 1.2 || Math.abs(x - 105) < 1.2)
      )
        return y + 0.025;
      if (
        z >= -142 &&
        z < -83 &&
        x >= 54.16 - (z + 118) * 0.038 &&
        x <= 55.87 - (z + 118) * 0.038
      )
        return y + 0.095;
      return y + libraryRise(x, z);
    }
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
      clearApron(x, z) ||
      poolBlocked(x, z, 1.3) ||
      fixturesBlocked(x, z, 1.1) ||
      (z < -250 && x > 45) ||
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
  for (let i = 0; i < 9; i++) {
    const z = -141 + i * 7;
    plant(52 - (z + 118) * 0.038, z, 8 + (i % 4), i % 3);
    plant(64.65 - (z + 118) * 0.038, z + 1, 9 + (i % 3), i % 4);
    plant(50 + i * 0.87, -221 + i * 2.4, 7 + (i % 4), i % 3);
  }
  // Trees stand just inside the surveyed northern property line.
  for (const [x, z] of [
    [5, -240],
    [10, -245],
    [16, -250],
    [22, -255],
    [28, -257],
    [34, -261],
    [42, -265],
    [59, -247],
    [62, -243],
    [67, -240],
  ]) {
    if (inside(x, z, w.boundary) && !nearby(x, z, 2)) {
      const tree = { x, z, h: 7 + Math.abs(x % 5), r: 0.22, variant: x % 4 };
      const k = key(x, z);
      if (!bins.has(k)) bins.set(k, []);
      bins.get(k)!.push(tree);
      trees.push(tree);
    }
  }
  for (const [x, z, h, v] of [
    [73, -219, 8, 0],
    [81, -219, 7, 1],
    [91, -216, 8, 2],
    [97, -207, 9, 0],
    [89, -198, 6, 3],
    [74, -202, 7, 2],
  ])
    plant(x, z, h, v);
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
    (c) => c.id !== "area-17" && c.kind === "water" && c.rings[0].length !== 16,
  );
  const roof = roofSampler();
  function openSpace(x: number, z: number, margin: number, crossing = false) {
    return (
      inside(x, z, w.boundary) &&
      !nearRing(x, z, w.boundary, margin) &&
      (crossing ||
        (!nearby(x, z, margin) &&
          !lakes.some(
            (l) =>
              inside(x, z, l.rings[0]) ||
              nearRing(x, z, l.rings[0], margin + 0.18),
          )))
    );
  }
  // Positive heights are landable surfaces. Infinity is reserved for boundaries,
  // buildings, tree trunks and areas outside the walkable campus.
  function support(x: number, z: number, margin = 0.22, crossing = false) {
    if (!openSpace(x, z, margin, crossing)) return Infinity;
    if (crossing && !openSpace(x, z, margin)) return height(x, z) + 2.2;
    const building = block(x, z, margin);
    if (building) return roof(building, x, z);
    if (origin) {
      const d = origin.z - z,
        u = Math.abs(x - origin.x);
      if (d > 0 && d < entry.porch + entry.count * entry.depth) {
        if (u < 5.3 + margin && d < 1.43 + margin) return admin!.baseY + 8.84;
        if (
          Math.abs(u - entry.half + 0.14) < 0.14 + margin ||
          (d > entry.porch && Math.abs(u - 5.66) < 0.32 + margin)
        )
          return Infinity;
      }
    }
    const floor = height(x, z);
    let top = Math.max(
      obstacle(x, z, margin),
      poolTop(x, z, margin),
      fixtureTop(x, z, margin),
    );
    if (stairs.blocked(x, z, margin)) top = Math.max(top, 0.94);
    for (const o of obstacles) {
      const d = (x - o.x) ** 2 + (z - o.z) ** 2;
      if (d < (o.r + margin) ** 2) {
        if (o.x === pool[0] && o.z === pool[1] && d < (1.18 + margin) ** 2)
          top = Math.max(top, 2.63);
        else top = Math.max(top, o.h);
      }
    }
    return floor + top;
  }
  function clear(x: number, z: number, margin = 0.32) {
    return support(x, z, margin) === height(x, z);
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
      if (hit && y < roof(hit, x, z)) return f * length;
    }
    return length;
  }
  return {
    terrain,
    stairs,
    height,
    support,
    raycast,
    clear,
    blocks,
    trees,
    plan: w,
  };
}
export type Surface = ReturnType<typeof createSite>;
