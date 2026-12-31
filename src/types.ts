export type P = [number, number];
export type Building = {
  id: string;
  name: string;
  rings: P[][];
  height: number;
};
export type Road = { id: string; line: P[]; width: number; name: string };
export type Blueprint = {
  origin: P;
  boundary: P[];
  registration: { px: P; ppm: number };
  route: P[];
  turn: number;
  roads: Road[];
  buildings: Building[];
  cover: {
    id: string;
    kind: "forest" | "green" | "field" | "court" | "parking" | "water" | "open";
    rings: P[][];
  }[];
  chunks: Record<string, string[]>;
};
export type Area = "grounds" | "library";
export type Place = { name: string; pos: P; look: P };
export const places: Place[] = [
  { name: "KU Library", pos: [86.5, -129], look: [86, -98] },
  { name: "Main gate", pos: [62, -261.6], look: [55, -254] },
  { name: "TTC parking", pos: [32, -253], look: [23, -244] },
  { name: "KU Ring Road", pos: [58.6, -113], look: [59, -95] },
  { name: "Fountain pool", pos: [72, -215], look: [86, -206] },
  { name: "Amphitheatre", pos: [86.2, -39.4], look: [86, -76] },
  { name: "Main road", pos: [-9.74, 31.076], look: [0, 0] },
  { name: "Administration", pos: [87, -178], look: [87, -155] },
  { name: "Civil Block", pos: [58, -111], look: [31, -126] },
  { name: "Block 8 · DOCE", pos: [104.5, -214.6], look: [112.85, -207.32] },
  { name: "Engineering", pos: [137, -154], look: [162, -166] },
  { name: "Football field", pos: [-44, -39], look: [-63, -62] },
  { name: "Hall pool", pos: [-81, -133], look: [-96, -133] },
  { name: "Multipurpose Hall", pos: [-44, -101], look: [-40, -138] },
  { name: "Water garden", pos: [86, 6], look: [95, 6] },
  { name: "Boys’ hostel", pos: [-61, 40], look: [-97, 42] },
  { name: "Girls’ hostel", pos: [127, 9], look: [148, 9] },
  { name: "Science Block", pos: [127, -76], look: [159, -78] },
  { name: "Basketball court", pos: [-125, -11], look: [-128, -26] },
  { name: "Field steps", pos: [-40, 5.9], look: [-5, 7.72] },
];
export type World = {
  id: Area;
  title: string;
  course: string;
  center: P;
  span: number;
  route: P[];
  names: string[];
  radius: number;
};
export const worlds: Record<Area, World> = {
  library: {
    id: "library",
    title: "KU Library",
    course: "Library circuit",
    center: [25.5, -80.8],
    span: 750,
    radius: 2.3,
    route: [
      [86.2, -39.4],
      [76, -46],
      [78, -57],
      [90, -60],
      [96, -49],
      [86.2, -39.4],
    ],
    names: ["West steps", "Library", "Terrace", "East steps", "Finish"],
  },
  grounds: {
    id: "grounds",
    title: "KU Grounds",
    course: "Campus climb",
    center: [25.5, -80.8],
    span: 750,
    radius: 2.9,
    route: [
      [-9.74, 31.076],
      [-5.4, 19],
      [0, 0],
      [16.234, 1.391],
      [38.961, 3.711],
      [59.833, 5.102],
      [85, 6],
      [85.8, -15],
      [86.2, -39.4],
    ],
    names: [
      "Field road",
      "Right turn",
      "Garden walk",
      "Ascent",
      "Upper walk",
      "Water garden",
      "Library path",
      "Finish",
    ],
  },
};
export type Player = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  speed: number;
  checkpoint: number;
  time: number;
  best: number;
};
export type Stats = {
  fps: number;
  p50: number;
  p95: number;
  calls: number;
  triangles: number;
  chunks: number;
  npcs: number;
  heap: number | null;
  scale: number;
};
export const distance = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function segment(x: number, z: number, [a, b]: P, [c, d]: P) {
  const u = c - a,
    v = d - b,
    t = Math.max(
      0,
      Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)),
    );
  return Math.hypot(x - a - u * t, z - b - v * t);
}
export function inside(x: number, z: number, ring: P[]) {
  let r = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i],
      [c, d] = ring[j];
    if (b > z != d > z && x < ((c - a) * (z - b)) / (d - b) + a) r = !r;
  }
  return r;
}
