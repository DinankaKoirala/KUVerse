import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import shino from "../assets/sendagaya-shino.gltf?raw";
import fumi from "../assets/sakurada-fumiriya.gltf?raw";

function cel(s: T.WebGLProgramParametersWithUniforms) {
  s.fragmentShader = s.fragmentShader.replace(
    "#include <opaque_fragment>",
    `
      vec3 key=mat3(viewMatrix)*normalize(vec3(-.8,.72,-.43));
      float band=smoothstep(-.16,-.05,dot(normal,key));
      float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      outgoingLight=diffuseColor.rgb*mix(vec3(.70,.68,.83),vec3(1.16,1.05,.95),band)
       +vec3(.32,.21,.13)*edge*band;
      #include <opaque_fragment>`,
  );
}

// Share the student light bands with the shepherd, retaining its painted atlas.
export function dogStyle(root: T.Object3D) {
  const mesh = root.getObjectByProperty("isSkinnedMesh", true) as T.SkinnedMesh;
  const original = mesh.material as T.MeshStandardMaterial;
  const toon = new T.MeshLambertMaterial({
    map: original.map,
    color: new T.Color(1.2, 1.13, 1.08),
  });
  toon.onBeforeCompile = cel;
  return (anime: boolean) => {
    mesh.material = anime ? toon : original;
  };
}

export async function student(male: boolean) {
  const { scene: model } = await new GLTFLoader().parseAsync(
    male ? fumi : shino,
    "",
  );
  const root = new T.Group(),
    eyes: T.Mesh[] = [];
  const strideLimit = { value: new T.Vector2() };
  root.add(model);
  model.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const old = o.material;
    const mat = new T.MeshLambertMaterial({
      map: old.map,
      color: old.color,
      side: T.DoubleSide,
      alphaTest: old.transparent ? 0.18 : old.alphaTest,
    });
    const cloth = !male && old.name.includes("Bottoms");
    mat.customProgramCacheKey = () => (cloth ? "pleats" : "cel");
    mat.onBeforeCompile = (s) => {
      if (cloth) {
        // Shino's hem spans both thighs. Move each panel with the leading
        // leg on that side of the fabric, keeping the waistband skinned.
        s.uniforms.strideLimit = strideLimit;
        s.vertexShader =
          "uniform vec2 strideLimit;\n" +
          s.vertexShader.replace(
            "#include <skinning_vertex>",
            `
          #include <skinning_vertex>
          float hem=1.-smoothstep(.90,.98,position.y);
          vec3 panel=position;
          float side=smoothstep(-.095,.095,position.z);
          panel.z+=max(.926-position.y,0.)*mix(-strideLimit.x,strideLimit.y,side);
          panel.z*=1.09;
          panel.x*=1.04;
          transformed=mix(transformed,panel,hem);
        `,
          );
      }
      cel(s);
    };
    o.material = mat;
    old.dispose();
    o.castShadow = true;
    o.frustumCulled = false;
    if (o.morphTargetInfluences?.length) eyes.push(o);
  });
  const bounds = new T.Box3().setFromObject(model, true);
  const scale = (male ? 1.79 : 1.65) / (bounds.max.y - bounds.min.y);
  model.scale.setScalar(scale);
  model.position.y = -bounds.min.y * scale;
  const bone = (name: string) => model.getObjectByName("J_Bip_" + name)!;
  const legs = ["L_", "R_"].map((side, i) => ({
    sign: i ? -1 : 1,
    arm: bone(side + "UpperArm"),
    elbow: bone(side + "LowerArm"),
    thigh: bone(side + "UpperLeg"),
    knee: bone(side + "LowerLeg"),
    foot: bone(side + "Foot"),
  }));
  const head = bone("C_Head"),
    spine = bone("C_Spine");
  let time = 0,
    phase = 0,
    weight = 0,
    clip = "Idle";
  function reset() {
    phase = weight = 0;
  }
  function pose(
    x: number,
    y: number,
    z: number,
    heading: number,
    dt: number,
    distance: number,
    sprint: boolean,
    air: boolean,
  ) {
    root.position.set(x, y, z);
    root.rotation.y = -heading;
    time += dt;
    phase += (distance * 2 * Math.PI) / (sprint ? 2.45 : 1.62);
    weight = T.MathUtils.damp(
      weight,
      distance > 0.0001 && !air ? 1 : 0,
      18,
      dt,
    );
    const breath = Math.sin(time * 2.3),
      stride = Math.sin(phase) * weight;
    clip = air ? "Jump" : weight < 0.1 ? "Idle" : sprint ? "Run" : "Walk";
    model.position.y =
      -bounds.min.y * scale +
      0.004 * breath +
      weight * (0.026 * Math.cos(2 * phase) - 0.021);
    spine.rotation.set(
      -0.025 - (sprint ? 0.19 : 0.06) * weight + 0.012 * breath,
      0.12 * stride,
      0.014 * breath,
    );
    head.rotation.set(
      0.035 + 0.024 * breath,
      0.13 * Math.sin(time * 0.93) * (1 - weight),
      0.038 * Math.sin(time * 1.4),
    );
    for (const mesh of eyes)
      mesh.morphTargetInfluences![0] = Math.max(
        0,
        1 - Math.abs((time % 3.65) - 2.5) * 10,
      );
    for (const { sign, arm, elbow, thigh, knee, foot } of legs) {
      const swing = sign * stride,
        lift = Math.max(0, sign * Math.cos(phase)) * weight;
      const bend = air ? 0.76 : lift * (sprint ? 1.14 : 0.64);
      thigh.rotation.x = air
        ? 0.47 + 0.23 * sign
        : swing * (sprint ? 0.68 : 0.46) + bend * 0.47;
      thigh.rotation.z = sign * (-0.035 + 0.035 * weight);
      knee.rotation.x = -bend;
      foot.rotation.x = -(thigh.rotation.x - bend) * 0.82;
      arm.rotation.set(
        -swing * (sprint ? 0.83 : 0.47) - 0.19,
        0,
        sign * (air ? 0.85 : 1.37 - 0.025 * breath),
        "XYZ",
      );
      elbow.rotation.y = -sign * (0.32 + weight * (sprint ? 1.02 : 0.23));
    }
    if (!male) {
      const a = legs[0].thigh.rotation.x,
        b = legs[1].thigh.rotation.x;
      strideLimit.value.set(
        Math.tan(Math.max(0, a, b)),
        Math.tan(Math.max(0, -a, -b)),
      );
    }
  }
  return {
    root,
    pose,
    reset,
    get clip() {
      return clip;
    },
  };
}
