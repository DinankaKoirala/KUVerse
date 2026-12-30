import * as T from "three";
import type { P } from "./types";
type V = [number, number, number];
const ico = new T.IcosahedronGeometry(1, 0).getAttribute("position");
const colors = new Map<string, T.Color>();
export class Batch {
  positions: number[] = [];
  colors: number[] = [];
  tri(a: V, b: V, c: V, color: string, k = 1) {
    let co = colors.get(color);
    if (!co) {
      co = new T.Color(color);
      colors.set(color, co);
    }
    this.positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) this.colors.push(co.r * k, co.g * k, co.b * k);
  }
  quad(a: V, b: V, c: V, d: V, col: string, k = 1) {
    this.tri(a, b, c, col, k);
    this.tri(a, c, d, col, k);
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: string,
    angle = 0,
    k = 1,
  ) {
    const s = Math.sin(angle),
      c = Math.cos(angle);
    const pt = (i: number, j: number, l: number): V => [
      x + (c * w * i - s * d * l) * 0.5,
      y + j * h * 0.5,
      z + (s * w * i + c * d * l) * 0.5,
    ];
    const a = pt(-1, -1, 1),
      b = pt(1, -1, 1),
      e = pt(1, -1, -1),
      f = pt(-1, -1, -1),
      A = pt(-1, 1, 1),
      B = pt(1, 1, 1),
      E = pt(1, 1, -1),
      F = pt(-1, 1, -1);
    this.quad(a, b, B, A, col, k);
    this.quad(b, e, E, B, col, k);
    this.quad(e, f, F, E, col, k);
    this.quad(f, a, A, F, col, k);
    this.quad(A, B, E, F, col, k);
    this.quad(f, e, b, a, col, k);
  }
  ball(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: string,
    k = 1,
  ) {
    const p = (i: number): V => [
      x + ico.getX(i) * w,
      y + ico.getY(i) * h,
      z + ico.getZ(i) * d,
    ];
    for (let i = 0; i < ico.count; i += 3)
      this.tri(p(i), p(i + 1), p(i + 2), col, k * (0.89 + (i % 7) * 0.032));
  }
  tube(a: V, b: V, r: number, s: number, col: string, n = 7) {
    const axis = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize(),
      u = new T.Vector3(0, 0, 1);
    if (Math.abs(axis.z) > 0.95) u.set(1, 0, 0);
    u.cross(axis).normalize();
    const v = axis.clone().cross(u);
    const point = (o: V, t: number, i: number): V => {
      const m = t * Math.cos((i * 2 * Math.PI) / n),
        q = t * Math.sin((i * 2 * Math.PI) / n);
      return [
        o[0] + m * u.x + q * v.x,
        o[1] + m * u.y + q * v.y,
        o[2] + m * u.z + q * v.z,
      ];
    };
    for (let i = 0; i < n; i++) {
      const p = point(a, r, i),
        q = point(a, r, i + 1),
        l = point(b, s, i),
        f = point(b, s, i + 1);
      this.quad(p, q, f, l, col);
      this.tri(b, l, f, col);
      this.tri(a, q, p, col);
    }
  }
  flat(rings: P[][], y: number, c: string) {
    const vectors = rings.map((r) => r.map(([x, z]) => new T.Vector2(x, z))),
      all = rings.flat();
    for (const face of T.ShapeUtils.triangulateShape(
      vectors[0],
      vectors.slice(1),
    )) {
      const p = (i: number): V => [all[i][0], y, all[i][1]];
      this.tri(p(face[2]), p(face[1]), p(face[0]), c);
    }
  }
  lift(begin: number, height: number) {
    for (let k = begin + 1; k < this.positions.length; k += 3)
      this.positions[k] += height;
  }
  mesh(mat: T.Material, ground = false) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.colors, 3));
    g.computeVertexNormals();
    if (ground) {
      const uv = [];
      for (let i = 0; i < this.positions.length; i += 3)
        uv.push(
          0.5 + this.positions[i] / 256,
          0.5 - this.positions[i + 2] / 256,
        );
      g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    }
    const mesh = new T.Mesh(g, mat);
    mesh.castShadow = !ground;
    mesh.receiveShadow = true;
    return mesh;
  }
}
