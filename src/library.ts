import type { Batch } from "./batch.ts";
import type { Building } from "./types.ts";
type V = [number, number, number];
const slate = "#52565b",
  cement = "#b1aaa0",
  trim = "#e2ded2",
  shade = "#514943",
  brick = "#a76149";

// North elevation and lobby from KUCL field photographs, figures 75 and 77.
// Keep the survey envelope. The drone view constrains the truncated hip roof.
export function library(b: Batch, block: Building, lod: number) {
  const xs = block.rings[0].map((p) => p[0]),
    zs = block.rings[0].map((p) => p[1]);
  const w = Math.max(...xs) - Math.min(...xs),
    d = Math.max(...zs) - Math.min(...zs);
  const x = Math.min(...xs) + w / 2,
    z = Math.min(...zs) + d / 2,
    h = block.height;
  b.box(x, h / 2, z, w, h, d, brick);
  b.box(x, 0.24, z, w + 0.21, 0.48, d + 0.21, "#716963");
  const crest = h + 3.85;
  for (let face = 0; face < 4; face++) {
    const a = (face * Math.PI) / 2,
      c = Math.cos(a),
      s = Math.sin(a),
      north = face === 2;
    const half = (face % 2 ? d : w) * 0.5,
      depth = (face % 2 ? w : d) * 0.5;
    const p = (u: number, y: number, v: number): V => [
      x + c * u - s * (depth + v),
      y,
      z + s * u + c * (depth + v),
    ];
    const box = (
      u: number,
      y: number,
      v: number,
      l: number,
      t: number,
      k: number,
      color: string,
    ) => {
      const [px, , pz] = p(u, y, v);
      b.box(px, y, pz, l, t, k, color, a);
    };
    const plate = (
      u: number,
      y: number,
      v: number,
      l: number,
      t: number,
      color: string,
      k = 1,
    ) => {
      b.quad(
        p(u - l / 2, y - t / 2, v),
        p(u + l / 2, y - t / 2, v),
        p(u + l / 2, y + t / 2, v),
        p(u - l / 2, y + t / 2, v),
        color,
        k,
      );
    };
    const ridge = (q: number): V => p(q * half * 0.48, crest, depth * -0.52);
    const edge = (q: number): V => p(q * (half + 0.77), h + 0.2, 0.77);
    // Narrow bands of weathering follow the slate courses.
    const n = lod === 0 ? 29 : 1;
    const between = (j: number, q: number): V => {
      const lo = edge(q),
        hi = ridge(q),
        t = j / n;
      return [
        lo[0] + (hi[0] - lo[0]) * t,
        lo[1] + (hi[1] - lo[1]) * t,
        lo[2] + (hi[2] - lo[2]) * t,
      ];
    };
    for (let j = 0; j < n; j++)
      b.quad(
        between(j, -1),
        between(j, 1),
        between(j + 1, 1),
        between(j + 1, -1),
        slate,
        0.86 + (j % 4) * 0.067,
      );
    b.tube(edge(-1), ridge(-1), 0.082, 0.088, "#898986", 5);
    box(0, h + 0.07, 0, 2 * half + 1.54, 0.26, 1.54, "#64625f");
    box(0, h - 0.13, 0.12, 2 * half + 0.32, 0.19, 0.27, shade);
    for (const y of [h * 0.445, h * 0.778])
      box(0, y, 0.012, half * 2, 0.41, 0.19, cement);
    for (let j = -2; j <= 2; j++) {
      const u = j * half * 0.373;
      for (let f = 0; f < 3; f++) {
        const y = h * [0.235, 0.617, 0.887][f],
          height = h * [0.231, 0.15, 0.108][f];
        if (!f && north && !j) continue;
        const width =
          half * (Math.abs(j) === 2 ? (f === 2 ? 0.293 : 0.165) : 0.325);
        const glass =
          (j + f + face) % 4 === 0
            ? "#5d7888"
            : f === 0
              ? "#374548"
              : f === 1
                ? "#788b90"
                : "#617075";
        plate(u, y, 0.012, width + 0.23, height + 0.24, shade);
        plate(u, y, 0.022, width + 0.14, height + 0.14, trim);
        plate(u, y, 0.035, width, height, glass);
        if (lod > 1) continue;
        const bays = width > 4 ? 4 : 3;
        for (let k = 1; k < bays; k++) {
          const dx = u - width * 0.5 + (k * width) / bays;
          plate(dx, y, 0.051, 0.068, height, trim);
          if (!lod && (k + j + face + f) % 4 === 0)
            plate(
              dx + width / (2 * bays),
              y,
              0.04,
              width / bays - 0.08,
              height,
              "#455f6b",
            );
        }
        plate(u, y + height * 0.29, 0.063, width, 0.047, trim);
        box(
          u,
          y - height * 0.5 - 0.085,
          0.11,
          width + 0.33,
          0.115,
          0.29,
          "#a7a094",
        );
        if (!lod)
          plate(
            u,
            y - height * 0.5 - 0.205,
            0.004,
            width + 0.32,
            0.134,
            "#834d3d",
          );
      }
    }
    for (let j = 0; j <= 5; j++) {
      const u = (j - 2.5) * half * 0.387;
      box(u, h * 0.49, 0.06, 0.34, h * 0.98, 0.195, cement);
      if (!lod) plate(u - 0.203, h * 0.47, 0.008, 0.067, h * 0.94, "#744c40");
    }
    if (!lod) {
      // Occasional darker stretchers break up the exposed brick spandrels.
      for (let j = 0; j < 90; j++) {
        const u = ((j * 9.317 + j * j * 0.113) % (half * 2 - 0.8)) - half + 0.4;
        const y = h * (j % 2 ? 0.497 : 0.388) + ((j % 3) - 1) * 0.117;
        plate(u, y, 0.003, 0.265, 0.094, j % 5 ? "#91533e" : "#b96f52");
      }
      for (const q of [-1, 1])
        box(q * (half - 0.24), h / 2, 0.16, 0.125, h, 0.118, "#5a5752");
    }
    if (north) {
      // Short return of the sheltered walk along the quad. Its columns straddle
      // the mapped path and leave the centre of the entrance clear.
      const u = 1.55;
      box(u, 1.7, 0.13, 5.1, 3.4, 0.32, "#543830");
      box(u, 1.55, 0.32, 3.75, 3.1, 0.12, "#1c3035");
      box(u, 2.57, 0.46, 4.16, 0.69, 0.15, "#1e3850");
      box(u, 3.71, 1.55, 6.55, 0.45, 3.3, cement);
      box(u, 3.53, 1.71, 6.56, 0.1, 3.32, shade);
      box(0, 3.26, 4.16, 2 * half + 0.44, 0.28, 2.24, "#8d8980");
      box(0, 3.14, 5.22, 2 * half + 0.44, 0.098, 0.16, shade);
      for (let j = 0; j < 8; j++)
        box(
          u + (j - 3.5) * half * 0.25 + (j === 3 ? -0.92 : j === 4 ? 0.92 : 0),
          1.56,
          5.04,
          0.233,
          3.14,
          0.245,
          "#aea99e",
        );
      for (const q of [-1, 1])
        box(u + q * 2.75, 1.72, 2.97, 0.33, 3.5, 0.34, cement);
      if (lod === 0) {
        for (let j = -2; j <= 2; j++)
          box(u + j * 0.9, 1.4, 0.422, 0.051, 2.8, 0.08, trim);
        for (const q of [-1, 1])
          box(u + q * 0.124, 1.4, 0.49, 0.032, 0.52, 0.05, "#c4ad76");
        const letters = [
          "44447",
          "72227",
          "65656",
          "65655",
          "25755",
          "65655",
          "55222",
        ];
        letters.forEach((g, i) =>
          Array.from(g).forEach((bits, j) => {
            for (let k = 0; k < 3; k++)
              if (+bits & (4 >> k))
                plate(
                  u + (i - 3) * 0.32 + (k - 1) * 0.07,
                  2.57 + (0.16 - j * 0.08),
                  0.545,
                  0.074,
                  0.084,
                  "#efd589",
                );
          }),
        );
      }
    }
  }
  b.box(x, crest - 0.085, z, w * 0.48, 0.17, d * 0.48, "#79766e");
  for (const sign of [-1, 1]) {
    b.box(
      x,
      crest + 0.17,
      z + sign * (d * 0.24 - 0.09),
      w * 0.48,
      0.4,
      0.18,
      cement,
    );
    b.box(
      x + sign * (w * 0.24 - 0.09),
      crest + 0.17,
      z,
      0.18,
      0.4,
      d * 0.48,
      cement,
    );
    b.box(x + sign * 3.1, crest + 0.48, z - 2, 1.4, 0.96, 1.4, "#827c72");
    b.box(x + sign * 3.1, crest + 1, z - 2, 1.63, 0.11, 1.63, shade);
  }
  b.box(x, crest + 0.58, z, 4, 1.16, 3.3, "#777f7c");
  b.box(x, crest + 1.2, z, 4.3, 0.12, 3.5, slate);
  b.tube([x, crest + 1, z], [x, crest + 6.9, z], 0.082, 0.026, "#85847e", 6);
}

// Broad stone fan on both sides of the central walk, with the pale ochre aisle
// edges seen in the supplied Bebop2 capture. Y=0 is the central plaza.
export function amphitheatre(b: Batch, x: number, z: number, r: number) {
  const segments = 96;
  const pt = (i: number, rad: number, y: number): V => [
    x + Math.sin((i * Math.PI * 2) / segments) * rad,
    y,
    z - Math.cos((i * Math.PI * 2) / segments) * rad,
  ];
  for (let i = 0; i < segments; i++) {
    const ring = (a: number, c: number, y: number, color: string, k = 1) =>
      b.quad(
        pt(i, a, y),
        pt(i, c, y),
        pt(i + 1, c, y),
        pt(i + 1, a, y),
        color,
        k,
      );
    const wall = (a: number, lo: number, hi: number, color: string) =>
      b.quad(
        pt(i, a, lo),
        pt(i, a, hi),
        pt(i + 1, a, hi),
        pt(i + 1, a, lo),
        color,
      );
    // The survey marks this 4.64 m radius feature as water, despite its dry
    // appearance in the 2016 capture. Keep the scan's stone coping.
    b.tri(
      [x, 0.17, z],
      pt(i, 0.257 * r, 0.17),
      pt(i + 1, 0.257 * r, 0.17),
      "#639ca3",
      0.975 + Math.sin(i * 0.14) * 0.034,
    );
    ring(0.257 * r, 0.283 * r, 0.17, "#50828a");
    wall(0.283 * r, 0.17, 0.31, "#635546");
    ring(0.283 * r, 0.31 * r, 0.31, "#af9c83", 0.88 + ((i * 31) % 13) * 0.016);
    wall(0.31 * r, 0.047, 0.31, "#7a6953");
    for (let j = 0; j < 10; j++)
      ring(
        (0.31 + j * 0.043) * r,
        (0.353 + j * 0.043) * r,
        0.047,
        "#958b79",
        0.88 +
          ((i * i * 19 + j * j * 11 + i * 67 + j * 97 + 7 * i * j) % 47) *
            0.005,
      );
    const q = i % 48;
    const aisle = q < 2 || q > 45 || q === 8 || q === 39 || q === 38 || q === 9;
    for (let j = 0; j < 5; j++) {
      const a = (0.74 + j * 0.052) * r,
        h = 0.047 + (aisle ? 0 : (j + 1) * 0.117);
      if (!aisle) wall(a, 0.047, h, "#625e56");
      ring(
        a,
        a + 0.052 * r,
        h,
        aisle ? "#a39b88" : "#8e887d",
        0.84 + ((i + 3 * j) % 7) * 0.045,
      );
      if (!aisle && (q === 7 || q === 10 || q === 37 || q === 40))
        ring(a, a + 0.052 * r, h + 0.005, "#c59446");
      if (!aisle && j === 4) wall(r, -0.55, h, "#776b5a");
      if (!aisle)
        for (const [k, exposed] of [
          [i, q === 2 || q === 10 || q === 40],
          [i + 1, q === 7 || q === 37 || q === 45],
        ] as const)
          if (exposed)
            b.quad(
              pt(k, a, 0.047),
              pt(k, a, h),
              pt(k, a + 0.052 * r, h),
              pt(k, a + 0.052 * r, 0.047),
              "#776b5a",
            );
    }
  }
}
