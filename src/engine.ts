import { companions } from "./companions";
import * as T from "three";

import { controls } from "./input";
import { campus } from "./world";
import { createPhysics } from "./physics";
import { pedestrians } from "./pedestrians";
import { useSettings, population } from "./settings";
import type { Stats, World, Player, Place } from "./types";
export async function start(
  canvas: HTMLCanvasElement,
  w: World,
  report: (p: Player, stats: Stats) => void,
  stage: (value: number, label: string) => Promise<void>,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: !matchMedia("(pointer:coarse)").matches,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(51, 1, 0.065, 560);
  const sun = new T.DirectionalLight("#fff1da", 1.57),
    hemi = new T.HemisphereLight("#f3f7ff", "#baad9e", 1.72);
  scene.add(hemi, sun, sun.target);
  const fog = (scene.fog = new T.Fog("#e2e9ed", 40, 95));
  camera.far = 860;
  Object.assign(sun.shadow.camera, {
    left: -37,
    right: 37,
    top: 37,
    bottom: -37,
    near: 0.3,
    far: 170,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.normalBias = 0.037;
  sun.shadow.bias = -0.00031;
  renderer.shadowMap.type = T.PCFShadowMap;
  const campusView = await campus(scene, w.id, renderer, stage);
  const spawn = w.route[0],
    yaw = Math.atan2(w.route[1][0] - spawn[0], spawn[1] - w.route[1][1]);
  const physics = createPhysics(campusView.surface, spawn);
  const terrain = { height: physics.nearby };
  const bestKey = "kuverse.v5.time." + w.id;
  let best = 0;
  try {
    best = Number(localStorage.getItem(bestKey)) || 0;
  } catch {
    /* Storage can be disabled on local files. */
  }
  const p: Player = {
    checkpoint: 1,
    time: 0,
    best,
    x: spawn[0],
    z: spawn[1],
    y: terrain.height(...spawn),
    yaw,
    pitch: 0.21,
    speed: 0,
  };
  await stage(81, "Preparing characters");
  const get = (s: string) => document.getElementById(s)!;
  const input = controls(canvas, get("stick"), get("run"), get("jump"));
  const crowd = pedestrians(scene, campusView.surface);
  let current = useSettings.getState();
  let anime = true,
    model = -1;
  const pair = await companions(scene, campusView.surface);
  let last = 0,
    frame = 0,
    acc = 0,
    raf = 0,
    nextRender = 0,
    lastReport = 0,
    lastMeasure = 0,
    scale = 0,
    aw = 0,
    ah = 0,
    penalty = 0,
    slow = 0,
    fast = 0;
  let effective = { ...current },
    heading = yaw + (current.character === "dog" ? 2.92 : 0);
  let prev = { x: p.x, y: p.y, z: p.z },
    now = { ...prev };
  const aim = new T.Vector3(),
    cam = new T.Vector3(),
    point = new T.Vector3(),
    pin = get("aerial-player"),
    marker = get("waypoint");
  const samples: number[] = [];
  let renders = 0,
    peakCalls = 0,
    peakTriangles = 0;
  const stats: Stats = {
    fps: 0,
    p50: 0,
    p95: 0,
    calls: 0,
    triangles: 0,
    chunks: 0,
    npcs: 0,
    heap: null,
    scale: 0,
  };
  function configure() {
    anime = current.palette !== "Classic";
    const id = anime ? (current.student === "Shino" ? 1 : 2) : 0;
    if (id !== model) {
      pair.select(id);
      model = id;
    }
    effective = { ...current };
    crowd.setCount(population(current));
    stats.npcs = 0;
    effective.resolution = Math.max(
      0.4,
      current.resolution - Math.min(penalty, 2) * 0.1,
    );
    if (penalty > 2) effective.shadows = "off";
    if (penalty > 4)
      effective.distance = Math.max(30, effective.distance * 0.7);
    renderer.shadowMap.enabled = sun.castShadow = effective.shadows !== "off";
    const light = effective.atmosphere && effective.preset !== "potato";
    campusView.passes(
      light,
      effective.pbr && effective.preset !== "potato",
      anime,
    );
    hemi.intensity = light ? 0 : 1.72;
    sun.intensity = light
      ? effective.lighting === "dynamic"
        ? 2.56
        : 2.27
      : effective.lighting === "dynamic"
        ? 2.16
        : 1.89;
    sun.color.set(light ? "#ffebcd" : "#fff1da");
    sun.shadow.radius = light ? 2.35 : 1;
    const size = effective.shadows === "high" ? 2048 : 1536;
    if (sun.shadow.mapSize.x !== size) {
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      sun.shadow.mapSize.setScalar(size);
    }
    fog.color.set(light ? "#d2e1eb" : "#e2e9ed");
    hemi.color.set(anime ? "#bedaff" : "#f3f7ff");
    hemi.groundColor.set(anime ? "#ffd0b8" : "#baad9e");
    if (anime) {
      hemi.intensity = light ? 0.56 : 1.95;
      sun.color.set("#ffdc99");
      sun.intensity = 3.32;
      fog.color.set("#ffdfcd");
    }
    if (current.palette === "Sunset") {
      sun.color.set("#ffa66b");
      sun.intensity = 2.94;
      hemi.color.set("#c2b9ff");
      fog.color.set("#ffb997");
      hemi.groundColor.set("#ffa99b");
    } else if (current.palette === "Mist") {
      sun.color.set("#e2f3ff");
      sun.intensity = 2.45;
      hemi.color.set("#c2eaff");
      hemi.groundColor.set("#bfd6dc");
      fog.color.set("#c3dce6");
    }
    fog.far = effective.distance;
    fog.near = effective.distance * (current.palette === "Mist" ? 0.32 : 0.65);
    stats.scale = effective.resolution;
  }
  configure();
  const unsub = useSettings.subscribe((s) => {
    current = s;
    penalty = slow = fast = 0;
    configure();
    nextRender = 0;
  });
  await stage(93, "Rendering the first frame");
  let recordable = true,
    paused = false,
    started = false,
    preview = true,
    launch = 0,
    zoom = 1,
    requested = 1;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scroll = (e: WheelEvent) => {
    if (preview || paused) return;
    e.preventDefault();
    requested = T.MathUtils.clamp(
      requested * Math.exp(e.deltaY * 0.0018),
      0.7,
      w.id === "library" ? 19 : 72,
    );
  };
  canvas.addEventListener("wheel", scroll, { passive: false });
  let tilt = 0,
    gaitSpeed = 0;
  let oldX = p.x,
    oldZ = p.z;

  const clear = () => {
    last = frame = lastMeasure = nextRender = acc = 0;
    samples.length = 0;
    input.stop();
  };
  document.addEventListener("visibilitychange", clear);
  function render(t: number) {
    raf = requestAnimationFrame(render);
    if (document.hidden || paused) return;
    if (
      preview &&
      aw === canvas.clientWidth &&
      ah === canvas.clientHeight &&
      renders
    )
      return;
    if (preview) input.stop();
    const dt = last ? Math.min(0.12, (t - last) / 1000) : 0;
    last = t;
    const control = input.read(),
      state = input.state;
    p.yaw += state.dx * 0.0046 + control.pan * dt * 1.85;
    p.pitch = T.MathUtils.clamp(p.pitch + state.dy * 0.003, -0.115, 1.14);
    state.dx = state.dy = 0;
    const flying = current.character === "jetpack";
    const sn = Math.sin(p.yaw),
      cs = Math.cos(p.yaw),
      mag = Math.hypot(control.x, control.y),
      v =
        (current.speed *
          (flying ? (control.run ? 18 : 9) : control.run ? 5.7 : 2.8)) /
        Math.max(1, mag);
    const vx = (cs * control.x + sn * control.y) * v,
      vz = (sn * control.x - cs * control.y) * v;
    p.speed = Math.hypot(vx, vz);
    if (p.speed > 0.01) {
      const delta = Math.atan2(vx, -vz) - heading;
      heading +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(dt * 17, 1);
    }
    acc += dt;
    while (acc >= 1 / 60) {
      state.pending = false;
      prev = now;
      now = physics.step(
        vx,
        vz,
        control.jump,
        current.jumpHeight,
        flying ? Number(control.jump) - Number(control.descend) : undefined,
      );
      if (flying) recordable = false;
      if (control.jump && current.jumpHeight !== 1) recordable = false;
      if (!started && p.speed > 0.1) started = true;
      if (started && p.checkpoint > 0 && p.checkpoint < w.route.length) {
        if (current.speed !== 1 || current.jumpHeight !== 1) recordable = false;
        p.time += 1 / 60;
        const [x, z] = w.route[p.checkpoint];
        if (Math.hypot(now.x - x, now.z - z) < w.radius) {
          p.checkpoint++;
          if (p.checkpoint === w.route.length && recordable) {
            p.best = p.best ? Math.min(p.time, p.best) : p.time;
            try {
              localStorage.setItem(bestKey, String(p.best));
            } catch {
              /* Storage can be disabled on local files. */
            }
          }
        }
      }
      acc -= 1 / 60;
    }
    if (t + 0.7 < nextRender) return;
    const period = 1000 / (current.fpsLimit || 1000);
    nextRender = t - nextRender > period ? t + period : nextRender + period;
    const elapsed = frame ? t - frame : 0;
    frame = t;
    if (elapsed > 0) samples.push(elapsed);
    const mix = acc * 60;
    p.x = prev.x + (now.x - prev.x) * mix;
    p.z = prev.z + (now.z - prev.z) * mix;
    p.y = prev.y + (now.y - prev.y) * mix;
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (width !== aw || height !== ah || scale !== effective.resolution) {
      aw = width;
      ah = height;
      scale = effective.resolution;
      renderer.setPixelRatio(Math.min(1.65, devicePixelRatio) * scale);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.fov = width < height ? 65 : 55;
      camera.updateProjectionMatrix();
    }
    const canine = current.character === "dog",
      first = current.camera === "first",
      over = current.camera === "overhead";
    const ground = physics.floor();
    const grade =
      (terrain.height(p.x + sn * 3, p.z - cs * 3) -
        terrain.height(p.x - sn * 3, p.z + cs * 3)) /
      6;
    tilt += (Math.atan(grade) * 0.48 - tilt) * Math.min(0.44, elapsed * 0.006);
    zoom = T.MathUtils.damp(
      zoom,
      requested,
      12,
      Math.max(0.001, elapsed * 0.001),
    );
    const heightFactor = T.MathUtils.smoothstep(zoom, 1, 7);
    const pitch = over
      ? 1.16
      : first
        ? p.pitch - 0.15 - tilt
        : T.MathUtils.clamp(
            p.pitch -
              tilt +
              (flying ? 0.48 * T.MathUtils.smoothstep(p.y - ground, 0, 7) : 0) +
              0.54 * heightFactor,
            -0.14,
            1.5,
          );
    const dist = over
      ? w.id === "grounds"
        ? 76
        : 32
      : first
        ? 0
        : (canine ? 2.85 : flying ? 5.3 : 3.65) * zoom;
    const stairsY = campusView.surface.stairs.sample(p.x, p.z, true);
    const eyeY = stairsY !== undefined && p.y - ground < 0.18 ? stairsY : p.y;
    aim.set(
      p.x,
      eyeY +
        (first ? (canine ? 0.865 : 1.59) : over ? 1 : canine ? 0.78 : 1.04),
      p.z,
    );
    cam
      .set(-sn * Math.cos(pitch), Math.sin(pitch), cs * Math.cos(pitch))
      .multiplyScalar(dist)
      .add(aim);
    const safe = first
      ? 0
      : over || zoom > 2.3
        ? dist
        : physics.cameraDistance(aim, cam);
    camera.position.copy(aim).lerp(cam, safe / (dist || 1));
    camera.rotation.order = "YXZ";
    camera.rotation.set(-pitch, -p.yaw, 0);
    if (
      p.speed ||
      control.jump ||
      over ||
      first ||
      Math.abs(requested - 1) > 0.01
    )
      launch = 0;
    const blend = preview ? 1 : T.MathUtils.smoothstep(launch - t, 0, 1750);
    const high = over || zoom > 2.3;
    const range = high
      ? Math.max(effective.distance, dist * 3.4)
      : effective.distance;
    fog.far = T.MathUtils.lerp(range, w.id === "library" ? 240 : 480, blend);
    renderer.shadowMap.enabled = sun.castShadow =
      effective.shadows !== "off" && blend < 0.05 && !high;
    fog.near = fog.far * 0.64;
    if (blend > 0) {
      const groundView = w.id === "grounds";
      const eye = groundView
        ? new T.Vector3(-25, 132, 73)
        : new T.Vector3(60, 48, -143);
      const focus = groundView
        ? new T.Vector3(47, 11, -77)
        : new T.Vector3(82, 28, -88);
      const facing = new T.Quaternion().setFromRotationMatrix(
        new T.Matrix4().lookAt(eye, focus, camera.up),
      );
      camera.position.lerp(eye, blend);
      camera.quaternion.slerp(facing, blend);
    }
    camera.updateMatrixWorld();

    const seconds = Math.min(0.1, elapsed * 0.001);
    const moved = Math.hypot(p.x - oldX, p.z - oldZ);
    gaitSpeed = T.MathUtils.damp(
      gaitSpeed,
      Math.min(6, p.speed, (moved * 1000) / Math.max(1, elapsed)),
      23,
      seconds,
    );
    oldX = p.x;
    oldZ = p.z;
    const player = pair.animate(
      canine,
      safe > 0.72,
      p.x,
      p.y,
      p.z,
      heading,
      seconds,
      moved,
      control.run,
      p.y - ground > 0.09,
      flying,
    );
    const buddy = pair.dog.root.position;
    campusView.companion.set(buddy.x, buddy.y, buddy.z, canine ? 0 : 0.57);
    if (anime) sun.position.set(p.x - 48, ground + 42, p.z - 26);
    else sun.position.set(p.x - 38, ground + 57, p.z - 27);
    sun.target.position.set(p.x, ground, p.z);
    stats.chunks = campusView.update(
      camera,
      player.root.position,
      ground,
      heading,
      canine,
      fog.far,
      effective.lighting,
      effective.shadows,
    );
    pin.hidden = dist < 24 || blend > 0.02;
    if (!pin.hidden) {
      point.copy(player.root.position).project(camera);
      pin.style.left = (point.x + 1) * 50 + "%";
      pin.style.top = (1 - point.y) * 50 + "%";
      pin.style.transform =
        "translate(-50%,-50%) rotate(" + (heading - p.yaw) + "rad)";
    }
    const target = p.checkpoint ? w.route[p.checkpoint] : undefined;
    marker.hidden = !target || blend > 0.02;
    if (target) {
      const [x, z] = target;
      const range = Math.hypot(x - p.x, z - p.z);
      point.set(x, campusView.surface.height(x, z) + 1.35, z).project(camera);
      const bearing = Math.atan2(x - p.x, p.z - z) - p.yaw;
      const off =
        point.z > 1 || Math.abs(point.x) > 0.78 || Math.abs(point.y) > 0.82;
      const right = Math.sin(bearing) > 0;
      marker.style.left = (off ? (right ? 88 : 12) : (point.x + 1) * 50) + "%";
      marker.style.top =
        (off ? 46 : Math.max(29, Math.min(71, (1 - point.y) * 50))) + "%";
      marker.querySelector("span")!.textContent =
        w.names[p.checkpoint - 1] + " · " + Math.ceil(range) + "\u00a0m";
      marker.classList.toggle("off", off);
      marker.style.setProperty(
        "--arrow",
        off ? (right ? "-90deg" : "90deg") : "0deg",
      );
    }
    if (population(current)) stats.npcs = crowd.update(seconds, p.x, p.z);
    renderer.render(scene, camera);
    stats.calls = renderer.info.render.calls;
    stats.triangles = renderer.info.render.triangles;
    renders++;
    peakCalls = Math.max(peakCalls, stats.calls);
    peakTriangles = Math.max(peakTriangles, stats.triangles);
    if (!lastMeasure) lastMeasure = t;
    if (t - lastMeasure >= 1000 && samples.length) {
      const sorted = samples.sort((a, b) => a - b);
      stats.fps = Math.round(
        (samples.length * 1000) / samples.reduce((a, b) => a + b, 0),
      );
      stats.p50 = sorted[Math.floor(sorted.length * 0.5)];
      stats.p95 = sorted[Math.floor(sorted.length * 0.95)];
      stats.heap =
        (performance as Performance & { memory?: { usedJSHeapSize: number } })
          .memory?.usedJSHeapSize || null;
      samples.length = 0;
      lastMeasure = t;
      if (current.auto) {
        const goal = current.fpsLimit || 60;
        slow = stats.fps < goal * 0.82 ? slow + 1 : 0;
        fast =
          stats.fps >= goal * 0.96 && stats.p95 < 1250 / goal ? fast + 1 : 0;
        if (slow >= 4 || fast >= 11) {
          penalty = T.MathUtils.clamp(penalty + (slow >= 4 ? 1 : -1), 0, 5);
          slow = fast = 0;
          configure();
        }
      }
    }
    if (t - lastReport > 95 || !lastReport) {
      lastReport = t;
      canvas.dataset.frame = JSON.stringify({
        ...p,
        ...stats,
        gaitSpeed,
        studentClip: pair.human.clip,
        dogClip: pair.dog.clip,
        dogX: buddy.x,
        dogZ: buddy.z,
        heading,
        ground,
        clearance: p.y - ground,
        renders,
        peakCalls,
        peakTriangles,
        atmosphere: effective.atmosphere && effective.preset !== "potato",
        pbr: effective.pbr && effective.preset !== "potato",
        multiplier: current.speed,
        recordable,
        character: current.character,
        preset: current.preset,
        camera: current.camera,
      });
      report({ ...p }, { ...stats });
    }
  }
  render(performance.now());
  return {
    pause(on: boolean) {
      paused = on;
      clear();
      input.state.enabled = !on;
    },
    play(free: boolean) {
      if (current.character === "student") heading = yaw;
      preview = false;
      launch = reduced ? 0 : performance.now() + 1750;
      clear();
      if (free) p.checkpoint = 0;
    },
    free() {
      p.checkpoint = 0;
      marker.hidden = true;
    },
    site: campusView.surface,
    teleport(dest: Place) {
      const [x, z] = dest.pos;
      if (!physics.teleport(x, z)) return false;
      clear();
      zoom = requested = 1;
      launch = tilt = gaitSpeed = 0;
      pair.reset();
      p.time = 0;
      p.checkpoint = 0;
      started = false;
      recordable = false;
      oldX = p.x = x;
      oldZ = p.z = z;
      p.y = physics.floor();
      p.yaw = heading = Math.atan2(dest.look[0] - x, z - dest.look[1]);
      p.pitch =
        dest.name === "Field steps"
          ? -0.112
          : dest.name.startsWith("Block 8")
            ? -0.115
            : dest.name === "Administration"
              ? -0.19
              : dest.name === "Civil Block" || dest.name.includes("hostel")
                ? -0.018
                : 0.085;
      if (dest.name === "Library portrait") {
        heading += Math.PI;
        p.pitch = -0.035;
      }
      p.speed = 0;
      marker.hidden = true;
      prev = now = { x, y: p.y, z };
      lastReport = 0;
      return true;
    },
    respawn() {
      recordable = true;
      clear();
      zoom = requested = 1;
      p.time = 0;
      p.checkpoint = 1;
      started = false;
      gaitSpeed = 0;
      tilt = 0;
      p.yaw = heading = yaw;
      pair.reset();
      oldX = spawn[0];
      oldZ = spawn[1];
      p.pitch = 0.21;
      physics.teleport(...spawn);
      prev = now = { x: spawn[0], y: terrain.height(...spawn), z: spawn[1] };
    },
    dispose() {
      cancelAnimationFrame(raf);
      unsub();
      crowd.dispose();
      input.dispose();
      canvas.removeEventListener("wheel", scroll);
      document.removeEventListener("visibilitychange", clear);

      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
      });

      campusView.dispose();
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
