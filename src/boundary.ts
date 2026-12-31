import type { Batch } from "./batch.ts";
import type { P } from "./types.ts";
type Height = (x: number, z: number) => number;
type V = [number, number, number];
// Short chords follow the terrain even on steep sections of the survey boundary.
export function fence(b: Batch, outline: P[], height: Height, guard = false) {
  for (const [i, [x, z]] of outline.entries()) {
    const [u, v] = outline[(i + 1) % outline.length],
      length = Math.hypot(u - x, v - z);
    const count = Math.max(1, Math.ceil(length / (guard ? 2.3 : 3.6)));
    const point = (j: number, offset: number): V => {
      const a = x + ((u - x) * j) / count,
        c = z + ((v - z) * j) / count;
      return [a, height(a, c) + offset, c];
    };
    const angle = Math.atan2(v - z, u - x);
    for (let j = 0; j < count; j++) {
      const [a, , c] = point(j + 0.5, 0);
      if (
        !guard &&
        (Math.hypot(a - 66, c + 266) < 4.2 ||
          Math.hypot(a + 313, c - 109) < 4.5)
      )
        continue;
      const column = guard ? 0.095 : 0.44;
      b.box(
        ...point(j, guard ? 0.52 : 0.93),
        column,
        guard ? 1.6 : 2.95,
        column,
        guard ? "#314951" : "#884f3c",
        angle,
      );
      if (guard) {
        for (const y of [0.24, 1.27])
          b.tube(point(j, y), point(j + 1, y), 0.045, 0.045, "#2d5158", 5);
        for (let k = 1; k < 9; k++)
          b.box(...point(j + k / 9, 0.75), 0.036, 1.03, 0.036, "#436669");
        b.box(
          ...point(j + 0.5, 0.1),
          length / count + 0.02,
          0.22,
          0.43,
          "#dbd0b9",
          angle,
        );
        continue;
      }
      b.box(...point(j, 2.42), 0.54, 0.14, 0.54, "#d3bea1", angle);
      const nx = -Math.sin(angle),
        nz = Math.cos(angle);
      function edge(t: number, y: number, sign: number): V {
        const [px, py, pz] = point(t, y);
        return [px + sign * 0.13 * nx, py, pz + sign * 0.13 * nz];
      }
      for (const k of [-1, 1])
        for (const [lo, hi, color] of [
          [-1.5, 0.44, "#796f62"],
          [0.44, 1.99, i % 2 ? "#a5654b" : "#a95f48"],
          [1.99, 2.13, "#c7b79e"],
        ] as const) {
          b.quad(
            edge(j, lo, k),
            edge(j + 1, lo, k),
            edge(j + 1, hi, k),
            edge(j, hi, k),
            color,
          );
        }
      b.quad(
        edge(j, 2.13, 1),
        edge(j + 1, 2.13, 1),
        edge(j + 1, 2.13, -1),
        edge(j, 2.13, -1),
        "#d4c8ab",
      );
    }
  }
}
