import type { Batch } from "./batch.ts";
import type { Building } from "./types.ts";

// Distances from the north wall in metres. Rendering and walking share the profile.
export const entry = {
  rise: 0.45,
  landing: 0.58,
  count: 12,
  depth: 0.36,
  porch: 5.8,
  half: 10.5,
  name: "KATHMANDU UNIVERSITY",
  signY: 6.15,
  signOffset: 1.44,
};
export function facadeOrigin(block: Building) {
  const [a, b] = block.rings[0];
  return { x: (a[0] + b[0]) / 2, z: a[1] };
}
export function approach(
  block: Building & { baseY: number },
  ground: (x: number, z: number) => number,
) {
  const { x, z } = facadeOrigin(block);
  const { count, depth, porch, half, landing } = entry;
  const foot = porch + count * depth,
    bottom = ground(x, z - foot),
    top = block.baseY + landing;
  const step = (j: number) => bottom + ((top - bottom) * j) / count;
  function height(u: number, v: number) {
    const d = z - v;
    if (d < 0 || d > foot || Math.abs(u - x) > half) return;
    return step(Math.min(count, 1 + Math.floor((foot - d) / depth)));
  }
  function draw(b: Batch) {
    const cream = "#dfd2b9",
      stone = "#948980";
    b.box(x, top - 0.53, z - porch / 2, 2 * half, 1.06, porch, stone);
    b.box(x, top - 0.035, z - porch / 2, 2 * half, 0.07, porch, cream);
    for (let i = 1; i <= count; i++) {
      const v = z - foot + (i - 0.5) * depth,
        y = step(i);
      b.box(
        x,
        y - 0.64,
        v,
        2 * half,
        1.28,
        depth + 0.002,
        i % 2 ? "#95877b" : "#a49a90",
      );
      b.box(x, y - 0.025, v - depth / 2, 2 * half, 0.05, 0.042, "#d6caba");
      for (const side of [-1, 1]) {
        if (i % 2 === 0) {
          const u = x + side * 5.86;
          b.tube([u, y, v], [u, y + 0.27, v], 0.13, 0.195, "#ad5230", 9);
          b.ball(u, y + 0.4, v, 0.27, 0.23, 0.26, "#548238");
          b.ball(
            u,
            y + 0.57,
            v,
            0.16,
            0.12,
            0.15,
            i % 4 ? "#ffbe41" : "#e35e52",
          );
        }
        for (const offset of [5.46, half - 0.14]) {
          const u = x + side * offset;
          b.box(u, y + 0.26, v, 0.22, 0.59, depth + 0.003, "#bbad98");
          b.tube(
            [u, step(i - 1) + 0.76, v - depth / 2],
            [u, y + 0.76, v + depth / 2],
            0.113,
            0.113,
            cream,
            8,
          );
        }
      }
    }
    for (const side of [-1, 1]) {
      const u = x + side * (half - 0.14);
      b.box(u, top + 0.72, z - porch / 2, 0.28, 0.15, porch, cream);
      for (let i = 0; i <= 10; i++)
        b.box(u, top + 0.34, z - (porch * i) / 10, 0.14, 0.68, 0.16, cream);
    }
  }
  return { height, draw };
}
export function adminFront(b: Batch, block: Building) {
  const { x, z } = facadeOrigin(block);
  const box = (
    u: number,
    y: number,
    d: number,
    w: number,
    h: number,
    t: number,
    color: string,
  ) => b.box(x + u, y, z - d, w, h, t, color);
  const brick = "#924f3c",
    frame = "#d1c5ae",
    slate = "#59575a";
  box(0, 4.38, 0.68, 10.56, 8.74, 1.34, brick);
  for (const j of [-1, 0, 1]) {
    const u = j * 3.4;
    for (const [y, h] of [
      [1.78, 2.46],
      [4.48, 2.45],
      [7.55, 2.01],
    ]) {
      box(u, y, 1.365, 3.08, h, 0.055, y > 5 ? "#43566b" : "#354858");
      for (const side of [-1, 1])
        box(u + side * 1.55, y, 1.41, 0.057, h, 0.045, frame);
      box(u, y, 1.41, 0.06, h, 0.045, frame);
      box(u, y + h * 0.19, 1.41, 3.1, 0.055, 0.05, frame);
    }
  }
  for (const y of [3.13, 5.77, 8.7]) box(0, y, 0.8, 10.85, 0.145, 1.46, frame);
  box(0, entry.signY, 1.37, 10.52, 0.7, 0.109, brick);
  box(0, 3.14, 2.16, 4.84, 0.16, 2.36, slate);
  for (let i = 0; i < 6; i++)
    box(
      0,
      3.26 + i * 0.082,
      2.15,
      4.8 - i * 0.31,
      0.09,
      2.32 - i * 0.18,
      "#795247",
    );
  for (const side of [-1, 1]) {
    box(side * 2.1, 1.81, 3, 0.16, 2.54, 0.16, frame);
    box(side * 0.14, 1.56, 1.46, 0.042, 0.54, 0.055, "#e8bc70");
  }
}
