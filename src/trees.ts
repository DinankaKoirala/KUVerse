import * as T from "three";
import { random } from "./types";
import { Batch } from "./batch";
import type { Surface } from "./site";
// Draw independent, backlit leaf sprays into a reusable atlas. The trunks and
// primary limbs are solid geometry, with crossed crowns at three orientations.
function foliage() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext("2d")!;
  for (let n = 0; n < 4; n++) {
    c.save();
    c.translate((n % 2) * 512, Math.floor(n / 2) * 512);
    c.beginPath();
    c.rect(0, 0, 512, 512);
    c.clip();
    const rng = random(3179 + n * 741),
      tau = Math.PI * 2;
    const hue = [89, 104, 77, 123][n],
      pine = n === 3;
    const balls = Array.from({ length: pine ? 125 : 104 }, (_, i) => {
      const a = rng() * tau,
        rad = Math.sqrt(rng()),
        v = Math.sin(a) * rad;
      const r = pine ? 26 + v * 12 : 30 + rng() * 21;
      return {
        x: 256 + Math.cos(a) * rad * (pine ? 137 + v * 90 : 190),
        y: 254 + v * 192,
        r,
        light: rng() * 10 - i * 0.025,
      };
    }).sort((a, b) => b.y - a.y);
    for (const { x, y, r, light } of balls) {
      const intensity = light + 18 + (1 - y / 500) * 13;
      c.fillStyle = "hsl(" + hue + ",29%," + (intensity - 7) + "%)";
      c.beginPath();
      c.arc(x, y, r * 0.74, 0, tau);
      c.fill();
      for (let j = 0; j < 114; j++) {
        const a = rng() * tau,
          s = Math.sqrt(rng()),
          u = Math.cos(a) * s,
          v = Math.sin(a) * s;
        const value = intensity - v * 10 - u * 5 + (rng() - 0.5) * 15;
        c.fillStyle =
          "hsl(" +
          (hue + rng() * 12 - 9) +
          "," +
          (24 + rng() * 17) +
          "%," +
          value +
          "%)";
        c.beginPath();
        c.ellipse(
          x + r * u,
          y + r * v,
          r * (0.05 + rng() * 0.15),
          r * (0.03 + rng() * 0.08),
          a * 0.8,
          0,
          tau,
        );
        c.fill();
      }
    }
    c.restore();
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}
export function forest(scene: T.Scene, site: Surface) {
  const bark = new Batch(),
    pos: number[] = [],
    uv: number[] = [],
    rgb: number[] = [],
    indices: number[] = [];
  const rng = random(8812);
  for (const t of site.trees) {
    const { x, z, h, r, variant } = t,
      y = site.terrain.height(x, z);
    bark.tube(
      [x, y - 0.23, z],
      [x + 0.13, y + h * 0.63, z + 0.06],
      r * 1.25,
      r * 0.36,
      "#635445",
      7,
    );
    function card(
      cx: number,
      cy: number,
      cz: number,
      width: number,
      height: number,
      angle: number,
      lean: number,
      shade: number,
    ) {
      const a = Math.sin(angle),
        b = Math.cos(angle),
        f = pos.length / 3;
      for (const [u, v] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        const side = (u - 0.5) * width,
          dy = (v - 0.5) * height;
        pos.push(
          cx + a * side + b * dy * Math.sin(lean),
          cy + dy * Math.cos(lean),
          cz + b * side - a * dy * Math.sin(lean),
        );
        uv.push(
          ((variant % 2) + u * 0.994 + 0.003) / 2,
          1 - (Math.floor(variant / 2) + (1 - v) * 0.994 + 0.003) / 2,
        );
        const k = shade * (0.68 + 0.37 * v);
        rgb.push(k, k, k);
      }
      indices.push(f, f + 1, f + 2, f + 2, f + 3, f);
    }
    const seed = rng() * 6;
    for (let i = 0; i < 4; i++) {
      const a = seed + i * 1.57,
        dx = Math.cos(a) * h * 0.151,
        dz = Math.sin(a) * h * 0.151;
      bark.tube(
        [x, y + h * (0.24 + 0.033 * i), z],
        [x + dx, y + h * 0.55, z + dz],
        r * 0.52,
        r * 0.12,
        "#66563d",
        5,
      );
      card(
        x + dx,
        y + h * (0.55 + rng() * 0.12),
        z + dz,
        h * 0.49,
        h * 0.52,
        a,
        0.37,
        0.87 + rng() * 0.25,
      );
    }
    for (let i = 0; i < 3; i++)
      card(
        x,
        y + h * 0.72,
        z,
        h * 0.68,
        h * 0.77,
        seed + 1.047 * i,
        -0.26,
        1.11,
      );
    card(x, y + h * 0.81, z, h * 0.58, h * 0.56, seed, 1.43, 1.14);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.setIndex(indices);
  const foliageMesh = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      map: foliage(),
      side: T.DoubleSide,
      vertexColors: true,
      alphaTest: 0.47,
    }),
  );
  foliageMesh.castShadow = true;
  scene.add(
    foliageMesh,
    bark.mesh(
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  );
  return foliageMesh.material;
}
