import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Surface } from "./site.ts";
import type { P } from "./types.ts";

// Only create paths on the first opt-in. A walker reverses at a verified
// end point, never cutting across the inside of a turn or a building.
function walks(site: Surface) {
  const lanes: {
    x: number;
    z: number;
    dx: number;
    dz: number;
    length: number;
    rank: number;
  }[] = [];
  const add = (a: P, b: P, offset: number) => {
    const len = Math.hypot(a[0] - b[0], a[1] - b[1]),
      dx = (b[0] - a[0]) / len,
      dz = (b[1] - a[1]) / len;
    const x = a[0] - dz * offset,
      z = a[1] + dx * offset;
    let start = 1;
    for (let d = 1; d <= len + 0.25; d += 0.25) {
      if (d < len - 0.9 && site.clear(x + dx * d, z + dz * d, 0.5)) continue;
      if (d - start > 7)
        lanes.push({
          x: x + dx * start,
          z: z + dz * start,
          dx,
          dz,
          length: d - start - 0.25,
          rank: 0,
        });
      start = d + 0.25;
    }
  };
  for (const r of site.plan.roads) {
    if (r.width < 2.6) continue;
    const offset = r.width >= 4 ? r.width * 0.5 + 0.8 : 0.72;
    add(r.line[0], r.line[1], offset);
    if (r.width >= 4) add(r.line[1], r.line[0], offset);
  }
  add([72, -103], [101, -103], 0);
  add([72, -144], [102, -144], 0);
  return lanes;
}
const shirts = [0x26425a, 0xb57345, 0x396457, 0x854b48, 0xc8bbb0, 0x4d587b];
const skin = [0xb77952, 0x985b38, 0xc28b67, 0x9d6347];
const max = 30;
export function pedestrians(scene: T.Scene, site: Surface) {
  let lanes: ReturnType<typeof walks> | undefined;
  let active: NonNullable<typeof lanes> = [];
  let mesh: T.InstancedMesh | undefined,
    count = 0,
    clock = 0,
    lastX = Infinity,
    lastZ = Infinity;
  const matrix = new T.Matrix4(),
    world = new T.Matrix4(),
    rotation = new T.Quaternion(),
    position = new T.Vector3(),
    scale = new T.Vector3(),
    axis = new T.Vector3(1, 0, 0),
    tint = new T.Color();
  let cursor = 0;
  function piece(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    angle = 0,
  ) {
    matrix
      .compose(
        position.set(x, y, z),
        rotation.setFromAxisAngle(axis, angle),
        scale.set(w, h, d),
      )
      .premultiply(world);
    mesh!.setMatrixAt(cursor, matrix);
    mesh!.setColorAt(cursor++, tint.setHex(c));
  }
  function setCount(n: number) {
    count = Math.min(max, Math.max(0, Math.floor(n)));
    lastX = Infinity;
    if (!count) {
      if (mesh) {
        mesh.removeFromParent();
        mesh.count = 0;
      }
      active = [];
      return;
    }
    if (!mesh) {
      lanes = walks(site);
      mesh = new T.InstancedMesh(
        new RoundedBoxGeometry(1, 1, 1, 1, 0.21),
        new T.MeshLambertMaterial(),
        max * 22,
      );
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.name = "Campus walkers";
    }
    if (!mesh.parent) scene.add(mesh);
  }
  function update(dt: number, x: number, z: number) {
    if (!count || !mesh || !lanes) return 0;
    clock += dt;
    if (Math.hypot(x - lastX, z - lastZ) > 22) {
      lastX = x;
      lastZ = z;
      for (const lane of lanes)
        lane.rank = Math.hypot(
          x - lane.x - 0.5 * lane.length * lane.dx,
          z - lane.z - 0.5 * lane.length * lane.dz,
        );
      active = lanes
        .slice()
        .sort((a, b) => a.rank - b.rank)
        .slice(0, count);
    }
    cursor = 0;
    let shown = 0;
    for (const lane of active) {
      const { x: a, z: b, dx, dz, length } = lane;
      const id = Math.abs(Math.round(13 * a + 27 * b));
      const speed = 1.04 + (id % 5) * 0.084;
      const phase = (clock * speed + id * 0.74) % (length * 2 + 1.6),
        back = phase > length + 0.8;
      const local = back ? phase - length - 0.8 : phase,
        dist = back ? Math.max(0, length - local) : Math.min(length, local);
      const u = a + dx * dist,
        v = b + dz * dist;
      if ((x - u) ** 2 + (z - v) ** 2 > 85 ** 2) continue;
      shown++;
      const turn = T.MathUtils.smoothstep(local, length, length + 0.8);
      const gait =
        Math.sin(dist * 4.65) *
        (back ? -1 : 1) *
        T.MathUtils.smoothstep(local, 0, 0.5) *
        (1 - T.MathUtils.smoothstep(local, length - 0.5, length));
      world.makeRotationY(
        Math.atan2(-dx, -dz) + Math.PI * (Number(back) + turn),
      );
      world.scale(scale.setScalar(0.93 + (id % 6) * 0.024));
      world.setPosition(u, site.height(u, v) + 0.028 * gait * gait, v);
      const shirt = shirts[id % shirts.length],
        face = skin[id % skin.length],
        hair = 0x2a2321,
        jeans = id % 3 ? 0x313c4a : 0x625448;
      piece(0, 1.16, 0, 0.425, 0.59, 0.252, shirt);
      piece(0, 0.88, 0, 0.354, 0.17, 0.24, jeans);
      piece(0, 1.49, 0, 0.14, 0.14, 0.145, face);
      piece(0, 1.64, -0.018, 0.23, 0.28, 0.236, face);
      piece(0, 1.744, 0.008, 0.251, 0.135, 0.267, hair);
      piece(0, 1.637, 0.086, 0.23, id % 3 ? 0.138 : 0.338, 0.099, hair);
      piece(0, 1.19, 0.162, 0.338, 0.443, 0.17, 0x293238);
      piece(0, 1.13, 0.245, 0.27, 0.18, 0.075, 0x435465);
      for (const s of [-1, 1]) {
        const swing = gait * s * 0.43,
          knee = swing - 0.38 * Math.max(0, -swing / 0.43);
        const ankle = 0.41 * Math.sin(swing),
          base = 0.85 - 0.41 * Math.cos(swing);
        piece(
          s * 0.097,
          0.85 - 0.205 * Math.cos(swing),
          -ankle * 0.5,
          0.155,
          0.44,
          0.17,
          jeans,
          swing,
        );
        piece(
          s * 0.097,
          base - 0.18 * Math.cos(knee),
          -ankle - 0.18 * Math.sin(knee),
          0.124,
          0.39,
          0.137,
          jeans,
          knee,
        );
        piece(
          s * 0.097,
          base - 0.385 * Math.cos(knee),
          -ankle - 0.38 * Math.sin(knee) - 0.043,
          0.14,
          0.11,
          0.26,
          0xcac7ba,
        );
        const arm = -swing * 0.82;
        piece(
          s * 0.257,
          1.385 - 0.24 * Math.cos(arm),
          -0.24 * Math.sin(arm),
          0.123,
          0.538,
          0.157,
          shirt,
          arm,
        );
        piece(
          s * 0.257,
          1.385 - 0.545 * Math.cos(arm),
          -0.545 * Math.sin(arm),
          0.095,
          0.15,
          0.12,
          face,
          arm,
        );
        piece(s * 0.145, 1.277, -0.129, 0.052, 0.354, 0.027, 0x293238);
      }
    }
    mesh.count = cursor;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return shown;
  }
  return {
    setCount,
    update,
    get elapsed() {
      return clock;
    },
    dispose() {
      if (mesh) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        (mesh.material as T.Material).dispose();
        mesh.dispose();
      }
    },
  };
}
