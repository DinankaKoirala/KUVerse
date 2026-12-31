import type { Surface } from "./site";
import type { P } from "./types";

// One north-up raster shared by the HUD and travel dialog. Coordinates are metres.
const cache = new WeakMap<Surface, HTMLCanvasElement>();
export function atlas(site: Surface) {
  const hit = cache.get(site);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = 2640;
  canvas.height = 1800;
  const c = canvas.getContext("2d")!,
    w = site.plan;
  c.scale(3, 3);
  c.translate(400, 380);
  c.fillStyle = "#dee8db";
  c.fillRect(-400, -380, 880, 600);
  const path = (rings: P[][]) => {
    c.beginPath();
    for (const ring of rings) {
      c.moveTo(...ring[0]);
      for (const pt of ring) c.lineTo(...pt);
      c.closePath();
    }
  };
  path([w.boundary]);
  c.fillStyle = "#bed5aa";
  c.fill();
  c.strokeStyle = "#648071";
  c.lineWidth = 1.6;
  c.stroke();
  c.clip();
  const colors = {
    green: "#aace91",
    forest: "#90b98a",
    water: "#68bcd6",
    court: "#dda283",
    open: "#f2eddf",
    parking: "#c9cdca",
    field: "#83bb81",
  };
  for (const a of w.cover) {
    path(a.rings);
    c.fillStyle = colors[a.kind];
    c.fill("evenodd");
    if (a.kind === "field" || a.kind === "court") {
      c.lineWidth = 0.65;
      c.strokeStyle = "#ffffff";
      c.stroke();
    }
  }
  // Hillshade from the terrain grid, independent of the player's camera.
  const H = site.terrain.height;
  for (let z = -340; z < 200; z += 2)
    for (let x = -350; x < 400; x += 2) {
      const slope = H(x + 1, z + 1) - H(x - 1, z - 1);
      c.globalAlpha = Math.min(0.19, Math.abs(slope) * 0.095);
      c.fillStyle = slope > 0 ? "#fff" : "#234333";
      c.fillRect(x, z, 2, 2);
    }
  c.globalAlpha = 1;
  for (const t of site.trees) {
    c.beginPath();
    c.arc(t.x, t.z, t.h * 0.21, 0, Math.PI * 2);
    c.fillStyle = t.variant % 2 ? "#508d68aa" : "#74a76abb";
    c.fill();
  }
  c.lineCap = c.lineJoin = "round";
  for (const outline of [true, false])
    for (const road of w.roads) {
      c.beginPath();
      for (const pt of road.line) c.lineTo(...pt);
      c.strokeStyle = outline ? "#919c93" : "#fffdf6";
      c.lineWidth = road.width + (outline ? 1.1 : 0);
      c.stroke();
    }
  for (const b of w.buildings) {
    c.save();
    c.translate(1, 1.6);
    path(b.rings);
    c.fillStyle = "#48514355";
    c.fill("evenodd");
    c.restore();
    path(b.rings);
    c.fillStyle = "#d59778";
    c.fill("evenodd");
    c.lineWidth = 0.65;
    c.strokeStyle = "#905e50";
    c.stroke();
  }
  cache.set(site, canvas);
  return canvas;
}

const districts: [string, number, number, number, number][] = [
  ["Main gate", 62, -261, -31, -282],
  ["Block 8", 110, -210, 211, -234],
  ["Administration", 87, -161, 237, -175],
  ["Library", 86, -102, 239, -113],
  ["Science", 155, -67, 241, -50],
  ["Residences", 127, 9, 218, 54],
  ["Hall & pool", -80, -130, -210, -175],
  ["Sports", -55, -46, -214, -75],
  ["Hostels", -96, 42, -212, 65],
];
export function labels(
  c: CanvasRenderingContext2D,
  u: (x: number) => number,
  v: (z: number) => number,
  zoom: number,
) {
  c.save();
  c.font = "bold 32px Arial";
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (const [name, x, z, a, b] of districts) {
    const px = u(x),
      py = v(z),
      width = c.measureText(name).width + 34;
    if (px < 0 || py < 0 || px > 1800 || py > 1273) continue;
    const X =
        zoom === 1
          ? u(a)
          : Math.min(1780 - width / 2, Math.max(20 + width / 2, px)),
      Y = zoom === 1 ? v(b) : py - 60;
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(X, Y);
    c.strokeStyle = "#335355";
    c.lineWidth = 3;
    c.stroke();
    c.fillStyle = "#fffef5";
    c.beginPath();
    c.roundRect(X - width / 2, Y - 25, width, 50, 12);
    c.fill();
    c.stroke();
    c.fillStyle = "#18363b";
    c.fillText(name, X, Y + 2);
  }
  c.restore();
}
