import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export function avatar(maya: boolean, outfit = "campus") {
  const root = new T.Group(),
    body = new T.Group();
  root.add(body);
  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  const skin = maya ? "#bb7047" : "#bd754b",
    hair = "#251c22",
    jacket =
      outfit === "trail"
        ? "#566947"
        : outfit === "denim"
          ? "#345573"
          : maya
            ? "#27a99b"
            : "#ed6329",
    trim =
      outfit === "trail"
        ? "#ab9b5b"
        : outfit === "denim"
          ? "#7895a7"
          : maya
            ? "#66dac1"
            : "#ff923c",
    denim = maya ? "#322f4c" : "#243046",
    shoe = "#fdf6df",
    bag =
      outfit === "trail"
        ? "#814934"
        : outfit === "denim"
          ? "#342d33"
          : maya
            ? "#923e33"
            : "#213853",
    pocket = maya ? "#c35a3c" : "#345479";
  let parts: T.BufferGeometry[] = [];
  function shape(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: string,
    r = 0.02,
    a = 0,
    b = 0,
  ) {
    const g = new RoundedBoxGeometry(w, h, d, 1, r);
    g.rotateX(a);
    g.rotateZ(b);
    g.translate(x, y, z);
    const c = new T.Color(col),
      arr = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < arr.length; i += 3) c.toArray(arr, i);
    g.setAttribute("color", new T.BufferAttribute(arr, 3));
    parts.push(g);
  }
  function join(parent: T.Object3D, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(mergeGeometries(parts), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    parts.forEach((g) => g.dispose());
    parts = [];
    return m;
  }
  shape(0, 1.036, 0, 0.499, 0.605, 0.332, jacket, 0.105);
  shape(0, 0.794, 0, 0.484, 0.09, 0.329, jacket, 0.04);
  shape(0, 1.322, 0, 0.22, 0.17, 0.217, skin, 0.04);
  shape(0, 1.329, 0.062, 0.54, 0.178, 0.417, trim, 0.084);
  shape(0, 1.296, 0.17, 0.432, 0.19, 0.249, jacket, 0.076);
  shape(0, 1.59, -0.024, 0.434, 0.433, 0.415, skin, 0.137);
  shape(0, 1.683, 0.038, 0.478, 0.327, 0.425, hair, 0.115);
  shape(0, 1.591, 0.148, 0.395, 0.208, 0.191, hair, 0.05);
  shape(0, 1.773, -0.065, 0.508, 0.191, 0.383, hair, 0.09, 0, 0.085);
  for (let i = -2; i <= 2; i++)
    shape(
      i * 0.084,
      1.824 - 0.018 * Math.abs(i),
      -0.14,
      0.124,
      0.118,
      0.187,
      i % 2 ? "#302327" : hair,
      0.049,
      0.21,
      -0.22,
    );
  for (const i of [-1, 1]) {
    shape(0.216 * i, 1.556, -0.018, 0.076, 0.112, 0.089, skin, 0.038);
    shape(0.207 * i, 1.655, -0.112, 0.062, 0.154, 0.107, hair, 0.02);
    shape(0.087 * i, 1.578, -0.232, 0.036, 0.056, 0.017, hair, 0.008);
    shape(0.092 * i, 1.639, -0.229, 0.074, 0.016, 0.02, hair, 0.005);
    shape(0.188 * i, 1.143, -0.01, 0.068, 0.414, 0.4, bag, 0.03, 0, -i * 0.035);
  }
  if (maya) {
    shape(0, 1.804, 0.233, 0.218, 0.234, 0.228, "#3b2429", 0.097);
    shape(0, 1.688, 0.256, 0.12, 0.06, 0.137, "#f7b156");
    shape(0, 1.581, 0.291, 0.162, 0.247, 0.161, hair, 0.07, -0.26);
  }
  shape(0, 1.048, 0.244, 0.424, 0.51, 0.236, bag, 0.084);
  shape(0, 1.161, 0.305, 0.368, 0.214, 0.154, pocket, 0.05);
  shape(0, 0.949, 0.359, 0.369, 0.196, 0.11, pocket, 0.045);
  shape(0, 1.016, 0.413, 0.292, 0.013, 0.008, bag);
  shape(0.108, 0.995, 0.423, 0.013, 0.043, 0.015, "#dfaa62");
  shape(0, 1.177, 0.386, 0.092, 0.076, 0.012, "#da985c", 0.01, 0, 0.785);
  for (const i of [-1, 1])
    shape(i * 0.216, 0.951, 0.265, 0.051, 0.153, 0.15, pocket, 0.024);
  if (outfit === "trail") {
    shape(0, 1.856, -0.005, 0.49, 0.164, 0.443, jacket, 0.074);
    shape(0, 1.813, -0.233, 0.425, 0.034, 0.24, trim, 0.014, 0.12);
    shape(-0.25, 0.99, 0.247, 0.096, 0.286, 0.105, "#a2afad", 0.035);
  } else if (outfit === "denim") {
    for (const sign of [-1, 1]) {
      shape(sign * 0.09, 1.58, -0.236, 0.15, 0.091, 0.02, "#25313a", 0.01);
      shape(sign * 0.09, 1.59, -0.249, 0.12, 0.05, 0.01, "#506976", 0.004);
    }
    shape(0, 1.59, -0.235, 0.06, 0.02, 0.02, hair);
  }
  join(body);
  const limbs = [-1, 1].map((i) => {
    shape(0, -0.154, 0, 0.209, 0.423, 0.237, denim, 0.066);
    const thigh = join(root, i * 0.12, 0.79);
    thigh.name = "Thigh " + i;
    shape(0, -0.133, 0, 0.192, 0.388, 0.219, denim, 0.059);
    shape(0, -0.251, 0, 0.195, 0.076, 0.219, "#34425b");
    const shin = join(thigh, 0, -0.35);
    shin.name = "Knee " + i;
    shape(0, 0.03, 0, 0.158, 0.129, 0.174, shoe);
    shape(0, -0.021, -0.04, 0.203, 0.122, 0.326, bag, 0.04);
    shape(0, -0.068, -0.04, 0.212, 0.063, 0.339, shoe, 0.024);
    shape(0, -0.017, 0.119, 0.159, 0.044, 0.019, trim);
    const foot = join(shin, 0, -0.35);
    foot.name = "Shoe " + i;
    shape(0, -0.103, 0, 0.173, 0.343, 0.216, jacket, 0.077);
    const arm = join(body, i * 0.296, 1.239, 0);
    arm.rotation.z = i * 0.095;
    shape(0, -0.09, 0, 0.156, 0.276, 0.19, jacket, 0.048);
    shape(0, -0.202, 0, 0.148, 0.075, 0.177, trim);
    shape(0, -0.292, -0.009, 0.134, 0.142, 0.145, skin, 0.049);
    const elbow = join(arm, 0, -0.225);
    elbow.name = "Elbow " + i;
    return { i, thigh, shin, foot, arm, elbow };
  });
  let cycle = 0,
    t = 0,
    motion = 0,
    run = 0,
    flight = 0,
    landing = 0,
    wasAir = false;
  return {
    root,
    move(dt: number, speed: number, air: boolean, full: boolean, vertical = 0) {
      t += dt;
      const smooth = (a: number, b: number, k = 14) =>
        T.MathUtils.damp(a, b, k, dt);
      motion = smooth(motion, Math.min(1, speed / 1.35));
      run = smooth(run, T.MathUtils.smoothstep(speed, 3, 5));
      flight = smooth(flight, air ? 1 : 0, 20);
      if (wasAir && !air) landing = 1;
      wasAir = air;
      landing = smooth(landing, 0, 10);
      const rate = 0.78 + 0.195 * Math.min(6, speed);
      cycle = (cycle + dt * rate * motion) % 1;
      const wave = cycle * Math.PI * 2,
        stride = motion * (1 - flight);
      const bob =
        -(0.025 + 0.03 * run) * (1 + Math.cos(wave * 2)) * stride -
        0.093 * landing;
      body.rotation.x =
        -0.095 * stride -
        0.112 * run +
        0.027 * flight * vertical -
        0.12 * landing;
      body.rotation.y = 0.095 * Math.cos(wave) * stride;
      body.rotation.z = 0.023 * Math.sin(wave) * stride;
      body.position.set(
        0.013 * Math.sin(wave) * stride,
        bob + (full ? 0.006 * Math.sin(3 * t) : 0),
        -0.79 * Math.sin(body.rotation.x),
      );
      for (const { i, arm, elbow, thigh, shin, foot } of limbs) {
        const phase = (cycle + (i > 0 ? 0.5 : 0)) % 1,
          stance = 0.54 - 0.19 * run;
        const u =
          phase < stance ? phase / stance : (phase - stance) / (1 - stance);
        const lift = (phase < stance ? 0 : Math.sin(Math.PI * u)) * stride;
        const stroke = Math.min(0.78, (stance * speed) / rate);
        const z =
          stroke *
            (phase < stance ? u - 0.5 : 0.5 - u * u * (3 - 2 * u)) *
            (1 - flight) +
          i * 0.285 * flight;
        const y =
          0.1 + lift * (0.138 + 0.184 * run) + flight * (i < 0 ? 0.31 : 0.19);
        const down = Math.min(0.79 + bob - y, Math.sqrt(0.699 ** 2 - z * z));
        const knee = -2 * Math.acos(Math.min(1, Math.hypot(down, z) / 0.7));
        thigh.position.y = down + y;
        thigh.rotation.x = Math.atan2(-z, down) - knee * 0.5;
        shin.rotation.x = knee;
        foot.rotation.x =
          -thigh.rotation.x - knee - lift * (0.29 + 0.42 * run) - flight * 0.39;
        arm.rotation.x = -0.12 - 0.4 * run + z * 1.95;
        arm.rotation.z = i * (0.095 + flight * 0.71 + run * 0.074);
        elbow.rotation.x =
          0.205 +
          0.8 * run +
          0.29 * flight +
          0.083 * stride * Math.sin(wave) * i;
      }
    },
    dispose() {
      root.traverse((o) => {
        if (o instanceof T.Mesh) o.geometry.dispose();
      });
      mat.dispose();
    },
  };
}
