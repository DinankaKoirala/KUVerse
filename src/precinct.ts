import { block8, local } from "./block8.ts";
import { entry, facadeOrigin } from "./administration.ts";
import type { Building } from "./types";
import { furniture } from "./campusLayout.ts";
import * as T from "three";
import type { Batch } from "./batch";
import type { P } from "./types";
type Height = (x: number, z: number) => number;
type Point = [number, number, number];
const seats = furniture.libraryBenches,
  iron = "#37403e",
  stone = "#bab19b",
  red = "#703537";
const angle = Math.atan2(13.45, 14.38),
  c = Math.cos(angle),
  s = Math.sin(angle);
function gate(u: number, v: number): P {
  return [57.5 + c * u - s * v, -256.8 + s * u + c * v];
}
const cars = furniture.parkedCars;
const gatePosts = furniture.gatePosts;
const bank = (z: number) => 62.85 - (z + 118) * 0.038;
function retained(z: number) {
  return (
    z > -142 && z < -83 && Math.abs(z + 119) > 3.5 && Math.abs(z + 97) > 3.5
  );
}
export function fixtureTop(x: number, z: number, r: number) {
  if (z < -234) {
    if (
      Math.abs(z + 245.5) < 2.08 + r &&
      cars.some((cx) => Math.abs(cx - x) < 0.93 + r)
    )
      return 1.51;
    if (
      x >= 35 - r &&
      x <= 48 + r &&
      Math.abs(z + 241.2 + (x - 35) * 1.07) < 0.33 + r * 1.47
    )
      return 1.64;
    const u = (x - 57.5) * c + (z + 256.8) * s,
      v = -(x - 57.5) * s + (z + 256.8) * c;
    if (Math.abs(u + 5.4) < 1.46 + r && Math.abs(v - 0.55) < 1.68 + r)
      return 3.45;
    if (
      gatePosts.some((post) => Math.abs(u - post) < 0.28 + r) &&
      v > -0.3 - r &&
      v < 3.2 + r
    )
      return 4.52;
    if (x > 16 - r && x < 34.3 + r && Math.abs(z + 242.6) < 0.15 + r)
      return 0.24;
  }
  if (x > 60 && x < 110 && z < -80 && z > -146) {
    if (retained(z) && Math.abs(x - bank(z)) < 0.24 + r) return 1.19;
    if (
      (Math.abs(x - 73) < 0.33 + r || Math.abs(x - 102) < 0.33 + r) &&
      seats.some((a) => Math.abs(z - a) < 1.06 + r)
    )
      return 0.955;
    if (
      Math.abs(z + 104.76) < 0.13 + r &&
      Math.abs(x - 84.57) < 15 &&
      [2.89, 5.91, 9.85, 13.79].some(
        (d) => Math.abs(Math.abs(x - 84.57) - d) < 0.16 + r,
      )
    )
      return 3.4;
  }
  if (
    z >= -146 - r &&
    z <= -102 + r &&
    (Math.abs(x - 68.25) < 0.53 + r || Math.abs(x - 106.65) < 0.53 + r)
  )
    return 0.7;
  return 0;
}
export function fixturesBlocked(x: number, z: number, r: number) {
  return fixtureTop(x, z, r) > 0;
}
export function libraryRise(x: number, z: number) {
  const d = -99.72 - z;
  return Math.abs(x - 84.57) < 3.12 && d >= 0 && d < 2.16
    ? Math.min(3, 1 + Math.floor((2.16 - d) / 0.36)) * 0.135
    : 0;
}
function pot(b: Batch, x: number, y: number, z: number, k: number) {
  b.tube([x, y, z], [x, y + 0.39, z], 0.165, 0.26, "#ab5738", 10);
  b.tube([x, y + 0.35, z], [x, y + 0.43, z], 0.285, 0.285, "#dd8554", 10);
  b.ball(x, y + 0.54, z, 0.32, 0.27, 0.32, "#52713d");
  for (let i = 0; i < 5; i++)
    b.ball(
      x + 0.16 * Math.cos(i * 2.5),
      y + 0.73 + 0.065 * Math.cos(i),
      z + 0.16 * Math.sin(i * 2.5),
      0.09,
      0.09,
      0.09,
      k % 2 ? "#f1a72e" : "#e65a42",
    );
}
export function quad(b: Batch, h: Height) {
  const y = h(86, -124);
  for (let j = 0; j < 3; j++) {
    const d = 2.16 - j * 0.36;
    b.box(84.57, y + 0.135 * j + 0.06, -99.72 - d / 2, 6.24, 0.15, d, stone);
    b.box(
      84.57,
      y + 0.135 * j + 0.083,
      -99.72 - d,
      6.24,
      0.055,
      0.035,
      "#847969",
    );
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 4; j++)
      pot(b, 84.57 + side * (3.65 + j * 1.35), y, -101, j);
    for (const z of seats) {
      const x = side < 0 ? 73 : 102;
      bench(b, x, y, z, side < 0 ? Math.PI : 0);
    }
  }
  // Brick paving joints and covered walkway bases.
  for (const x of [69.9, 105]) {
    b.box(x, y + 0.005, -124, 2.4, 0.035, 42, "#ad8468");
    for (let i = 0; i < 42; i++)
      b.box(x, y + 0.025, -144.5 + i, 2.4, 0.01, 0.025, "#735949");
  }
}
export function ring(b: Batch, h: Height) {
  for (let z = -142; z < -83; z++) {
    const x = bank(z),
      y = h(x, z);
    if (retained(z + 0.5)) {
      b.box(x, y + 0.31, z + 0.5, 0.39, 1.57, 1.03, "#655c52", 0.038);
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 2; k++)
          b.box(
            x - 0.2,
            y + 0.13 + j * 0.258,
            z + 0.25 + k * 0.5 + (j % 2) * 0.16,
            0.09,
            0.238,
            0.474,
            ["#96836b", "#b29b80", "#88796d", "#a0907b"][
              (j + k + Math.abs(z)) % 4
            ],
            0.038,
          );
      b.box(x, y + 1.13, z + 0.5, 0.51, 0.11, 1.035, stone, 0.038);
      if (z % 2 === 0)
        b.ball(
          x + 0.62,
          y + 1.32,
          z,
          0.95,
          0.68,
          1.43,
          z % 6 ? "#496e36" : "#668640",
        );
    }
    const west = x - 7.15;
    const pt = (u: number, v: number, offset: number): Point => [
      u,
      h(u, v) + offset,
      v,
    ];
    for (const [l, r, col] of [
      [-1.54, 0, "#b8987e"],
      [0, 0.17, stone],
    ] as const) {
      const a = west + l,
        d = west + r;
      b.quad(
        pt(a, z, 0.095),
        pt(a - 0.038, z + 1, 0.095),
        pt(d - 0.038, z + 1, 0.095),
        pt(d, z, 0.095),
        col,
      );
      b.quad(
        pt(d, z, 0.095),
        pt(d - 0.038, z + 1, 0.095),
        pt(d - 0.038, z + 1, -0.1),
        pt(d, z, -0.1),
        "#73655a",
      );
    }
  }
}
export function entrance(b: Batch, h: Height) {
  const level = h(...gate(0, 0)),
    brick = "#a25440";
  const at = (u: number, y: number, v: number): Point => {
    const [x, z] = gate(u, v);
    return [x, level + y, z];
  };
  const box = (
    u: number,
    y: number,
    v: number,
    w: number,
    t: number,
    d: number,
    col: string,
  ) => b.box(...at(u, y, v), w, t, d, col, angle);
  box(-5.4, 1.33, 0.55, 2.92, 3.9, 3.36, brick);
  box(-5.4, 3.35, 0.55, 3.14, 0.18, 3.56, stone);
  box(-5.4, 1.72, -1.15, 2.31, 1.73, 0.1, stone);
  box(-5.4, 1.72, -1.23, 2.13, 1.55, 0.07, "#354453");
  box(-5.4, 1.72, -1.27, 0.085, 1.56, 0.08, stone);
  box(-3.91, 1.82, 0.6, 0.08, 1.39, 2.17, "#405261");
  for (let i = 0; i < 3; i++)
    box(
      -5.4,
      0.07 + i * 0.135,
      -1.34,
      2.82 - i * 0.18,
      0.14,
      1.54 - i * 0.46,
      stone,
    );
  for (const u of gatePosts) {
    box(u, 1.63, 0, 0.58, 4.66, 0.58, brick);
    for (let j = 0; j < 22; j++)
      box(u, 0.13 + j * 0.17, 0, 0.6, 0.019, 0.6, "#bb8064");
    box(u, 3.98, 0, 0.78, 0.15, 0.78, stone);
    b.ball(...at(u, 4.26, 0), 0.25, 0.26, 0.25, "#ffedb3");
    box(u, 1.61, 1.78, 0.1, 1.44, 2.72, red);
    for (let j = 0; j <= 13; j++) {
      const v = 0.39 + j * 0.21,
        top = 3.5 - 0.21 * v;
      box(u, (top + 0.53) / 2, v, 0.064, top - 0.53, 0.055, red);
    }
    for (const y of [0.53, 0.83, 2.34, 3.5])
      b.tube(at(u, y, 0.32), at(u, y > 3 ? 2.85 : y, 3.18), 0.065, 0.065, red);
    for (let i = 0; i < 8; i++) {
      const p = (a: number) =>
        at(
          u - Math.sign(u) * 0.08,
          1.6 + 0.49 * Math.sin(a),
          1.76 + 0.49 * Math.cos(a),
        );
      b.tube(
        p((i * Math.PI) / 4),
        p(((i + 1) * Math.PI) / 4),
        0.033,
        0.033,
        "#cc976c",
        5,
      );
    }
  }
  // Low stone edge and rail between the uphill drive and the parking apron.
  for (let i = 0; i < 13; i++) {
    const x = 35.5 + i,
      z = -241.2 - (x - 35) * 1.07,
      y = h(x, z);
    const a = -Math.atan(1.07);
    b.box(x, y - 0.16, z, 1.5, 1.76, 0.38, "#837363", a);
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 2; k++) {
        const u = (k - 0.5) * 0.72 + (j % 2) * 0.17;
        b.box(
          x + u * 0.68 - 0.15,
          y + 0.14 + j * 0.216,
          z - u * 0.73 - 0.14,
          0.69,
          0.19,
          0.09,
          j % 2 ? "#b0a18c" : "#998973",
          a,
        );
      }
    b.box(x, y + 0.73, z, 1.51, 0.12, 0.45, stone, a);
    b.box(x, y + 1.17, z, 0.075, 0.9, 0.075, red);
    if (i) {
      const prev = h(x - 1, z + 1.07);
      for (const dy of [1.16, 1.59])
        b.tube([x - 1, prev + dy, z + 1.07], [x, y + dy, z], 0.05, 0.05, red);
    }
  }
  // Workshop entrance faces the parking apron.
  const ty = h(10, -236);
  for (const x of [6.5, 13.4]) {
    b.box(x, ty + 1.77, -235.83, 4.1, 3.75, 0.42, "#784936");
    b.box(x, ty + 1.72, -236.08, 3.72, 3.48, 0.12, "#414849");
    for (let i = 0; i < 10; i++)
      b.box(x, ty + 0.29 + i * 0.31, -236.16, 3.7, 0.027, 0.05, "#687272");
    b.box(x, ty + 3.62, -236.4, 4.55, 0.16, 1.56, stone);
  }
  for (const [i, x] of cars.entries())
    car(
      b,
      x,
      h(x, -245.5),
      -245.5,
      ["#ddd7c9", "#536d82", "#a53d34", "#dadcd6"][i],
    );
  for (let j = 0; j < 7; j++) {
    const x = 17.4 + 2.6 * j,
      z = -242.6;
    b.box(x, h(x, z) + 0.1, z, 2.56, 0.24, 0.28, stone);
    b.box(x, h(x, z) + 0.22, z, 1.18, 0.025, 0.3, "#d89a42");
  }
}

function car(b: Batch, x: number, y: number, z: number, paint: string) {
  const dark = "#24272e",
    glass = "#344857";
  b.box(x, y + 0.49, z, 1.75, 0.5, 4.04, paint);
  b.box(x, y + 0.75, z, 1.69, 0.21, 3.88, paint);
  b.box(x, y + 0.25, z, 1.7, 0.12, 4.1, dark);
  b.box(x, y + 1.46, z + 0.17, 1.46, 0.095, 1.93, paint);
  const p = (k: number, f: number, t: number): Point => [
    x + k * (0.83 - 0.11 * t),
    y + 0.83 + t * 0.59,
    z + 0.17 + f * (1.47 - 0.5 * t),
  ];
  for (const k of [-1, 1]) {
    b.quad(p(k, -1, 0), p(k, 1, 0), p(k, 1, 1), p(k, -1, 1), glass);
    b.quad(
      p(-1, k, 0),
      p(1, k, 0),
      p(1, k, 1),
      p(-1, k, 1),
      k < 0 ? "#567284" : glass,
    );
    b.tube(
      [x + k * 0.83, y + 0.83, z + 0.17],
      [x + k * 0.72, y + 1.42, z + 0.17],
      0.041,
      0.042,
      dark,
    );
    b.box(x + k * 0.59, y + 0.59, z - 2.03, 0.44, 0.17, 0.04, "#fff2c1");
    b.box(x + k * 0.59, y + 0.59, z + 2.03, 0.44, 0.17, 0.04, "#b72f28");
    b.box(x, y + 0.47, z + k * 2.04, 0.44, 0.13, 0.04, "#8c3030");
    for (const f of [-1, 1]) {
      b.tube(p(k, f, 0), p(k, f, 1), 0.049, 0.049, paint);
      const wheel = (d: number): Point => [x + k * d, y + 0.325, z + f * 1.3];
      b.tube(wheel(0.7), wheel(0.93), 0.326, 0.326, dark, 12);
      b.tube(wheel(0.932), wheel(0.945), 0.195, 0.195, "#b1b4b1", 10);
    }
  }
}
export function signs(h: Height, admin: Building & { baseY: number }) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 768;
  const ctx = canvas.getContext("2d")!;
  const pos: number[] = [],
    uv: number[] = [];
  function label(
    text: string,
    row: number,
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    a: number,
    bg: string,
    fg: string,
  ) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, row * 128, 1024, 128);
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = row === 3 ? "bold 79px Georgia" : "bold 94px Arial";
    ctx.fillText(text, 512, 64 + row * 128, 960);
    for (const [i, j] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ]) {
      pos.push(
        x - (i - 0.5) * w * Math.cos(a),
        y + (0.5 - j) * d,
        z - (i - 0.5) * w * Math.sin(a),
      );
      uv.push(0.01 + 0.98 * i, 1 - (row + 0.015 + j * 0.97) / 6);
    }
  }
  const [x, z] = gate(-5.4, -1.19);
  label(
    "ATM",
    0,
    x,
    h(...gate(0, 0)) + 2.95,
    z,
    2.32,
    0.52,
    angle,
    "#faf2d7",
    "#223766",
  );
  label(
    "TECHNICAL TRAINING CENTRE",
    1,
    10,
    h(10, -236) + 4.15,
    -236.13,
    11,
    0.64,
    0,
    "#783e32",
    "#fff4dc",
  );
  const [u, v] = gate(-3.69, 1.76);
  label(
    "CAR / BUS PARKING",
    2,
    u + 0.07,
    h(...gate(0, 0)) + 2.19,
    v + 0.07,
    2.43,
    0.41,
    angle + Math.PI / 2,
    "#ffce51",
    "#3c302d",
  );
  const center = facadeOrigin(admin);
  label(
    entry.name,
    3,
    center.x,
    admin.baseY + entry.signY,
    center.z - entry.signOffset,
    10.35,
    0.7,
    0,
    "#874832",
    "#fff0cc",
  );
  label(
    block8.name,
    4,
    ...([local(0, 2.09)[0], block8.level + 4.14, local(0, 2.09)[1]] as [
      number,
      number,
      number,
    ]),
    6.51,
    0.55,
    block8.angle,
    "#763e34",
    "#fff5d8",
  );
  label(
    "BLOCK 8   /   DOCE",
    5,
    local(0, 2.084)[0],
    block8.level + 3.56,
    local(0, 2.084)[1],
    3.75,
    0.25,
    block8.angle,
    "#632d32",
    "#fff0ce",
  );
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const map = new T.CanvasTexture(canvas);
  map.anisotropy = 4;
  map.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshBasicMaterial({ map, side: T.DoubleSide });
  return new T.Mesh(geometry, material);
}

export function bench(
  b: Batch,
  x: number,
  y: number,
  z: number,
  angle: number,
) {
  const start = b.positions.length,
    side = 1;
  for (const a of [-0.79, 0.79]) {
    b.box(x, y + 0.22, z + a, 0.54, 0.44, 0.125, iron);
    b.box(x + side * 0.27, y + 0.65, z + a, 0.055, 0.61, 0.068, iron);
  }
  for (let i = -2; i <= 2; i++)
    b.box(
      x + i * 0.108,
      y + 0.465,
      z,
      0.096,
      0.06,
      2.08,
      i % 2 ? "#95613b" : "#b17946",
    );
  for (let i = 0; i < 3; i++)
    b.box(
      x + side * 0.23,
      y + 0.64 + i * 0.128,
      z,
      0.07,
      0.108,
      2.08,
      "#915435",
    );
  const c = Math.cos(angle),
    s = Math.sin(angle);
  for (let i = start; i < b.positions.length; i += 3) {
    const u = b.positions[i] - x,
      v = b.positions[i + 2] - z;
    b.positions[i] = x + c * u - s * v;
    b.positions[i + 2] = z + s * u + c * v;
  }
}
