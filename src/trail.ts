import * as T from "three";
import type { Surface } from "./site.ts";
// Follow the route the student actually walked. A short arc-length history
// keeps the companion on the inside of the playable surface around turns.
export function trail(site: Pick<Surface, "clear">) {
  const path: T.Vector2[] = [];
  const point = new T.Vector2(),
    goal = new T.Vector2(),
    normal = new T.Vector2();
  let heading = 0,
    initialized = false,
    travel = 0,
    side = 1;
  function safe(a: T.Vector2, b: T.Vector2) {
    const n = Math.ceil(a.distanceTo(b) / 0.15);
    for (let i = 1; i <= n; i++)
      if (
        !site.clear(
          a.x + ((b.x - a.x) * i) / n,
          a.y + ((b.y - a.y) * i) / n,
          0.31,
        )
      )
        return false;
    return true;
  }
  function start(x: number, z: number, yaw: number) {
    path.length = 0;
    point.set(x, z);
    path.push(point.clone());
    heading = yaw;
    initialized = true;
    for (const a of [0.78, -0.78, 1.45, -1.45, 2.35, -2.35, Math.PI, 0]) {
      goal.set(x + Math.sin(a - yaw) * 1.62, z + Math.cos(a - yaw) * 1.62);
      if (safe(point, goal)) {
        side = a < 0 ? -1 : 1;
        break;
      }
    }
    if (safe(point, goal)) point.copy(goal);
    path.push(point.clone());
  }
  function update(
    x: number,
    z: number,
    yaw: number,
    distance: number,
    dt: number,
  ) {
    travel = 0;
    if (!initialized || distance > 6) {
      start(x, z, yaw);
      return;
    }
    if (distance < 0.0001) return;
    const head = path[0];
    if (Math.hypot(head.x - x, head.y - z) > 0.075) {
      path.unshift(new T.Vector2(x, z));
      if (path.length > 28) path.pop();
    }
    let remaining = 1.16;
    goal.set(x, z);
    for (let i = 1; i < path.length; i++) {
      const length = goal.distanceTo(path[i]);
      if (length >= remaining) {
        normal.subVectors(goal, path[i]).normalize();
        goal.lerp(path[i], remaining / length);
        path.length = Math.min(path.length, i + 3);
        break;
      }
      remaining -= length;
      goal.copy(path[i]);
    }
    const tx = goal.x,
      tz = goal.y;
    for (const shift of [1.08, 0.72, 0.36, 0]) {
      goal.set(tx - normal.y * side * shift, tz + normal.x * side * shift);
      if (safe(point, goal)) break;
    }
    if (!safe(point, goal)) {
      const visible = path.find((q) => safe(point, q));
      if (!visible) return;
      goal.copy(visible);
    }
    const d = point.distanceTo(goal);
    if (d < 0.025) return;
    const amount = Math.min(
      d,
      distance * 1.38,
      d * (1 - Math.exp(-dt * 14)) + distance * 0.42,
    );
    const target = Math.atan2(goal.x - point.x, point.y - goal.y);
    heading +=
      Math.atan2(Math.sin(target - heading), Math.cos(target - heading)) *
      (1 - Math.exp(-dt * 13));
    point.lerp(goal, amount / d);
    travel = amount;
  }
  return {
    point,
    update,
    get heading() {
      return heading;
    },
    get travel() {
      return travel;
    },
    reset() {
      initialized = false;
      normal.set(0, 0);
    },
  };
}
