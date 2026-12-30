import type { Road } from "./types.ts";

// Heights above the KU Road turn, in metres. Each row follows consecutive
// surveyed centre lines, beginning at the indicated road ID. The values
// generalise contours between junctions and tie into the level terraces.
const profiles: [number, number[]][] = [
  [
    0,
    [
      -34.7, -33.35, -30.6, -28.3, -26.5, -25, -23.3, -21.35, -19.2, -16.8,
      -16.15, -15.9, -15.2, -13.9, -12.5, -10.4, -8, -4.25, -1.94, -1.35, -0.64,
      0, 1.2, 2.2, 3.8, 5.1, 6.1, 7.6, 9.5, 12.1, 14.4, 15.8, 16.6, 16.4, 15.4,
      13.7,
    ],
  ],
  [35, [-11.5, -10.4]],
  [36, [-4.25, 0, 5.05, 11.4, 15.4, 15.4, 14.2, 11.4, 9.35, 8, 6.55]],
  [46, [-21.1, -19.1, -17.4, -16.4, -16.15, -16.15]],
  [
    51,
    [
      16.6, 16.78, 18.65, 21.1, 23.4, 23.4, 23.4, 21.6, 20, 17.55, 15.5, 13.8,
      12.8, 12.8, 14.1, 16.9, 19.5, 22.55, 23.4, 23.4, 23.4, 23.4, 23.4, 22.75,
      22.25, 21.8, 21.8, 22.2, 22.8, 22.3, 21.1,
    ],
  ],
  [81, [22.7, 23.25, 23.4]],
  [83, [23.4, 22.1, 19.4, 18, 18, 15.4]],
  [88, [0, 2.05, 7.7, 13.45, 17.65, 18, 18, 18, 12.5]],
  [96, [23.4, 20, 18, 15.4, 15.4]],
  [100, [20.25, 19.4, 18.4, 18, 18, 17.1, 16.05, 15.4]],
  [152, [-21.35, -19.9, -17.8, -16.4]],
];
const clamp = (x: number) => Math.max(0, Math.min(1, x));
export function roadGrade(roads: Road[]) {
  const indexed = new Map(roads.map((r) => [r.id, r]));
  type Section = {
    x: number;
    z: number;
    ux: number;
    uz: number;
    length: number;
    y: number;
    end: number;
    startSlope: number;
    endSlope: number;
    radius: number;
  };
  const bins = new Map<number, Section[]>();
  const key = (x: number, z: number) =>
    Math.floor(x / 16) * 128 + Math.floor(z / 16);
  for (const [first, heights] of profiles) {
    const chain = heights
      .slice(1)
      .map((_, i) => indexed.get("road-" + (first + i)));
    const slopes = chain.map((r, i) => {
      if (!r) return 0;
      const [a, b] = r.line;
      return (
        (heights[i + 1] - heights[i]) / Math.hypot(a[0] - b[0], a[1] - b[1])
      );
    });
    const tangent = (i: number) => {
      if (!i)
        return [35, 36, 46, 83, 88, 96, 152].includes(first) ? 0 : slopes[0];
      if (i === slopes.length)
        return [35, 46, 81, 87, 96, 100, 152].includes(first)
          ? 0
          : slopes[i - 1];
      if (
        (first === 0 && [15, 17, 21, 32].includes(i)) ||
        (first === 51 && i === 3)
      )
        return 0;
      const a = slopes[i - 1],
        b = slopes[i];
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    };
    chain.forEach((r, i) => {
      if (!r) return;
      const [[x, z], [u, v]] = r.line,
        length = Math.hypot(u - x, v - z);
      const section = {
        x,
        z,
        ux: (u - x) / length,
        uz: (v - z) / length,
        length,
        y: heights[i],
        end: heights[i + 1],
        startSlope: tangent(i),
        endSlope: tangent(i + 1),
        radius: r.width * 0.5 + 1.9,
      };
      for (let a = Math.min(x, u) - 14; a < Math.max(x, u) + 30; a += 16)
        for (let b = Math.min(z, v) - 14; b < Math.max(z, v) + 30; b += 16) {
          const k = key(a, b);
          if (!bins.has(k)) bins.set(k, []);
          bins.get(k)!.push(section);
        }
    });
  }
  return (x: number, z: number, natural: number) => {
    const list = bins.get(key(x, z));
    if (!list) return natural;
    let total = 0,
      weights = 0,
      influence = 0;
    for (const s of list) {
      const a = x - s.x,
        b = z - s.z,
        along = a * s.ux + b * s.uz,
        across = a * s.uz - b * s.ux;
      const t = clamp(along / s.length),
        over = along - s.length * t;
      const dist = Math.sqrt(across * across + over * over);
      if (dist > s.radius + 7) continue;
      // Interpolate vertically along the road, holding each cross-section level.
      // Continue the end tangents through bends, blending overlapping shoulders.
      const grade =
        s.y +
        (s.end - s.y) * t * t * (3 - 2 * t) +
        s.length * t * (1 - t) * ((1 - t) * s.startSlope - t * s.endSlope) +
        over * (t === 0 ? s.startSlope : s.endSlope);
      const fade = clamp(1 - (dist - s.radius) / 5.5);
      const amount = fade * fade * (3 - 2 * fade);
      const weight =
        amount / (1 + 0.17 * across * across + 0.54 * over * over) ** 2;
      total += grade * weight;
      weights += weight;
      influence = Math.max(influence, amount);
    }
    return weights
      ? natural + (total / weights - natural) * influence
      : natural;
  };
}
