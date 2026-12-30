import { Batch } from "./batch.ts";
import type { Building, P } from "./types.ts";

type V = [number, number, number];
const iron = "#343a39",
  coping = "#c2b7a2",
  sandstone = "#ac9783",
  timber = "#543a2c",
  shadow = "#382e2c";
const tile = ["#687177", "#646a70", "#525e69", "#605f60", "#535d65"];
const brick = [
  "#a95941",
  "#9a513c",
  "#994a38",
  "#ad654e",
  "#984d39",
  "#a9563b",
];
const glass = [
  "#435860",
  "#3c4f55",
  "#475a62",
  "#425353",
  "#303d42",
  "#455862",
];
function area(r: P[]) {
  return r.reduce((sum, [x, z], i) => {
    const [u, v] = r[(i + 1) % r.length];
    return sum + x * v - u * z;
  }, 0);
}
function hash(i: number) {
  const a = Math.sin(316.47 * i + 12.13) * 3471.7;
  return a - Math.floor(a);
}
function length(a: P, b: P) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}
function longest(r: P[]) {
  return r.reduce(
    (m, p, i) =>
      length(p, r[(i + 1) % r.length]) > length(r[m], r[(m + 1) % r.length])
        ? i
        : m,
    0,
  );
}
// Use the original triangulation, cut at each ridge. Even the short return
// walls of the academic blocks and the angled wings stay on the survey line.
function foldedRoof(
  b: Batch,
  building: Building,
  roof: string,
  academic: boolean,
  admin: boolean,
  lod: number,
) {
  const { rings, height: h } = building,
    r = rings[0];
  if (rings.length > 1) {
    // Two independent ring walks preserve the open hostel quadrangles.
    b.flat(rings, h, roof);
    for (const [j, ring] of rings.entries()) {
      const dir = Math.sign(area(ring)) * (j === 0 ? 1 : -1);
      const rim = ring.map(([x, z], i): V => {
        const p = ring[(i + ring.length - 1) % ring.length],
          q = ring[(i + 1) % ring.length];
        const vx = (x - p[0]) / length(p, [x, z]),
          vz = (z - p[1]) / length(p, [x, z]),
          wx = (q[0] - x) / length([x, z], q),
          wz = (q[1] - z) / length([x, z], q);
        const d = (3.2 * dir) / Math.max(0.8, 1 + vx * wx + vz * wz);
        return [x - (vz + wz) * d, h + 1.15, z + (vx + wx) * d];
      });
      ring.forEach(([x, z], i) => {
        const k = (i + 1) % ring.length,
          [u, v] = ring[k],
          a = rim[i],
          c = rim[k];
        b.quad([x, h, z], [u, h, v], c, a, roof);
        b.quad(a, c, [c[0], h, c[2]], [a[0], h, a[2]], iron);
        if (lod < 2) {
          b.tube(a, c, 0.08, 0.08, coping, 5);
          b.tube([x, h, z], a, 0.059, 0.059, coping, 5);
          const span = Math.hypot(u - x, v - z),
            ct = Math.floor(span / 2.85);
          if (!j && i % 2 && span > 8) {
            const point = (f: number, g: number): V => [
              (x + (u - x) * f) * (1 - g) + (a[0] + (c[0] - a[0]) * f) * g,
              h + 0.045 + 1.15 * g,
              (z + (v - z) * f) * (1 - g) + (a[2] + (c[2] - a[2]) * f) * g,
            ];
            for (let panel = 0; panel < ct; panel++) {
              const l = 0.18 + (0.64 * panel) / ct,
                r = 0.18 + (0.64 * (panel + 0.91)) / ct;
              b.quad(
                point(l, 0.1),
                point(l, 0.74),
                point(r, 0.74),
                point(r, 0.1),
                "#39485c",
              );
              b.tube(point(l, 0.1), point(l, 0.74), 0.022, 0.022, coping, 4);
            }
          }
          if (j === 0 && i % 4 === 1) {
            const xx = (a[0] + c[0]) * 0.5,
              zz = (a[2] + c[2]) * 0.5;
            b.box(xx, h + 1.34, zz, 1.8, 0.54, 1.8, "#9c9485");
            b.tube(
              [xx, h + 1.61, zz],
              [xx, h + 2.49, zz],
              0.62,
              0.6,
              "#56575a",
              12,
            );
            b.tube(
              [xx, h + 2.49, zz],
              [xx, h + 2.61, zz],
              0.62,
              0.42,
              "#34383e",
              12,
            );
          }
        }
      });
    }
    return;
  }
  const key = longest(r),
    p = r[key],
    q = r[(key + 1) % r.length];
  const ang = academic ? Math.PI / 2 : Math.atan2(q[1] - p[1], q[0] - p[0]),
    c = Math.cos(ang),
    s = Math.sin(ang);
  const proj = ([x, z]: P) => z * c - x * s,
    values = r.map(proj),
    start = Math.min(...values),
    width = Math.max(...values) - start;
  const top = Math.min(2.6, width * (admin ? 0.23 : 0.16));
  const profile = academic
    ? [
        [0, 0],
        [0.2, 1.9],
        [0.42, 0.22],
        [0.58, 0.22],
        [0.8, 1.9],
        [1, 0],
      ]
    : [
        [0, 0],
        [0.5, top],
        [1, 0],
      ];
  const hAt = (pt: P) => (proj(pt) - start) / width;
  const level = (t: number) => {
    for (let i = 1; i < profile.length; i++) {
      const [u, y] = profile[i - 1],
        [v, w] = profile[i];
      if (t <= v + 1e-6) return h + y + ((w - y) * (t - u)) / (v - u);
    }
    return h;
  };
  const cap = (pt: P): V => [pt[0], level(hAt(pt)), pt[1]];
  function clip(poly: P[], k: number, sign: number) {
    const result: P[] = [];
    poly.forEach((a, i) => {
      const end = poly[(i + 1) % poly.length],
        t = sign * (hAt(a) - k),
        v = sign * (hAt(end) - k);
      if (t >= 0) result.push(a);
      if (t * v < 0)
        result.push([
          a[0] + ((end[0] - a[0]) * t) / (t - v),
          a[1] + ((end[1] - a[1]) * t) / (t - v),
        ]);
    });
    return result;
  }
  const plate = new Batch();
  plate.flat(rings, h, roof);
  const a = plate.positions;
  for (let k = 0; k < a.length; k += 9) {
    const tri: P[] = [
      [a[k], a[k + 2]],
      [a[k + 3], a[k + 5]],
      [a[k + 6], a[k + 8]],
    ];
    for (let m = 1; m < profile.length; m++) {
      const points = clip(clip(tri, profile[m - 1][0], 1), profile[m][0], -1);
      for (let i = 1; i + 1 < points.length; i++)
        b.tri(
          cap(points[0]),
          cap(points[i]),
          cap(points[i + 1]),
          academic && m === 3 ? "#373e40" : roof,
          m % 2 ? 1 : 0.94,
        );
    }
  }
  r.forEach((a, i) => {
    const d = r[(i + 1) % r.length],
      u = hAt(a),
      v = hAt(d),
      seq = [0, 1];
    for (const [t] of profile)
      if ((t - u) * (t - v) < 0) seq.push((t - u) / (v - u));
    seq.sort((x, y) => x - y);
    const xy = (f: number): P => [
      a[0] + (d[0] - a[0]) * f,
      a[1] + (d[1] - a[1]) * f,
    ];
    for (let j = 1; j < seq.length; j++) {
      const from = xy(seq[j - 1]),
        to = xy(seq[j]),
        tl = cap(from),
        tr = cap(to);
      if (Math.max(tl[1], tr[1]) - h > 0.001)
        b.quad([from[0], h, from[1]], [to[0], h, to[1]], tr, tl, "#815040");
      if (lod < 2 && length(from, to) > 0.1)
        b.tube(tl, tr, 0.094, 0.094, "#394046", 5);
    }
  });
  // Shallow longitudinal standing seams read on aerials and do not extend
  // past the edges of the envelope.
  if (lod === 0 || admin) {
    for (let j = 0; j < r.length; j++) {
      const a = r[j],
        d = r[(j + 1) % r.length];
      if (Math.abs(hAt(a) - hAt(d)) > 0.05 || length(a, d) < 6) continue;
      for (let f = 1; f < length(a, d); f += 1.35) {
        const x = a[0] + (f * (d[0] - a[0])) / length(a, d),
          z = a[1] + (f * (d[1] - a[1])) / length(a, d);
        const origin: P = [x, z],
          t = hAt(origin),
          goal = t < 0.12 ? profile[1][0] : t > 0.88 ? profile.at(-2)![0] : t;
        if (t === goal) continue;
        const tip: P = [x - s * (goal - t) * width, z + c * (goal - t) * width];
        // Only draw these across a rectangular roof or a long, uninterrupted academic wing.
        if (r.length === 4 || academic)
          b.tube(cap(origin), cap(tip), 0.027, 0.027, "#80888d", 4);
      }
    }
  }
}

// All non-library structures use survey rings, including inner courts.
export function blockModel(b: Batch, block: Building, lod: number) {
  const id = parseInt(block.id.split("-")[1]) || 0;
  const { rings, height: h } = block;
  const admin = id === 1,
    academic = (id >= 2 && id <= 4) || id === 8 || id === 9,
    engineering = [3, 4, 6, 7, 8, 9].includes(id),
    hall = id === 11 || block.name.toLowerCase().includes("social"),
    hostel = block.name.includes("Hostel"),
    light = block.name === "Temporary building";
  const roof = light
    ? id === 32 || id === 34 || id === 35
      ? "#3971a2"
      : "#638296"
    : hostel
      ? "#777b86"
      : tile[id % tile.length];
  const wallColor = light ? "#d2c6b1" : brick[id % brick.length],
    trim = light ? "#5b6870" : admin ? "#d2bf9e" : "#c8b9a0";
  const storeys = light ? 1 : hall ? 2 : Math.max(1, Math.round(h / 3.26)),
    floor = h / storeys;
  if ([4, 6, 10, 11, 22, 23, 31, 33].includes(id)) {
    b.flat(rings, h, "#aaa69e");
  } else foldedRoof(b, block, roof, academic, admin, lod);
  for (const [ringNo, ring] of rings.entries()) {
    const sign = Math.sign(area(ring)) * (ringNo === 0 ? 1 : -1);
    const mainEdge = admin ? 2 : longest(ring);
    ring.forEach(([x, z], i) => {
      const [xx, zz] = ring[(i + 1) % ring.length],
        len = Math.hypot(xx - x, zz - z);
      if (len < 0.05) return;
      const c = (xx - x) / len,
        s = (zz - z) / len,
        ang = Math.atan2(s, c);
      const at = (u: number, y: number, d: number): V => [
        x + c * u + s * d * sign,
        y,
        z + s * u - c * d * sign,
      ];
      const panel = (
        u: number,
        y: number,
        w: number,
        height: number,
        d: number,
        color: string,
        k = 1,
      ) => {
        const a = at(u - w / 2, y - height / 2, d),
          e = at(u + w / 2, y - height / 2, d),
          f = at(u + w / 2, y + height / 2, d),
          g = at(u - w / 2, y + height / 2, d);
        if (sign > 0) b.quad(a, g, f, e, color, k);
        else b.quad(a, e, f, g, color, k);
      };
      function bar(
        u: number,
        y: number,
        w: number,
        height: number,
        d: number,
        depth: number,
        col: string,
        k = 1,
      ) {
        const p = at(u, y, d);
        b.box(p[0], y, p[2], w, height, depth, col, ang, k);
      }
      const shade = ringNo ? 0.76 : 0.98 + 0.035 * hash(i + id);
      panel(len / 2, h / 2, len, h, 0, wallColor, shade);
      if (!lod && !ringNo && len > 9 && !light) {
        b.tube(
          at(0.35, 0.1, 0.18),
          at(0.35, h, 0.18),
          0.079,
          0.079,
          "#c2c4bc",
          8,
        );
        for (let y = 0.6; y < h; y += 2.8)
          bar(0.35, y, 0.21, 0.055, 0.14, 0.28, iron);
      }
      const front =
        !ringNo &&
        (mainEdge === i ||
          (admin && len > 20) ||
          (academic && len > 20 && i !== 0));
      const gallery =
        hostel && (ringNo === 1 || (id === 29 && i >= 2 && i <= 5));
      let n = Math.max(
        1,
        Math.floor(
          (len - 0.22) /
            (hostel && !gallery ? 1.56 : light ? 3.02 : hall ? 4.2 : 3.12),
        ),
      );
      if (admin && front && n % 2 === 0) n--;
      const pitch = len / n;
      const portal = front && len > 6;
      const centre = Math.floor(n / 2);
      const inset = admin || hall ? 0.24 : 0.12;
      const base = hostel ? 0.42 : 0.54;
      const stone = "#716a61";
      if (lod < 2) {
        bar(len / 2, 0.5 * base, len + 0.08, base, 0.018, 0.135, stone);
        bar(len / 2, base, len + 0.15, 0.09, 0.042, 0.18, sandstone);
        bar(
          len / 2,
          h - 0.035,
          len + 0.38,
          0.2,
          0.06,
          0.39,
          light ? roof : iron,
        );
        bar(len / 2, h - 0.215, len + 0.13, 0.17, 0.04, 0.21, trim);
        for (let j = 1; j < storeys; j++) {
          bar(
            len / 2,
            j * floor,
            len + 0.14,
            0.17,
            0.035,
            0.185,
            hostel ? "#b69985" : coping,
          );
          panel(len / 2, j * floor - 0.18, len, 0.19, 0.025, shadow, 0.84);
        }
      } else {
        panel(len / 2, h - 0.14, len, 0.28, 0.03, iron);
      }
      if (gallery) {
        for (let k = 0; k < storeys; k++) {
          const foot = k * floor;
          panel(
            len * 0.5,
            foot + floor * 0.5,
            len,
            floor - 0.1,
            0.12,
            "#4f3c35",
          );
          panel(
            len * 0.5,
            foot + floor * 0.8,
            len,
            floor * 0.38,
            0.14,
            "#342d2b",
          );
          if (lod < 2) {
            bar(len * 0.5, foot + 0.14, len, 0.23, 0.29, 0.49, "#948c80");
            bar(len * 0.5, foot + 0.55, len, 0.3, 0.46, 0.12, "#d1cdc0");
            bar(len * 0.5, foot + 1.06, len, 0.11, 0.46, 0.12, "#d1cdc0");
          } else panel(len * 0.5, foot + 0.7, len, 0.51, 0.18, "#b9b7b0");
          for (let m = 0; m < n; m++) {
            panel((m + 0.5) * pitch, foot + 1.48, 1.12, 2.23, 0.16, "#273238");
            if (lod < 2)
              bar(
                m * pitch + 0.1,
                foot + floor * 0.5,
                0.18,
                floor,
                0.44,
                0.18,
                iron,
              );
          }
        }
        if (!ringNo && lod < 2 && i % 2) {
          const middle = len * 0.5,
            head = h - floor + 0.35;
          bar(middle, head, 4.56, 0.19, 0.52, 0.94, trim);
          for (const t of [-2.0, 2.0])
            bar(middle + t, head * 0.5, 0.19, head, 0.8, 0.19, iron);
          b.quad(
            at(middle - 2.47, head + 0.12, 1.18),
            at(middle + 2.47, head + 0.12, 1.18),
            at(middle + 2.04, head + 0.69, 0.01),
            at(middle - 2.04, head + 0.69, 0.01),
            roof,
          );
        }
        return;
      }
      if (lod === 0 && !light) {
        // Running-bond accents, shaded individual bricks with staggered courses.
        const step = 0.298;
        for (let j = 0; j < (h - 0.93) / 0.148; j++) {
          const y = base + 0.127 + j * 0.148;
          for (let t = 0.17 + ((j % 2) * step) / 2; t < len - 0.15; t += step) {
            const a = hash(t * 791 + y * 53 + id * 37 + i);
            if (a < 0.855) continue;
            panel(
              t,
              y,
              0.274,
              0.124,
              0.009,
              wallColor,
              (a > 0.933 ? 1.21 : 0.81) * shade,
            );
          }
        }
      }
      if (len < 1.61) return;
      const arch = (u: number, y: number, r: number, depth: number) => {
        const up = (theta: number, r: number): V =>
          at(u + Math.cos(theta) * r, y + Math.sin(theta) * r * 0.72, depth);
        for (let f = 0; f < 12; f++) {
          const a = (f * Math.PI) / 12,
            d = ((f + 1) * Math.PI) / 12;
          b.tri(at(u, y, depth), up(a, r), up(d, r), glass[4]);
          b.quad(
            up(a, r),
            up(a, r + 0.19),
            up(d, r + 0.19),
            up(d, r),
            f % 2 ? "#a46449" : "#bd795c",
          );
        }
      };
      const frame = light ? "#505b5f" : hostel ? "#c9b999" : "#344147";
      if (admin && front && lod < 2) {
        const stairCount = i === 0 ? 7 : 3;
        for (let j = 0; j < stairCount; j++) {
          const d = 0.42 + (stairCount - 1 - j) * 0.32;
          bar(
            len / 2,
            0.048 * (j + 1),
            pitch * 3.3 - 0.095 * j,
            0.096 * (j + 1),
            d,
            0.342,
            j % 2 ? "#918780" : "#9b9489",
          );
        }
        if (i === 0)
          for (const sign of [-1, 1]) {
            const u = len / 2 + sign * 5.33;
            for (let k = 0; k < 3; k++)
              bar(
                u,
                0.4 + k * 0.275,
                0.16,
                0.84 + k * 0.22,
                2.43 - k,
                0.16,
                iron,
              );
            b.tube(at(u, 0.85, 2.52), at(u, 1.61, 0.31), 0.062, 0.062, iron);
          }
        bar(
          len / 2,
          h * 0.5,
          3 * pitch + 0.15,
          h - 0.1,
          0.075,
          0.235,
          "#85503f",
        );
        for (const t of [-1.5, -0.5, 0.5, 1.5])
          bar(len / 2 + pitch * t, h * 0.5, 0.23, h, 0.22, 0.17, "#985741");
        bar(len / 2, h - 0.05, 3 * pitch + 0.42, 0.23, 0.23, 0.57, iron);
        for (let j = 1; j < storeys; j++)
          bar(len / 2, floor * j, 3 * pitch + 0.12, 0.25, 0.2, 0.3, "#6c6159");
      }
      for (let j = 0; j < n; j++) {
        const u = pitch * (j + 0.5);
        const entry = portal && j === centre;
        const bay = admin && front && Math.abs(j - centre) <= 1;
        if (lod < 2 && (admin || engineering || light || hall)) {
          const w = admin ? 0.36 : light ? 0.125 : 0.26;
          bar(
            j * pitch + w / 2,
            0.5 * h,
            w,
            h - 0.28,
            0.03,
            inset,
            light ? frame : wallColor,
            1.11,
          );
        }
        for (let k = 0; k < storeys; k++) {
          const door = entry && k === 0;
          const wide = bay || hall || id === 7,
            arched = engineering && front && j === centre;
          const dw = Math.min(
            pitch - 0.54,
            door
              ? 2.16
              : wide
                ? pitch * 0.78
                : hostel
                  ? 1.37
                  : light
                    ? 1.62
                    : 1.96,
          );
          const bottom = door
            ? admin
              ? i === 0
                ? 0.65
                : 0.28
              : 0.17
            : wide
              ? k * floor + 0.46
              : k * floor + floor * 0.29;
          const top =
            (k + 1) * floor -
            (arched ? 1.12 : wide ? 0.38 : light ? 0.78 : 0.56);
          const height = top - bottom,
            y = (bottom + top) / 2;
          const hue = bay
            ? "#4c7184"
            : glass[(i + j * 11 + id + k * 7) % glass.length];
          if (lod > 1) {
            panel(u, y, dw, height, 0.04, door ? shadow : hue);
            continue;
          }
          const d = bay ? 0.287 : 0.05;
          panel(u, y, dw + 0.16, height + 0.16, d - 0.015, shadow);
          panel(u, y, dw, height, d, door ? timber : hue);
          if (arched) arch(u, top, dw * 0.5, d + 0.035);
          if (lod === 0 || door || bay) {
            panel(
              u,
              y + 0.04,
              dw - 0.14,
              height - 0.16,
              d + 0.012,
              door ? "#243337" : hue,
              0.89,
            );
            panel(
              u,
              top - height * 0.16,
              dw - 0.13,
              height * 0.25,
              d + 0.02,
              door ? hue : "#688087",
              0.88 + hash(j + k) * 0.26,
            );
            for (const side of [-1, 1]) {
              bar(
                u + side * (dw / 2 + 0.036),
                y,
                0.089,
                height + 0.1,
                d - 0.023,
                0.17,
                frame,
              );
              if (door)
                bar(
                  u + side * 0.09,
                  y,
                  0.028,
                  0.37,
                  d + 0.095,
                  0.056,
                  "#bcaa83",
                );
            }
            const panes = door ? 2 : wide ? 4 : hostel ? 2 : 3;
            for (let m = 1; m < panes; m++)
              panel(
                u + dw * (m / panes - 0.5),
                y,
                0.051,
                height + 0.02,
                d + 0.048,
                frame,
              );
            panel(u, top - height * 0.293, dw, 0.065, d + 0.052, frame);
            if (!door)
              bar(u, bottom - 0.055, dw + 0.32, 0.096, d, 0.28, coping);
            if (!arched) bar(u, top + 0.086, dw + 0.31, 0.112, d, 0.236, trim);
          } else panel(u, y, 0.071, height, d + 0.028, frame);
          if (door) {
            if (!admin)
              for (let m = 0; m < 2; m++)
                bar(
                  u,
                  0.05 + m * 0.097,
                  dw + 0.74 - m * 0.16,
                  0.098,
                  0.4 - m * 0.18,
                  0.86 - m * 0.33,
                  stone,
                );
            if (!arched) {
              bar(u, top + 0.26, dw + 0.88, 0.135, 0.5, 1.05, coping);
              bar(u, top + 0.195, dw + 0.89, 0.065, 0.52, 1.08, iron);
            }
            if (!light && lod === 0) {
              bar(
                u - dw * 0.5 - 0.29,
                1.52,
                0.43,
                0.305,
                0.103,
                0.056,
                "#244d72",
              );
              panel(u - dw * 0.5 - 0.29, 1.57, 0.32, 0.025, 0.136, "#efe9cd");
              panel(u - dw * 0.5 - 0.29, 1.49, 0.22, 0.018, 0.136, "#efe9cd");
            }
          }
          if (
            hostel &&
            rings.length === 1 &&
            k > 0 &&
            lod === 0 &&
            j % 3 === 1
          ) {
            bar(u, bottom - 0.19, dw + 0.24, 0.13, 0.25, 0.59, coping);
            bar(u, bottom + 0.48, dw + 0.24, 0.057, 0.52, 0.055, iron);
            for (let f = 0; f <= 7; f++)
              bar(
                u + (dw + 0.17) * (f / 7 - 0.5),
                bottom + 0.18,
                0.028,
                0.62,
                0.52,
                0.028,
                iron,
              );
          }
        }
      }
      if (lod === 0 && !light && len > 6) {
        bar(0.17, h / 2, 0.078, h - 0.21, 0.138, 0.079, "#625b55");
        for (let k = 0; k < storeys; k++)
          bar(0.17, k * floor + 0.93, 0.104, 0.055, 0.138, 0.115, iron);
      }
    });
  }
}
