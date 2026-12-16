import natural from "./natural.webp";
import * as T from "three";
import atlas from "./materials.webp";

// Sample within each quadrant, using mirrored repeats and explicit gradients
// so the mip chain stays stable on distant planks and grazing angles.
const surfaces = `
uniform sampler2D grainAtlas,naturalAtlas;
varying vec3 localP;
varying vec3 localN;
varying float family;
vec3 grain(vec2 p,vec2 base){
 vec2 uv=base+.009+.482*abs(fract(p*.5)*2.-1.);
 if(family>5.5)return textureGrad(naturalAtlas,uv,.482*dFdx(p),.482*dFdy(p)).rgb;
 return textureGrad(grainAtlas,uv,.482*dFdx(p),.482*dFdy(p)).rgb;
}
`;
const sample = `
#include <color_fragment>
vec3 mask=pow(abs(normalize(localN)),vec3(6.));
mask/=max(dot(mask,vec3(1.)),.00001);
bool timber=family<1.5;
bool metalFinish=family>=1.5&&family<2.5;
bool fabric=family>=2.5&&family<3.5;
bool leather=family>=3.5&&family<4.5;
float repeatRate=timber?.91:metalFinish?.67:fabric?2.15:3.4;
if(family>5.5)repeatRate=family<6.5?.13:family<7.5?.54:family<8.5?7.:2.;
vec3 loc=localP*repeatRate;
vec2 origin=timber?vec2(0,.5):metalFinish?vec2(.5):fabric?vec2(0):vec2(.5,0);
if(family>5.5)origin=family<6.5?vec2(0,.5):family<7.5?vec2(.5):family<8.5?vec2(0):vec2(.5,0);
vec3 patina=grain(loc.zy,origin)*mask.x+grain(loc.xz,origin)*mask.y+grain(loc.xy,origin)*mask.z;
float value=dot(patina,vec3(.3,.57,.13));
float relief=.0;
if(family>5.5){
 if(family<7.5){
  diffuseColor.rgb*=vec3(.69,.97,1.22)*(.15+4.3*value*value);
  relief=family<6.5?.088:.022;
 }else if(family<8.5){
  diffuseColor.rgb*=.59+.67*value;
  relief=.00015;
 }else{
  diffuseColor.rgb*=.32+2.6*value*value;
  relief=.0005;
 }
}
if(family>.5&&family<4.5){
 if(timber){
  diffuseColor.rgb*=vec3(.92,1.23,1.47)*(.13+3.4*patina*patina);
  relief=.005;
 } else if(metalFinish){
  float oxide=smoothstep(.058,.25,patina.r-patina.b);
  diffuseColor.rgb=mix(diffuseColor.rgb*(.3+6.*value*value),patina*patina,oxide*.84);
  relief=.003;
 } else if(fabric){
  diffuseColor.rgb*=.19+6.5*value*value;
  relief=.0007;
 } else{
  diffuseColor.rgb*=.21+7.1*value*value;
  relief=.00085;
 }
}
`;
const bump = `
#include <normal_fragment_maps>
vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
vec3 a=cross(dy,normal),b=cross(normal,dx);
float det=dot(dx,a);
vec3 slope=(a*dFdx(value)+b*dFdy(value))*sign(det)/max(abs(det),.0000001);
normal=normalize(normal-slope*relief);
`;
function classify(mat) {
  const c = mat.color.getHex();
  if (c === 0xb67e61) return 7;
  if ([0xb67639, 0xc89450, 0xd1974b].includes(c)) return 9;
  if (mat.userData.tailored) return 5;
  if (
    mat.userData.surface === 2 ||
    [0x854929, 0x583725, 0x73361e, 0x884128, 0x8f4e33, 0x73412c].includes(c)
  )
    return 1;
  if (
    [
      0x6a5e42, 0x78362c, 0x773032, 0x913233, 0x72202b, 0x932d23, 0x772522,
      0x625d41, 0x284957, 0xe5cea1,
    ].includes(c)
  )
    return 3;
  if (mat.userData.wind || mat.vertexColors || mat.emissive.getHex() !== 0)
    return 5;
  return 2;
}
export async function finish(renderer, scene, inside) {
  const [map, terrain] = await Promise.all(
    [atlas, natural].map((src) => new T.TextureLoader().loadAsync(src)),
  );
  map.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const install = (o) => {
    const m = o.material;
    if (!m?.isMeshStandardMaterial) return;
    const joint = !!o.geometry.attributes.finish;
    const costume = joint && !!m.map;
    const type = classify(m);
    const wind = m.userData.wind;
    if (type === 2) {
      m.metalness = 0.39;
      m.roughness = 0.49;
    }
    if (type === 7) m.roughness = 0.94;
    if (type === 1) m.roughness = 0.86;
    m.customProgramCacheKey = () => [joint, type, !!wind, costume].join("/");
    m.onBeforeCompile = (s) => {
      s.uniforms.naturalAtlas = { value: terrain };
      s.uniforms.grainAtlas = { value: map };
      if (wind) s.uniforms.wind = wind;
      s.vertexShader =
        "varying vec3 localP; varying vec3 localN; varying float family;\n" +
        (joint ? "attribute float finish;\n" : "") +
        (wind ? "uniform float wind;attribute float sway;\n" : "") +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `
 #include <begin_vertex>
 localP=position;localN=normal;family=${joint ? "finish" : type + ".0"};
 ${wind ? "transformed.x+=sway*sway*.085*(sin(position.x*1.7+wind*2.)+.42*sin(wind*3.+position.z*3.));" : ""}
 `,
        );
      if (costume)
        s.fragmentShader = s.fragmentShader.replace(
          "#include <map_fragment>",
          `
      if(vMapUv.x>0.)diffuseColor.rgb*=texture2D(map,vMapUv).rgb;
      `,
        );
      s.fragmentShader =
        surfaces +
        s.fragmentShader
          .replace("#include <color_fragment>", sample)
          .replace(
            "#include <roughnessmap_fragment>",
            `#include <roughnessmap_fragment>
 if(family>8.5)roughnessFactor=.31; if(metalFinish)roughnessFactor=clamp(.21+value*.76,.28,.85);
 if(leather)roughnessFactor=.46+value*.35;
 `,
          )
          .replace(
            "#include <metalnessmap_fragment>",
            `#include <metalnessmap_fragment>
 if(family>8.5)metalnessFactor=.57; if(metalFinish)metalnessFactor=.43;`,
          )
          .replace("#include <normal_fragment_maps>", bump);
    };
  };
  scene.traverse(install);
  inside.traverse(install);
}
