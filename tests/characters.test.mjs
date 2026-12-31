import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Vector3 } from "three";
import { rig } from "../src/rig.ts";
import { trail } from "../src/trail.ts";

globalThis.ProgressEvent ??= class {};
for (const name of ["Matt_SingleWeapon", "GermanShepherd"]) {
  test(name + " uses its imported rig and plants the stance foot", async () => {
    const data = JSON.parse(
      readFileSync("assets/characters/Characters_" + name + ".gltf"),
    );
    // No browser image decoder is needed to evaluate skeletal movement.
    delete data.materials[0].pbrMetallicRoughness.baseColorTexture;
    delete data.images;
    delete data.textures;
    const asset = await new GLTFLoader().parseAsync(JSON.stringify(data), "");
    const dog = name === "GermanShepherd",
      player = rig(asset, dog);
    const mesh = player.root.getObjectByProperty("isSkinnedMesh", true);
    assert.equal(data.meshes.length, 1);
    assert.ok(mesh.skeleton.bones.length > 35);
    const foot = mesh.skeleton.getBoneByName(dog ? "IKFrontLegL" : "FootL");
    let z = 0;
    for (const [speed, clip] of [
      [0, "Idle"],
      [2.8, "Walk"],
      [5.7, "Run"],
      [0, "Idle"],
    ]) {
      let last,
        locked = 0;
      for (let i = 0; i < 100; i++) {
        z -= speed / 60;
        player.pose(0, 0, z, 0, 1 / 60, speed / 60, speed > 4, false, () => 0);
        const p = foot.getWorldPosition(new Vector3());
        assert.ok(Number.isFinite(p.y));
        if (
          i > 15 &&
          p.y < (dog ? 0.085 : 0.058) &&
          Math.abs(p.z - last.z) < 0.001
        )
          locked++;
        last = p;
      }
      assert.equal(player.clip, clip);
      assert.ok(locked > 2, clip);
    }
  });
}
test("companion follows a corner, stops immediately and avoids obstacles", () => {
  const clear = (x, z) => Math.hypot(x - 1.1, z + 4) > 1;
  const follower = trail({ clear });
  follower.update(0, 0, 0, 0, 1 / 60);
  for (let i = 1; i < 300; i++) {
    const x = Math.max(i - 150, 0) * 0.05,
      z = -Math.min(i, 150) * 0.05;
    follower.update(x, z, x ? Math.PI / 2 : 0, 0.05, 1 / 60);
    assert.ok(clear(follower.point.x, follower.point.y));
    assert.ok(Math.hypot(follower.point.x - x, follower.point.y - z) < 3.5);
  }
  const resting = follower.point.clone();
  follower.update(7.45, -7.5, Math.PI / 2, 0, 1 / 60);
  assert.equal(follower.travel, 0);
  assert.deepEqual(follower.point, resting);
});
