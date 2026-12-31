import { block8 } from "./block8.ts";
import { entry } from "./administration.ts";
import { terraceLift } from "./campusLayout.ts";
import { roadGrade } from "./roads.ts";
import type { Road } from "./types.ts";
import { inside, segment, type P, type Building } from "./types.ts";
export const half = 400,
  step = 2.5,
  cells = (half * 2) / step;
const stride = cells + 1;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n));
// Generalised elevation profiles from the printed index contours, in page pixels.
// Intervening grades are estimates. No old DEM or online height service is used.
const columns = [
  60, 200, 365, 480, 530, 665, 705, 730, 750, 780, 825, 875, 930, 977, 1016,
  1060, 1140, 1230, 1320,
];
const profiles = [
  [
    185, 1460, 1464, 1470, 1476, 1480, 1492, 1497, 1501, 1507, 1510, 1514, 1512,
    1508, 1503, 1499, 1495, 1490, 1484, 1480,
  ],
  [
    425, 1460, 1465, 1470, 1475, 1479, 1481, 1485, 1496, 1502, 1511, 1514, 1517,
    1519, 1515, 1512, 1509, 1497, 1485, 1481,
  ],
  [
    540, 1460, 1465, 1472, 1478, 1481, 1481, 1489, 1496, 1500, 1508, 1515, 1519,
    1522, 1518, 1513, 1509, 1499, 1485, 1482,
  ],
  [
    640, 1461, 1466, 1473, 1479, 1481, 1481, 1490, 1496, 1499, 1504, 1510, 1517,
    1521, 1518, 1512, 1509, 1502, 1493, 1484,
  ],
  [
    740, 1461, 1468, 1476, 1480, 1481, 1481, 1489, 1495, 1498, 1502, 1507, 1512,
    1516, 1514, 1510, 1507, 1502, 1495, 1487,
  ],
  [
    825, 1461, 1470, 1477, 1482, 1484, 1489, 1491, 1494, 1496, 1499, 1504, 1510,
    1513, 1513, 1510, 1507, 1502, 1494, 1488,
  ],
  [
    960, 1462, 1471, 1479, 1482, 1485, 1489, 1491, 1494, 1496, 1499, 1503, 1508,
    1510, 1511, 1510, 1506, 1502, 1497, 1490,
  ],
];
function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
function bracket(arr: number[], f: number) {
  let j = 1;
  while (j < arr.length - 1 && arr[j] < f) j++;
  return [j, clamp((f - arr[j - 1]) / (arr[j] - arr[j - 1]))];
}
const rows = profiles.map((a) => a[0]);
export function surface(x: number, z: number) {
  const u = x * 2.156 + 745,
    v = z * 2.156 + 740;
  const [i, tx] = bracket(columns, u),
    [j, tz] = bracket(rows, v);
  const row = (k: number) => lerp(profiles[k][i], profiles[k][i + 1], tx);
  let h = lerp(row(j - 1), row(j), tz);
  const edge = v < 660 ? 752 : 752 - (v - 660) * 0.18;
  const grade =
    (1 - smooth((Math.abs(u - edge) - 7) / 24)) *
    (1 - smooth((Math.abs(v - 660) - 160) / 65));
  const road = 1497.35 - (v - 740) * 0.029;
  h = lerp(h, road, grade);
  const garden =
    smooth((u - 745) / 74) *
    (1 - smooth((u - 940) / 54)) *
    (1 - smooth((Math.abs(v - 749) - 6) / 30));
  h = lerp(h, 1497.35 + 18 * smooth((u - 742) / 195), garden);
  // Terrace the long temporary block above the approach and level the pool rim.
  const pad =
    smooth((x - 1) / 8) *
    (1 - smooth((x - 23) / 12)) *
    smooth((z - 2) / 6) *
    (1 - smooth((z - 38) / 8));
  h = lerp(h, 1499.35 - 0.056 * (z - 8), pad);
  h = lerp(h, 1515.35, 1 - smooth((Math.hypot(x - 94.16, z - 6.03) - 6) / 7));
  return h;
}
export function terrainGrid(blocks: Building[] = [], roads: Road[] = []) {
  const pave = roadGrade(roads);
  const pads = blocks.map((b) => {
    const ring = b.rings[0],
      xs = ring.map((p) => p[0]),
      zs = ring.map((p) => p[1]);
    const mid = (vals: number[]) => (Math.min(...vals) + Math.max(...vals)) / 2;
    const level = surface(mid(xs), mid(zs));
    return {
      ring,
      minX: Math.min(...xs) - 9,
      maxX: Math.max(...xs) + 9,
      minZ: Math.min(...zs) - 9,
      maxZ: Math.max(...zs) + 9,
      level,
    };
  });
  function grade(x: number, z: number) {
    let h = surface(x, z);
    for (const { ring, minX, maxX, minZ, maxZ, level } of pads) {
      if (x < minX || z < minZ || x > maxX || z > maxZ) continue;
      const d = inside(x, z, ring)
        ? 0
        : Math.min(
            ...ring.map((a: P, i) =>
              segment(x, z, a, ring[(i + 1) % ring.length]),
            ),
          );
      h = lerp(level, h, smooth((d - 1) / 7));
    }
    const rect = (
      x1: number,
      x2: number,
      z1: number,
      z2: number,
      fade: number,
    ) => 1 - smooth(Math.max(0, x1 - x, x - x2, z1 - z, z - z2) / fade);
    h = lerp(h, 1481.2, rect(-109, -35, -98, 12, 7));
    h = lerp(h, 1479.65, rect(-107, -85, -150, -116, 6));
    h = lerp(h, 1482, rect(-137, -115, -28, 6, 9));
    h = lerp(h, 1520.75, rect(67, 105, -162, -66, 13));
    // Keep the east block at lawn level. Spread the descent beyond the ring
    // across the approach to the lower engineering and science blocks.
    h = lerp(h, 1520.75, rect(101, 138, -147, -104, 18));
    h = lerp(h, 1520.75, rect(99, 122, -105, -82, 13));
    // Two turning landings split the east descent across four flights.
    for (const turn of [-142, -102]) {
      const d = Math.hypot(x - 158, z - turn);
      if (d < 14) h = lerp(h, 1512.35, 1 - smooth((d - 3) / 11));
    }
    // Continue the terrace across the Administration forecourt, blending to the road.
    h = lerp(h, 1520.75, rect(73, 103, -178, -156, 18));
    h = lerp(
      h,
      1520.75,
      1 - smooth((Math.hypot(x - 86.27, z + 51.02) - 18) / 14),
    );
    h = lerp(h, 1515.35, 1 - smooth((Math.hypot(x - 94.16, z - 6.03) - 6) / 7));
    // Raised TTC forecourt, with a shallow drainage fall toward the building.
    // Blend into the contour surface before applying the uphill road profile.
    h = lerp(h, 1512.65, rect(71, 97, -219, -198, 8));
    const terrace = rect(3, 49, -266, -240, 11);
    h = lerp(h, 1511.25 + 0.018 * (x - 16) - 0.009 * (z + 244), terrace);
    h = lerp(h, 1511.15, rect(1, 21, -237, -199, 9));
    return h;
  }

  const vertices = new Float32Array(stride * stride * 3),
    indices = new Uint32Array(cells * cells * 6);
  const datum = surface(0, 0);
  let cursor = 0;
  for (let row = 0; row <= cells; row++)
    for (let col = 0; col <= cells; col++) {
      const x = col * step - half,
        z = row * step - half,
        i = row * stride + col;
      const h = pave(x, z, grade(x, z) - datum) + terraceLift(x, z);
      // Both main blocks share a pad. The north slope stays just beneath
      // the treads, while all other edges blend back to the existing grade.

      const edge = 1 - smooth(Math.max(0, 70 - x, x - 105, z + 67) / 8);
      const north = clamp((z + 175.5) / 10.5);
      const adjusted = lerp(
        h,
        1520.75 - datum + entry.rise * north,
        edge * clamp((z + 179) / 3),
      );
      const apron =
        1 - smooth(Math.max(0, 105 - x, x - 121, -222 - z, z + 201) / 8);
      vertices.set([x, lerp(adjusted, block8.level, apron), z], i * 3);
      if (row < cells && col < cells) {
        indices.set(
          [i, i + stride, i + 1, i + 1, i + stride, i + stride + 1],
          cursor,
        );
        cursor += 6;
      }
    }
  // Barycentric interpolation on exactly the same diagonal as the rendered mesh.
  function height(x: number, z: number) {
    const u = clamp((x + half) / (2 * half)) * cells,
      v = clamp((z + half) / (2 * half)) * cells;
    const col = Math.min(cells - 1, Math.floor(u)),
      row = Math.min(cells - 1, Math.floor(v));
    const a = u - col,
      b = v - row,
      k = 3 * (row * stride + col) + 1;
    const h00 = vertices[k],
      h10 = vertices[k + 3],
      h01 = vertices[k + stride * 3],
      h11 = vertices[k + stride * 3 + 3];
    return a + b <= 1
      ? h00 + (h10 - h00) * a + (h01 - h00) * b
      : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b);
  }
  function anchor(b: Building) {
    const levels = b.rings[0].flatMap(([x, z], i, ring) => {
      const [xx, zz] = ring[(i + 1) % ring.length],
        n = Math.ceil(Math.hypot(xx - x, zz - z) / step);
      return Array.from({ length: Math.max(n, 1) }, (_, k) =>
        height(x + ((xx - x) * k) / n, z + ((zz - z) * k) / n),
      );
    });
    return {
      ...b,
      baseY: Math.max(...levels) + 0.045,
      bottomY: Math.min(...levels) - 0.35,
    };
  }
  return { vertices, indices, height, datum, anchor };
}
export type Terrain = ReturnType<typeof terrainGrid>;
