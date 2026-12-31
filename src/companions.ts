import { jetpacks } from "./jetpack";
import { student, dogStyle } from "./student";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import matt from "../assets/characters/Characters_Matt_SingleWeapon.gltf?raw";
import shepherd from "../assets/characters/Characters_GermanShepherd.gltf?raw";
import { rig } from "./rig";
import type { Surface } from "./site";

import { trail } from "./trail";
export async function companions(scene: T.Scene, site: Surface) {
  const loader = new GLTFLoader();
  const [original, dog, shino, fumi] = await Promise.all([
    loader.parseAsync(matt, "").then((a) => rig(a, false)),
    loader.parseAsync(shepherd, "").then((a) => rig(a, true)),
    student(false),
    student(true),
  ]);
  const packs = jetpacks(scene);
  const students = [original, shino, fumi];
  let human: typeof original = shino;
  scene.add(...students.map((s) => s.root), dog.root);
  const shade = dogStyle(dog.root);
  function select(id: number) {
    shade(id !== 0);
    human = students[id];
    students.forEach((s) => (s.root.visible = false));
    human.reset();
  }
  select(1);
  const follow = trail(site);
  let wasDog: boolean | undefined;
  function reset() {
    follow.reset();
    human.reset();
    dog.reset();
    wasDog = undefined;
  }
  function animate(
    playingDog: boolean,
    visible: boolean,
    x: number,
    y: number,
    z: number,
    heading: number,
    dt: number,
    distance: number,
    sprint: boolean,
    air: boolean,
    jet = false,
  ) {
    if (wasDog !== playingDog) {
      reset();
      wasDog = playingDog;
      distance = 0;
    }
    human.root.visible = !playingDog && visible;
    dog.root.visible = !playingDog || visible;
    const player = playingDog ? dog : human;
    player.pose(x, y, z, heading, dt, distance, sprint, air, site.height);
    if (jet && air) {
      const u = x + Math.cos(heading) * 1.18 - Math.sin(heading) * 0.52;
      const v = z + Math.sin(heading) * 1.18 + Math.cos(heading) * 0.52;
      dog.pose(
        u,
        y + 0.28 + 0.05 * Math.sin(performance.now() * 0.003),
        v,
        heading,
        dt,
        0,
        false,
        true,
        site.height,
      );
    } else if (!playingDog) {
      follow.update(x, z, heading, distance, dt);
      const { x: u, y: v } = follow.point;
      dog.pose(
        u,
        site.height(u, v),
        v,
        follow.heading,
        dt,
        follow.travel,
        sprint,
        false,
        site.height,
      );
    }
    packs(jet, visible, air, human.root, dog.root, heading);
    return player;
  }
  return {
    animate,
    reset,
    dog,
    select,
    get human() {
      return human;
    },
  };
}
