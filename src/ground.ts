import * as T from "three";
import { random, type P } from "./types.ts";
import type { Surface } from "./site.ts";
export function ground(scene: T.Scene, site: Surface, small: boolean) {
  const { plan: w, terrain, trees, blocks } = site;
  const tex = document.createElement("canvas");
  const x = -325,
    z = -280,
    size = 620,
    h = 435;
  tex.width = small ? 3072 : 5120;
  tex.height = Math.round((tex.width * h) / size);
  const c = tex.getContext("2d")!;
  c.scale(tex.width / size, tex.height / h);
  c.translate(-x, -z);
  function path(ring: P[]) {
    c.beginPath();
    for (const p of ring) c.lineTo(...p);
    c.closePath();
  }
  path(w.boundary);
  c.clip();
  c.fillStyle = "#869a59";
  c.fillRect(x - 2, z - 2, size + 4, size + 4);
  for (const area of w.cover) {
    c.beginPath();
    for (const ring of area.rings) {
      ring.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b)));
      c.closePath();
    }
    c.fillStyle = {
      field: "#7d9b56",
      court: "#b05c3b",
      water: "#487f87",
      forest: "#607e49",
      green: "#7b9954",
      open: "#bdaf98",
      parking: "#acaa9c",
    }[area.kind];
    c.fill("evenodd");
  }
  const rng = random(5214);
  for (let i = 0; i < 19500; i++) {
    const u = x + rng() * size,
      v = z + rng() * size;
    c.fillStyle = i % 3 ? "#50612d18" : "#dbd2881a";
    c.beginPath();
    c.ellipse(u, v, 1 + rng() * 6, 1 + rng() * 2, rng() * 3, 0, Math.PI * 2);
    c.fill();
  }
  const list = w.roads.filter(
    ({ line: [a, b] }) =>
      Math.max(a[0], b[0]) >= x - 8 &&
      Math.min(a[0], b[0]) <= x + size + 8 &&
      Math.max(a[1], b[1]) >= z - 8 &&
      Math.min(a[1], b[1]) <= z + size + 8,
  );
  const stroke = (
    a: P,
    b: P,
    width: number,
    color: string,
    off = 0,
    dashes: number[] = [],
  ) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!len) return;
    const dx = (off * (a[1] - b[1])) / len,
      dz = (off * (b[0] - a[0])) / len;
    c.beginPath();
    c.moveTo(a[0] + dx, a[1] + dz);
    c.lineTo(b[0] + dx, b[1] + dz);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.setLineDash(dashes);
    c.lineCap = dashes.length ? "butt" : "round";
    c.stroke();
  };
  for (const {
    line: [a, b],
    width,
  } of list) {
    stroke(a, b, width + (width >= 4 ? 3.52 : 0.58), "#827b57");
    stroke(
      a,
      b,
      width + (width >= 4 ? 3.32 : 0.4),
      width >= 4 ? "#d6c3a6" : "#b49970",
    );
    if (width >= 4) stroke(a, b, width + 3.32, "#b19e83", 0, [0.054, 1.36]);
  }
  for (const {
    line: [a, b],
    width,
    name,
  } of list)
    if (width < 4) {
      const path =
        name === "Garden walk" || name === "Steps" || name === "Courtyard";
      stroke(a, b, width, path ? "#977d67" : "#c8b592");
      if (path) {
        stroke(a, b, width - 0.27, "#c5a184");
        stroke(a, b, width - 0.27, "#ba805a", 0, [0.035, 0.67]);
        stroke(a, b, 0.04, "#bb8861");
      }
    }
  for (const {
    line: [a, b],
    width,
  } of list)
    if (width >= 4) stroke(a, b, width, "#777470");
  for (const {
    line: [p, q],
    width,
  } of list)
    if (width >= 4) {
      const a = p[1] < q[1] ? q : p,
        b = a === q ? p : q;
      stroke(a, b, 0.075, "#c6b78c", 0, [2.44, 3.04]);
      for (const side of [-1, 1]) {
        const length = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const inset = (p: P, t: P): P =>
          side === 1 && Math.hypot(...p) < 0.5
            ? [
                p[0] + ((t[0] - p[0]) * 2.15) / length,
                p[1] + ((t[1] - p[1]) * 2.15) / length,
              ]
            : p;
        const s = inset(a, b),
          t = inset(b, a);
        stroke(s, t, 0.135, "#d8d2bd", side * (width / 2 - 0.22));
        stroke(s, t, 0.274, "#574e48", side * (width / 2 + 0.13));
        stroke(s, t, 0.275, "#f8ebd5", side * (width / 2 + 0.13), [1.18, 1.18]);
      }
    }
  // Painted pitch and court follow the mapped playing surfaces.
  for (const area of w.cover.filter(
    (f) => f.kind === "field" || f.kind === "court",
  )) {
    const [a, b, d, e] = area.rings[0];
    const interpolate = (p: P, q: P, t: number): P => [
      p[0] + t * (q[0] - p[0]),
      p[1] + t * (q[1] - p[1]),
    ];
    const at = (u: number, v: number) =>
      interpolate(interpolate(a, b, u), interpolate(e, d, u), v);
    const line = (u: number, v: number, r: number, t: number) =>
      stroke(at(u, v), at(r, t), 0.18, "#fffbe5");
    line(0.06, 0.05, 0.94, 0.05);
    line(0.06, 0.95, 0.94, 0.95);
    line(0.06, 0.05, 0.06, 0.95);
    line(0.94, 0.05, 0.94, 0.95);
    line(0.06, 0.5, 0.94, 0.5);
    for (const v of [0.05, 0.95]) {
      const b = v === 0.05 ? 0.19 : 0.81;
      line(0.25, v, 0.25, b);
      line(0.75, v, 0.75, b);
      line(0.25, b, 0.75, b);
    }
    c.beginPath();
    c.arc(...at(0.5, 0.5), area.kind === "court" ? 2 : 8.6, 0, 2 * Math.PI);
    c.stroke();
  }

  function shade(x: number, z: number, r: number, d: number, alpha: number) {
    c.save();
    c.translate(x, z);
    c.scale(r, d);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, "rgba(20,26,24," + alpha + ")");
    g.addColorStop(0.58, "rgba(20,26,24," + alpha * 0.65 + ")");
    g.addColorStop(1, "rgba(20,26,24,0)");
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  for (const b of blocks) {
    const ring = b.rings[0];
    c.save();
    c.translate(b.height * 0.38, b.height * 0.26);
    path(ring);
    c.fillStyle = "#18221f3a";
    c.fill();
    c.restore();
    path(ring);
    c.strokeStyle = "#2419082b";
    c.setLineDash([]);
    c.lineWidth = 3.5;
    c.stroke();
    c.lineWidth = 1;
    c.stroke();
  }
  for (const t of trees) {
    shade(t.x, t.z, t.h * 0.36, t.h * 0.34, 0.44);
    shade(t.x + t.h * 0.37, t.z + t.h * 0.24, t.h * 0.45, t.h * 0.34, 0.44);
    for (let i = 0; i < 14; i++)
      shade(
        t.x + t.h * (0.1 + rng() * 0.5),
        t.z + t.h * (rng() * 0.4),
        t.h * 0.15,
        t.h * 0.12,
        0.11,
      );
  }
  const texture = new T.CanvasTexture(tex);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const geo = new T.BufferGeometry(),
    uv = [];
  geo.setAttribute("position", new T.BufferAttribute(terrain.vertices, 3));
  geo.setIndex(new T.BufferAttribute(terrain.indices, 1));
  geo.computeVertexNormals();
  for (let i = 0; i < terrain.vertices.length; i += 3)
    uv.push(
      (terrain.vertices[i] - x) / size,
      1 - (terrain.vertices[i + 2] - z) / h,
    );
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const material = new T.MeshLambertMaterial({
    map: texture,
    alphaTest: 0.5,
    side: T.DoubleSide,
  });
  const feet = { value: new T.Vector4() },
    axes = { value: new T.Vector4() };
  const noise = new Uint8Array(256 * 256);
  for (let i = 0; i < noise.length; i++) noise[i] = rng() * 255;
  const grain = new T.DataTexture(noise, 256, 256, T.RedFormat);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.generateMipmaps = true;
  grain.magFilter = T.LinearFilter;
  grain.minFilter = T.LinearMipMapLinearFilter;
  grain.needsUpdate = true;
  material.onBeforeCompile = (s) => {
    s.uniforms.feet = feet;
    s.uniforms.axes = axes;
    s.uniforms.grain = { value: grain };
    s.vertexShader =
      "varying vec3 sitePoint;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nsitePoint=position;",
      );
    s.fragmentShader =
      "uniform vec4 feet,axes;uniform sampler2D grain;varying vec3 sitePoint;\n" +
      s.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
 vec3 q=sitePoint-feet.xyz;
 vec2 offset=vec2(dot(q.xz,axes.xy),dot(q.xz,axes.zw));
 float shade=exp(-dot(offset,offset))*max(0.,1.-abs(q.y));
 vec2 p=sitePoint.xz;
 float n=texture2D(grain,p*.229).r-.5;
 float m=texture2D(grain,p*.0353).r-.5;
 float grass=smoothstep(.01,.078,diffuseColor.g-diffuseColor.r);
 diffuseColor.rgb*=(1.-feet.w*shade)*(1.+(.48+grass*.6)*n+(.16+.23*grass)*m);
 `,
      );
  };
  const mesh = new T.Mesh(geo, material);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return { feet, axes };
}
