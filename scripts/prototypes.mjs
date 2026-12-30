import { build } from "esbuild";
import { chromium } from "playwright-core";
import { resolve } from "node:path";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
const dir = process.env.KUVERSE_SHOTS || "../../work/models";
mkdirSync(dir, { recursive: true });
const data = JSON.parse(readFileSync("public/data/world.json", "utf8"));
const entry = `
import * as T from "three"
import {Batch} from './src/batch.ts'
import {blockModel} from './src/blocks.ts'
import {library,amphitheatre} from './src/library.ts'
const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true,antialias:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.setSize(960,580)
document.body.style.margin=0
document.body.append(renderer.domElement)
window.show=(block,angle,up,dist)=>{
const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,960/580,.1,250)
scene.background=new T.Color('#c6dbe1')
const sun=new T.DirectionalLight('#fff3dc',2.02)
const hemi=new T.HemisphereLight('#f0f6ff','#c8b098',1.8)
sun.position.set(30,52,angle<1.5?-32:34);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-50,right:50,top:50,bottom:-50,near:1,far:160});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.035
scene.add(sun,hemi)
const b=new Batch()
if(block.id==='ku-0')library(b,block,0)
else if(block.id==='theatre')amphitheatre(b,0,0,15)
else blockModel(b,block,0)
const mesh=b.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
const box=new T.Box3().setFromObject(mesh)
const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3())
mesh.position.set(-center.x,0,-center.z)
const lawn=new T.Mesh(new T.PlaneGeometry(430,430),new T.MeshLambertMaterial({color:'#7d9451'}))
lawn.receiveShadow=true;lawn.rotation.x=-Math.PI/2;lawn.position.y=-.06
scene.add(lawn,mesh)
const range=dist||Math.max(size.x,size.z)*1.18
camera.position.set(Math.sin(angle)*range,up,-Math.cos(angle)*range)
camera.lookAt(0,center.y*.93,0)
renderer.render(scene,camera)
return [b.positions.length/9,box.min.toArray(),box.max.toArray()]
}`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd() },
  bundle: true,
  write: false,
  platform: "browser",
});
const b = await chromium.launch({
  executablePath: [
    process.env.KUVERSE_BROWSER,
    "C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/usr/bin/chromium",
  ].find((p) => p && existsSync(p)),
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 960, height: 580 } });
  await p.addScriptTag({ content: result.outputFiles[0].text });
  for (const [i, a, h, d] of [
    [0, 0, 5, 46],
    [1, 2.78, 8],
    [2, 0.68, 24],
    [7, 3.66, 18],
    [11, 2.58, 22],
    [29, 2.76, 26],
    [21, -0.66, 26],
    [32, 0.9, 8],
    [-1, 3, 14, 25],
  ]) {
    const obj = data.buildings[i] || { id: "theatre" };
    console.log(
      i,
      JSON.stringify(
        await p.evaluate((args) => window.show(...args), [obj, a, h, d]),
      ),
    );
    await p.screenshot({ path: resolve(dir, obj.id + ".jpg"), quality: 93 });
  }
} finally {
  await b.close();
}
