import type { Batch } from "./batch.ts";
import { inside, type P } from "./types.ts";
type V = [number, number, number];
// White spur on the survey, traced in the same pixel frame as the fountain.
export const paving: P[] = [
  [18, 85],
  [49, 96],
  [73, 81],
  [82, 99],
  [100, 107],
  [105, 125],
  [96, 144],
  [115, 153],
  [103, 184],
  [68, 173],
  [56, 144],
  [37, 115],
].map(([x, y]) => [
  (2490 + x - 1955.625) / 5.6595,
  (600 + y - 1942.5) / 5.6595,
]);
export const block8 = {
  door: [112.85, -207.32] as P,
  angle: Math.atan2(-13.451, 5.566),
  level: 11.75,
  name: "DEPARTMENT FOR COMPUTER ENGINEERING",
  bikes: [
    [108.6, -216.6, "#a93e35"],
    [109.05, -215.26, "#344f67"],
    [109.32, -213.94, "#ddae54"],
  ] as [number, number, string][],
};
const {
    door: [x, z],
    angle,
    level,
  } = block8,
  c = Math.cos(angle),
  s = Math.sin(angle);
export function local(u: number, d: number): P {
  return [x + c * u + s * d, z + s * u - c * d];
}
export function clearApron(a: number, b: number) {
  return (
    a > 96 &&
    a < 119 &&
    b > -227 &&
    b < -201 &&
    (inside(a, b, paving) ||
      Math.hypot(a - x, b - z) < 8 ||
      Math.hypot(a - 106, b + 217) < 6)
  );
}
export function doorstep(a: number, b: number) {
  const u = Math.abs((a - x) * c + (b - z) * s),
    d = (a - x) * s - (b - z) * c;
  if (u > 2.75 || d < 0 || d > 2.65) return 0;
  return 0.135 * Math.min(3, 1 + Math.floor((2.65 - d) / 0.35));
}
const bikeYaw = -0.43,
  co = Math.cos(bikeYaw),
  si = Math.sin(bikeYaw);
export function obstacle(a: number, b: number, r: number) {
  if (a < 100 || a > 118 || b < -221 || b > -200) return 0;
  const u = Math.abs((a - x) * c + (b - z) * s),
    d = (a - x) * s - (b - z) * c;
  if (Math.abs(u - 2.36) < 0.27 + r && d > -0.1 && d < 1.78 + r) return 3.6;
  return block8.bikes.some(
    ([p, q]) =>
      Math.abs((a - p) * co + (b - q) * si) < 1 + r &&
      Math.abs((b - q) * co - (a - p) * si) < 0.4 + r,
  )
    ? 1.06
    : 0;
}
export function entrance8(batch: Batch, h: (x: number, z: number) => number) {
  const box = (
    u: number,
    y: number,
    d: number,
    w: number,
    t: number,
    depth: number,
    col: string,
  ) => {
    const [a, b] = local(u, d);
    batch.box(a, level + y, b, w, t, depth, col, angle);
  };
  const brick = "#994834",
    cream = "#e0c8a4",
    iron = "#632d32";
  for (let j = 0; j < 3; j++) {
    const d = 2.65 - j * 0.35;
    box(0, j * 0.135 + 0.0675, d / 2, 5.5, 0.135, d, "#a39482");
    box(0, j * 0.135 + 0.11, d, 5.5, 0.05, 0.045, cream);
  }
  box(0, 1.88, 0.22, 5.18, 3.1, 0.56, brick);
  box(0, 1.82, 0.52, 3.72, 2.86, 0.15, cream);
  box(0, 1.8, 0.61, 3.54, 2.78, 0.08, "#223949");
  for (const side of [-1, 1]) {
    box(side * 0.84, 1.73, 0.666, 1.57, 2.53, 0.05, "#345365");
    box(side * 0.84, 0.68, 0.71, 1.56, 0.49, 0.06, iron);
    box(side * 0.13, 1.56, 0.76, 0.055, 0.63, 0.065, "#f8c97a");
    box(side * 0.84, 2.58, 0.71, 1.58, 0.055, 0.05, cream);
    box(side * 2.36, 1.92, 1.46, 0.48, 3.05, 0.51, brick);
    for (let j = 0; j < 15; j++)
      box(side * 2.36, 0.52 + j * 0.195, 1.46, 0.496, 0.017, 0.526, "#c57956");
    box(side * 2.36, 3.39, 1.46, 0.65, 0.17, 0.66, cream);
    const [a, b] = local(side * 2.36, 1.77);
    batch.ball(a, level + 2.8, b, 0.135, 0.185, 0.135, "#fff0b7");
    for (let j = 0; j < 6; j++)
      box(side * 2.04, 1.7, 0.58 + j * 0.16, 0.04, 2.53, 0.041, iron);
  }
  box(0, 3.56, 1, 6.58, 0.21, 2.14, iron);
  box(0, 3.7, 1, 6.73, 0.1, 2.21, cream);
  box(0, 4.14, 1.59, 6.6, 0.81, 0.96, brick);
  box(0, 4.56, 1.59, 6.74, 0.08, 1.12, cream);
  for (const [a, b, color] of block8.bikes)
    motorcycle(batch, a, h(a, b), b, color, h);
}
function motorcycle(
  b: Batch,
  x: number,
  y: number,
  z: number,
  paint: string,
  h: (a: number, b: number) => number,
) {
  const tire = "#242731",
    rim = "#a8a8a0",
    steel = "#565966";
  const p = (a: number, v: number, d = 0): V => [
    x + a * co - d * si,
    y + v,
    z + a * si + d * co,
  ];
  const tube = (a: V, c: V, r: number, col: string) =>
    b.tube(a, c, r, r, col, 6);
  for (const k of [-1, 1]) {
    const cx = k * 0.68,
      cy = h(x + cx * co, z + cx * si) - y + 0.31;
    const wheel = (i: number) =>
      p(
        cx + 0.263 * Math.cos((i * Math.PI) / 7),
        cy + 0.263 * Math.sin((i * Math.PI) / 7),
      );
    for (let i = 0; i < 14; i++) {
      tube(wheel(i), wheel(i + 1), 0.061, tire);
      if (i % 2 === 0) tube(p(cx, cy), wheel(i), 0.016, rim);
    }
    tube(p(cx, cy, -0.09), p(cx, cy, 0.09), 0.09, steel);
    for (const side of [-1, 1])
      tube(
        p(cx, cy, side * 0.084),
        p(k < 0 ? -0.42 : 0.1, k < 0 ? 0.97 : 0.56, side * 0.084),
        0.034,
        rim,
      );
  }
  b.box(...p(0.07, 0.49), 0.58, 0.38, 0.33, steel, bikeYaw);
  b.box(...p(0.35, 0.765), 0.84, 0.15, 0.39, tire, bikeYaw);
  b.ball(...p(-0.22, 0.78), 0.41, 0.25, 0.29, paint);
  b.box(...p(0.74, 0.69), 0.21, 0.11, 0.34, "#c73d2a", bikeYaw);
  b.ball(...p(-0.55, 0.92), 0.16, 0.14, 0.15, creamLight);
  tube(p(-0.42, 1, -0.39), p(-0.42, 1, 0.39), 0.032, tire);
  tube(p(0.05, 0.36, -0.22), p(0.85, 0.51, -0.22), 0.073, rim);
  tube(p(0.12, 0.4), p(0.21, 0, 0.2), 0.025, tire);
}
const creamLight = "#fff1c7";
