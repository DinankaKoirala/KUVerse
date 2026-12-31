import * as T from "three";

// A small linear HDR panorama doubles as the visible sky and the source of
// diffuse sky light. The directional light supplies the direct solar disc.
export const keyDirection = new T.Vector3(-38, 57, -27).normalize();
export function daylight() {
  const w = 256,
    h = 128;
  const data = new Uint16Array(w * h * 4);
  const sh = new T.SphericalHarmonics3(),
    basis = new Array<number>(9);
  const dir = new T.Vector3(),
    radiance = new T.Vector3();
  let peak = 0;
  for (let j = 0; j < h; j++) {
    const lat = ((j + 0.5) / h - 0.5) * Math.PI,
      y = Math.sin(lat),
      r = Math.cos(lat);
    const weight = (2 * Math.PI * Math.PI * r) / (w * h);
    for (let i = 0; i < w; i++) {
      const phi = ((i + 0.5) / w - 0.5) * Math.PI * 2;
      dir.set(Math.cos(phi) * r, y, Math.sin(phi) * r);
      const alignment = Math.max(0, dir.dot(keyDirection));
      const haze = Math.exp(-Math.max(y, 0) * 4.6),
        sunGlow = 0.31 * alignment ** 12 + 3.9 * alignment ** 380;
      const land = T.MathUtils.smoothstep(y, -0.32, 0.01);
      const streaks =
        0.018 *
        Math.sin(dir.x * 23 + Math.sin(dir.z * 14)) *
        Math.exp(-((y - 0.23) ** 2) * 55);
      radiance.set(
        0.12 + 0.57 * haze + sunGlow + streaks,
        0.32 + 0.48 * haze + 0.85 * sunGlow + streaks,
        0.64 + 0.26 * haze + 0.61 * sunGlow + streaks,
      );
      radiance.multiplyScalar(land);
      radiance.x += 0.245 * (1 - land);
      radiance.y += 0.204 * (1 - land);
      radiance.z += 0.155 * (1 - land);
      peak = Math.max(peak, radiance.x);
      const id = (j * w + i) * 4;
      data[id] = T.DataUtils.toHalfFloat(radiance.x);
      data[id + 1] = T.DataUtils.toHalfFloat(radiance.y);
      data[id + 2] = T.DataUtils.toHalfFloat(radiance.z);
      data[id + 3] = 0x3c00;
      T.SphericalHarmonics3.getBasisAt(dir, basis);
      for (let k = 0; k < 9; k++)
        sh.coefficients[k].addScaledVector(radiance, basis[k] * weight);
    }
  }
  const map = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType);
  map.mapping = T.EquirectangularReflectionMapping;
  map.colorSpace = T.LinearSRGBColorSpace;
  map.magFilter = map.minFilter = T.LinearFilter;
  map.wrapS = T.RepeatWrapping;
  map.needsUpdate = true;
  const probe = new T.LightProbe(sh, 1);
  const enabled = { value: 1 };
  const sky = new T.Mesh(
    new T.SphereGeometry(660, 32, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        anime: { value: 1 },
        panorama: { value: map },
        skyOn: enabled,
      },
      vertexShader: `varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D panorama;uniform float anime,skyOn;varying vec3 ray;
 float hashCloud(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
 }
 float cloud(vec2 p){
   vec2 i=floor(p), f=smoothstep(0.,1.,fract(p));
   return mix(mix(hashCloud(i),hashCloud(i+vec2(1,0)),f.x),
   mix(hashCloud(i+vec2(0,1)),hashCloud(i+1.),f.x),f.y);
 }
 void main(){
 vec3 dir=normalize(ray);
 float h=dir.y;
 vec3 c=mix(vec3(.77,.829,.862),vec3(.124,.375,.697),smoothstep(-.02,.58,h));
 c=mix(c,vec3(.40,.51,.54),smoothstep(.025,.83,-h));
 vec2 uv=vec2(atan(dir.z,dir.x)*.159154943+.5,asin(clamp(h,-1.,1.))*.318309886+.5);
 vec3 sky=texture2D(panorama,uv).rgb;
 sky=mix(vec3(.64,.73,.80),sky,smoothstep(-.035,.045,h));
 vec3 base=mix(c,sky,skyOn);
 if(anime>.5){
   vec3 blue=mix(vec3(1.,.76,.62),vec3(.06,.42,.84),smoothstep(-.11,.49,h));
   float glow=pow(max(dot(dir,normalize(vec3(-48.,42.,-26.))),0.),8.);
   vec2 plane=dir.xz*2.8/max(h+.13,.13);
   float mass=cloud(plane)*.58+cloud(plane*2.3)*.29+cloud(plane*5.2)*.13;
   float cover=smoothstep(.535,.565,mass)*smoothstep(.01,.19,h);
   blue=mix(blue,mix(vec3(.76,.74,.89),vec3(1.2,.98,.85),smoothstep(.55,.64,mass)),cover);
   base=blue+glow*vec3(1.15,.61,.18)+max(sky.b-.86,0.)*.35;
 }
 gl_FragColor=vec4(base,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  // Integrate an exponential density along the camera ray at the vertex.
  // No volume geometry, additional depth pass or screen-sized render target.
  function haze(material: T.Material) {
    const before = material.onBeforeCompile.bind(material);
    const cache = material.customProgramCacheKey();
    material.customProgramCacheKey = () => cache + "-daylight";
    material.onBeforeCompile = (s, r) => {
      before(s, r);
      s.uniforms.hazeEnabled = enabled;
      s.uniforms.paint = sky.material.uniforms.anime;
      s.vertexShader =
        "uniform float hazeEnabled;varying vec2 aerial;\n" +
        s.vertexShader.replace(
          "#include <fog_vertex>",
          `#include <fog_vertex>
 vec3 rayToSurface=(modelMatrix*vec4(transformed,1.)).xyz-cameraPosition;
 float rayLength=max(length(rayToSurface),.001);
 float density=exp(-.016*clamp(cameraPosition.y+.5*rayToSurface.y,-25.,100.));
 float scatter=max(dot(rayToSurface/rayLength,vec3(-.515,.773,-.366)),0.);
 aerial=vec2(hazeEnabled*(1.-exp(-.00255*density*max(rayLength-6.,0.))),pow(scatter,6.));`,
        );
      s.fragmentShader =
        "uniform float paint;varying vec2 aerial;\n" +
        s.fragmentShader.replace(
          "#include <fog_fragment>",
          `#ifdef USE_FOG
 if(paint>.5){
   vec3 rgb=gl_FragColor.rgb;
   float value=dot(rgb,vec3(.26,.62,.12));
   vec3 tint=mix(vec3(.03,.034,.105),vec3(.135,.079,.005),smoothstep(.27,.57,value));
   gl_FragColor.rgb=mix(vec3(value),rgb,1.23)+tint;
 }
 vec3 air=mix(vec3(.78,.859,.93),vec3(1.,.93,.80),aerial.y);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,air,aerial.x);
 #endif
 #include <fog_fragment>`,
        );
    };
    return material;
  }
  return { map, probe, sky, enabled, haze, peak };
}
