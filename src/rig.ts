import * as T from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

type Floor = (x: number, z: number) => number;
const clamp = T.MathUtils.clamp;

// Each control is part of the imported armature. Choose actual sole vertices
// from its skin so the offset follows heel and toe rotation, not a static box.
function contact(
  mesh: T.SkinnedMesh,
  bone: T.Bone,
  scale: number,
  hind: boolean,
) {
  const indices = mesh.geometry.attributes.skinIndex,
    weights = mesh.geometry.attributes.skinWeight;
  const shin = bone.name.startsWith("Foot")
    ? mesh.skeleton.getBoneByName("LowerLeg" + bone.name.slice(-1))
    : undefined;
  const restShin = shin?.position.clone();
  const joints = new Set([mesh.skeleton.bones.indexOf(bone)]);
  bone.traverse((b) => {
    if (b instanceof T.Bone) joints.add(mesh.skeleton.bones.indexOf(b));
  });
  const v = new T.Vector3(),
    ground = new T.Vector3(),
    anchor = new T.Vector3(),
    delta = new T.Vector3(),
    local = new T.Vector3();
  const base = bone.position.clone();
  if (shin) joints.add(mesh.skeleton.bones.indexOf(shin));
  const samples: number[] = [];
  for (let i = 0; i < indices.count; i++) {
    let weight = 0;
    for (let j = 0; j < 4; j++)
      if (joints.has(indices.getComponent(i, j)))
        weight += weights.getComponent(i, j);
    if (weight < 0.5) continue;
    samples.push(i);
  }
  if (!samples.length) throw Error("No skin contact for " + bone.name);
  const restHeight = bone.getWorldPosition(v).y;
  let planted = false;
  return {
    reset() {
      planted = false;
      delta.setScalar(0);
    },
    restore() {
      bone.position.copy(base);
      if (shin && restShin) shin.position.copy(restShin);
    },
    apply(
      floor: Floor,
      baseY: number,
      air: boolean,
      dt: number,
      turning: boolean,
      stopped: boolean,
    ) {
      if (shin && restShin) restShin.copy(shin.position);
      base.copy(bone.position);
      bone.getWorldPosition(ground);
      const height = ground.y - baseY - restHeight;
      let low = Infinity;
      for (const i of samples) {
        mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld);
        low = Math.min(low, v.y);
      }
      // Lock the horizontal target on touchdown. Fade out any residual error
      // during swing so the next stride starts from the authored clip.
      const near =
        height < (hind ? 0.016 : 0.023) * scale || low < baseY + 0.004;
      const contact = !air && (stopped || near);
      if (!contact || turning) planted = false;
      if (contact && !planted) {
        anchor.copy(ground);
        planted = true;
      }
      if (planted) {
        delta.subVectors(anchor, ground);
        delta.y = 0;
        if (delta.lengthSq() > 0.37 ** 2) {
          delta.clampLength(0, 0.37);
          anchor.copy(ground).add(delta);
        }
      } else delta.multiplyScalar(Math.exp(-dt * 24));
      const y = floor(ground.x + delta.x, ground.z + delta.z);
      const lift = air ? 0 : near ? y - low : Math.max(0, y - low);
      const correction = clamp(lift, -0.16, 0.19);
      local.copy(ground).add(delta);
      local.y += correction;
      bone.position.copy(bone.parent!.worldToLocal(local));
      bone.updateWorldMatrix(false, true);
      if (shin) {
        shin.getWorldPosition(local);
        local.y += correction;
        shin.position.copy(shin.parent!.worldToLocal(local));
        shin.updateWorldMatrix(false, true);
      }
    },
  };
}

export function rig(asset: GLTF, canine: boolean) {
  const root = asset.scene,
    mixer = new T.AnimationMixer(root);
  const actions = new Map(
    asset.animations.map((c) => [c.name, mixer.clipAction(c)]),
  );
  const action = (name: string) => {
    const a = actions.get(name);
    if (!a) throw Error("Missing animation " + name);
    return a;
  };
  let active = action("Idle").play();
  mixer.update(0);
  const mesh = root.getObjectByProperty("isSkinnedMesh", true) as T.SkinnedMesh;
  if (!mesh) throw Error("Character skin missing");
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const material = mesh.material as T.MeshStandardMaterial;
  // Compensate for blue skylight in tree shade while keeping the atlas colours.
  material.color.setRGB(1.12, 1.13, 1.16);
  material.roughness = 0.9;
  material.metalness = 0;
  material.envMapIntensity = 0.45;
  if (material.map) {
    material.map.anisotropy = 4;
    material.map.colorSpace = T.SRGBColorSpace;
  }
  root.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(mesh, true);
  const scale = (canine ? 0.89 : 1.76) / (bounds.max.y - bounds.min.y);
  root.scale.setScalar(scale);
  root.updateMatrixWorld(true);
  const feet = (
    canine
      ? ["IKFrontLegL", "IKFrontLegR", "IKBackLegL", "IKBackLegR"]
      : ["FootL", "FootR"]
  ).map((name) => {
    const bone = mesh.skeleton.getBoneByName(name);
    if (!bone) throw Error("Missing foot control " + name);
    return contact(mesh, bone, scale, name.startsWith("IKBack"));
  });
  let lastHeading = 0,
    airTime = 0,
    stationary = true;
  function reset() {
    mixer.stopAllAction();
    active = action("Idle").reset().play();
    for (const foot of feet) foot.reset();
    stationary = true;
    airTime = 0;
  }
  function pose(
    x: number,
    y: number,
    z: number,
    heading: number,
    dt: number,
    travel: number,
    running: boolean,
    air: boolean,
    floor: Floor,
  ) {
    const moving = travel > 0.0001;
    const turning = Math.abs(Math.sin((heading - lastHeading) / 2)) > 0.075;
    lastHeading = heading;
    airTime = air ? airTime + dt : 0;
    const jump = canine ? "Run_Jump" : airTime < 0.32 ? "Jump" : "Jump_Idle";
    const name = air ? jump : moving ? (running ? "Run" : "Walk") : "Idle";
    const next = action(name);
    if (active !== next) {
      next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1);
      if (air) {
        next.setLoop(T.LoopOnce, 1);
        next.clampWhenFinished = true;
      }
      next.play();
      active.crossFadeTo(next, air ? 0.065 : 0.12, false);
      active = next;
    }
    // Strides in model units per cycle, measured from the planted part of
    // each source animation. Advance by actual displacement, even on collision.
    const stride = canine ? (running ? 1.81 : 0.974) : running ? 3.12 : 1.74;
    active.timeScale =
      air || !moving
        ? 1
        : (travel * active.getClip().duration) /
          (scale * stride * Math.max(dt, 0.0001));
    if (stationary === moving) for (const foot of feet) foot.reset();
    stationary = !moving;
    for (const foot of feet) foot.restore();
    root.position.set(x, y, z);
    root.rotation.y = Math.PI - heading;
    mixer.update(dt);
    root.updateMatrixWorld(true);
    for (const foot of feet) foot.apply(floor, y, air, dt, turning, !moving);
  }
  return {
    root,
    pose,
    reset,
    get clip() {
      return active.getClip().name;
    },
  };
}
