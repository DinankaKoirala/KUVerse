import * as T from "three";
import type { Surface } from "./site.ts";
import type { P } from "./types.ts";
export function createPhysics(surface: Surface, spawn: P) {
  const { height } = surface;
  let x = spawn[0],
    z = spawn[1],
    ground = height(x, z),
    y = ground,
    vy = 0,
    jumpHeld = false;

  function attempt(dx: number, dz: number) {
    const distance = Math.hypot(dx, dz);
    if (!distance) return false;
    const u = x + dx,
      v = z + dz;
    if (!surface.clear(u, v)) return false;
    const floor = height(u, v);
    if (Math.abs(floor - ground) > 0.76) return false;
    x = u;
    z = v;
    ground = floor;
    return true;
  }
  return {
    step(vx: number, vz: number, jump: boolean) {
      const contact = y <= ground + 0.015 && vy <= 0;
      if (jump && !jumpHeld && contact) vy = 4.6;
      jumpHeld = jump;
      // Keep each collision probe below a foot's width even at maximum speed.
      const steps = Math.max(1, Math.ceil(Math.hypot(vx, vz) / 8));
      const a = vx / (60 * steps),
        b = vz / (60 * steps);
      if (a || b)
        for (let i = 0; i < steps; i++)
          if (!attempt(a, b)) {
            if (Math.abs(a) > Math.abs(b)) {
              if (!attempt(a, 0)) attempt(0, b);
            } else if (!attempt(0, b)) attempt(a, 0);
          }
      vy -= 13.5 / 60;
      y += vy / 60;
      if (y <= ground || (contact && vy < 0)) {
        y = ground;
        vy = 0;
      }
      return { x, y, z };
    },
    floor() {
      return ground;
    },
    nearby(a: number, b: number) {
      const h = height(a, b);
      return Math.abs(h - ground) < 1.65 ? h : ground;
    },
    teleport(a: number, b: number) {
      if (!surface.clear(a, b)) return false;
      x = a;
      z = b;
      y = ground = height(a, b);
      vy = 0;
      jumpHeld = false;
      return true;
    },
    cameraDistance(a: T.Vector3, b: T.Vector3) {
      const len = a.distanceTo(b),
        hit = surface.raycast(a, b);
      return hit < len ? Math.max(0.08, hit - 0.17) : len;
    },
  };
}
