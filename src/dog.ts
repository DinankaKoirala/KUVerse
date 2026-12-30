import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
type V = [number, number, number];
const tau = Math.PI * 2;
export function dog(coat = "honey") {
  const sable = coat === "sable",
    snow = coat === "snow";
  const tan = sable ? "#403838" : snow ? "#dfd5c7" : "#b77b4f",
    honey = sable ? "#71523d" : snow ? "#eddfce" : "#c58c5b",
    shade = sable ? "#262329" : snow ? "#bea791" : "#855130",
    cream = "#eae0cc",
    dark = "#2a2121",
    red = snow ? "#265577" : sable ? "#17817a" : "#a42d22";

  const root = new T.Group();
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  function group(parent: T.Object3D, name: string, x = 0, y = 0, z = 0) {
    const item = new T.Group();
    item.name = name;
    item.position.set(x, y, z);
    parent.add(item);
    return item;
  }
  let parts: T.BufferGeometry[] = [];
  function paint(geometry: T.BufferGeometry, color: string) {
    let g = geometry;
    if (g.index) {
      g = g.toNonIndexed();
      geometry.dispose();
    }
    g.deleteAttribute("uv");
    const c = new T.Color(color),
      arr = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < arr.length; i += 3) c.toArray(arr, i);
    g.setAttribute("color", new T.BufferAttribute(arr, 3));
    parts.push(g);
  }
  function oval(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    rx = 0,
    rz = 0,
    detail = 2,
  ) {
    const g = new T.IcosahedronGeometry(1, detail);
    g.scale(w, h, d);
    g.rotateX(rx);
    g.rotateZ(rz);
    g.translate(x, y, z);
    paint(g, color);
  }
  function bone(a: V, b: V, r1: number, r2: number, c: string, sides = 9) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b),
      axis = end.clone().sub(start);
    const g = new T.CylinderGeometry(r2, r1, axis.length(), sides);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        axis.normalize(),
      ),
    );
    const centre = start.lerp(end, 0.5);
    g.translate(centre.x, centre.y, centre.z);
    paint(g, c);
  }
  function tri(a: V, b: V, c: V, col: string) {
    const g = new T.BufferGeometry();
    g.setAttribute(
      "position",
      new T.Float32BufferAttribute([...a, ...b, ...c], 3),
    );
    g.computeVertexNormals();
    paint(g, col);
  }
  function finish(parent: T.Group) {
    const mesh = new T.Mesh(mergeGeometries(parts), material);
    mesh.castShadow = true;
    parent.add(mesh);
    parts.forEach((g) => g.dispose());
    parts = [];
    return mesh;
  }
  const frame = group(root, "Slope"),
    body = group(frame, "Spine", 0, 0.5);
  oval(0, 0, 0.005, 0.183, 0.198, 0.421, tan, 0.025, 0, 2);
  oval(0, 0.015, 0.248, 0.19, 0.212, 0.214, honey);
  oval(0, 0.026, -0.228, 0.193, 0.232, 0.237, tan);
  oval(0, -0.042, -0.301, 0.173, 0.203, 0.194, cream, 0.31);
  oval(0, -0.077, 0.309, 0.163, 0.143, 0.154, cream);
  oval(
    0,
    0.048,
    0.015,
    0.155,
    0.166,
    0.352,
    sable ? "#28262a" : snow ? "#d2c6b8" : "#a16b41",
  );
  for (const s of [-1, 1]) {
    oval(s * 0.138, 0.005, 0.255, 0.07, 0.145, 0.141, honey);
    oval(s * 0.143, 0.01, -0.225, 0.068, 0.139, 0.141, tan);
  }
  finish(body);
  const neck = group(body, "Neck", 0, 0.132, -0.255);
  oval(0, 0.057, -0.037, 0.181, 0.18, 0.18, cream);
  bone([0, 0.04, -0.02], [0, 0.15, -0.082], 0.174, 0.161, tan);
  // Folded red neckerchief with a cream piped hem and brass tag.
  oval(0, 0.074, -0.033, 0.208, 0.073, 0.203, red, -0.18);
  oval(
    0,
    0.05,
    -0.031,
    0.203,
    0.055,
    0.199,
    sable || snow ? red : "#b32f27",
    -0.18,
  );
  tri([-0.169, 0.069, 0.081], [0.169, 0.069, 0.081], [0, 0.056, 0.367], red);
  tri(
    [-0.131, 0.063, 0.154],
    [0.131, 0.063, 0.154],
    [0, 0.06, 0.35],
    "#ffca6b",
  );
  tri([-0.127, 0.066, 0.15], [0.127, 0.066, 0.15], [0, 0.065, 0.316], red);
  oval(0, -0.003, -0.23, 0.042, 0.049, 0.013, "#ffc54c");
  finish(neck);
  const head = group(neck, "Head", 0, 0.178, -0.129);
  head.scale.set(0.85, 0.86, 0.95);
  oval(0, 0.022, -0.003, 0.229, 0.203, 0.214, honey, -0.07, 0, 2);
  oval(0, 0.04, 0.029, 0.222, 0.183, 0.195, tan);
  for (const s of [-1, 1]) {
    oval(0.104 * s, -0.047, -0.091, 0.126, 0.108, 0.127, cream);
    oval(0.147 * s, 0.015, 0.012, 0.085, 0.12, 0.11, honey);
    oval(0.084 * s, 0.105, -0.164, 0.043, 0.02, 0.019, cream, 0, s * 0.18);
  }
  oval(0, -0.009, -0.202, 0.118, 0.075, 0.133, cream, -0.06);
  oval(0, 0.063, -0.186, 0.044, 0.109, 0.038, cream, 0.2);
  oval(0, 0.019, -0.315, 0.062, 0.044, 0.039, dark);
  oval(-0.015, 0.036, -0.349, 0.021, 0.009, 0.004, "#735852");
  oval(0, -0.072, -0.218, 0.095, 0.045, 0.091, "#542c23");
  finish(head);
  const tongue = group(head, "Tongue", 0, -0.078, -0.273);
  oval(0, -0.031, -0.019, 0.047, 0.063, 0.023, "#f37b82", 0.39);
  finish(tongue);
  const eyes = group(head, "Blink", 0, 0.038, -0.181);
  const ears: T.Group[] = [];
  for (const s of [-1, 1]) {
    oval(0.106 * s, 0, 0, 0.034, 0.044, 0.023, dark);
    oval(0.102 * s, 0.014, -0.021, 0.011, 0.013, 0.007, "#fff9df");
  }
  finish(eyes);
  for (const s of [-1, 1]) {
    const ear = group(head, "Ear " + s, 0.128 * s, 0.15, 0);
    const top: V = [s * 0.067, 0.167, 0.021],
      l: V = [-0.096, 0, -0.092],
      r: V = [0.096, 0, -0.092],
      back: V = [0, -0.035, 0.115];
    tri(l, r, top, shade);
    tri(l, top, back, tan);
    tri(back, top, r, honey);
    tri(l, back, r, tan);
    tri(
      [-0.067, 0.01, -0.094],
      [0.067, 0.01, -0.094],
      [s * 0.051, 0.159, -0.009],
      "#9f5143",
    );
    oval(s * 0.061, 0.155, 0.014, 0.019, 0.032, 0.021, shade, 0, -s * 0.26, 0);
    finish(ear);
    ears.push(ear);
  }
  const tail = group(body, "Tail", 0, 0.074, 0.356);
  bone([0, 0, 0], [0, 0.15, 0.16], 0.057, 0.079, tan);
  oval(0, 0.15, 0.16, 0.083, 0.099, 0.091, honey, -0.25);
  finish(tail);
  const tip = group(tail, "Tail curl", 0, 0.15, 0.16);
  bone([0, 0, 0], [0.044, 0.165, 0.003], 0.081, 0.089, honey);
  oval(0.043, 0.156, 0.004, 0.091, 0.105, 0.094, cream);
  bone([0.041, 0.156, 0.005], [0.12, 0.243, -0.13], 0.091, 0.035, cream);
  oval(0.117, 0.242, -0.123, 0.039, 0.046, 0.057, cream, -0.54);
  finish(tip);
  const legs: {
    side: number;
    front: boolean;
    upper: T.Group;
    lower: T.Group;
    paw: T.Group;
    length: number;
    lowerLength: number;
  }[] = [];
  for (const side of [-1, 1])
    for (const front of [true, false]) {
      const x = side * 0.116,
        z = front ? -0.235 : 0.248;
      const upper = group(
        frame,
        (front ? "Shoulder " : "Hip ") + side,
        x,
        0.49,
        z,
      );
      const length = front ? 0.221 : 0.229,
        lowerLength = front ? 0.227 : 0.226;
      bone(
        [0, 0.016, 0],
        [0, -length, 0],
        front ? 0.078 : 0.095,
        0.053,
        front ? tan : honey,
      );
      oval(
        0,
        -0.052,
        0,
        front ? 0.079 : 0.097,
        0.126,
        front ? 0.085 : 0.11,
        front ? tan : honey,
      );
      finish(upper);
      const lower = group(
        upper,
        (front ? "Elbow " : "Hock ") + side,
        0,
        -length,
        0,
      );
      oval(0, 0, 0, 0.057, 0.065, 0.058, front ? tan : honey);
      bone(
        [0, 0, 0],
        [0, -lowerLength * 0.61, 0],
        0.052,
        0.041,
        front ? honey : shade,
      );
      bone(
        [0, -lowerLength * 0.55, 0],
        [0, -lowerLength, 0],
        0.044,
        0.042,
        cream,
      );
      finish(lower);
      const paw = group(lower, "Paw", 0, -lowerLength, 0);
      oval(0, -0.006, -0.022, 0.061, 0.052, 0.083, cream);
      oval(0, -0.036, -0.036, 0.056, 0.021, 0.069, "#d6ab80");
      finish(paw);
      legs.push({ front, side, upper, lower, paw, length, lowerLength });
    }
  const sample = new T.Vector3();
  let lean = 0,
    previousSpeed = 0,
    push = 0;
  let cycle = 0,
    time = 0,
    blend = 0,
    run = 0,
    flight = 0,
    land = 0,
    lastAir = false;
  function move(
    dt: number,
    speed: number,
    air: boolean,
    full: boolean,
    vertical = 0,
    grade = 0,
    bank = 0,
    turn = 0,
    groundOffset?: (side: number, forward: number) => number,
  ) {
    time += dt;
    const lerp = (a: number, b: number, k: number) =>
      T.MathUtils.damp(a, b, k, dt);
    lean = lerp(
      lean,
      T.MathUtils.clamp(turn * 0.23, -1, 1) * Math.min(1, speed * 0.7),
      9,
    );
    push = lerp(
      push,
      T.MathUtils.clamp(
        (speed - previousSpeed) / Math.max(0.015, dt) / 18,
        -1,
        1,
      ),
      13,
    );
    previousSpeed = speed;
    blend = lerp(blend, Math.min(1, speed / 1.45), 14);
    run = lerp(run, T.MathUtils.smoothstep(speed, 3, 5.25), 11);
    if (lastAir && !air) land = 1;
    lastAir = air;
    land = lerp(land, 0, 10);
    flight = lerp(flight, air ? 1 : 0, 20);
    const rate = 1.08 + Math.min(speed, 6) * 0.35;
    cycle = (cycle + dt * rate * blend) % 1;
    const angle = cycle * tau,
      grounded = 1 - flight;
    const breath = Math.sin(3.25 * time),
      sniff =
        Math.pow(Math.max(0, Math.sin(1.11 * time - 0.98)), 7) * (1 - blend);
    const bounce =
      (0.017 * Math.cos(2 * angle) + run * 0.036 * Math.cos(angle - 0.48)) *
      blend *
      grounded;
    const hip = 0.49 + bounce - 0.052 * land;
    frame.rotation.x = lerp(frame.rotation.x, Math.atan(grade) * grounded, 13);
    frame.rotation.z = lerp(frame.rotation.z, Math.atan(bank) * grounded, 12);
    body.position.y = hip + 0.01 + 0.006 * breath;
    body.rotation.x =
      0.115 * run * Math.sin(angle) +
      0.077 * push +
      0.065 * vertical * flight -
      0.055 * land;
    body.rotation.z = 0.044 * blend * Math.sin(angle) - 0.17 * lean;
    body.rotation.y = -0.14 * lean + 0.036 * blend * Math.sin(angle + 0.5);
    body.position.x = 0.026 * blend * Math.sin(angle) + 0.04 * lean;
    neck.rotation.x =
      -0.13 * blend -
      0.44 * sniff +
      0.034 * breath +
      0.063 * blend * Math.sin(angle);
    head.rotation.y =
      -0.28 * lean +
      (1 - blend) *
        (0.49 * Math.sin(time * 1.14) + 0.23 * Math.sin(2.47 * time));
    head.rotation.z = (1 - blend) * 0.129 * Math.sin(time * 1.77);
    head.rotation.x = 0.035 * Math.sin(time * 3.8) - 0.105 * sniff;
    eyes.scale.y = 1 - 0.97 * Math.pow(Math.max(0, Math.cos(time * 1.98)), 190);
    tongue.rotation.x = 0.33 + 0.31 * blend * Math.sin(2 * angle);
    tongue.scale.y = 0.6 + 0.5 * blend + 0.16 * Math.sin(time * 7);
    for (let i = 0; i < 2; i++) {
      ears[i].rotation.x =
        -0.07 -
        0.38 * run +
        0.145 * blend * Math.sin(angle + i * 0.66) +
        0.175 * Math.pow(Math.max(0, Math.sin(time * 4 + i)), 14);
      ears[i].rotation.z =
        (i ? 1 : -1) * (0.086 * Math.sin(time * 2 + i) - 0.03);
    }
    tail.rotation.y =
      0.36 +
      0.23 * lean +
      0.62 * Math.sin(time * 5.5 + Math.sin(time * 2)) * (1 - 0.53 * run);
    tail.rotation.x =
      0.035 + 0.6 * run + 0.116 * Math.sin(time * 6.3) + 0.37 * flight;
    tail.rotation.z =
      -0.25 - 0.42 * Math.sin(time * 5.5) + 0.075 * Math.cos(angle);
    tip.rotation.x =
      0.39 * run + 0.16 * Math.cos(time * 5.5 - 1.1) + 0.32 * flight;
    tip.rotation.z = 0.4 * Math.sin(time * 5.5 - 0.96) + 0.21 * lean;
    tip.rotation.y = -0.23 * Math.cos(time * 5.5 - 0.64);
    for (const {
      front,
      side,
      upper,
      lower,
      paw,
      length: a,
      lowerLength: b,
    } of legs) {
      // Diagonal pairs trot together. The hind pair leads the fore in a gallop.
      const diagonal = side > 0 === front ? 0 : 0.5;
      const gallop = (front ? 0.53 : 0) + (side > 0 ? 0.135 : 0);
      const shift =
        diagonal +
        run * (gallop - diagonal) +
        (front ? 0 : 0.19) * (1 - Math.min(1, speed / 2.3));
      const phase = (cycle + shift + 1) % 1,
        stance = 0.51 - 0.2 * run;
      const u =
        phase < stance ? phase / stance : (phase - stance) / (1 - stance);
      const stroke =
        Math.min(
          0.63,
          (speed * stance) / (rate * Math.max(0.25, blend) * 1.05),
        ) *
        (1 - 0.12 * lean * side);
      const travel = phase < stance ? u - 0.5 : 0.5 - u * u * (3 - 2 * u);
      const lift =
        phase < stance
          ? 0
          : Math.sin(u * Math.PI) ** 1.55 * (0.123 + 0.089 * run);
      // Let the shoulder blade slide with the stride to keep planted paws on the plane.
      const reach =
        travel * stroke * grounded +
        (front
          ? -0.16 + 0.13 * Math.tanh(vertical * 0.46)
          : 0.12 + 0.105 * Math.tanh(vertical * 0.5)) *
          flight;
      upper.position.z = (front ? -0.235 : 0.248) + reach * 0.32;
      const dz = reach * 0.68;
      // Project each paw independently onto the terrain after body pitch and roll.
      let rise = 0;
      if (groundOffset && flight < 0.95) {
        sample
          .set(upper.position.x, 0.057, upper.position.z + dz)
          .applyQuaternion(frame.quaternion);
        rise =
          T.MathUtils.clamp(
            groundOffset(sample.x * 0.9, -sample.z * 1.05) - sample.y + 0.057,
            -0.11,
            0.145,
          ) * grounded;
      }
      const liftY =
        rise +
        lift * blend * grounded +
        flight * (0.164 + (front ? 1 : -1) * 0.026 * Math.tanh(vertical));
      const dy = Math.min(
        hip - 0.057 - liftY,
        Math.sqrt((a + b - 0.002) ** 2 - dz * dz),
      );
      const d = Math.min(a + b - 0.001, Math.max(0.072, Math.hypot(dy, dz)));
      const knee =
        (front ? 1 : -1) *
        Math.acos(
          T.MathUtils.clamp((d * d - a * a - b * b) / (2 * a * b), -1, 1),
        );
      const pivot =
        Math.atan2(-dz, dy) -
        Math.atan2(b * Math.sin(knee), a + b * Math.cos(knee));
      upper.position.y = dy + 0.057 + liftY;
      upper.rotation.x = pivot;
      lower.rotation.x = knee;
      paw.rotation.x =
        -pivot - knee + (full ? 0.22 : 0.12) * lift * 4 + 0.3 * flight;
    }
  }
  root.scale.set(0.9, 1, 1.05);
  move(0.016, 0, false, true);
  return {
    root,
    move,
    dispose() {
      root.traverse((m) => {
        if (m instanceof T.Mesh) m.geometry.dispose();
      });
      material.dispose();
    },
  };
}
