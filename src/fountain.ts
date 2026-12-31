import { furniture } from "./campusLayout.ts";
import * as T from "three";
import { Batch } from "./batch.ts";
import { inside, segment, type P } from "./types.ts";
import { bench } from "./precinct.ts";

// Local pixels from the 4200px survey image, crop origin (2240,630).
// Keep the small eastern lobe and the inward curve where it joins the main pool.
const edge = [
  [134, 110],
  [137, 96],
  [145, 89],
  [157, 88],
  [173, 90],
  [188, 96],
  [202, 106],
  [211, 116],
  [217, 130],
  [221, 134],
  [235, 133],
  [246, 136],
  [253, 145],
  [253, 158],
  [247, 167],
  [236, 171],
  [221, 171],
  [200, 166],
  [176, 157],
  [157, 147],
  [143, 134],
  [136, 122],
];
const curve = new T.CatmullRomCurve3(
  edge.map(
    ([u, v]) =>
      new T.Vector3(
        ((2240 + u) / 2.625 - 745) / 2.156,
        0,
        ((630 + v) / 2.625 - 740) / 2.156,
      ),
  ),
  true,
);
const ring: P[] = curve
  .getSpacedPoints(112)
  .slice(0, -1)
  .map((p) => [p.x, p.z]);
const benches = furniture.fountainBenches;
export function poolTop(x: number, z: number, r: number) {
  if (x < 68 || x > 100 || z < -222 || z > -196) return 0;
  const wet = inside(x, z, ring);
  if (
    ring.some(
      (p, i) =>
        segment(x, z, p, ring[(i + 1) % ring.length]) <
        (wet ? 0.035 : 0.44) + r,
    )
  )
    return 0.31;
  if (wet) return 0.04;
  return benches.some(([u, v]) => {
    const a = Math.atan2(v + 209, u - 84),
      dx = x - u,
      dz = z - v;
    return (
      Math.abs(dx * Math.cos(a) + dz * Math.sin(a)) < 0.34 + r &&
      Math.abs(dz * Math.cos(a) - dx * Math.sin(a)) < 1.05 + r
    );
  })
    ? 0.955
    : 0;
}
export function poolBlocked(x: number, z: number, r: number) {
  return poolTop(x, z, r) > 0;
}
export function poolGarden(b: Batch, h: (x: number, z: number) => number) {
  const y = h(84, -209);
  for (const [x, z] of benches)
    bench(b, x, h(x, z), z, Math.atan2(z + 209, x - 84));
  const outer = ring.map(([x, z], i) => {
    const [a, c] = ring[(i + ring.length - 1) % ring.length],
      [d, e] = ring[(i + 1) % ring.length];
    const length = Math.hypot(d - a, e - c);
    return [x + (0.43 * (e - c)) / length, z - (0.43 * (d - a)) / length] as P;
  });
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length;
    const point = ([x, z]: P, dy: number): [number, number, number] => [
      x,
      y + dy,
      z,
    ];
    for (const row of [ring, outer])
      b.quad(
        point(row[i], -0.22),
        point(row[j], -0.22),
        point(row[j], 0.31),
        point(row[i], 0.31),
        "#857866",
      );
    b.quad(
      point(ring[i], 0.31),
      point(ring[j], 0.31),
      point(outer[j], 0.31),
      point(outer[i], 0.31),
      ["#cbbba1", "#baa991", "#d3c6af", "#bfb199"][i % 4],
    );
  }
}
export function poolWater(level: number, outline: P[] = ring) {
  const b = new Batch();
  b.flat([outline], level + 0.19, "#ffffff");
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide });
  const clock = { value: 0 };
  material.onBeforeCompile = (s) => {
    s.uniforms.poolTime = clock;
    s.vertexShader =
      "varying vec2 pond;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\npond=position.xz;",
      );
    s.fragmentShader =
      "varying vec2 pond; uniform float poolTime;\n" +
      s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
 float t=poolTime;
 float a=sin(pond.y*6.+sin(pond.x*1.7+t)+t*1.2);
 float b=sin(pond.x*2.3-pond.y*4.5+sin(pond.y*2.3-t*.4)-t);
 float glint=smoothstep(1.65,1.94,a+b);
 float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 vec3 water=mix(vec3(.014,.23,.31),vec3(.12,.63,.68),.48+.13*(a+b));
 outgoingLight=water*(.45+.53*min(outgoingLight,vec3(1.)))+vec3(.18,.34,.48)*fresnel+vec3(.56,.69,.68)*glint;
 #include <opaque_fragment>`,
      );
  };
  const mesh = b.mesh(material);
  mesh.castShadow = false;
  return { mesh, material, clock };
}
