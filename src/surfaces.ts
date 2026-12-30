import * as T from "three";
import { random } from "./types.ts";

// One repeating, mipmapped linear texture. R stores height, GB the normal
// slopes and A the ambient occlusion of the crevices.
export function microSurface() {
  const n = 256,
    rng = random(368),
    height = Float32Array.from({ length: n * n }, () => rng());
  const data = new Uint8Array(n * n * 4);
  const sample = (x: number, y: number) => height[(x & 255) + n * (y & 255)];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (x + y * n) * 4,
        v = sample(x, y);
      data[i] = 255 * v;
      data[i + 1] = 128 + 125 * (sample(x - 1, y) - sample(x + 1, y));
      data[i + 2] = 128 + 125 * (sample(x, y - 1) - sample(x, y + 1));
      data[i + 3] = 255 * (0.75 + 0.25 * Math.min(1, 2 * v));
    }
  const noise = new T.DataTexture(data, n, n);
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.magFilter = T.LinearFilter;
  noise.minFilter = T.LinearMipMapLinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;
  return noise;
}

// Keep the fast Lambert material available for comparisons and Potato mode.
// Reuse its registered albedo and shadowing and add the Standard light model.
export function physical(
  base: T.MeshLambertMaterial,
  noise: T.DataTexture,
  ground: boolean,
) {
  const mat = new T.MeshStandardMaterial({
    map: base.map,
    vertexColors: base.vertexColors,
    alphaTest: base.alphaTest,
    side: base.side,
    roughness: 0.89,
    metalness: 0,
  });
  mat.customProgramCacheKey = () =>
    ground ? "campus-paving" : "campus-masonry";
  mat.onBeforeCompile = (shader, renderer) => {
    base.onBeforeCompile(shader, renderer);
    shader.uniforms.relief = { value: noise };
    shader.fragmentShader =
      "uniform sampler2D relief;\n" +
      shader.fragmentShader
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
 ${
   ground
     ? `
 vec2 surfaceUV=sitePoint.xz;
 float cavity=clamp(1.-.21*feet.w*shade,.6,1.);
 float abrasion=.042+grass*.085;
 float dirt=smoothstep(.07,.35,m)*.095;
 float baseRough=.83+grass*.12;
 float bumpHeight=0.;
 `
     : `
 vec2 surfaceUV=abs(n.y)>.55 ? modelPoint.xz : p;
 float pane=glass*(1.-step(.3,abs(n.y)));
 float cavity=1.-.29*isBrick*detail*joints;
 float abrasion=mix(.034,.001,pane);
 float dirt=mix(.035,.0,pane)*(.5+.5*sin(surfaceUV.x*2.4+sin(surfaceUV.y*.7)));
 float baseRough=mix(.82,.49,pane);
 float bumpHeight=-.0024*detail*joints*isBrick;
 `
 }
 vec4 fine=texture2D(relief,surfaceUV*.31);
 float weather=texture2D(relief,surfaceUV*.015).r-.5;
 float roughChange=.21*(fine.r-.5)+.13*weather;
 roughnessFactor=clamp(baseRough+roughChange+dirt,.45,1.);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.283,.216),dirt);
 diffuseColor.rgb*=1.+.12*weather+.135*(fine.r-.5);
 cavity*=fine.a;
 `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
 // Screen derivatives orient the micro-normal without mesh tangent buffers.
 vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
 vec3 ax=cross(sy,normal),ay=cross(normal,sx);
 float area=dot(sx,ax);
 vec2 slope=(fine.gb-.5)*abrasion;
 float dhx=dot(slope,dFdx(surfaceUV))+dFdx(bumpHeight);
 float dhy=dot(slope,dFdy(surfaceUV))+dFdy(bumpHeight);
 normal=normalize(max(1.e-9,abs(area))*normal-sign(area)*(dhx*ax+dhy*ay));`,
        )
        .replace(
          "#include <aomap_fragment>",
          `#include <aomap_fragment>
 reflectedLight.indirectDiffuse*=cavity;`,
        );
  };
  return mat;
}
