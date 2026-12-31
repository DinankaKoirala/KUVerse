import { Batch } from "./batch.ts";
import { blockModel } from "./blocks.ts";
import { library } from "./library.ts";
import type { Building } from "./types.ts";

// Cache the top-facing triangles of each visited building. Project into XZ
// so a landing follows sloping roof planes and ridge lines without a raycaster.
export function roofSampler() {
  type Triangle = {
    x: number;
    z: number;
    y: number;
    u: number;
    v: number;
    w: number;
    q: number;
    a: number;
    b: number;
    det: number;
  };
  const cache = new Map<string, Triangle[]>();
  return (block: Building & { baseY: number }, x: number, z: number) => {
    let faces = cache.get(block.id);
    if (!faces) {
      const batch = new Batch();
      (block.id === "ku-0" ? library : blockModel)(batch, block, 0);
      faces = [];
      const p = batch.positions;
      for (let i = 0; i < p.length; i += 9) {
        const [x, y, z, x1, y1, z1, x2, y2, z2] = p.slice(i, i + 9);
        if (Math.max(y, y1, y2) < block.height - 0.6) continue;
        const u = x1 - x,
          v = z1 - z,
          w = x2 - x,
          q = z2 - z,
          det = u * q - v * w;
        if (Math.abs(det) < 0.0001) continue;
        faces.push({ x, y, z, u, v, w, q, a: y1 - y, b: y2 - y, det });
      }
      cache.set(block.id, faces);
    }
    let top = block.height - 0.18;
    for (const f of faces) {
      const a = ((x - f.x) * f.q - (z - f.z) * f.w) / f.det;
      if (a < -0.0001 || a > 1.0001) continue;
      const b = ((z - f.z) * f.u - (x - f.x) * f.v) / f.det;
      if (b >= -0.0001 && a + b <= 1.0001)
        top = Math.max(top, f.y + a * f.a + b * f.b);
    }
    return block.baseY + top + 0.035;
  };
}
