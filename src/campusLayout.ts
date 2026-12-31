import { inside, segment, type Road, type P } from "./types.ts";

// Edit in metres [east, south]. Survey registration stays in scripts/import.mjs.
export const terrace = {
  rise: 0.85, // additional height above the existing graded site
  // Heights above KU Road datum, following the ring from its north junction.
  roadHeights: [
    16.6, 16.78, 18.65, 21.1, 23.4, 23.4, 23.4, 23.25, 23.15, 23.05, 22.95,
    22.9, 22.85, 22.85, 22.95, 23.05, 23.15, 23.3, 23.4, 23.4, 23.4, 23.4, 23.4,
    23.15, 23.0, 22.9, 22.9, 23, 23.15, 22.3, 21.1,
  ],
  verge: 3.9,
  blend: 4.6,
  // Follow the inner loop, closing across the top of the amphitheatre.
  boundary: [
    [61, -180],
    [103, -180],
    [118, -174],
    [133, -158],
    [144, -133],
    [145, -122],
    [141, -109],
    [134, -95],
    [122, -79],
    [114, -62],
    [58, -62],
    [59, -118],
    [62, -162],
  ] as P[],
};
export function terraceLift(x: number, z: number) {
  const { boundary, verge, blend, rise } = terrace;
  if (!inside(x, z, boundary)) return 0;
  const distance = Math.min(
    ...boundary.map((a, i) =>
      segment(x, z, a, boundary[(i + 1) % boundary.length]),
    ),
  );
  const t = Math.max(0, Math.min(1, (distance - verge) / blend));
  return rise * t * t * (3 - 2 * t);
}

// Ends snap to the nearest carriageway edge along the direction of approach.
// [road id, fraction along the road], via points in metres.
type Link = { name: string; from: P; via: P[]; to: P; width: number };
export const stairLinks: Link[] = [
  {
    name: "West court",
    from: [10, 0],
    via: [
      [-108, 4],
      [-107, -11],
    ],
    to: [48, 1],
    width: 2.5,
  },
  { name: "Field", from: [11, 0], via: [[-38, 6]], to: [20, 0.2], width: 2.1 },
  {
    name: "Sports hall",
    from: [26, 0],
    via: [[-30, -98]],
    to: [50, 1],
    width: 2.4,
  },
  {
    name: "North return",
    from: [29, 0],
    via: [
      [-18, -175],
      [-20.8, -178],
      [-12, -180],
      [-12, -195],
      [14, -195],
    ],
    to: [30, 0],
    width: 2,
  },
  {
    name: "TTC",
    from: [30, 0],
    via: [
      [35, -191.6],
      [47, -191.6],
    ],
    to: [80, 0.82],
    width: 2.35,
  },
  {
    name: "Civil",
    from: [27, 0.9],
    via: [
      [17, -147.5],
      [46, -147.5],
    ],
    to: [78, 0.35],
    width: 2.4,
  },
  {
    name: "Pharmacy",
    from: [26, 0.14],
    via: [
      [20, -102],
      [45, -102],
    ],
    to: [76, 0.47],
    width: 2.4,
  },
  {
    name: "East return",
    from: [61, 0.61],
    via: [
      [158, -142],
      [157, -122],
      [158, -102],
    ],
    to: [64, 0],
    width: 2,
  },
];
export function connections(roads: Road[]) {
  function anchor([id, t]: P, via: P): P {
    const road = roads.find((r) => r.id === "road-" + id);
    if (!road || road.width < 4) throw Error("Invalid road anchor " + id);
    const [[x, z], [u, v]] = road.line;
    const px = x + (u - x) * t,
      pz = z + (v - z) * t;
    const dx = via[0] - px,
      dz = via[1] - pz;
    const m = (road.width / 2 - 0.25) / Math.hypot(dx, dz);
    return [px + dx * m, pz + dz * m];
  }
  return stairLinks.flatMap(({ name, from, to, via, width }) => {
    const points = [
      anchor(from, via[0]),
      ...via,
      anchor(to, via[via.length - 1]),
    ];
    return points.slice(1).map((end, i): Road => ({
      name: "Steps",
      id: name + "-" + i,
      line: [points[i], end],
      width,
    }));
  });
}
export const furniture = {
  libraryBenches: [-140, -131, -117, -108],
  fountainBenches: [
    [76, -206],
    [84, -200.5],
    [85, -215],
    [94, -211],
  ] as P[],
  parkedCars: [17.4, 22.6, 25.2, 30.4],
  gatePosts: [-3.68, 3.68],
};
