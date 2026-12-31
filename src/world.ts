import { fence } from "./boundary";
import { entrance8 } from "./block8.ts";
import { approach } from "./administration";
import { poolGarden, poolWater } from "./fountain";
import { quad, entrance, ring, signs } from "./precinct";
import { daylight } from "./daylight";
import { microSurface, physical } from "./surfaces";
import * as T from "three";
import { Batch } from "./batch";
import { library, amphitheatre } from "./library";
import { blockModel } from "./blocks";
import { createSite, plaza, pool, lamps } from "./site";
import { ground } from "./ground";
import { forest } from "./trees";
import type { Blueprint, Area } from "./types";
type Stage = (value: number, label: string) => Promise<void>;
function masonry(feet: T.IUniform<T.Vector4>, axes: T.IUniform<T.Vector4>) {
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms.feet = feet;
    s.uniforms.axes = axes;
    s.vertexShader =
      "varying vec3 modelPoint;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nmodelPoint=position;",
      );
    s.fragmentShader =
      "uniform vec4 feet,axes;varying vec3 modelPoint;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 vec3 n=normalize(cross(dFdx(modelPoint),dFdy(modelPoint)));
 vec2 p=vec2(modelPoint.x*n.z-modelPoint.z*n.x,modelPoint.y);
 float detail=1.-smoothstep(.03,.17,fwidth(p.y));
 float isBrick=step(1.69*diffuseColor.g,diffuseColor.r)*step(.113,diffuseColor.r)*step(abs(n.y),.2);
 vec2 course=p/vec2(.255,.086);
 course.x+=.5*mod(floor(course.y),2.);
 vec2 brick=fract(course);
 float variation=fract(sin(dot(floor(course),vec2(23.71,11.31)))*7291.);
 float joints=1.-smoothstep(.0,.075,min(min(brick.x,1.-brick.x)*3.,min(brick.y,1.-brick.y)));
 diffuseColor.rgb*=1.+isBrick*detail*(variation-.5)*.26;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.37,.28,.20),detail*joints*isBrick*.56);
 if(abs(n.y)>.55 && diffuseColor.b>diffuseColor.r && diffuseColor.r<.25){
 vec2 tile=modelPoint.xz*vec2(3.,4.);
 float patina=fract(sin(dot(floor(tile),vec2(17.23,42.11)))*3451.);
 diffuseColor.rgb*=.85+.45*patina;
 }
 vec3 contact=modelPoint-feet.xyz;
 vec2 projected=vec2(dot(contact.xz,axes.xy),dot(contact.xz,axes.zw));
 diffuseColor.rgb*=1.-feet.w*exp(-dot(projected,projected))*max(0.,1.-abs(contact.y));
 float glass=step(diffuseColor.r*1.35,diffuseColor.b)*step(diffuseColor.r,.17);
 diffuseColor.rgb+=glass*vec3(.029,.052,.064)*smoothstep(.06,.9,fract(p.y*.312));
 `,
      );
  };
  return mat;
}
export async function campus(
  scene: T.Scene,
  _id: Area,
  renderer: T.WebGLRenderer,
  stage: Stage,
) {
  await stage(15, "Reading the KU topographic sheet");
  const embedded = document.getElementById("campus");
  const w: Blueprint = embedded
    ? JSON.parse(embedded.textContent!)
    : await fetch("/data/world.json").then((r) => r.json());
  const site = createSite(w);
  await stage(33, "Laying out the campus paths");
  const small =
    matchMedia("(pointer:coarse)").matches ||
    renderer.capabilities.maxTextureSize < 5120;
  const paving = ground(scene, site, small),
    { feet, axes, companion } = paving;
  const day = daylight(),
    noise = microSurface();
  scene.add(day.probe, day.sky);
  const pavingPBR = physical(paving.material, noise, true);
  const surfaces: T.Mesh[] = [];
  await stage(52, "Preparing the academic blocks");
  const mat = masonry(feet, axes),
    props = new Batch();
  const facade = physical(mat, noise, false);
  let pbr = false;
  // Install the fog hook once on each shader, including the cheap fallback.
  for (const m of [mat, paving.material]) day.haze(m);
  const models = site.blocks.map((block) => {
    const ring = block.rings[0],
      bounds = new T.Box3();
    for (const [x, z] of ring)
      bounds.expandByPoint(new T.Vector3(x, block.baseY, z));
    bounds.max.y += block.height + 5;
    bounds.min.y = block.bottomY;
    const cached = new Map<number, T.Mesh>();
    let current: T.Mesh | undefined,
      level = -1;
    function show(lod: number) {
      if (level === lod) return;
      level = lod;
      if (current) current.visible = false;
      if (lod === -1) return;
      if (!cached.has(lod)) {
        const batch = new Batch();
        if (block.id === "ku-0") library(batch, block, lod);
        else blockModel(batch, block, lod);
        batch.lift(0, block.baseY);
        for (const ring of block.rings)
          ring.forEach(([x, z], i) => {
            const [a, b] = ring[(i + 1) % ring.length],
              u = block.baseY,
              v = block.bottomY - 0.24;
            batch.quad([x, u, z], [a, u, b], [a, v, b], [x, v, z], "#71685b");
          });
        const obj = batch.mesh(pbr ? facade : mat);
        surfaces.push(obj);
        obj.castShadow = lod < 2;
        obj.name = block.name || block.id;
        scene.add(obj);
        cached.set(lod, obj);
      }
      current = cached.get(lod)!;
      current.visible = true;
    }
    return { bounds, show };
  });
  amphitheatre(props, plaza[0], plaza[1], 15);
  props.lift(0, site.terrain.height(...plaza));
  const [x, z] = pool,
    y = site.terrain.height(x, z);
  props.tube([x, y - 0.32, z], [x, y + 0.4, z], 2.78, 2.78, "#876956", 40);
  props.tube([x, y + 0.4, z], [x, y + 0.48, z], 2.85, 2.85, "#b5aa96", 40);
  props.tube([x, y + 0.48, z], [x, y + 0.49, z], 2.51, 2.51, "#508f93", 40);
  for (const [x, z] of lamps) {
    const h = site.height(x, z);
    props.tube([x, h - 0.24, z], [x, h + 4.1, z], 0.075, 0.043, "#313840");
    props.tube([x, h, z], [x, h + 0.4, z], 0.18, 0.104, "#394349");
    props.tube([x, h + 4, z], [x, h + 4.2, z], 0.07, 0.22, "#353e44");
    props.ball(x, h + 4.33, z, 0.23, 0.24, 0.23, "#ffefd2");
  }
  props.tube([x, y + 0.47, z], [x, y + 1.65, z], 1.18, 0.38, "#645c52", 11);
  props.tube([x, y + 1.63, z], [x, y + 1.88, z], 0.41, 0.87, "#494741", 16);
  props.tube([x, y + 1.88, z], [x, y + 2.2, z], 0.38, 0.64, "#716960", 16);
  props.ball(x, y + 2.41, z, 0.36, 0.52, 0.36, "#4f4841");
  // The covered walks on both sides of the lawn follow the sheet's courtyard.
  const quadY = site.height(86, -124);
  for (const a of [69.9, 105]) {
    props.box(a, quadY + 2.86, -124, 2.35, 0.21, 42, "#ada591");
    props.box(a, quadY + 3, -124, 2.42, 0.07, 42, "#716e62");
    for (let j = 0; j <= 10; j++) {
      const b = -144 + j * 4;
      props.box(a, quadY + 1.42, b, 0.26, 2.89, 0.26, "#b9b49f");
      for (const side of [-1, 1]) {
        const xx = a + (a < 90 ? -1 : 1) * 1.65;
        props.box(
          xx,
          quadY + 0.32,
          b + side,
          1.06,
          0.76,
          2.08,
          j % 3 ? "#586b37" : "#657743",
        );
      }
    }
  }
  for (const [cx, cz] of [
    [-69, -90],
    [-73, 2],
  ]) {
    const gy = site.height(cx, cz);
    for (const k of [-1, 1])
      props.box(cx + 3.66 * k, gy + 1.2, cz, 0.12, 2.52, 0.12, "#f2eee2");
    props.box(cx, gy + 2.44, cz, 7.45, 0.13, 0.13, "#efedde");
  }
  site.stairs.draw(props);
  const admin = site.blocks.find((b) => b.id === "ku-1")!;
  approach(admin, site.terrain.height).draw(props);
  const pond = poolWater(site.terrain.height(84, -209));
  scene.add(pond.mesh);
  const basin = w.cover.find((a) => a.id === "area-18")!.rings[0];
  const swim = poolWater(site.terrain.height(-95, -133) - 0.1, basin);
  scene.add(swim.mesh);
  fence(props, w.boundary, site.terrain.height);
  fence(props, basin, site.terrain.height, true);
  const districts = [
    { x: 110, z: -210, draw: entrance8 },
    { x: 84, z: -209, draw: poolGarden },
    { x: 86, z: -124, draw: quad },
    { x: 58, z: -112, draw: ring },
    { x: 45, z: -250, draw: entrance },
  ].map(({ x, z, draw }) => {
    const geom = new Batch();
    draw(geom, site.terrain.height);
    const mesh = geom.mesh(mat);
    mesh.castShadow = true;
    scene.add(mesh);
    surfaces.push(mesh);
    return { x, z, mesh };
  });
  const labels = signs(site.terrain.height, admin);
  scene.add(labels);
  const fixtures = props.mesh(mat);
  surfaces.push(fixtures);
  scene.add(fixtures);
  await stage(68, "Growing the campus canopy");
  day.haze(forest(scene, site));
  const horizon = day.sky;
  function passes(light: boolean, physicalSurfaces: boolean, anime: boolean) {
    day.sky.material.uniforms.anime.value = Number(anime);
    day.enabled.value = Number(light);
    day.probe.intensity = light ? (anime ? 0.81 : 1.09) : 0;
    if (physicalSurfaces !== pbr) {
      pbr = physicalSurfaces;
      for (const mesh of surfaces) mesh.material = pbr ? facade : mat;
      const road: T.Mesh = paving.mesh;
      road.material = pbr ? pavingPBR : paving.material;
    }
  }
  const frustum = new T.Frustum(),
    projection = new T.Matrix4();
  return {
    surface: site,
    companion: companion.value,
    passes,
    dispose() {
      for (const mesh of surfaces) mesh.geometry.dispose();
      for (const m of [mat, paving.material, facade, pavingPBR]) m.dispose();
      swim.mesh.geometry.dispose();
      swim.material.dispose();
      pond.mesh.geometry.dispose();
      pond.material.dispose();
      labels.material.map?.dispose();
      labels.material.dispose();
      labels.geometry.dispose();
      day.map.dispose();
      noise.dispose();
      paving.grain.dispose();
    },
    update(
      camera: T.PerspectiveCamera,
      at: T.Vector3,
      level: number,
      heading: number,
      dog: boolean,
      range: number,
      lighting: string,
      shadows: string,
    ) {
      swim.mesh.visible =
        Math.hypot(camera.position.x + 95, camera.position.z + 133) <
        range + 18;
      swim.clock.value = performance.now() * 0.001;
      pond.mesh.visible =
        Math.hypot(camera.position.x - 84, camera.position.z + 209) <
        range + 14;
      pond.clock.value = performance.now() * 0.001;
      horizon.position.copy(camera.position);
      const s = Math.sin(heading),
        c = Math.cos(heading),
        width = dog ? 2.55 : 2.6,
        len = dog ? 1.52 : 2.4;
      axes.value.set(c * width, s * width, -s * len, c * len);
      feet.value.set(
        at.x,
        level,
        at.z,
        (shadows === "off" ? 0.25 : 0.68) / (1 + Math.max(0, at.y - level) * 3),
      );
      frustum.setFromProjectionMatrix(
        projection.multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      );
      labels.visible =
        Math.hypot(camera.position.x - 110, camera.position.z + 210) <
          range + 10 ||
        Math.hypot(camera.position.x - 45, camera.position.z + 250) <
          range + 35 ||
        Math.hypot(camera.position.x - 88, camera.position.z + 160) <
          range + 35;
      for (const d of districts)
        d.mesh.visible =
          Math.hypot(camera.position.x - d.x, camera.position.z - d.z) <
          range + 35;
      let count = 0;
      for (const m of models) {
        const dist = m.bounds.distanceToPoint(camera.position);
        const near = dist < 45;
        if (dist > range + 5 || (!near && !frustum.intersectsBox(m.bounds))) {
          m.show(-1);
          continue;
        }
        m.show(
          dist < (small ? 29 : 47)
            ? 0
            : dist < (range > 300 ? 225 : 120)
              ? 1
              : 2,
        );
        count++;
      }
      return count;
    },
  };
}
