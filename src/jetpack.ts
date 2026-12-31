import * as T from "three";
import { Batch } from "./batch";
// Rocket-belt silhouette. Both packs share a single geometry and material.
export function jetpacks(scene: T.Scene) {
  const shell = new Batch(),
    flare = new Batch();
  const navy = "#1c3042",
    orange = "#de6235",
    trim = "#e3e6df";
  shell.box(0, 0, 0, 0.38, 0.38, 0.15, navy);
  shell.box(0, 0.045, 0.09, 0.18, 0.26, 0.08, orange);
  for (const k of [-1, 1]) {
    const x = 0.205 * k;
    shell.tube([x, -0.18, 0], [x, 0.19, 0], 0.096, 0.096, trim, 12);
    shell.ball(x, 0.19, 0, 0.107, 0.114, 0.107, orange);
    for (const y of [-0.12, 0.1])
      shell.tube([x, y, 0], [x, y + 0.041, 0], 0.103, 0.103, navy, 12);
    shell.tube([x, -0.27, 0], [x, -0.18, 0], 0.105, 0.073, navy, 12);
    shell.tube([x, -0.275, 0], [x, -0.25, 0], 0.108, 0.106, orange, 12);
    flare.tube([x, 0, 0], [x, -0.44, 0], 0.079, 0.004, "#64dfff", 8);
    flare.tube([x, 0, 0], [x, -0.19, 0], 0.089, 0.01, "#fff9cf", 8);
  }
  const body = shell.mesh(new T.MeshLambertMaterial({ vertexColors: true }));
  const plume = flare.mesh(new T.MeshBasicMaterial({ vertexColors: true }));
  plume.castShadow = false;
  plume.position.y = -0.276;
  body.add(plume);
  const pup = body.clone();
  pup.scale.setScalar(0.72);
  scene.add(body, pup);
  return function update(
    enabled: boolean,
    show: boolean,
    air: boolean,
    human: T.Group,
    dog: T.Group,
    heading: number,
  ) {
    body.visible = enabled && show;
    pup.visible = enabled;
    if (!enabled) return;
    for (const pack of [body, pup]) {
      pack.rotation.y = -heading;
      pack.position.copy(pack === body ? human.position : dog.position);
      pack.translateZ(pack === body ? 0.235 : 0.04);
      pack.position.y += pack === body ? 1.25 : 0.665;
      const glow = pack.children[0];
      glow.visible = air;
      glow.scale.y = 0.86 + Math.sin(performance.now() * 0.04) * 0.14;
    }
  };
}
