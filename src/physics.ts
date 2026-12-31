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
    jet = false,
    jumpHeld = false;

  let landing: P = spawn;
  function attempt(dx: number, dz: number) {
    const distance = Math.hypot(dx, dz);
    if (!distance) return false;
    const u = x + dx,
      v = z + dz;
    const floor = surface.support(u, v, 0.32, jet && y >= height(u, v) + 2);
    // Compare feet against the next surface, not the last terrain sample.
    // Allow small stair risers and keep airborne movement clear of ledges.
    const stepping = y <= ground + 0.015 && vy <= 0;
    if (floor > y + (stepping ? 0.195 : 0.006)) return false;
    x = u;
    z = v;
    if (stepping && floor > ground) y = floor;
    ground = floor;
    return true;
  }
  return {
    step(
      vx: number,
      vz: number,
      jump: boolean,
      jumpHeight = 1,
      thrust?: number,
    ) {
      if (
        jet &&
        thrust === undefined &&
        !Number.isFinite(surface.support(x, z, 0.32))
      )
        this.teleport(...landing);
      if (thrust !== undefined && surface.clear(x, z)) landing = [x, z];
      jet = thrust !== undefined;
      const contact = y <= ground + 0.015 && vy <= 0;
      if (jet) vy = (thrust ?? 0) * 9;
      else if (jump && !jumpHeld && contact)
        vy = 0.1125 + (5.55 - 0.1125) * Math.sqrt(jumpHeight);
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
      if (!jet) vy -= 13.5 / 60;
      y += vy / 60;
      if (jet) y = Math.min(85, Math.max(y, ground));
      if (y <= ground || (contact && vy < 0 && y - ground < 0.2)) {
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
