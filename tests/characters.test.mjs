import { test } from "node:test";
import assert from "node:assert/strict";
import { dog } from "../src/dog.ts";
import { avatar } from "../src/avatar.ts";
import { Vector3 } from "three";

test("the dog keeps stance paws on level ground and tucks them in flight", () => {
  const pup = dog(),
    paws = [];
  pup.root.traverse((o) => {
    if (o.name === "Paw") paws.push(o);
  });
  assert.equal(paws.length, 4);
  const heights = () => paws.map((o) => o.getWorldPosition(new Vector3()).y);
  const tail = pup.root.getObjectByName("Tail"),
    head = pup.root.getObjectByName("Head");
  const start = [tail.rotation.y, head.rotation.y];
  const tick = (v, air = false) => pup.move(1 / 60, v, air, true, air ? 3 : 0);
  for (let k = 0; k < 50; k++) tick(0);
  assert.notEqual(head.rotation.y, start[1]);
  assert.notEqual(tail.rotation.y, start[0]);
  assert.ok(heights().every((y) => Math.abs(y - 0.057) < 0.001));
  for (const v of [1, 2.8, 5.6]) {
    const contacts = new Set(),
      swings = new Set();
    for (let k = 0; k < 130; k++) {
      tick(v);
      heights().forEach((y, i) => {
        assert.ok(y >= 0.056 && y < 0.4);
        if (y < 0.059) contacts.add(i);
        if (y > 0.125) swings.add(i);
      });
    }
    assert.equal(contacts.size, 4);
    assert.equal(swings.size, 4);
  }
  for (let k = 0; k < 20; k++) tick(4, true);
  assert.ok(heights().every((y) => y > 0.19));
  for (let k = 0; k < 120; k++) tick(0);
  assert.ok(heights().every((y) => Math.abs(y - 0.057) < 0.001));
  pup.dispose();
});
test("both people articulate knees and elbows across the running cycle", () => {
  for (const maya of [true, false]) {
    const rig = avatar(maya);
    for (let k = 0; k < 60; k++) rig.move(1 / 60, 0, false, true);
    const joints = ["Knee 1", "Elbow -1", "Knee -1", "Elbow 1"].map((n) =>
      rig.root.getObjectByName(n),
    );
    const idle = joints.map((j) => j.rotation.x);
    const active = new Set();
    for (let k = 0; k < 70; k++) {
      rig.move(1 / 60, 5.6, false, true);
      joints.forEach((j, i) => {
        if (Math.abs(j.rotation.x - idle[i]) > 0.34) active.add(i);
      });
    }
    assert.equal(active.size, 4);
    rig.dispose();
  }
});
