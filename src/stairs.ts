import type { Road } from "./types.ts";
import type { Batch } from "./batch.ts";
import type { Terrain } from "./terrain.ts";
type Point = [number, number, number];
type Tread = { start: number; end: number; y: number };
function run(road: Road, from: number, to: number, height: Terrain["height"]) {
  const [[a, b], [c, d]] = road.line,
    distance = Math.hypot(c - a, d - b);
  const x = a + (c - a) * from,
    z = b + (d - b) * from,
    dx = (c - a) / distance,
    dz = (d - b) / distance;
  const length = (to - from) * distance,
    half = road.width * 0.5;
  const bottom = height(x, z) + 0.035,
    top = height(x + length * dx, z + length * dz) + 0.035;
  const difference = top - bottom;
  // Two low transitions form a short landing where the contour interval cannot
  // resolve a measurable grade at the pitch and the northern return.
  const level = Math.abs(difference) < 0.19;
  const rises = level
    ? 1
    : Math.max(2, Math.ceil(Math.abs(difference) / 0.177));
  const stride = Math.floor((rises - 1) / 13);
  const extra = Math.min(
    0.55,
    Math.max(0, (length - rises * 0.224) / Math.max(1, stride)),
  );
  const depth = (length - extra * stride) / rises;
  const treads: Tread[] = [];
  let cursor = 0;
  for (let i = 0; i < rises; i++) {
    const end =
      cursor + depth + ((i + 1) % 13 === 0 && i + 1 < rises ? extra : 0);
    const y = level
      ? Math.max(bottom, top) + 0.11
      : bottom + (difference * (i + 0.5)) / rises;
    treads.push({ start: cursor, end, y });
    cursor = end;
  }
  return { x, z, dx, dz, length, half, treads, road: road.id, bottom, top };
}
type Run = ReturnType<typeof run>;
function treadAt(s: Run, t: number) {
  let lo = 0,
    hi = s.treads.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (t > s.treads[mid].end) lo = mid + 1;
    else hi = mid;
  }
  return s.treads[lo];
}
export function stairways(roads: Road[], terrain: Terrain) {
  const links = roads.filter((r) => r.name === "Steps");
  const joints = new Map<string, number>();
  for (const r of links)
    for (const p of r.line)
      joints.set(p.join(), (joints.get(p.join()) || 0) + 1);
  const verts = terrain.vertices;
  const landings = links
    .map((r) => r.line[1])
    .filter((p) => joints.get(p.join())! > 1)
    .map(([x, z]) => ({ x, z, h: terrain.height(x, z) }));
  // Level the turning pads before measuring stair heights. Leave the road deck intact.
  for (const pad of landings)
    for (let k = 0; k < verts.length; k += 3) {
      const distance = Math.hypot(verts[k] - pad.x, verts[k + 2] - pad.z);
      if (distance < 5.6)
        verts[k + 1] +=
          (pad.h - verts[k + 1]) * Math.min(1, (5.6 - distance) / 2);
    }
  const runs = links.flatMap((r) => {
    const [a, b] = r.line;
    // Shallow spans remain paved walks, with no arbitrary isolated step.
    const length = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (Math.abs(terrain.height(...a) - terrain.height(...b)) < 0.045 * length)
      return [];
    const inset = Math.min(1.55, length * 0.26) / length;
    return [
      run(
        r,
        joints.get(a.join())! > 1 ? inset : 0,
        joints.get(b.join())! > 1 ? 1 - inset : 1,
        terrain.height,
      ),
    ];
  });
  // Cut the coarse terrain mesh down below the actual stone deck. Preserve
  // road intersections by reducing the cut to zero at the ends.

  for (const s of runs) {
    for (let k = 0; k < verts.length; k += 3) {
      const a = verts[k] - s.x,
        b = verts[k + 2] - s.z;
      const t = a * s.dx + b * s.dz,
        w = Math.abs(a * s.dz - b * s.dx);
      if (t <= 2.8 || t >= s.length - 2.8 || w > s.half + 4 || s.length < 4)
        continue;
      const y = s.bottom + ((s.top - s.bottom) * t) / s.length;
      const influence = Math.min(
        1,
        (s.half + 4 - w) * 0.65,
        (t - 2.8) / 3,
        (s.length - t - 2.8) / 3,
      );
      verts[k + 1] += (y - 0.32 - verts[k + 1]) * influence;
    }
  }
  function sample(x: number, z: number, smooth = false) {
    for (const s of runs) {
      const a = x - s.x,
        b = z - s.z;
      if (Math.abs(a * s.dz - b * s.dx) > s.half) continue;
      const t = a * s.dx + b * s.dz;
      if (t < 0 || t > s.length) continue;
      return smooth
        ? s.bottom + ((s.top - s.bottom) * t) / s.length
        : treadAt(s, t).y;
    }
  }
  function blocked(x: number, z: number, radius: number) {
    for (const s of runs) {
      if (s.length <= 4) continue;
      const u = x - s.x,
        v = z - s.z,
        t = u * s.dx + v * s.dz;
      if (t < 1.4 || t > s.length - 1.4) continue;
      const side = Math.abs(u * s.dz - v * s.dx);
      if (side > s.half - radius && side < s.half + 0.135 + radius) return true;
    }
    return false;
  }
  function draw(batch: Batch) {
    for (const s of runs) {
      const { half: w, dx, dz } = s;
      const point = (t: number, v: number, h: number): Point => [
        s.x + t * dx - v * dz,
        h,
        s.z + t * dz + v * dx,
      ];
      const edge = (
        a: number,
        b: number,
        u: number,
        v: number,
        y: number,
        color: string,
        k = 1,
      ) =>
        batch.quad(
          point(a, u, y),
          point(b, u, y),
          point(b, v, y),
          point(a, v, y),
          color,
          k,
        );
      const riser = (t: number, y: number, h: number) =>
        batch.quad(
          point(t, -w, y),
          point(t, w, y),
          point(t, w, h),
          point(t, -w, h),
          "#76685b",
        );
      if (s.length > 5 && w > 1) {
        const n = Math.ceil(s.length / 1.8);
        for (const side of [-1, 1]) {
          const at = (i: number, dy: number) =>
            point(
              (i * s.length) / n,
              side * (w + 0.067),
              s.bottom + ((s.top - s.bottom) * i) / n + dy,
            );
          for (let i = 0; i <= n; i++)
            batch.tube(at(i, 0.47), at(i, 0.94), 0.031, 0.031, "#454b46", 5);
          batch.tube(at(0, 0.94), at(n, 0.94), 0.045, 0.045, "#754636", 7);
        }
      }
      let previous = s.bottom - 0.6;
      for (const [i, { start: a, end: b, y }] of s.treads.entries()) {
        const front = s.top > s.bottom ? a : b;
        const color = i % 3 ? "#b0a799" : "#a99f90";
        const nose = front === a ? a + 0.037 : b - 0.037;
        edge(Math.min(front, nose), Math.max(front, nose), -w, w, y, "#d1c5b3");
        edge(front === a ? nose : a, front === a ? b : nose, -w, w, y, color);
        riser(a, y, previous);
        for (const k of [-1, 1]) {
          const v = w * k;
          batch.quad(
            point(a, v, y),
            point(b, v, y),
            point(b, v, y - 1.6),
            point(a, v, y - 1.6),
            "#827666",
          );
          edge(a, b, v, v - k * 0.11, y + 0.006, "#8b8178");
          if (s.length > 4) {
            // Side cheeks retain the bank. Keep the walking surface unobstructed.
            const aY = s.bottom + ((s.top - s.bottom) * a) / s.length + 0.53;
            const bY = s.bottom + ((s.top - s.bottom) * b) / s.length + 0.53;
            const outside = v + k * 0.135;
            batch.quad(
              point(a, v, y - 0.04),
              point(b, v, y - 0.04),
              point(b, v, bY),
              point(a, v, aY),
              "#998a77",
            );
            batch.quad(
              point(a, outside, y - 1.4),
              point(b, outside, y - 1.4),
              point(b, outside, bY),
              point(a, outside, aY),
              "#766855",
            );
            batch.quad(
              point(a, v, aY),
              point(b, v, bY),
              point(b, outside, bY),
              point(a, outside, aY),
              "#bbaf99",
            );
            for (const t of [a, b])
              if (t < 0.001 || s.length - t < 0.001) {
                const h = t === a ? aY : bY;
                batch.quad(
                  point(t, v, y - 0.7),
                  point(t, outside, y - 0.7),
                  point(t, outside, h),
                  point(t, v, h),
                  "#907f69",
                );
              }
          }
        }
        previous = y;
      }
      riser(s.length, previous, s.top - 0.6);
    }
  }
  // Remove terrain directly under each tread, including sloping banks.
  // Only split intersecting triangles. Collision outside uses the same planes.
  function cutMesh() {
    const vertices = Array.from(terrain.vertices),
      indices: number[] = [];
    const boxes = runs.map((s) => ({
      s,
      x: s.x + s.dx * s.length * 0.5,
      z: s.z + s.dz * s.length * 0.5,
      rx: Math.abs(s.dx) * s.length * 0.5 + s.half + 2.51,
      rz: Math.abs(s.dz) * s.length * 0.5 + s.half + 2.51,
    }));
    function add(poly: number[]) {
      for (let i = 1; i + 1 < poly.length; i++)
        indices.push(poly[0], poly[i], poly[i + 1]);
    }
    function clip(poly: number[], s: Run) {
      for (const [nx, nz, c] of [
        [s.dx, s.dz, 0],
        [-s.dx, -s.dz, s.length],
        [-s.dz, s.dx, s.half],
        [s.dz, -s.dx, s.half],
      ]) {
        if (!poly.length) return;
        const dist = (id: number) =>
          (vertices[3 * id] - s.x) * nx + (vertices[3 * id + 2] - s.z) * nz + c;
        const outside: number[] = [],
          inside: number[] = [];
        let prev = poly[poly.length - 1],
          pd = dist(prev);
        for (const id of poly) {
          const d = dist(id);
          if (pd < 0 !== d < 0) {
            const t = pd / (pd - d),
              j = vertices.length / 3;
            for (let k = 0; k < 3; k++)
              vertices.push(
                vertices[prev * 3 + k] * (1 - t) + vertices[3 * id + k] * t,
              );
            outside.push(j);
            inside.push(j);
          }
          (d < 0 ? outside : inside).push(id);
          prev = id;
          pd = d;
        }
        add(outside);
        poly = inside;
      }
    }
    const source = terrain.indices;
    for (let i = 0; i < source.length; i += 3) {
      const a = source[i],
        b = source[i + 1],
        c = source[i + 2],
        x = vertices[3 * a],
        z = vertices[3 * a + 2];
      let cut = false;
      for (const box of boxes) {
        if (Math.abs(box.x - x) > box.rx || Math.abs(box.z - z) > box.rz)
          continue;
        const s = box.s;
        const t = (x - s.x) * s.dx + (z - s.z) * s.dz;
        const lateral = (x - s.x) * s.dz - (z - s.z) * s.dx;
        if (
          t < -3.55 ||
          t > s.length + 3.55 ||
          Math.abs(lateral) > s.half + 3.55
        )
          continue;
        // At a junction, process the remaining pieces against the next flight.
        const start = indices.length;
        clip([a, b, c], s);
        for (const other of boxes) {
          if (
            other === box ||
            Math.abs(other.x - x) > other.rx ||
            Math.abs(other.z - z) > other.rz
          )
            continue;
          const pieces = indices.splice(start);
          for (let j = 0; j < pieces.length; j += 3)
            clip(pieces.slice(j, j + 3), other.s);
        }
        cut = true;
        break;
      }
      if (!cut) indices.push(a, b, c);
    }
    return {
      vertices: new Float32Array(vertices),
      indices: new Uint32Array(indices),
    };
  }
  return { runs, sample, blocked, draw, cutMesh };
}
