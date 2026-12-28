/* 特效 v4：宮殿塔樓、成群飛鳥、多彩蝴蝶、油彩條紋流、夢幻豎琴配樂；v3：景深霧、遮擋神光、半透花瓣、分枝樹、圓潤牛、AgX/ACES 調色。 */
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { fxUrl } from './fxpack.js';
import { installFinCity } from './fin-city.js?v=20261213c';
import { installXmas } from './xmas.js?v=20261212c';

const BASE = new URL('./fx/', import.meta.url).href;

/* 場景深度後製：景深散景＋高度空氣霧＋遮擋式神光（以深度判斷天空） */
const AtmosShader = {
  defines: { RAY_STEPS: 40, DOF_TAPS: 0 },
  uniforms: {
    tColor: { value: null }, tDepth: { value: null },
    uProjInv: { value: new THREE.Matrix4() }, uViewInv: { value: new THREE.Matrix4() },
    uSunUv: { value: new THREE.Vector2(0.5, 1.2) }, uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uSunFacing: { value: 1 }, uRayStrength: { value: 0.5 }, uRayLen: { value: 0.85 },
    uFogDensity: { value: 0.006 }, uFogHeight: { value: 0.06 }, uFogCol: { value: new THREE.Color(0.42, 0.60, 0.95) },
    uSunCol: { value: new THREE.Color(1.0, 0.82, 0.58) }, uFogAmt: { value: 1 },
    uFocus: { value: 20 }, uAperture: { value: 0.006 }, uMaxCoc: { value: 0.009 },
    uRes: { value: new THREE.Vector2(1280, 720) }, uTime: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `
    uniform sampler2D tColor; uniform sampler2D tDepth;
    uniform mat4 uProjInv; uniform mat4 uViewInv;
    uniform vec2 uSunUv; uniform vec3 uSunDir; uniform float uSunFacing, uRayStrength, uRayLen;
    uniform float uFogDensity, uFogHeight, uFogAmt; uniform vec3 uFogCol, uSunCol;
    uniform float uFocus, uAperture, uMaxCoc; uniform vec2 uRes; uniform float uTime;
    varying vec2 vUv;
    float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    vec3 viewPos(vec2 uv, float d){ vec4 c = vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); vec4 v = uProjInv * c; return v.xyz / v.w; }
    float distAt(vec2 uv){ float d = texture2D(tDepth, uv).x; return d >= 0.99999 ? 1e4 : length(viewPos(uv, d)); }
    float cocOf(float dist){ return clamp(abs(dist - uFocus) / max(dist, 0.1) * uAperture, 0.0, uMaxCoc); }
    void main(){
      float d = texture2D(tDepth, vUv).x;
      bool sky = d >= 0.99999;
      vec3 vp = viewPos(vUv, sky ? 0.9999 : d);
      float dist = sky ? 1e4 : length(vp);
      vec3 col = texture2D(tColor, vUv).rgb;
    #if DOF_TAPS > 0
      float coc = cocOf(dist);
      if (coc > 0.0012) {
        vec3 acc = col; float wsum = 1.0;
        vec2 asp = vec2(uRes.y / uRes.x, 1.0);
        float rot = hash12(vUv * uRes) * 6.2831;
        for (int i = 0; i < DOF_TAPS; i++) {
          float fi = float(i);
          float r = sqrt((fi + 0.5) / float(DOF_TAPS)) * coc;
          float a = fi * 2.39996 + rot;
          vec2 suv = vUv + vec2(cos(a), sin(a)) * r * asp;
          float sd = distAt(suv);
          float scoc = cocOf(sd);
          float w = smoothstep(r * 0.5, r + 0.0001, scoc);
          if (sd > dist + 0.5) w *= clamp(coc / max(r, 1e-4), 0.0, 1.0);
          vec3 s = texture2D(tColor, suv).rgb;
          float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
          w *= 1.0 + smoothstep(1.2, 4.0, l) * 2.0;   // 亮點變散景圓
          acc += s * w; wsum += w;
        }
        col = acc / wsum;
      }
    #endif
      vec3 wp = (uViewInv * vec4(vp, 1.0)).xyz;
      vec3 camW = uViewInv[3].xyz;
      vec3 rd = normalize(wp - camW);
      float sunAmt = pow(max(dot(rd, uSunDir), 0.0), 6.0);
      vec3 fogC = mix(uFogCol, uSunCol * 1.25, sunAmt * 0.75);
      if (!sky) {
        float h = exp(-max(wp.y, 0.0) * uFogHeight);
        float f = 1.0 - exp(-dist * uFogDensity * (0.25 + 1.1 * h));
        col = mix(col, fogC, clamp(f, 0.0, 0.8) * uFogAmt);
      } else {
        float hz = exp(-max(rd.y + 0.02, 0.0) * 7.0);
        col = mix(col, fogC * 1.05, hz * 0.10 * uFogAmt);
      }
    #if RAY_STEPS > 0
      vec2 dir = (uSunUv - vUv) * uRayLen / float(RAY_STEPS);
      vec2 p = vUv + dir * hash12(vUv * uRes + fract(uTime) * 61.0);
      float illum = 1.0, acc = 0.0;
      for (int i = 0; i < RAY_STEPS; i++) {
        p += dir;
        vec2 cp = clamp(p, 0.001, 0.999);
        float sd = texture2D(tDepth, cp).x;
        if (sd >= 0.99999) {
          vec3 sc = texture2D(tColor, cp).rgb;
          float l = min(max(dot(sc, vec3(0.3, 0.5, 0.2)) - 0.85, 0.0), 6.0) * 1.7;
          float nearSun = exp(-length((cp - uSunUv) * vec2(uRes.x / uRes.y, 1.0)) * 0.9);
          acc += l * (0.08 + nearSun) * illum;
        }
        illum *= 0.962;
      }
      acc /= float(RAY_STEPS);
      col += uSunCol * acc * uRayStrength * uSunFacing;
    #endif
      gl_FragColor = vec4(col, 1.0);
    }`,
};

class AtmospherePass extends Pass {
  constructor(scene, camera, { samples = 0, rays = 40, dof = 0 } = {}) {
    super();
    this.scene = scene; this.camera = camera;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples });
    this.rt.depthTexture = new THREE.DepthTexture(4, 4);
    this.rt.depthTexture.type = THREE.UnsignedIntType;
    this.material = new THREE.ShaderMaterial({
      defines: { RAY_STEPS: rays, DOF_TAPS: dof },
      uniforms: THREE.UniformsUtils.clone(AtmosShader.uniforms),
      vertexShader: AtmosShader.vertexShader, fragmentShader: AtmosShader.fragmentShader,
      depthTest: false, depthWrite: false,
    });
    this.uniforms = this.material.uniforms;
    this.fsQuad = new FullScreenQuad(this.material);
    this.needsSwap = true;
  }
  setSize(w, h) { this.rt.setSize(w, h); this.uniforms.uRes.value.set(w, h); }
  render(renderer, writeBuffer) {
    const u = this.uniforms;
    u.uProjInv.value.copy(this.camera.projectionMatrixInverse);
    u.uViewInv.value.copy(this.camera.matrixWorld);
    renderer.setRenderTarget(this.rt);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    u.tColor.value = this.rt.texture;
    u.tDepth.value = this.rt.depthTexture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.fsQuad.render(renderer);
  }
  dispose() { this.rt.dispose(); this.material.dispose(); this.fsQuad.dispose(); }
}

/* 色調映射後的顯示空間調色：分離色調、柔光、暗角、膠片顆粒、邊緣色散 */
const FinalGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSat: { value: 1.3 }, uWarm: { value: 0.05 }, uVig: { value: 0.36 },
    uGrain: { value: 0.035 }, uCA: { value: 0.0014 }, uTime: { value: 0 },
    uSoft: { value: 0.05 }, uRes: { value: new THREE.Vector2(1280, 720) },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uSat, uWarm, uVig, uGrain, uCA, uTime, uSoft; uniform vec2 uRes; varying vec2 vUv;
    float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    void main(){
      vec2 off = (vUv - 0.5) * uCA * length(vUv - 0.5) * 2.0;
      vec3 c;
      c.r = texture2D(tDiffuse, vUv + off).r;
      c.g = texture2D(tDiffuse, vUv).g;
      c.b = texture2D(tDiffuse, vUv - off).b;
      // 柔光（夢幻感）：亮部向外輕微擴散
      vec2 px = 1.5 / uRes;
      vec3 blur = (texture2D(tDiffuse, vUv + vec2(px.x, px.y) * 2.0).rgb + texture2D(tDiffuse, vUv + vec2(-px.x, px.y) * 2.0).rgb
                 + texture2D(tDiffuse, vUv + vec2(px.x, -px.y) * 2.0).rgb + texture2D(tDiffuse, vUv - px * 2.0).rgb) * 0.25;
      c = mix(c, max(c, blur), uSoft);
      float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(luma), c, uSat);
      // 暗部偏青藍、亮部偏蜜桃
      vec3 sh = vec3(0.90, 0.99, 1.10), hi = vec3(1.07, 1.0, 0.91);
      c = max(c - 0.012, 0.0) * 1.012;
      c *= mix(sh, hi, smoothstep(0.15, 0.85, luma));
      c *= vec3(1.0 + uWarm, 1.0, 1.0 - uWarm * 0.6);
      // 輕 S 曲線
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.55);
      float v = smoothstep(1.05, 0.28, distance(vUv, vec2(0.5, 0.47)));
      c *= mix(1.0 - uVig, 1.0, v);
      float g = hash12(vUv * uRes + fract(uTime * 7.13) * 113.0) - 0.5;
      c += g * uGrain * (0.35 + 0.65 * (1.0 - abs(luma - 0.5) * 2.0));
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};

function loadTex(loader, name, colorSpace = THREE.SRGBColorSpace) {
  return new Promise(async (res) => {
    let url = BASE + name;
    try { url = (await fxUrl(name)) || url; } catch (e) { /* 封包失敗就直接讀檔 */ }
    loader.load(url, (t) => {
      t.colorSpace = colorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      res(t);
    }, undefined, () => res(null));
  });
}

function hash2(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function valueNoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
function fbm2(x, z) {
  let v = 0, a = 1, f = 1, s = 0;
  for (let i = 0; i < 5; i++) { v += a * valueNoise(x * f, z * f); s += a; a *= 0.52; f *= 2.03; }
  return v / s;
}

export async function installBeautyFx(ctx) {
  const {
    scene, renderer, camera, pmrem, env,
    streetClassic, cityGroup, tower, hall, floorMat,
    moon, hubLight, backL, backR, entL,
    isDesk, isCyber,
    keep = (o) => o,
    avatar, body, head,
  } = ctx;

  const params = new URLSearchParams(location.search);
  const forceLow = params.get('q') === 'low';
  const high = isDesk && !forceLow && !isCyber;
  const mid = !high && !forceLow;

  renderer.shadowMap.enabled = high;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMappingExposure = high ? 0.86 : 0.88;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (high) renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));

  const texLoader = new THREE.TextureLoader();
  const [petalCoral, petalPeach, petalRose, leafTex, blossPink, blossWhite, blossCoral, pathTex, waterSwirl, waterNrm, causticsTex,
    hibCoral, hibPeach, hibRose, sakWhite, petalFallTex, glintTex, moteTex, cloudTex, barkMap, barkNrm, wingTex] = await Promise.all([
    loadTex(texLoader, 'petal-coral.png'),
    loadTex(texLoader, 'petal-peach.png'),
    loadTex(texLoader, 'petal-rose.png'),
    loadTex(texLoader, 'leaf.png'),
    loadTex(texLoader, 'blossom-pink.png'),
    loadTex(texLoader, 'blossom-white.png'),
    loadTex(texLoader, 'blossom-coral.png'),
    loadTex(texLoader, 'path-swirl.jpg'),
    loadTex(texLoader, 'water-swirl.jpg'),
    loadTex(texLoader, 'waternormals.jpg', THREE.NoColorSpace),
    loadTex(texLoader, 'caustics.png'),
    loadTex(texLoader, 'v3-hibiscus-coral.png'),
    loadTex(texLoader, 'v3-hibiscus-peach.png'),
    loadTex(texLoader, 'v3-hibiscus-rose.png'),
    loadTex(texLoader, 'v3-sakura-white.png'),
    loadTex(texLoader, 'v3-petal-fall.png'),
    loadTex(texLoader, 'v3-glint.png'),
    loadTex(texLoader, 'v3-mote.png'),
    loadTex(texLoader, 'v3-cloud.png'),
    loadTex(texLoader, 'bark_brown_02_diff_512.jpg'),
    loadTex(texLoader, 'bark_brown_02_nor_gl_512.jpg', THREE.NoColorSpace),
    loadTex(texLoader, 'v3-wing.png'),
  ]);
  if (pathTex) { pathTex.wrapS = pathTex.wrapT = THREE.RepeatWrapping; pathTex.repeat.set(1, 3.2); }
  if (waterSwirl) { waterSwirl.wrapS = waterSwirl.wrapT = THREE.RepeatWrapping; waterSwirl.repeat.set(2.2, 1.6); }
  if (waterNrm) { waterNrm.wrapS = waterNrm.wrapT = THREE.RepeatWrapping; waterNrm.repeat.set(4, 3); }
  if (causticsTex) { causticsTex.wrapS = causticsTex.wrapT = THREE.RepeatWrapping; causticsTex.repeat.set(6, 4); }
  [barkMap, barkNrm].forEach((t) => { if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } });

  /* 太陽方位：預設放在場景左前上方（逆光／側逆光），讓花瓣透光、樹縫出神光。?sun=角度 可調。 */
  const sunAz = THREE.MathUtils.degToRad(parseFloat(params.get('sun')) || -122);
  const sunEl = THREE.MathUtils.degToRad(parseFloat(params.get('sunel')) || 17);   // 黃金時刻低角度夕陽（HDRI 只剩雲層細節）
  const hdrSunDir = new THREE.Vector3(Math.cos(sunAz) * Math.cos(THREE.MathUtils.degToRad(48)), Math.sin(THREE.MathUtils.degToRad(48)), Math.sin(sunAz) * Math.cos(THREE.MathUtils.degToRad(48))).normalize();
  const sunDirW = new THREE.Vector3(Math.cos(sunAz) * Math.cos(sunEl), Math.sin(sunEl), Math.sin(sunAz) * Math.cos(sunEl)).normalize();
  const sunWorld = sunDirW.clone().multiplyScalar(104);
  const fxU = {
    uTime: { value: 0 },
    uSunV: { value: new THREE.Vector3(0, 1, 0) },
    uSunCol: { value: new THREE.Color(1.0, 0.86, 0.66) },
  };

  let hdrTex = null, hdrEnv = null, skyDome = null;
  /* 黃金時刻天空：地平線桃金 → 杏橘 → 玫瑰暮色 → 深藍紫天頂；低角度夕陽盤＋暖霾；雲層沿用 HDRI 的雲形但重新上色 */
  const f3 = (v) => v.x.toFixed(5) + ',' + v.y.toFixed(5) + ',' + v.z.toFixed(5);
  const sunsetSkyPatch = (sh) => {
    sh.vertexShader = 'varying vec3 vWd;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWd = (modelMatrix * vec4(transformed, 1.0)).xyz - cameraPosition;');
    sh.fragmentShader = 'varying vec3 vWd;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        vec3 c0 = diffuseColor.rgb;
        vec3 d = normalize(vWd);
        vec3 sd = vec3(${f3(sunDirW)});
        vec3 od = vec3(${f3(hdrSunDir)});
        float h = d.y;
        float hp = pow(clamp(h, 0.0, 1.0), 0.55);
        vec3 cHor = vec3(1.00, 0.68, 0.42);
        vec3 cLow = vec3(0.98, 0.60, 0.48);
        vec3 cRose = vec3(0.62, 0.36, 0.52);
        vec3 cZen = vec3(0.12, 0.16, 0.40);
        vec3 sky = mix(cHor, cLow, smoothstep(0.0, 0.18, hp));
        sky = mix(sky, cRose, smoothstep(0.15, 0.50, hp));
        sky = mix(sky, cZen, smoothstep(0.42, 0.95, hp));
        float mu = max(dot(d, sd), 0.0);
        vec2 dh = normalize(d.xz + 1e-4); vec2 sh2 = normalize(sd.xz);
        float az = max(dot(dh, sh2), 0.0);
        sky += vec3(1.0, 0.70, 0.36) * (pow(mu, 5.0) * 0.40 + pow(mu, 36.0) * 0.85);
        sky += vec3(1.0, 0.62, 0.30) * pow(az, 3.0) * exp(-max(h, 0.0) * 6.0) * 0.50;
        sky += vec3(0.95, 0.55, 0.42) * exp(-abs(h) * 14.0) * 0.18;
        float cl = smoothstep(0.30, 0.80, min(c0.r, 1.0)) * (1.0 - smoothstep(0.90, 0.985, dot(d, od))) * smoothstep(0.0, 0.10, h);
        vec3 cloudLit = mix(vec3(0.80, 0.44, 0.50), vec3(1.0, 0.80, 0.52), pow(az, 1.6));
        cloudLit = mix(cloudLit, vec3(0.60, 0.42, 0.62), smoothstep(0.30, 0.80, h) * 0.75);
        sky = mix(sky, cloudLit * (0.82 + 0.5 * c0.r * c0.r), cl * 0.62);
        sky += vec3(1.0, 0.86, 0.60) * smoothstep(0.9990, 0.99940, mu) * 12.0;
        diffuseColor.rgb = sky;
      }`);
  };
  if (high || mid) {
    try {
      let hdrUrl = BASE + 'kloofendal_48d_partly_cloudy_puresky_2k.hdr';
      try { hdrUrl = (await fxUrl('kloofendal_48d_partly_cloudy_puresky_2k.hdr')) || hdrUrl; } catch (e) { /* 直接讀檔 */ }
      hdrTex = await new RGBELoader().loadAsync(hdrUrl);
      keep(hdrTex);
      // HDRI 本身太陽在 u=0.5947；轉成球體天幕再轉到我們的太陽方位（r160 沒有 backgroundRotation）
      const rotY = 0.5947 * Math.PI * 2 - sunAz;
      const mkDome = (radius, intensity) => {
        const g = new THREE.SphereGeometry(radius, 64, 32); g.scale(-1, 1, 1);
        const m = new THREE.MeshBasicMaterial({ map: hdrTex, fog: false, depthWrite: false, toneMapped: true });
        m.onBeforeCompile = sunsetSkyPatch; m.customProgramCacheKey = () => 'v5sunsetsky';
        m.color.setScalar(intensity);
        const mesh = new THREE.Mesh(g, m); mesh.rotation.y = rotY; mesh.renderOrder = -10; mesh.frustumCulled = false;
        return mesh;
      };
      const envScene = new THREE.Scene();
      envScene.add(mkDome(50, 1.0));
      hdrEnv = pmrem.fromScene(envScene, 0.0, 0.1, 100).texture;
      keep(hdrEnv);
      skyDome = mkDome(780, 1.0);
      skyDome.name = 'beautySkyDome';
      skyDome.material.onBeforeCompile = sunsetSkyPatch;
      skyDome.material.customProgramCacheKey = () => 'v5sunsetsky';
      skyDome.onBeforeRender = (r, s, cam) => { skyDome.position.copy(cam.position); skyDome.updateMatrixWorld(); };
      scene.add(skyDome);
    } catch (e) { console.warn('HDRI 載入失敗，改用程序天空', e); }
  }

  /* ----- 隱藏夜景天空／改地面 ----- */
  const isPlazaObj = (o) => { let n = o; while (n) { if (n.name === 'outdoorPlaza') return true; n = n.parent; } return false; };
  streetClassic.traverse((o) => {
    if (isPlazaObj(o)) return;
    if (o.isPoints) o.visible = false;
    if (o.isMesh && o.material && o.material.side === THREE.BackSide && o.geometry && o.geometry.type === 'SphereGeometry') o.visible = false;
  });
  streetClassic.children.forEach((o) => {
    if (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry' && o.material && o.material.roughness > 0.7) {
      o.material.color.set(0x4a7a46);
      o.material.roughness = 0.92;
      o.material.metalness = 0.0;
      o.material.map = null;
      o.receiveShadow = true;
    }
  });
  if (cityGroup) cityGroup.visible = false;

  /* ----- 日光 ----- */
  if (moon) {
    moon.color.set(0xffb468);
    moon.intensity = high ? 4.4 : 3.2;
    moon.position.copy(sunWorld);
    moon.castShadow = high;
    if (high) {
      moon.shadow.mapSize.set(2048, 2048);
      moon.shadow.camera.near = 10;
      moon.shadow.camera.far = 220;
      moon.shadow.camera.left = -78;
      moon.shadow.camera.right = 78;
      moon.shadow.camera.top = 78;
      moon.shadow.camera.bottom = -78;
      moon.shadow.normalBias = 0.04;
      moon.shadow.bias = -0.00035;
    }
  }
  const hemi = scene.children.find((c) => c.isHemisphereLight);
  // v4b：記下正式版的室內燈光／環境，遊玩時還原（只在進場動畫與待機環景用特效版）
  const lookOrig = [], lookFx = [];
  const snapL = (L, arr) => { if (L) arr.push({ L, c: L.color ? L.color.clone() : null, g: L.groundColor ? L.groundColor.clone() : null, i: L.intensity }); };
  [hemi, hubLight, backL, backR, entL].forEach((L) => snapL(L, lookOrig));
  const envOrig = scene.environment, bgOrig = scene.background;
  if (hemi) { hemi.color.set(0x9a92dc); hemi.groundColor.set(0x9c6c4a); hemi.intensity = 0.9; }
  if (hubLight) hubLight.intensity = 18;
  if (backL) { backL.color.set(0xffd9a8); backL.intensity = 10; }
  if (backR) { backR.color.set(0xfff0c8); backR.intensity = 10; }
  if (entL) { entL.color.set(0xffe9c4); entL.intensity = 28; }

  if (hdrEnv) {
    scene.environment = hdrEnv;
    scene.background = skyDome ? null : hdrTex;
  } else {
    scene.background = new THREE.Color(0xe9a57c);
  }
  [hemi, hubLight, backL, backR, entL].forEach((L) => snapL(L, lookFx));
  const envFx = scene.environment;
  scene.fog = new THREE.FogExp2(0xe2a98e, (high || mid) ? 0.0030 : 0.0056);

  /* ----- 大樓材質 ----- */
  if (tower) {
    tower.traverse((o) => {
      const m = o.material;
      if (!m || !m.color) return;
      if (o.userData && o.userData.uk) { o.visible = false; return; }
      if (m.isMeshBasicMaterial) {
        const hex = m.color.getHex();
        if (m.color.b > 0.55 && m.color.g > 0.55 && m.color.r < 0.7) m.color.set(0xe8c56a);
        else if (hex === 0x3ef2ff || hex === 0x7fe8ff) m.color.set(0xe8c56a);
        if (o.scale && Math.min(o.scale.x, o.scale.z) < 0.22 && o.scale.y > 2) { o.visible = false; return; }
        return;
      }
      if (m.emissiveMap) {
        m.color.set(0x9ec9e6);
        m.metalness = 0.88;
        m.roughness = 0.08;
        m.envMapIntensity = 1.55;
        m.emissiveIntensity = 0.04;
        o.castShadow = true;
        o.receiveShadow = true;
      } else if (m.isMeshStandardMaterial) {
        const hex = m.color.getHex();
        if (hex === 0x1a2236 || hex === 0x2a3550) {
          m.color.set(0xe8dcc8);
          m.metalness = 0.42;
          m.roughness = 0.26;
          m.envMapIntensity = 1.05;
        }
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
  }

  /* ----- 佈景根 ----- */
  const dressing = new THREE.Group();
  dressing.name = 'beautyDressing';
  streetClassic.add(dressing);
  streetClassic.children.forEach((o) => {
    if (o === dressing) return;
    const isGround = o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters && o.geometry.parameters.width >= 200;
    const isSky = o.isMesh && o.material && o.material.side === THREE.BackSide;
    const isBull = o.isGroup && o.position && Math.abs(o.position.x + 9.5) < 0.3 && Math.abs(o.position.z - 9) < 0.3;
    const isPlaza = o.name === 'outdoorPlaza';
    if (isGround || isSky || isBull || isPlaza) return;
    o.visible = false;
  });

  /* ----- v4 宮殿化外觀：塔樓、洋蔥圓頂、金飾、拱廊、遠景城堡（全為程序幾何＋canvas 貼圖） ----- */
  const palace = new THREE.Group();
  palace.name = 'v4Palace';
  dressing.add(palace);
  const hsh = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const segR = high ? 28 : mid ? 20 : 14;
  function cvTex(w, h, draw, srgb = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t._g = g; t._canvas = c;
    return t;
  }
  // 石材＋拱窗（顏色）與窗內暖光（自發光）
  function drawArchWindows(g, w, h, glowOnly) {
    g.fillStyle = glowOnly ? '#000' : '#f3e7d6'; g.fillRect(0, 0, w, h);
    if (!glowOnly) {
      for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(150,120,90,0.10)'; g.fillRect(0, y, w, 1.5); }
      for (let y = 0; y < h; y += 16) for (let x = ((y / 16) % 2) * 20; x < w; x += 40) { g.fillStyle = 'rgba(150,120,90,0.07)'; g.fillRect(x, y, 1.5, 16); }
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${200 + Math.random() * 40},${170 + Math.random() * 40},${140 + Math.random() * 30},0.08)`; g.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 6, 2 + Math.random() * 4); }
    }
    const cols = 4, rows = 4;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const cx = (c + 0.5) * w / cols, top = r * h / rows + h / rows * 0.18, ww = w / cols * 0.42, hh = h / rows * 0.6;
      g.beginPath(); g.moveTo(cx - ww / 2, top + hh); g.lineTo(cx - ww / 2, top + ww / 2); g.arc(cx, top + ww / 2, ww / 2, Math.PI, 0); g.lineTo(cx + ww / 2, top + hh); g.closePath();
      if (glowOnly) {
        const lit = Math.random() < 0.7;
        const gr = g.createLinearGradient(0, top, 0, top + hh);
        gr.addColorStop(0, lit ? 'rgba(255,214,150,1)' : 'rgba(60,40,20,1)'); gr.addColorStop(1, lit ? 'rgba(255,170,90,0.8)' : 'rgba(30,20,10,1)');
        g.fillStyle = gr; g.fill();
      } else {
        const gr = g.createLinearGradient(0, top, 0, top + hh);
        gr.addColorStop(0, '#2c4a6e'); gr.addColorStop(1, '#16263c');
        g.fillStyle = gr; g.fill();
        g.lineWidth = 3; g.strokeStyle = '#c89b48'; g.stroke();
        g.fillStyle = '#e6d3b6'; g.fillRect(cx - ww / 2 - 4, top + hh, ww + 8, 5);
      }
    }
    if (!glowOnly) {
      g.fillStyle = '#d7b46a';
      for (let r = 1; r < rows; r++) g.fillRect(0, r * h / rows - 3, w, 4);
    }
  }
  const stoneTex = cvTex(256, 512, (g, w, h) => drawArchWindows(g, w, h, false));
  const stoneGlow = cvTex(256, 512, (g, w, h) => drawArchWindows(g, w, h, true));
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, map: stoneTex, roughness: 0.42, metalness: 0.06,
    emissive: 0xffffff, emissiveMap: stoneGlow, emissiveIntensity: 0.38, envMapIntensity: 1.15,
  });
  const stoneCache = new Map();
  function stoneFor(r, h) {
    const rx = Math.max(1, Math.round(2 * Math.PI * r / 5.5)), ry = Math.max(1, Math.round(h / 10));
    const key = rx + ':' + ry;
    if (!stoneCache.has(key)) {
      const m = stoneMat.clone();
      m.map = stoneTex.clone(); m.map.repeat.set(rx, ry); m.map.needsUpdate = true;
      m.emissiveMap = stoneGlow.clone(); m.emissiveMap.repeat.set(rx, ry); m.emissiveMap.needsUpdate = true;
      stoneCache.set(key, m);
    }
    return stoneCache.get(key);
  }
  const plainStone = new THREE.MeshStandardMaterial({ color: 0xf3e8d8, roughness: 0.40, metalness: 0.05, envMapIntensity: 1.1 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe2b864, metalness: 1.0, roughness: 0.24, envMapIntensity: 1.5 });
  const goldGlowM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.6, 0.75), toneMapped: true });
  // 青銅綠洋蔥圓頂＋金色肋條
  const domeTex = cvTex(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#7fd3c2'); gr.addColorStop(0.55, '#3f9e8f'); gr.addColorStop(1, '#2b6f69');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 10) for (let x = (y / 10 % 2) * 8; x < w; x += 16) { g.fillStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); g.arc(x, y, 6, 0, Math.PI); g.fill(); }
    g.fillStyle = '#e8c26a';
    for (let i = 0; i < 12; i++) g.fillRect(i * w / 12, 0, 5, h);
    g.fillRect(0, h - 10, w, 10);
  });
  const domeMat = new THREE.MeshPhysicalMaterial({ map: domeTex, metalness: 0.45, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25, envMapIntensity: 1.25 });
  const onionPts = [[0.0, 2.05], [0.06, 1.86], [0.22, 1.62], [0.55, 1.32], [0.9, 1.0], [1.04, 0.66], [0.98, 0.36], [0.82, 0.14], [0.74, 0.0]].map(([r, y]) => new THREE.Vector2(r, y));
  const onionGeo = new THREE.LatheGeometry(onionPts, segR);
  const coneGeo = new THREE.ConeGeometry(1, 2.6, segR);
  const cylGeo = new THREE.CylinderGeometry(1, 1, 1, segR, 1, true);
  const ringGeo = new THREE.TorusGeometry(1, 0.06, 6, segR);
  const ballGeo = new THREE.SphereGeometry(1, 12, 8);
  function spire(parent, x, y, z, s) {
    const sp = new THREE.Mesh(coneGeo, goldMat); sp.scale.set(0.09 * s, 0.9 * s, 0.09 * s); sp.position.set(x, y + 1.15 * s, z); parent.add(sp);
    const b = new THREE.Mesh(ballGeo, goldMat); b.scale.setScalar(0.16 * s); b.position.set(x, y + 0.2 * s, z); parent.add(b);
    const b2 = new THREE.Mesh(ballGeo, goldGlowM); b2.scale.setScalar(0.07 * s); b2.position.set(x, y + 2.35 * s, z); parent.add(b2);
  }
  function turret(parent, x, z, y0, h, r, { dome = 'onion', glow = true } = {}) {
    const body = new THREE.Mesh(cylGeo, glow ? stoneFor(r, h) : plainStone);
    body.scale.set(r, h, r); body.position.set(x, y0 + h / 2, z);
    body.castShadow = high; body.receiveShadow = high;
    parent.add(body);
    // 金色腰線與簷口
    const nRing = Math.max(2, Math.round(h / 6));
    for (let i = 1; i <= nRing; i++) {
      const rg = new THREE.Mesh(ringGeo, goldMat); rg.rotation.x = Math.PI / 2;
      rg.scale.set(r * 1.04, r * 1.04, r * 1.6); rg.position.set(x, y0 + h * i / nRing, z); parent.add(rg);
    }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.18, r * 1.02, 0.45, segR), plainStone); cap.position.set(x, y0 + h + 0.22, z); parent.add(cap);
    // 城垛（小方塊）
    const nb = Math.round(r * 7);
    for (let i = 0; i < nb; i++) {
      const a = i / nb * Math.PI * 2;
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.26 * r, 0.42, 0.22 * r), plainStone);
      m.position.set(x + Math.cos(a) * r * 1.12, y0 + h + 0.62, z + Math.sin(a) * r * 1.12); m.rotation.y = -a; parent.add(m);
    }
    const yd = y0 + h + 0.45;
    if (dome === 'onion') {
      const neck = new THREE.Mesh(cylGeo, plainStone); neck.scale.set(r * 0.82, 0.9, r * 0.82); neck.position.set(x, yd + 0.45, z); parent.add(neck);
      const dm = new THREE.Mesh(onionGeo, domeMat); dm.scale.set(r * 0.95, r * 1.15, r * 0.95); dm.position.set(x, yd + 0.9, z); dm.castShadow = high; parent.add(dm);
      spire(parent, x, yd + 0.9 + 2.05 * r * 1.15, z, Math.max(0.8, r * 0.9));
    } else {
      const cn = new THREE.Mesh(coneGeo, domeMat); cn.scale.set(r * 1.15, r * 1.3, r * 1.15); cn.position.set(x, yd + 1.3 * r * 1.3 * 0.5 + 0.2, z); parent.add(cn);
      spire(parent, x, yd + 2.6 * r * 1.3 * 0.5 + 0.2 + 0.6 * r, z, Math.max(0.7, r * 0.8));
    }
    // 窗光：一圈淡暖光（讓 bloom 抓到邊）
    return body;
  }
  // 1) 主樓四角塔樓（包住原本的裝甲角柱）
  [-1, 1].forEach((sx) => {
    turret(palace, sx * 10.4, 0.9, 0, 19.5, 2.0);
    turret(palace, sx * 10.4, -17.2, 0, 25.5, 1.8);
    // 第二、三層角樓
    turret(palace, sx * 8.6, -1.0, 30.6, 13.5, 1.15);
    turret(palace, sx * 6.6, -3.3, 52.6, 8.5, 0.85, { dome: 'cone' });
  });
  // 2) 各層肩部金色欄杆與尖飾
  [[30.6, 18.8, 16.4], [52.6, 15.6, 13.6], [68.4, 11.6, 10.4]].forEach(([y, w, d]) => {
    const cz = -8.2;
    const n = Math.round(w * 1.3);
    for (let i = 0; i <= n; i++) {
      const x = -w / 2 - 0.5 + (w + 1) * i / n;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.8, 6), goldMat); p.position.set(x, y + 1.35, cz + d / 2 + 0.55); palace.add(p);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.12, 0.18), goldMat); rail.position.set(0, y + 1.8, cz + d / 2 + 0.55); palace.add(rail);
  });
  // 3) 頂部大圓頂取代金字塔皇冠
  if (tower) {
    tower.traverse((o) => {
      const gp = o.geometry && o.geometry.parameters;
      if (o.isMesh && o.geometry.type === 'CylinderGeometry' && gp && gp.radialSegments === 4 && Math.abs(gp.radiusBottom - 6.6) < 0.01) o.visible = false;
    });
  }
  {
    const drum = new THREE.Mesh(cylGeo, stoneFor(4.2, 4.2)); drum.scale.set(4.2, 4.2, 4.2); drum.position.set(0, 71.4, -8.2); palace.add(drum);
    const r1 = new THREE.Mesh(ringGeo, goldMat); r1.rotation.x = Math.PI / 2; r1.scale.set(4.4, 4.4, 4); r1.position.set(0, 73.5, -8.2); palace.add(r1);
    const big = new THREE.Mesh(onionGeo, domeMat); big.scale.set(4.3, 4.8, 4.3); big.position.set(0, 73.5, -8.2); palace.add(big);
    spire(palace, 0, 73.5 + 2.05 * 4.8, -8.2, 2.6);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      turret(palace, Math.cos(a) * 5.6, -8.2 + Math.sin(a) * 5.6, 69.4, 2.2, 0.42, { dome: 'cone', glow: false });
    }
  }
  // 4) 入口拱廊：大理石柱＋金色柱頭＋拱圈（避開中央大門）
  {
    const colGeo = new THREE.CylinderGeometry(0.34, 0.4, 6.0, segR);
    const arcGeo = new THREE.TorusGeometry(1.0, 0.13, 8, segR, Math.PI);
    const xs = [-9.0, -7.0, -5.0, 5.0, 7.0, 9.0];
    xs.forEach((x) => {
      const c = new THREE.Mesh(colGeo, plainStone); c.position.set(x, 3.0, 0.75); c.castShadow = high; palace.add(c);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.35, 0.95), plainStone); base.position.set(x, 0.18, 0.75); palace.add(base);
      const capT = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.36, 0.42, segR), goldMat); capT.position.set(x, 6.1, 0.75); palace.add(capT);
    });
    [[-8, 1], [-6, 1], [6, 1], [8, 1]].forEach(([x]) => {
      const a = new THREE.Mesh(arcGeo, goldMat); a.position.set(x, 6.3, 0.75); a.scale.set(1, 0.9, 1); palace.add(a);
      const ag = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.035, 6, segR, Math.PI), goldGlowM); ag.position.set(x, 6.3, 0.8); ag.scale.set(1, 0.9, 1); palace.add(ag);
    });
    // 門框：兩根金柱＋上方光弧
    [-4.35, 4.35].forEach((x) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 6.2, segR), goldMat); c.position.set(x, 3.1, 3.45); palace.add(c);
    });
    const doorArc = new THREE.Mesh(new THREE.TorusGeometry(4.35, 0.12, 8, segR * 2, Math.PI), goldMat); doorArc.position.set(0, 6.25, 3.45); doorArc.scale.set(1, 0.32, 1); palace.add(doorArc);
    const doorGlow = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.04, 6, segR * 2, Math.PI), goldGlowM); doorGlow.position.set(0, 6.25, 3.5); doorGlow.scale.set(1, 0.3, 1); palace.add(doorGlow);
  }
  // 5) 遠景城堡群（Muse 那種童話城堡剪影）
  function castle(cx, cz, s, rotY) {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = rotY; g.scale.setScalar(s);
    const keepB = new THREE.Mesh(new THREE.BoxGeometry(7, 7, 5), stoneFor(1.0, 7)); keepB.position.set(0, 3.5, 0); g.add(keepB);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 4.6, 3.2, 4), domeMat); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.75); roof.position.set(0, 8.6, 0); g.add(roof);
    turret(g, -3.8, 2.2, 0, 10, 1.25);
    turret(g, 3.8, 2.2, 0, 8.5, 1.05, { dome: 'cone' });
    turret(g, -2.4, -2.6, 0, 13.5, 1.4);
    turret(g, 2.6, -2.4, 0, 11.5, 1.0, { dome: 'cone' });
    turret(g, 0, -0.5, 7, 7.5, 0.9);
    palace.add(g);
    return g;
  }
  castle(-44, -30, 1.25, 0.5);
  castle(48, -34, 1.1, -0.6);
  if (high || mid) { castle(-62, 4, 1.0, 1.1); castle(64, 2, 0.95, -1.2); }
  // 塔身玻璃：較暖的珍珠藍，降低「純玻璃盒」感
  if (tower) {
    tower.traverse((o) => {
      const m = o.material;
      if (o.isMesh && m && m.emissiveMap && m.isMeshStandardMaterial) {
        m.color.set(0xc7dcec); m.metalness = 0.72; m.roughness = 0.12; m.envMapIntensity = 1.35;
        m.emissive && m.emissive.set(0xffd9a8); m.emissiveIntensity = 0.12;
      }
    });
  }

  /* ----- v6 金融大樓外觀：落地窗幕牆＋指數跑馬燈（程式生成 canvas，單一材質）
     深藍灰低反射玻璃、淡金窗框、每層樓板線、少量暖白窗光；跑馬燈 v10：華爾街長橫黑底 LED 行情帶，多檔連續向左捲；台股＋美股真實收盤／漲跌（或資料更新中）；「非投資建議」獨立固定在樓名下橫樑。 */
  let glassTex = null, glassMat = null, tickerTexs = [], ledAnimOn = true, tickerState = null;
  const PANE = 3.2;             // 一格窗寬（世界單位）
  const TILE_P = 8, TILE_F = 4; // 一張貼圖 8 格寬 × 4 層高
  const PX = 128;               // 每格像素
  if (tower) {
    // 透光窗格：內凹玻璃面＋金框進深，暖窗光更密，不做扁一塊深藍
    const glassC = cvTex(TILE_P * PX, TILE_F * PX, (g, w, h) => {
      for (let f = 0; f < TILE_F; f++) for (let p = 0; p < TILE_P; p++) {
        const x0 = p * PX, y0 = f * PX;
        const v = hsh(p * 3.1 + f * 7.7 + 2.3);
        const lift = v * 14;
        // 外框底
        g.fillStyle = '#1a2a44'; g.fillRect(x0, y0, PX, PX);
        // 內凹玻璃（留邊＝進深感）
        const inset = 10;
        const gr = g.createLinearGradient(x0, y0, x0, y0 + PX);
        gr.addColorStop(0, `rgb(${Math.min(255, 248 + lift * 0.4)},${176 + lift * 1.2},${112 + lift})`);
        gr.addColorStop(0.42, `rgb(${196 + lift * 0.8},${112 + lift},${108 + lift})`);
        gr.addColorStop(1, `rgb(${78 + lift},${72 + lift},${122 + lift})`);
        g.fillStyle = gr; g.fillRect(x0 + inset, y0 + inset, PX - inset * 2, PX - inset * 2 - 18);
        // 高光斜面
        g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x0 + inset, y0 + inset, PX - inset * 2, 5);
        g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x0 + inset, y0 + inset, 4, PX - inset * 2 - 18);
        // 樓板窗台＋淡金線
        g.fillStyle = '#152238'; g.fillRect(x0, y0 + PX - 22, PX, 22);
        g.fillStyle = '#e6d4a0'; g.fillRect(x0, y0 + PX - 26, PX, 4);
      }
      g.fillStyle = '#d4c49a';
      for (let p = 0; p <= TILE_P; p++) g.fillRect(p * PX - 5, 0, 10, h);
      for (let f = 0; f <= TILE_F; f++) { g.fillStyle = '#a88c4a'; g.fillRect(0, f * PX - 7, w, 14); g.fillStyle = '#f0e0b0'; g.fillRect(0, f * PX - 7, w, 3); }
    });
    const glowC = cvTex(TILE_P * PX, TILE_F * PX, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      for (let f = 0; f < TILE_F; f++) for (let p = 0; p < TILE_P; p++) {
        // 約 42% 窗格有暖光，透光感
        if (hsh(p * 5.9 + f * 13.1 + 4.4) > 0.56) continue;
        const x0 = p * PX + 12, y0 = f * PX + 12;
        const gr = g.createLinearGradient(0, y0, 0, y0 + PX - 40);
        gr.addColorStop(0, 'rgba(255,226,168,0.9)'); gr.addColorStop(1, 'rgba(255,176,98,0.28)');
        g.fillStyle = gr; g.fillRect(x0, y0, PX - 24, PX - 40);
      }
    });
    glassTex = glassC; glassTex.anisotropy = 8;
    glowC.anisotropy = 4;
    glassMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, map: glassTex, metalness: 0.30, roughness: 0.16, envMapIntensity: 1.25,
      emissive: 0xffd9a0, emissiveMap: glowC, emissiveIntensity: 0.90,
    });
    keep(glassMat); keep(glassTex); keep(glowC);
    // 每個樓層外殼：UV 依實際尺寸取整格數（寬 = 整數窗格、高 = 整數樓層），框線在每面對齊
    const faceDims = (w, h, d) => [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; // px,nx,py,ny,pz,nz
    tower.traverse((o) => {
      const m = o.material;
      if (!(o.isMesh && m && m.emissiveMap && m.isMeshStandardMaterial && o.geometry && o.geometry.type === 'BoxGeometry')) return;
      const geo = o.geometry.clone();
      const uv = geo.getAttribute('uv');
      const dims = faceDims(o.scale.x, o.scale.y, o.scale.z);
      const nFloor = Math.max(1, Math.round(o.scale.y / 3.4));
      for (let f = 0; f < 6; f++) {
        const [fw] = dims[f];
        const nP = Math.max(1, Math.round(fw / PANE));
        const side = (f === 0 || f === 1 || f === 4 || f === 5);
        const su = side ? nP / TILE_P : 0.0001, sv = side ? nFloor / TILE_F : 0.0001;
        for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); }
      }
      uv.needsUpdate = true;
      o.geometry = geo; keep(geo);
      o.material = glassMat; o.castShadow = false; o.receiveShadow = true;
    });
    // 指數跑馬燈 v10：華爾街／紐交所長橫黑色 LED 行情帶。
    // 放在大門拱券上方、樓名與上層窗戶之間的腰線，橫跨正面樓寬（不縮進拱門）。
    // 多檔同一條帶連續向左捲；指數清單固定為台股＋美股五檔，不用舊快照。
    // 「非投資建議」只留樓名下方橫樑，不進跑馬燈。低動態停捲，畫面仍可見多檔。
    {
      const UP = '#ff9a9a', DN = '#7af0b6', WH = '#f6f1e4', GOLD = '#f3d27a', AMB = '#ffd78a', DATEC = '#f3e0a8';
      const ROWS = [
        { name: '加權指數', symbol: '^TWII', close: null, ch: null, pct: null, date: null, dir: null },
        { name: '那斯達克綜合指數', symbol: '^IXIC', close: null, ch: null, pct: null, date: null, dir: null },
        { name: '標普500', symbol: '^GSPC', close: null, ch: null, pct: null, date: null, dir: null },
        { name: '道瓊', symbol: '^DJI', close: null, ch: null, pct: null, date: null, dir: null },
        { name: '費城半導體', symbol: '^SOX', close: null, ch: null, pct: null, date: null, dir: null },
      ];
      const FNT = (px, wgt) => `${wgt || 800} ${px}px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif`;
      const fmtNum = (n, d = 2) => Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
      const rowsToItems = (rows) => rows.map((r) => {
        const title = `${r.name}（${r.symbol}）`;
        if (!r.close) return { title, name: r.name, symbol: r.symbol, quote: '資料更新中', date: '', dir: null, src: r.src || null, stale: !!r.stale, lastDate: r.date || '' };
        const arrow = r.dir === 'up' ? '▲' : r.dir === 'down' ? '▼' : '－';
        return { title, name: r.name, symbol: r.symbol, quote: `${r.close}  ${arrow}${r.ch}（${r.pct}）`, date: r.date || '', dir: r.dir, src: r.src || null, stale: false };
      });
      // 新鮮度：每檔收盤日（台北日曆）距今超過 TICKER_MAX_AGE_DAYS 個曆日就不顯示數字，改「資料更新中」
      const TICKER_MAX_AGE_DAYS = 4;
      let tickerNowOverride = null; // 預覽鉤子：模擬「今天」，不寫存檔
      const tpeToday = () => tickerNowOverride || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
      const normDate = (d) => {
        if (!d) return null;
        const m = String(d).match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
        if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
        const m2 = String(d).match(/^(\d{1,2})\/(\d{1,2})\/(\d{2})\b/); // CNBC 12/04/26
        if (m2) return `20${m2[3]}-${m2[1].padStart(2, '0')}-${m2[2].padStart(2, '0')}`;
        return null;
      };
      const ageDays = (iso) => {
        const a = Date.parse(iso + 'T00:00:00Z'), b = Date.parse(tpeToday() + 'T00:00:00Z');
        return Number.isFinite(a) && Number.isFinite(b) ? Math.round((b - a) / 86400000) : Infinity;
      };
      const isFresh = (q) => !!(q && q.close && q.dateISO && ageDays(q.dateISO) <= TICKER_MAX_AGE_DAYS && ageDays(q.dateISO) >= -1);
      const quoteCache = {}; // symbol -> 最近抓到的報價（含來源），新鮮度每次重繪重新判斷
      const applyQuote = (row, q) => {
        if (!isFresh(q)) {
          row.close = null; row.ch = null; row.pct = null; row.date = q && q.dateISO ? q.dateISO.replace(/-/g, '/') : null; row.dir = null; row.src = q ? q.src : null; row.stale = !!q;
          return;
        }
        row.close = q.close; row.ch = q.ch; row.pct = q.pct; row.date = q.dateISO.replace(/-/g, '/'); row.dir = q.dir; row.src = q.src; row.stale = false;
      };
      const signed = (s) => { const t = String(s || '').trim(); return !t ? null : /^[+-]/.test(t) ? t : `+${t}`; };
      const dirOf = (chTxt) => { const v = parseFloat(String(chTxt || '').replace(/,/g, '')); return !Number.isFinite(v) ? null : v > 0 ? 'up' : v < 0 ? 'down' : 'flat'; };
      const CNBC_SYM = { '^TWII': '.TWII', '^IXIC': '.IXIC', '^GSPC': '.SPX', '^DJI': '.DJI', '^SOX': '.SOX' };
      const loadCnbc = async () => {
        const out = {};
        const syms = ROWS.map((r) => CNBC_SYM[r.symbol]).join('|');
        const url = `https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol?symbols=${encodeURIComponent(syms)}&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=1&output=json`;
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) return out;
        const d = await res.json();
        const list = (d && d.FormattedQuoteResult && d.FormattedQuoteResult.FormattedQuote) || [];
        list.forEach((q) => {
          const sym = Object.keys(CNBC_SYM).find((k) => CNBC_SYM[k] === q.symbol);
          if (!sym || q.code !== 0 || !q.last) return;
          const lastN = parseFloat(String(q.last).replace(/,/g, ''));
          if (!Number.isFinite(lastN)) return;
          const ch = signed(q.change);
          out[sym] = { close: fmtNum(lastN), ch, pct: signed(q.change_pct), dateISO: normDate(q.last_time) || normDate(q.last_timedate), dir: dirOf(ch), src: 'cnbc' };
        });
        return out;
      };
      const parseYahooChart = (json) => {
        const r = json && json.chart && json.chart.result && json.chart.result[0];
        if (!r) return null;
        const ts = r.timestamp || [];
        const closes = (((r.indicators || {}).quote || [])[0] || {}).close || [];
        const pairs = [];
        for (let i = 0; i < ts.length; i++) if (Number.isFinite(closes[i])) pairs.push([ts[i], closes[i]]);
        if (!pairs.length) return null;
        const [t, close] = pairs[pairs.length - 1];
        const prev = pairs.length > 1 ? pairs[pairs.length - 2][1] : null;
        let ch = null, pct = null, dir = null;
        if (Number.isFinite(prev) && prev !== 0) {
          ch = close - prev;
          pct = (ch / prev) * 100;
          dir = ch > 0.0005 ? 'up' : ch < -0.0005 ? 'down' : 'flat';
        }
        const dateISO = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t * 1000));
        return {
          close: fmtNum(close),
          ch: ch == null ? null : `${ch > 0 ? '+' : ''}${fmtNum(ch)}`,
          pct: pct == null ? null : `${pct > 0 ? '+' : ''}${pct.toFixed(2)}%`,
          dateISO, dir, src: 'yahoo',
        };
      };
      const loadYahoo = async (sym) => {
        for (const host of ['query1', 'query2']) {
          try {
            const res = await fetch(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=1d&range=10d`, { cache: 'no-store' });
            if (!res.ok) continue;
            const parsed = parseYahooChart(await res.json());
            if (parsed && parsed.close) return parsed;
          } catch (e) { /* try next */ }
        }
        return null;
      };
      const loadFile = async () => {
        const out = {};
        try {
          const res = await fetch(`./data/ticker-quotes.json?t=${Date.now()}`, { cache: 'no-store' });
          if (!res.ok) return out;
          const data = await res.json();
          (data.quotes || []).forEach((q) => {
            if (q && q.symbol && q.close) out[q.symbol] = { close: q.close, ch: q.ch, pct: q.pct, dateISO: normDate(q.date), dir: q.dir, src: 'file' };
          });
        } catch (e) { /* ignore */ }
        return out;
      };
      // 來源順序：CNBC（GitHub Pages 實測可跨網域）→ Yahoo（本機可、線上通常被 CORS 擋）→ 同域備援檔。
      // 每檔各自挑「新鮮的」最新來源；全部不新鮮就顯示「資料更新中」，不拿舊數字充最新。
      const loadTickerQuotes = async () => {
        let cnbc = {};
        try { cnbc = await loadCnbc(); } catch (e) { cnbc = {}; }
        const need = ROWS.filter((r) => !isFresh(cnbc[r.symbol])).map((r) => r.symbol);
        const yahoo = {};
        await Promise.all(need.map(async (sym) => { const q = await loadYahoo(sym); if (q) yahoo[sym] = q; }));
        const file = ROWS.some((r) => !isFresh(cnbc[r.symbol]) && !isFresh(yahoo[r.symbol])) ? await loadFile() : {};
        ROWS.forEach((r) => {
          const pick = [cnbc[r.symbol], yahoo[r.symbol], file[r.symbol]].find(isFresh)
            || [cnbc[r.symbol], yahoo[r.symbol], file[r.symbol]].find(Boolean) || null;
          if (pick) quoteCache[r.symbol] = pick; else delete quoteCache[r.symbol];
        });
        ROWS.forEach((row) => applyQuote(row, quoteCache[row.symbol] || null));
        const used = [...new Set(ROWS.filter((r) => r.close).map((r) => r.src))];
        tickerSource = used.length ? used.join('+') : 'none';
        return ROWS;
      };
      const reapplyFreshness = () => { ROWS.forEach((row) => applyQuote(row, quoteCache[row.symbol] || null)); };

      const paintTape = (g, w, h, items) => {
        g.fillStyle = '#050505'; g.fillRect(0, 0, w, h);
        // 極淡掃描線，LED 感但不髒
        g.fillStyle = 'rgba(255,220,150,0.035)';
        for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
        const rail = 8;
        g.fillStyle = '#c9a24a'; g.fillRect(0, 0, w, rail); g.fillRect(0, h - rail, w, rail);
        g.fillStyle = 'rgba(255,236,190,0.55)'; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2);
        const midY = h * 0.52;
        const namePx = 58, quotePx = 54, gap = 36, pad = 28;
        const widths = items.map((it) => {
          g.font = FNT(namePx, 800);
          const nW = g.measureText(`${it.name}  ${it.symbol}`).width;
          g.font = FNT(quotePx, 700);
          const qW = g.measureText(it.date ? `${it.quote}   ${it.date}` : it.quote).width;
          return pad + Math.max(nW, qW) + pad;
        });
        const sepW = 52;
        const loopPx = widths.reduce((a, b) => a + b, 0) + items.length * sepW;
        const drawItem = (it, x0, width) => {
          const x = x0 + pad;
          g.textAlign = 'left'; g.textBaseline = 'middle';
          g.font = FNT(namePx, 800);
          g.fillStyle = AMB; g.fillText(it.name, x, h * 0.34);
          const nw = g.measureText(it.name + '  ').width;
          g.font = FNT(Math.round(namePx * 0.92), 700);
          g.fillStyle = WH; g.fillText(it.symbol, x + nw, h * 0.34);
          g.font = FNT(quotePx, 700);
          g.fillStyle = it.dir === 'up' ? UP : it.dir === 'down' ? DN : GOLD;
          g.fillText(it.quote, x, h * 0.70);
          if (it.date) {
            const qw = g.measureText(it.quote + '   ').width;
            g.fillStyle = DATEC;
            g.fillText(it.date, x + qw, h * 0.70);
          }
          // 分隔：琥珀金菱形
          const sx = x0 + width + sepW * 0.5;
          g.fillStyle = '#e8c56a';
          g.beginPath();
          g.moveTo(sx, midY - 16); g.lineTo(sx + 7, midY); g.lineTo(sx, midY + 16); g.lineTo(sx - 7, midY);
          g.closePath(); g.fill();
          g.fillStyle = 'rgba(255,236,190,0.9)';
          g.beginPath(); g.arc(sx, midY, 2.6, 0, Math.PI * 2); g.fill();
        };
        let copies = 1;
        if (loopPx > 0) copies = Math.max(2, Math.ceil(w / loopPx) + 1);
        for (let c = 0; c < copies; c++) {
          let x = c * loopPx;
          items.forEach((it, i) => {
            if (x > w + 8) return;
            drawItem(it, x, widths[i]);
            x += widths[i] + sepW;
          });
        }
        return { loopPx: Math.max(1, loopPx), itemWidths: widths, sepW };
      };

      const TAPE_W = 8192, TAPE_H = 256;
      let tickerSource = 'pending';
      let tickerItems = rowsToItems(ROWS);
      let tickerLayout = { loopPx: TAPE_W / 2, itemWidths: [], sepW: 52 };
      let tickerScroll = 0; // pixels
      const tapeTex = cvTex(TAPE_W, TAPE_H, (g, w, h) => {
        tickerLayout = paintTape(g, w, h, tickerItems);
      });
      tapeTex.wrapS = THREE.RepeatWrapping;
      tapeTex.wrapT = THREE.ClampToEdgeWrapping;
      tapeTex.userData = { kind: 'tape', g: tapeTex._g, items: tickerItems };
      keep(tapeTex);

      const syncTapeUV = () => {
        const loopPx = tickerLayout.loopPx || (TAPE_W / 2);
        tickerTexs.forEach((tx) => {
          const vis = tx.userData && tx.userData.visPx ? tx.userData.visPx : TAPE_W * 0.55;
          tx.wrapS = THREE.RepeatWrapping;
          tx.repeat.set(vis / TAPE_W, 1);
          tx.offset.set(((tickerScroll % loopPx) + loopPx) % loopPx / TAPE_W, 0);
          tx.needsUpdate = true;
        });
      };
      const redrawTape = () => {
        const g = tapeTex._g; if (!g) return;
        tickerItems = rowsToItems(ROWS);
        tapeTex.userData.items = tickerItems;
        tickerLayout = paintTape(g, TAPE_W, TAPE_H, tickerItems);
        tapeTex.needsUpdate = true;
        tickerTexs.forEach((tx) => { tx.userData.items = tickerItems; tx.needsUpdate = true; });
        syncTapeUV();
      };

      // 避開與長帶相交的舊 V 形面甲
      tower.traverse((o) => {
        if (o.isMesh && Math.abs(o.position.y - 11.4) < 0.08 && Math.abs(Math.abs(o.position.x) - 2.2) < 0.08) o.visible = false;
      });
      // Logo 上移，避免壓到腰線行情帶
      tower.traverse((o) => {
        if (o.isMesh && Math.abs(o.position.y - 11.15) < 0.08 && Math.abs(o.position.x) < 0.08) o.position.y = 13.55;
      });

      const addBand = (y, z, w, h) => {
        const visPx = (w / Math.max(0.001, h)) * TAPE_H;
        const tx = tapeTex.clone();
        tx.userData = { kind: 'tape', visPx, items: tickerItems };
        tx.wrapS = THREE.RepeatWrapping;
        tx.wrapT = THREE.ClampToEdgeWrapping;
        keep(tx);
        tickerTexs.push(tx);
        const tm = new THREE.MeshBasicMaterial({ map: tx, toneMapped: false, fog: false }); keep(tm);
        const pl = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h)), tm);
        pl.position.set(0, y, z); pl.renderOrder = 3; pl.name = 'tickerBand';
        tower.add(pl);
        // 黑底燈槽＋淡金上下框，像嵌在樓層腰線的電子行情帶
        const tray = new THREE.Mesh(keep(new THREE.BoxGeometry(w + 0.18, h + 0.16, 0.16)), new THREE.MeshStandardMaterial({
          color: 0x0a0a0a, metalness: 0.55, roughness: 0.38, envMapIntensity: 0.4,
        }));
        keep(tray.material);
        tray.position.set(0, y, z - 0.09); tray.renderOrder = 2; tower.add(tray);
        const lipMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.86, 0.68, 0.36).multiplyScalar(0.95), toneMapped: false, fog: false }); keep(lipMat);
        [[h / 2 + 0.07, 0.045], [-(h / 2 + 0.07), 0.045]].forEach(([ly, lh]) => {
          const lip = new THREE.Mesh(keep(new THREE.BoxGeometry(w + 0.22, lh, 0.18)), lipMat);
          lip.position.set(0, y + ly, z - 0.02); lip.renderOrder = 4; tower.add(lip);
        });
        // 兩端金框收尾（無文字）
        [-1, 1].forEach((s) => {
          const cap = new THREE.Mesh(keep(new THREE.BoxGeometry(0.08, h + 0.18, 0.2)), lipMat);
          cap.position.set(s * (w / 2 + 0.06), y, z - 0.02); cap.renderOrder = 4; tower.add(cap);
        });
        return pl;
      };
      // 大門腰線：橫跨正面玻璃寬，兩端收在角塔內側，不擋樓名／警語／門口
      addBand(10.30, 0.52, 16.5, 0.88);
      // 中段、頂段同樣做成細長行情帶，寬度對齊該層可見面
      addBand(32.90, -0.85, 13.8, 0.78);
      addBand(66.10, -2.50, 10.2, 0.70);
      syncTapeUV();

      // 固定「非投資建議」：貼在樓名下方橫樑／雨遮一線（牆面），不掛大廳正中擋目錄
      {
        const discTex = cvTex(1024, 192, (g, w, h) => {
          g.fillStyle = '#0a1220'; g.fillRect(0, 0, w, h);
          g.strokeStyle = '#e8d090'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
          g.fillStyle = '#f3d27a';
          g.font = '900 96px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('非投資建議', w / 2, h / 2 + 4);
        });
        discTex.wrapS = discTex.wrapT = THREE.ClampToEdgeWrapping; keep(discTex);
        const dm = new THREE.MeshBasicMaterial({ map: discTex, toneMapped: false, fog: false }); keep(dm);
        const dpl = new THREE.Mesh(keep(new THREE.PlaneGeometry(4.2, 0.52)), dm);
        dpl.position.set(0, 6.48, 0.46); dpl.renderOrder = 5; tower.add(dpl);
      }
      const neon = new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.05, 6, segR * 2, Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.92, 0.78, 0.42).multiplyScalar(0.95) }));
      neon.position.set(0, 6.25, 3.6); neon.scale.set(1, 0.3, 1); keep(neon.material); keep(neon.geometry); dressing.add(neon);

      const refreshQuotes = () => loadTickerQuotes().then(() => { redrawTape(); }).catch(() => { reapplyFreshness(); redrawTape(); });
      refreshQuotes();
      setInterval(() => { if (!document.hidden) refreshQuotes(); }, 6 * 60 * 60 * 1000);
      // 預覽／驗證鉤子：模擬今天日期檢查新鮮度（不寫存檔、不種假資料）；傳 null 還原
      window.__niumaTicker = {
        setNow(iso) { tickerNowOverride = iso ? normDate(iso) : null; reapplyFreshness(); redrawTape(); return this.snapshot(); },
        refresh() { return refreshQuotes(); },
        maxAgeDays: TICKER_MAX_AGE_DAYS,
        snapshot() { return { source: tickerSource, today: tpeToday(), rows: ROWS.map((r) => ({ symbol: r.symbol, close: r.close, date: r.date, src: r.src, stale: !!r.stale })) }; },
      };

      // 給 tickLed / 預覽鉤子用的共用狀態
      tickerState = { redrawTape, syncTapeUV, get loopPx() { return tickerLayout.loopPx; }, get items() { return tickerItems; }, get source() { return tickerSource; }, get scroll() { return tickerScroll; }, set scroll(v) { tickerScroll = v; } };
    }
  }

  let tickLastT = 0;
  function tickLed(t) {
    if (!tickerTexs.length || !tickerState) return;
    const dt = tickLastT ? Math.min(0.08, Math.max(0, t - tickLastT)) : 0;
    tickLastT = t;
    if (!ledAnimOn) { tickerState.syncTapeUV(); return; }
    // 約 72 px/s，一個完整循環約 30 秒，特寫時足夠讀完兩檔
    tickerState.scroll += 72 * dt;
    tickerState.syncTapeUV();
  }

  /* ----- 鏡面水面：倒影扭曲、光斑、焦散 ----- */
  const reflSize = high ? 1024 : mid ? 512 : 256;
  const water = new Reflector(new THREE.PlaneGeometry(96, 70), {
    clipBias: 0.003,
    textureWidth: reflSize,
    textureHeight: Math.round(reflSize * 0.65),
    color: 0x6ec8dc,
    multisample: high ? 4 : 0,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.02, 22);
  water.name = 'beautyWater';
  dressing.add(water);

  const waterU = { uTime: { value: 0 }, uNormalMap: { value: waterNrm }, uDistort: { value: high ? 0.030 : 0.022 }, uSunDir: { value: sunDirW.clone() }, uFogCol: { value: new THREE.Color(0xe2a98e) }, uFogD: { value: 0.0030 } };
  water.material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterU.uTime;
    shader.uniforms.uNormalMap = waterU.uNormalMap;
    shader.uniforms.uDistort = waterU.uDistort;
    shader.uniforms.uSunDir = waterU.uSunDir; shader.uniforms.uFogCol = waterU.uFogCol; shader.uniforms.uFogD = waterU.uFogD;
    shader.vertexShader = shader.vertexShader
      .replace('#include <logdepthbuf_pars_vertex>', 'varying vec3 vW;\n#include <logdepthbuf_pars_vertex>')
      .replace('vUv = textureMatrix * vec4( position, 1.0 );', 'vUv = textureMatrix * vec4( position, 1.0 );\n vW = (modelMatrix * vec4(position, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <logdepthbuf_pars_fragment>', `
        #include <logdepthbuf_pars_fragment>
        uniform float uTime;
        uniform float uDistort;
        uniform sampler2D uNormalMap;
        uniform vec3 uSunDir; uniform vec3 uFogCol; uniform float uFogD; varying vec3 vW;
      `)
      .replace('vec4 base = texture2DProj( tDiffuse, vUv );\n\t\t\tgl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );', `
        vec2 wp = vW.xz;
        float T = uTime;
        vec3 n1 = texture2D(uNormalMap, wp * 0.035 + vec2(T * 0.010, T * 0.007)).xyz * 2.0 - 1.0;
        vec3 n2 = texture2D(uNormalMap, wp * 0.09 - vec2(T * 0.016, -T * 0.011)).xyz * 2.0 - 1.0;
        vec3 n3 = texture2D(uNormalMap, wp * 0.26 + vec2(-T * 0.028, T * 0.022)).xyz * 2.0 - 1.0;
        vec3 n4 = texture2D(uNormalMap, wp * 0.71 + vec2(T * 0.047, -T * 0.039)).xyz * 2.0 - 1.0;
        // 有機行進波：三組方向不同的長波（網域扭曲），帶出波峰／波谷
        vec2 qq = wp + vec2(sin(wp.y * 0.21 + T * 0.35), cos(wp.x * 0.17 - T * 0.30)) * 1.4;
        vec2 sw = vec2(0.0); float hgt = 0.0; float ph;
        ph = dot(qq, vec2(0.62, 0.31)) * 1.9 - T * 0.9;  sw += vec2(0.62, 0.31) * cos(ph) * 0.55; hgt += sin(ph) * 0.50;
        ph = dot(qq, vec2(-0.35, 0.70)) * 2.6 - T * 1.15; sw += vec2(-0.35, 0.70) * cos(ph) * 0.40; hgt += sin(ph) * 0.35;
        ph = dot(qq, vec2(0.80, -0.45)) * 3.9 - T * 1.6;  sw += vec2(0.80, -0.45) * cos(ph) * 0.28; hgt += sin(ph) * 0.22;
        float dist = length(cameraPosition - vW);
        float fineAmt = exp(-dist * 0.018);
        vec2 rip = n1.xy * 0.45 + n2.xy * 0.30 + n3.xy * 0.22 + sw * 0.22;
        vec2 ripF = rip + n4.xy * 0.16 * fineAmt;
        vec3 V = (cameraPosition - vW) / max(dist, 1e-3);
        vec3 N = normalize(vec3(rip.x * 0.30, 1.0, rip.y * 0.30));
        vec3 Nf = normalize(vec3(ripF.x * 0.34, 1.0, ripF.y * 0.34));
        vec4 uv2 = vUv;
        uv2.xy += rip * uDistort * vUv.w * (0.35 + 0.65 * exp(-dist * 0.03));
        vec3 refl = texture2DProj( tDiffuse, uv2 ).rgb;
        float cosT = clamp(dot(N, V), 0.0, 1.0);
        float f0 = pow(1.0 - cosT, 5.0);
        float fres = clamp(0.40 + f0 * 0.62, 0.0, 1.0);
        float sh = smoothstep(4.0, 40.0, length(wp - vec2(0.0, 16.0)));
        // 深青翡翠水體：波谷深、淺處偏翠
        vec3 shallow = vec3(0.045, 0.36, 0.31);
        vec3 deep = vec3(0.012, 0.16, 0.19);
        vec3 body = mix(shallow, deep, sh);
        float crest = smoothstep(0.15, 1.05, hgt);
        float trough = smoothstep(0.1, -0.9, hgt);
        body *= 1.0 - trough * 0.30;
        body += vec3(0.05, 0.12, 0.07) * max(0.0, rip.x + rip.y) * (1.0 - sh);
        // 波峰吃到夕陽：琥珀／蜜桃暖光
        float toSun = max(dot(normalize(V.xz + 1e-4), normalize(-uSunDir.xz)), 0.0);
        body += vec3(1.0, 0.56, 0.24) * crest * (0.05 + 0.20 * pow(toSun, 2.0));
        vec3 col = mix(body, refl * vec3(1.05, 0.98, 0.92) * 1.08, fres);
        // 太陽波光：細碎 wavelets（銳）＋中寬光斑＋整條金色光路
        vec3 H = normalize(uSunDir + V);
        float nh = max(dot(Nf, H), 0.0);
        float tw = 0.62 + 0.38 * sin(T * 3.7 + dot(wp, vec2(12.9, 7.3)));
        float spec = pow(nh, 1900.0) * 16.0 * tw + pow(nh, 380.0) * 2.4 + pow(nh, 70.0) * 0.32;
        vec3 R = reflect(-V, vec3(0.0, 1.0, 0.0));
        float mu = max(dot(R, uSunDir), 0.0);
        float path = pow(mu, 260.0) * 0.55 + pow(mu, 28.0) * 0.12;
        path *= 0.55 + 0.45 * smoothstep(-0.6, 0.8, n2.x + n3.y);
        col += vec3(1.0, 0.76, 0.42) * spec + vec3(1.0, 0.62, 0.30) * path;
        float glint = pow(max(0.0, n3.x * 0.5 + n3.y * 0.86), 12.0) * exp(-dist * 0.02) * (0.35 + 0.65 * pow(toSun, 1.5));
        col += vec3(1.0, 0.82, 0.55) * glint * 0.75;
        col = mix(col, uFogCol, 1.0 - exp(-dist * dist * uFogD * uFogD));
        gl_FragColor = vec4(col, 1.0);
      `);
  };
  water.material.needsUpdate = true;

  const swirlMat = new THREE.MeshPhysicalMaterial({
    map: waterSwirl,
    transparent: true,
    opacity: 0.28,
    roughness: 0.10,
    metalness: 0.18,
    envMapIntensity: 1.55,
    depthWrite: false,
  });
  const swirlPlane = new THREE.Mesh(new THREE.PlaneGeometry(96, 70), swirlMat);
  swirlPlane.rotation.x = -Math.PI / 2;
  swirlPlane.position.set(0, 0.045, 22);
  dressing.add(swirlPlane);

  const caustMat = new THREE.MeshBasicMaterial({
    map: causticsTex, color: 0xfff3c8, transparent: true, opacity: high ? 0.28 : 0.18,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const caustPlane = new THREE.Mesh(new THREE.PlaneGeometry(80, 56), caustMat);
  caustPlane.rotation.x = -Math.PI / 2;
  caustPlane.position.set(0, 0.06, 20);
  dressing.add(caustPlane);

  const sparkN = high ? 90 : mid ? 40 : 0;
  let sparkles = null, sparkData = [];
  if (sparkN) {
    const sg = new THREE.SphereGeometry(0.05, 6, 4);
    const sm = new THREE.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    sparkles = new THREE.InstancedMesh(sg, sm, sparkN);
    sparkles.frustumCulled = false;
    dressing.add(sparkles);
    for (let i = 0; i < sparkN; i++) {
      sparkData.push({ x: (Math.random() - 0.5) * 70, z: 22 + (Math.random() - 0.5) * 50, ph: Math.random() * 6, s: 0.4 + Math.random() * 0.8 });
    }
  }

  /* ----- 油彩渦紋步道 ----- */
  const pathPts = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    pathPts.push(new THREE.Vector3(Math.sin(t * Math.PI * 1.35) * 2.8, 0.08, 28 - t * 27.2));
  }
  const pathCurve = new THREE.CatmullRomCurve3(pathPts);
  function makeRoad(curve, width, segments = 96) {
    const pos = [], uv = [], idx = [];
    const up = new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3();
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      side.crossVectors(up, tan).normalize().multiplyScalar(width * 0.5);
      pos.push(p.x + side.x, 0.09, p.z + side.z, p.x - side.x, 0.09, p.z - side.z);
      uv.push(0, t * 3.0, 1, t * 3.0);
      if (i) {
        const a = (i - 1) * 2, b = a + 1, c = i * 2, d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  const pathMat = new THREE.MeshPhysicalMaterial({
    map: pathTex, roughness: 0.26, metalness: 0.08,
    clearcoat: 0.4, clearcoatRoughness: 0.28,
    sheen: 0.45, sheenColor: new THREE.Color(0xffe0c0),
    envMapIntensity: 0.7,
  });
  const pathMesh = new THREE.Mesh(makeRoad(pathCurve, 3.25), pathMat);
  pathMesh.receiveShadow = true;
  dressing.add(pathMesh);
  /* ----- v4 油彩條紋流：寬幅多色條帶鋪在水面與步道（Muse 地面彩帶感） ----- */
  const stripePal = [
    ['#ff6a3d', '#ffd9a8', '#2fb6c8', '#fff4e6', '#ff8fa8', '#1d3f7a', '#ffc04a', '#e8506a'],
    ['#ffe9cf', '#ff7a4a', '#ffb347', '#2aa7bf', '#ffffff', '#f2557a', '#ffd27a', '#3d6fb0'],
    ['#ff9fbf', '#fff1e0', '#ff6f5e', '#4cc3d9', '#ffcf6a', '#ffffff', '#ff8a3c', '#274f8c'],
  ];
  function stripeTex(pal, seed) {
    return cvTex(512, 512, (g, w, h) => {
      // 寬度方向 = x（橫越條帶），長度方向 = y（沿著流動）
      const bands = [];
      let x = 0, k = 0;
      while (x < w) { const bw = 18 + hsh(seed + k * 3.3) * 58; bands.push([x, bw, pal[k % pal.length]]); x += bw; k++; }
      for (let y = 0; y < h; y += 2) {
        const wob = Math.sin(y / h * Math.PI * 2 * 2 + seed) * 9 + Math.sin(y / h * Math.PI * 2 * 5 + seed * 2) * 3;
        bands.forEach(([bx, bw, c], i) => {
          const off = wob * (0.6 + 0.4 * Math.sin(i * 1.7 + seed));
          g.fillStyle = c; g.fillRect(bx + off, y, bw + 3, 2.4);
        });
      }
      // 油彩光澤：細亮線＋邊界暗線
      bands.forEach(([bx, bw], i) => {
        g.globalAlpha = 0.22; g.strokeStyle = '#fffaf0'; g.lineWidth = 2;
        g.beginPath(); for (let y = 0; y <= h; y += 6) { const wob = Math.sin(y / h * Math.PI * 4 + seed) * 9 * (0.6 + 0.4 * Math.sin(i * 1.7 + seed)) + Math.sin(y / h * Math.PI * 10 + seed * 2) * 3; const xx = bx + bw * 0.3 + wob; y ? g.lineTo(xx, y) : g.moveTo(xx, y); } g.stroke();
        g.globalAlpha = 0.18; g.strokeStyle = '#3a1a10'; g.lineWidth = 1.2;
        g.beginPath(); for (let y = 0; y <= h; y += 6) { const wob = Math.sin(y / h * Math.PI * 4 + seed) * 9 * (0.6 + 0.4 * Math.sin(i * 1.7 + seed)) + Math.sin(y / h * Math.PI * 10 + seed * 2) * 3; const xx = bx + wob; y ? g.lineTo(xx, y) : g.moveTo(xx, y); } g.stroke();
        g.globalAlpha = 1;
      });
    });
  }
  function flowGeo(curve, width, segs, y) {
    const pos = [], uv = [], idx = [];
    const up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), p = new THREE.Vector3(), tan = new THREE.Vector3();
    const L = curve.getLength();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      curve.getPointAt(t, p); curve.getTangentAt(t, tan);
      const taper = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0.45);
      const w = width * (0.75 + 0.25 * Math.sin(t * 9.0 + width)) * taper;
      side.crossVectors(up, tan).normalize().multiplyScalar(w * 0.5);
      pos.push(p.x + side.x, y, p.z + side.z, p.x - side.x, y, p.z - side.z);
      uv.push(0, t * L / 9, 1, t * L / 9);
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  const flowTexs = stripePal.map((p, i) => stripeTex(p, 1.3 + i * 2.7));
  const flowMats = flowTexs.map((t) => new THREE.MeshPhysicalMaterial({
    map: t, roughness: 0.3, metalness: 0.0, clearcoat: 0.45, clearcoatRoughness: 0.22,
    sheen: 0.35, sheenColor: new THREE.Color(0xfff0dc), envMapIntensity: 0.45,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  const flowDefs = [
    { side: -1, x0: 5.2, amp: 2.6, z0: 50, z1: -2, w: 3.1, ph: 0.3 },
    { side: 1, x0: 5.8, amp: 3.0, z0: 52, z1: 0, w: 2.6, ph: 1.7 },
    { side: -1, x0: 12.5, amp: 3.6, z0: 46, z1: 4, w: 2.2, ph: 2.9 },
    { side: 1, x0: 13.5, amp: 3.2, z0: 48, z1: 6, w: 2.4, ph: 4.2 },
    { side: -1, x0: 19.5, amp: 2.4, z0: 44, z1: 10, w: 1.7, ph: 5.1 },
    { side: 1, x0: 20.5, amp: 2.8, z0: 44, z1: 12, w: 1.8, ph: 0.9 },
  ].slice(0, high ? 6 : mid ? 4 : 2);
  flowDefs.forEach((f, k) => {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      const z = f.z0 + (f.z1 - f.z0) * u;
      pts.push(new THREE.Vector3(f.side * (f.x0 + Math.sin(u * Math.PI * 2.2 + f.ph) * f.amp + u * 1.5), 0, z));
    }
    const m = new THREE.Mesh(flowGeo(new THREE.CatmullRomCurve3(pts), f.w * 1.45, high ? 220 : 120, 0.072 + k * 0.003), flowMats[k % flowMats.length]);
    m.receiveShadow = true; m.renderOrder = 1;
    dressing.add(m);
  });
  // 步道換成同系列條紋（保留原曲線與寬度）
  {
    const pt = stripeTex(stripePal[0], 7.7);
    pt.repeat.set(1, 1);
    pathMat.map = pt; pathMat.clearcoat = 0.7; pathMat.clearcoatRoughness = 0.2; pathMat.roughness = 0.24; pathMat.needsUpdate = true;
  }
  const pathLook0 = { clearcoat: pathMat.clearcoat, sheen: pathMat.sheen, env: pathMat.envMapIntensity, rough: pathMat.roughness };
  const flowLook0 = flowMats.map((m) => ({ clearcoat: m.clearcoat, sheen: m.sheen, env: m.envMapIntensity, rough: m.roughness }));



  /* ===================== v2 夢境水庭（vista v2）：湖面、荷花錦鯉、層次樹叢、苔石、遠山薄霧 ===================== */
  const V2 = { lotus: 0, blossoms: 0, koi: 0, leaves: 0, rocks: 0, hills: 0, mist: 0 };
  const v2U = { uTime: { value: 0 }, uFrost: { value: 0 } };
  const v2Ticks = [];
  // 1) 主水面已是 Reflector：上面改寫著色器；這裡淡掉雜亂的渦紋與焦散貼片
  swirlPlane.visible = false;
  caustMat.opacity = high ? 0.06 : 0.04;
  // 2) 避讓：彩帶、步道、攤位、耶誕樹根部，任何東西都不壓到走道
  const v2Avoid = [];
  flowDefs.forEach((f) => {
    for (let i = 0; i <= 70; i++) {
      const u = i / 70, z = f.z0 + (f.z1 - f.z0) * u;
      v2Avoid.push([f.side * (f.x0 + Math.sin(u * Math.PI * 2.2 + f.ph) * f.amp + u * 1.5), z, f.w * 0.74 + 0.4]);
    }
  });
  for (let i = 0; i <= 80; i++) { const p = pathCurve.getPointAt(i / 80); v2Avoid.push([p.x, p.z, 1.65 + 0.55]); }
  [[-9.2, 13, 3.4], [-13.2, 14.5, 1.6], [13.4, 14.2, 1.8], [9.4, 11.2, 1.4], [9.3, 7.4, 4.6], [-13.8, 10, 6], [-17.9, 2, 5], [16.2, 4, 5.4], [18.1, -8, 6.2], [22.1, 14, 4.4], [14.1, 22, 3.8],
    [-12, 22, 4], [-21.9, 16, 4.4], [-27.9, -4, 5], [26.1, -2, 5], [28, 18, 4.6], [-26, 24, 4.4], [-12.2, 31.5, 5.8], [29.5, 41, 4.2], [-25, 42, 4.6], [0, -6, 11.5]]
    .forEach((c) => v2Avoid.push(c));
  // 擴大後的廣場地面範圍（湖面挖洞）：荷葉／錦鯉不要長在廣場上
  const inPlazaGround = (x, z) => (z <= 13 && z >= -57 && Math.abs(x) <= 48) || (z > 13 && z <= 50 && x >= -42 && x <= 42);
  const v2Free = (x, z, pad = 0) => {
    if (inPlazaGround(x, z)) return false;
    if (z < 3.8 && Math.abs(x) < 12) return false;     // 大樓門口／大廳前
    for (let i = 0; i < v2Avoid.length; i++) { const a = v2Avoid[i]; const dx = x - a[0], dz = z - a[1]; if (dx * dx + dz * dz < (a[2] + pad) * (a[2] + pad)) return false; }
    return true;
  };
  let v2Seed = 7;
  const rnd = () => { v2Seed = (v2Seed * 16807) % 2147483647; return v2Seed / 2147483647; };
  const dm = new THREE.Object3D();
  const tint0 = new THREE.Color();

  // 3) 外圍大湖：金屬鏡面＋動態法線，反射 HDRI 天空；中央留洞給主水面與大樓
  {
    const S = 1500;
    const shape = new THREE.Shape([new THREE.Vector2(-S, -S), new THREE.Vector2(S, -S), new THREE.Vector2(S, S), new THREE.Vector2(-S, S)]);
    // ShapeGeometry 在 xy 平面；rotateX(-90°) 後 y → -z
    const hole = new THREE.Path([[-48, 13], [-42, 13], [-42, 50], [42, 50], [42, 13], [48, 13], [48, -57], [-48, -57]].map(([x, y]) => new THREE.Vector2(x, y)));
    shape.holes.push(hole);
    const g = new THREE.ShapeGeometry(shape); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, uvs = [];
    for (let i = 0; i < pos.count; i++) uvs.push(pos.getX(i) / 22, pos.getZ(i) / 22);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    const nrm = waterNrm ? waterNrm.clone() : null;
    if (nrm) { nrm.wrapS = nrm.wrapT = THREE.RepeatWrapping; nrm.repeat.set(1, 1); nrm.needsUpdate = true; }
    const lakeMat = new THREE.MeshStandardMaterial({ color: 0x8fb9c4, metalness: 1.0, roughness: 0.08, normalMap: nrm, normalScale: new THREE.Vector2(0.22, 0.22), envMapIntensity: 1.15 });
    lakeMat.color.set(0x6fb2a8);
    lakeMat.onBeforeCompile = (sh) => {
      sh.uniforms.uSunV = fxU.uSunV; sh.uniforms.uGT = fxU.uTime;
      sh.fragmentShader = 'uniform vec3 uSunV; uniform float uGT;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
        {
          vec3 Vv = normalize(vViewPosition);
          vec3 Hh = normalize(normalize(uSunV) + Vv);
          float nh = max(dot(normalize(normal), Hh), 0.0);
          float tw = 0.6 + 0.4 * sin(uGT * 3.1 + vViewPosition.x * 1.7 + vViewPosition.y * 2.3 + vViewPosition.z * 0.9);
          float lk = pow(nh, 1500.0) * 9.0 * tw + pow(nh, 220.0) * 0.9 + pow(nh, 40.0) * 0.12;
          outgoingLight += vec3(1.0, 0.74, 0.40) * lk;
        }
        #include <opaque_fragment>`);
    };
    lakeMat.customProgramCacheKey = () => 'v5lakeglint';
    const lake = new THREE.Mesh(g, lakeMat); lake.position.y = 0.012; lake.receiveShadow = high; lake.name = 'v2Lake';
    dressing.add(lake);
    v2Ticks.push((t) => { if (nrm) { nrm.offset.set(t * 0.006, t * 0.004); } });
  }

  // 4) 荷葉、荷花、錦鯉（只在廣場前方水面、避開走道）
  const lotusN = high ? 190 : 110, bloomN = high ? 64 : 36, koiN = high ? 16 : 9;
  const lotusSpots = [];
  {
    let tries = 0;
    // 先撒幾個聚落中心，再在中心周圍撒葉片，像真的荷塘一樣成叢
    const centers = [];
    while (centers.length < (high ? 16 : 11) && tries++ < 4000) {
      const near = centers.length < 6;
      const x = near ? (rnd() - 0.5) * 22 : (rnd() - 0.5) * 70, z = near ? 8 + rnd() * 16 : 4 + rnd() * 46;
      if (v2Free(x, z, near ? 0.6 : 1.4)) centers.push([x, z]);
    }
    tries = 0;
    while (lotusSpots.length < lotusN && tries++ < 20000 && centers.length) {
      const c = centers[(rnd() * centers.length) | 0];
      const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 3.4;
      const x = c[0] + Math.cos(a) * r, z = c[1] + Math.sin(a) * r;
      if (!v2Free(x, z, 0.5)) continue;
      if (lotusSpots.some((p) => (p[0] - x) ** 2 + (p[1] - z) ** 2 < 0.55)) continue;
      lotusSpots.push([x, z, 0.35 + rnd() * 0.5]);
    }
    // 荷葉：缺口圓盤＋微微上翹邊緣
    const lg = new THREE.CircleGeometry(1, 22, 0.22, Math.PI * 2 - 0.44); lg.rotateX(-Math.PI / 2);
    const lp = lg.attributes.position;
    for (let i = 0; i < lp.count; i++) { const r = Math.hypot(lp.getX(i), lp.getZ(i)); lp.setY(i, r * r * 0.07); }
    lg.computeVertexNormals();
    const padTex = cvTex(128, 128, (c, w, h) => {
      const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
      gr.addColorStop(0, '#d9ee9a'); gr.addColorStop(0.35, '#7fb24e'); gr.addColorStop(1, '#3d7a38');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(230,245,190,0.45)'; c.lineWidth = 1.2;
      for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + Math.cos(a) * w / 2, h / 2 + Math.sin(a) * h / 2); c.stroke(); }
    });
    const lm = new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.42, metalness: 0.0, envMapIntensity: 0.9, side: THREE.DoubleSide });
    const pads = new THREE.InstancedMesh(lg, lm, lotusSpots.length);
    const tint = new THREE.Color();
    lotusSpots.forEach((p, i) => {
      dm.position.set(p[0], 0.085, p[1]); dm.rotation.set(0, rnd() * 6.283, 0); dm.scale.setScalar(p[2]); dm.updateMatrix();
      pads.setMatrixAt(i, dm.matrix);
      tint.setHSL(0.24 + rnd() * 0.06, 0.45 + rnd() * 0.2, 0.42 + rnd() * 0.16); pads.setColorAt(i, tint);
    });
    pads.receiveShadow = high; pads.name = 'v2LotusPads';
    dressing.add(pads); V2.lotus = lotusSpots.length;

    // 荷花：兩層杯狀花瓣（頂點色：花尖粉、根部白）
    const pPos = [], pCol = [], pIdx = [];
    const ring = (n, tilt, len, wid, rot0, y0) => {
      for (let k = 0; k < n; k++) {
        const a = rot0 + k / n * 6.283, base = pPos.length / 3;
        const ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(tilt), st = Math.sin(tilt);
        const pts = [[0, 0], [-wid, 0.35], [-wid * 0.8, 0.7], [0, 1], [wid * 0.8, 0.7], [wid, 0.35]];
        pts.forEach(([u, v]) => {
          const rr = v * len * st, yy = y0 + v * len * ct + (1 - Math.abs(u) / wid) * 0.02;
          const cup = (u * u) * 0.9; // 花瓣橫向內凹
          const px = ca * (rr - cup * 0.3) - sa * u * len, pz = sa * (rr - cup * 0.3) + ca * u * len;
          pPos.push(px, yy + cup * 0.2, pz);
          const tip = v; pCol.push(1.0, 1.0 - tip * 0.42, 1.0 - tip * 0.30);
        });
        for (let j = 1; j < 5; j++) pIdx.push(base, base + j, base + j + 1);
      }
    };
    ring(8, 1.05, 0.62, 0.30, 0, 0); ring(7, 0.55, 0.52, 0.26, 0.4, 0.04); ring(5, 0.25, 0.38, 0.2, 0.9, 0.08);
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(pPos, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(pCol, 3)); bg.setIndex(pIdx); bg.computeVertexNormals();
    const bm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, emissive: 0xffd6e4, emissiveIntensity: 0.10 });
    translucent(bm, { trans: 0.8, rim: 0.3, glow: 0.06 });
    const blooms = new THREE.InstancedMesh(bg, bm, Math.min(bloomN, lotusSpots.length));
    for (let i = 0; i < blooms.count; i++) {
      const p = lotusSpots[(i * 3) % lotusSpots.length];
      dm.position.set(p[0] + 0.15, 0.11, p[1] + 0.1); dm.rotation.set(0, rnd() * 6.283, 0); dm.scale.setScalar(0.55 + rnd() * 0.5); dm.updateMatrix();
      blooms.setMatrixAt(i, dm.matrix);
      const pink = rnd() < 0.62; tint.set(pink ? 0xffffff : 0xfff6f0); if (!pink) tint.setRGB(1.0, 1.25, 1.25); blooms.setColorAt(i, tint);
    }
    blooms.name = 'v2LotusBlooms'; dressing.add(blooms); V2.blossoms = blooms.count;

    // 錦鯉：橘白斑紋流線身體＋尾鰭擺動（GPU）
    const kg = new THREE.SphereGeometry(0.5, 14, 8); kg.scale(0.26, 0.09, 1.0);
    const kp = kg.attributes.position, kc = [];
    for (let i = 0; i < kp.count; i++) {
      const x = kp.getX(i), z = kp.getZ(i);
      if (z < -0.32) kp.setX(i, x * (1 + (-0.32 - z) * 6)); // 尾鰭展開
      const n = valueNoise(x * 9 + 3.1, z * 5.3 + 1.7);
      const white = n > 0.55 || z < -0.38;
      kc.push(...(white ? [1.0, 0.97, 0.92] : [1.0, 0.42, 0.10]));
    }
    kg.setAttribute('color', new THREE.Float32BufferAttribute(kc, 3)); kg.computeVertexNormals();
    const km = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.05, transparent: true, opacity: 0.9, emissive: 0x552200, emissiveIntensity: 0.15 });
    km.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = v2U.uTime;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z;\n transformed.x += sin(uTime * 7.0 + ph - position.z * 4.0) * 0.11 * smoothstep(0.3, -0.5, position.z);');
    };
    km.customProgramCacheKey = () => 'v2koi';
    const koi = new THREE.InstancedMesh(kg, km, koiN); koi.frustumCulled = false; koi.name = 'v2Koi';
    const koiData = [];
    for (let i = 0; i < koiN; i++) {
      const p = lotusSpots[(i * 7 + 2) % Math.max(1, lotusSpots.length)] || [0, 20];
      koiData.push({ cx: p[0], cz: p[1], r: 0.9 + rnd() * 1.6, sp: (0.25 + rnd() * 0.3) * (rnd() < 0.5 ? -1 : 1), ph: rnd() * 6.283, s: 0.75 + rnd() * 0.5 });
    }
    dressing.add(koi); V2.koi = koiN;
    v2Ticks.push((t) => {
      koiData.forEach((d, i) => {
        const a = d.ph + t * d.sp;
        const x = d.cx + Math.cos(a) * d.r, z = d.cz + Math.sin(a) * d.r * 0.7;
        dm.position.set(x, 0.05, z);
        const vx = -Math.sin(a) * d.r * d.sp, vz = Math.cos(a) * d.r * 0.7 * d.sp;
        dm.rotation.y = Math.atan2(vx, vz);
        dm.scale.setScalar(d.s); dm.updateMatrix(); koi.setMatrixAt(i, dm.matrix);
      });
      koi.instanceMatrix.needsUpdate = true;
    });
  }

  // 5) 層次樹叢：上千片小葉卡（頂部陽光黃綠、底部深綠、GPU 微風）＋苔石岸
  const leafAlpha = cvTex(64, 64, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.fillStyle = '#fff';
    c.beginPath(); c.moveTo(w * 0.5, h * 0.02); c.quadraticCurveTo(w * 0.98, h * 0.45, w * 0.5, h * 0.98); c.quadraticCurveTo(w * 0.02, h * 0.45, w * 0.5, h * 0.02); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.5, h * 0.08); c.lineTo(w * 0.5, h * 0.92); c.stroke();
  });
  const bushSites = [];
  // 岸邊與湖中小島（全部在走道、耶誕樹、攤位之外）
  [[-44, 6, 4.2], [-46, 18, 4.6], [-43, 31, 4.0], [-45, 45, 4.8], [44, 5, 4.4], [46, 19, 4.6], [43, 32, 4.2], [45, 46, 4.6],
   [-37, 52, 3.6], [36, 53, 3.6], [-56, 26, 6], [57, 28, 6], [-34, 10, 2.6], [35, 9, 2.8], [-38, -16, 4.4], [39, -18, 4.4], [-52, -2, 5], [53, -2, 5]]
    .forEach(([x, z, r]) => { if (high || r >= 4 || Math.abs(x) < 40) bushSites.push([x, z, r]); });
  {
    const perSite = high ? 520 : 240;
    const lg = new THREE.PlaneGeometry(0.42, 0.62); lg.translate(0, 0.28, 0);
    const lm = new THREE.MeshLambertMaterial({ alphaMap: leafAlpha, alphaTest: 0.5, side: THREE.DoubleSide, color: 0xffffff });
    lm.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = v2U.uTime; sh.uniforms.uFrost = v2U.uFrost;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec3 ip = instanceMatrix[3].xyz; transformed.x += sin(uTime * 1.6 + ip.x * 0.7 + ip.y * 1.3) * 0.05 * position.y; transformed.z += cos(uTime * 1.3 + ip.z * 0.9) * 0.04 * position.y;');
      sh.fragmentShader = 'uniform float uFrost;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.5 + vec3(0.48, 0.44, 0.36), uFrost * smoothstep(0.55, 0.9, diffuseColor.g));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.42;');
    };
    lm.customProgramCacheKey = () => 'v2leaf';
    const total = bushSites.length * perSite;
    const leaves = new THREE.InstancedMesh(lg, lm, total);
    const col = new THREE.Color(), deep = new THREE.Color(0x2a5a32), mid2 = new THREE.Color(0x5a9a46), sun = new THREE.Color(0xdcec8a), gold = new THREE.Color(0xf0d27a);
    let k = 0;
    bushSites.forEach(([x, z, r]) => {
      // 每個站點 3–5 團，疊成灌木＋小樹
      const blobs = [];
      const nb = 3 + ((rnd() * 3) | 0);
      for (let b = 0; b < nb; b++) blobs.push([x + (rnd() - 0.5) * r * 1.3, (b === 0 ? r * 0.9 : r * 0.35 + rnd() * r * 0.4), z + (rnd() - 0.5) * r * 1.3, r * (b === 0 ? 0.75 : 0.45 + rnd() * 0.25)]);
      for (let i = 0; i < perSite; i++) {
        const bl = blobs[(rnd() * blobs.length) | 0];
        const u = rnd() * 2 - 1, a = rnd() * 6.283, s = Math.sqrt(1 - u * u);
        const rr = bl[3] * (0.72 + rnd() * 0.32);
        const nx = s * Math.cos(a), ny = u, nz = s * Math.sin(a);
        dm.position.set(bl[0] + nx * rr, Math.max(0.15, bl[1] + ny * rr * 0.8), bl[2] + nz * rr);
        dm.lookAt(dm.position.x + nx, dm.position.y + ny + 0.6, dm.position.z + nz);
        dm.rotateZ(rnd() * 6.283);
        dm.scale.setScalar(0.8 + rnd() * 0.7); dm.updateMatrix();
        leaves.setMatrixAt(k, dm.matrix);
        const h = (ny + 1) * 0.5;                // 0 底 → 1 頂
        const lit = Math.max(0, nx * sunDirW.x + ny * sunDirW.y + nz * sunDirW.z);
        col.copy(deep).lerp(mid2, Math.min(1, h * 1.4)).lerp(sun, Math.pow(h, 2.2) * 0.75 * (0.4 + lit)).lerp(gold, lit * h * 0.25);
        col.offsetHSL((rnd() - 0.5) * 0.04, 0, (rnd() - 0.5) * 0.08);
        leaves.setColorAt(k, col); k++;
      }
    });
    leaves.count = k; leaves.castShadow = high; leaves.receiveShadow = high; leaves.name = 'v2Leaves';
    dressing.add(leaves); V2.leaves = k;
    // 樹叢下的樹幹
    const tg = new THREE.CylinderGeometry(0.16, 0.32, 1, 6); tg.translate(0, 0.5, 0);
    const trunks = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ map: barkMap, color: 0x8a7766, roughness: 0.95 }), bushSites.length);
    bushSites.forEach(([x, z, r], i) => { dm.position.set(x, 0, z); dm.rotation.set((rnd() - 0.5) * 0.3, 0, (rnd() - 0.5) * 0.3); dm.scale.set(r * 0.4, r * 0.95, r * 0.4); dm.updateMatrix(); trunks.setMatrixAt(i, dm.matrix); });
    dressing.add(trunks);
  }
  {
    // 苔石：噪聲變形二十面體，頂部苔綠、側面灰白
    const rg = new THREE.IcosahedronGeometry(1, high ? 3 : 2);
    const rp = rg.attributes.position, rc = [];
    for (let i = 0; i < rp.count; i++) {
      const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i);
      const n = valueNoise(x * 2.3 + 5, z * 2.3 + y * 1.7) * 0.35 + valueNoise(x * 6 + 1, y * 6 + z * 3) * 0.12;
      const k = 0.78 + n; rp.setXYZ(i, x * k, Math.max(-0.2, y) * k * 0.72, z * k);
      const moss = THREE.MathUtils.smoothstep(y, 0.25, 0.75) * (0.6 + n);
      const g0 = 0.62 + n * 0.3;
      rc.push(g0 * (1 - moss) + 0.30 * moss, g0 * (1 - moss) + 0.48 * moss, g0 * 0.97 * (1 - moss) + 0.22 * moss);
    }
    rg.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3)); rg.computeVertexNormals();
    const rm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, envMapIntensity: 0.6 });
    const rockList = [];
    bushSites.forEach(([x, z, r]) => { const n = high ? 6 : 4; for (let i = 0; i < n; i++) { const a = rnd() * 6.283; rockList.push([x + Math.cos(a) * r * (1.0 + rnd() * 0.5), z + Math.sin(a) * r * (1.0 + rnd() * 0.5), 0.5 + rnd() * 1.3]); } });
    // 荷塘邊幾顆小石，讓近景水岸有層次
    lotusSpots.forEach((p, i) => { if (i % 9 === 0 && v2Free(p[0] + 1.2, p[1] - 0.8, 0.6)) rockList.push([p[0] + 1.2, p[1] - 0.8, 0.28 + rnd() * 0.3]); });
    const rocks = new THREE.InstancedMesh(rg, rm, rockList.length);
    rockList.forEach(([x, z, s], i) => { dm.position.set(x, 0, z); dm.rotation.set(0, rnd() * 6.283, 0); dm.scale.set(s * (1 + rnd() * 0.5), s * (0.7 + rnd() * 0.5), s); dm.updateMatrix(); rocks.setMatrixAt(i, dm.matrix); });
    rocks.castShadow = high; rocks.receiveShadow = high; rocks.name = 'v2Rocks';
    dressing.add(rocks); V2.rocks = rockList.length;
    // 水岸暖光漣漪：荷葉與石頭周圍的細閃光圈（夕陽邊緣高光／泡沫）
    {
      const rgeo = new THREE.RingGeometry(0.9, 1.0, 40); rgeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd7a0, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
      const rg2 = new THREE.RingGeometry(1.12, 1.2, 40); rg2.rotateX(-Math.PI / 2);
      const ringMat2 = new THREE.MeshBasicMaterial({ color: 0xffb877, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
      const items = [];
      lotusSpots.forEach((p) => items.push([p[0], p[1], p[2] * 1.25]));
      rockList.forEach(([x, z, sc]) => { if (Math.abs(z) < 60 && Math.abs(x) < 60) items.push([x, z, sc * 1.7]); });
      const r1 = new THREE.InstancedMesh(rgeo, ringMat, items.length), r2 = new THREE.InstancedMesh(rg2, ringMat2, items.length);
      items.forEach(([x, z, sc], i) => { dm.position.set(x, 0.07, z); dm.rotation.set(0, 0, 0); dm.scale.setScalar(sc); dm.updateMatrix(); r1.setMatrixAt(i, dm.matrix); dm.scale.setScalar(sc * 1.05); dm.updateMatrix(); r2.setMatrixAt(i, dm.matrix); });
      r1.renderOrder = 3; r2.renderOrder = 3; r1.frustumCulled = false; r2.frustumCulled = false; r1.name = 'sunsetEdgeGlint'; r2.name = 'sunsetEdgeGlint2';
      dressing.add(r1); dressing.add(r2);
      v2Ticks.push((t) => { ringMat.opacity = 0.26 + 0.12 * Math.sin(t * 1.9); ringMat2.opacity = 0.14 + 0.08 * Math.sin(t * 1.3 + 1.7); });
    }
    // 小野花（白／淡粉）貼在石邊
    const fN = high ? 260 : 120;
    const fg = new THREE.SphereGeometry(0.07, 5, 3);
    const flw = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, emissive: 0xfff0f4, emissiveIntensity: 0.25 }), fN);
    for (let i = 0; i < fN; i++) {
      const r0 = rockList[(rnd() * rockList.length) | 0]; const a = rnd() * 6.283, d = r0[2] * (1.0 + rnd() * 0.5);
      dm.position.set(r0[0] + Math.cos(a) * d, 0.08 + rnd() * 0.12, r0[1] + Math.sin(a) * d); dm.rotation.set(0, 0, 0); dm.scale.setScalar(0.7 + rnd() * 0.8); dm.updateMatrix(); flw.setMatrixAt(i, dm.matrix);
      tint0.setHSL(0.95 + rnd() * 0.08, 0.7, 0.86 + rnd() * 0.1); flw.setColorAt(i, tint0);
    }
    dressing.add(flw);
  }

  // 6) 遠山剪影（多層、越遠越淡越藍）＋湖面低霧
  {
    const hillTex = (seed) => cvTex(1024, 256, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0.0)');
      c.fillStyle = gr; c.beginPath(); c.moveTo(0, h);
      for (let x = 0; x <= w; x += 4) {
        const u = x / w;
        const y = h * (0.62 - 0.32 * Math.pow(Math.sin(u * Math.PI), 0.7) * (0.55 + 0.45 * fbm2(u * 6 + seed, seed * 0.7)) - 0.08 * Math.sin(u * 23 + seed));
        c.lineTo(x, y);
      }
      c.lineTo(w, h); c.closePath(); c.fill();
    });
    const layers = [
      { r: 330, col: 0xa9bfd2, op: 0.55, n: 7, hgt: 70, y: -6 },
      { r: 250, col: 0x8fa9bd, op: 0.62, n: 6, hgt: 52, y: -5 },
      { r: 185, col: 0x7d98a6, op: 0.55, n: 5, hgt: 34, y: -4 },
    ];
    layers.forEach((L, li) => {
      const tex = hillTex(li * 3.7 + 1.1);
      const m = new THREE.MeshBasicMaterial({ map: tex, color: L.col, transparent: true, opacity: L.op, depthWrite: false, fog: false });
      for (let i = 0; i < L.n; i++) {
        const a = -Math.PI * 0.5 + (i / (L.n - 1) - 0.5) * 3.4 + li * 0.17;
        const w = 2 * Math.PI * L.r / L.n * 1.25;
        const pm = new THREE.Mesh(new THREE.PlaneGeometry(w, L.hgt), m);
        pm.position.set(Math.cos(a) * L.r, L.y + L.hgt / 2, Math.sin(a) * L.r + 10);
        pm.lookAt(0, L.y + L.hgt / 2, 10); pm.renderOrder = -6 + li;
        dressing.add(pm); V2.hills++;
      }
    });
    if (cloudTex) {
      const mm = new THREE.SpriteMaterial({ map: cloudTex, color: 0xeaf2fb, transparent: true, opacity: 0.42, depthWrite: false, fog: false });
      const nM = high ? 16 : 8;
      for (let i = 0; i < nM; i++) {
        const a = -Math.PI * 0.5 + (i / nM - 0.5) * 3.6;
        const r = 95 + rnd() * 70;
        const sp = new THREE.Sprite(mm); sp.position.set(Math.cos(a) * r, 4 + rnd() * 5, Math.sin(a) * r + 10);
        sp.scale.set(90 + rnd() * 60, 14 + rnd() * 8, 1); sp.renderOrder = -4;
        dressing.add(sp); V2.mist++;
      }
    }
  }
  window.__VISTA2__ = V2;
  let v2XmasChecked = 0;
  function vista2Tick(t) {
    v2U.uTime.value = t;
    if (t - v2XmasChecked > 2) { v2XmasChecked = t; const xs = scene.getObjectByName('xmasSkin'); v2U.uFrost.value = xs && xs.visible ? 0.35 : 0; }
    for (let i = 0; i < v2Ticks.length; i++) v2Ticks[i](t);
  }

  /* ----- 金融城街景：濕亮大道、天際線招牌、高架橋、NPC 與車流（掛在 dressing，室內自動隱藏） ----- */
  let finCity = null;
  if (!isCyber) { try { finCity = installFinCity({ dressing, high, mid, fxU, streetClassic }); } catch (e) { console.warn('金融城街景載入失敗', e); } }

  /* ----- 花材 v3：彎曲杯狀幾何＋逆光透光（次表面感）＋邊緣光 ----- */
  function translucent(mat, { trans = 0.9, rim = 0.35, glow = 0.10, sway = 0 } = {}) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSunV = fxU.uSunV;
      shader.uniforms.uSunCol = fxU.uSunCol;
      shader.uniforms.uTime = fxU.uTime;
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uSunV; uniform vec3 uSunCol;')
        .replace('#include <opaque_fragment>', `
          {
            vec3 Vv = normalize(vViewPosition);
            vec3 Nn = normalize(normal);
            float backLit = pow(clamp(dot(-Vv, uSunV), 0.0, 1.0), 2.0);
            float thru = clamp(-dot(Nn, uSunV), 0.0, 1.0);               // 光從背面打進來
            float rimF = pow(1.0 - clamp(abs(dot(Nn, Vv)), 0.0, 1.0), 2.4);
            vec3 tcol = diffuseColor.rgb * mix(vec3(1.0), vec3(1.15, 0.85, 0.75), 0.35);
            outgoingLight += tcol * uSunCol * (backLit * 0.75 + thru * 0.45) * ${trans.toFixed(3)};
            outgoingLight += mix(diffuseColor.rgb, vec3(1.0, 0.86, 0.72), 0.45) * uSunCol * rimF * ${rim.toFixed(3)};
            outgoingLight += diffuseColor.rgb * ${glow.toFixed(3)};
          }
          #include <opaque_fragment>`);
      if (sway > 0) {
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float uTime;')
          .replace('#include <project_vertex>', `
            vec4 mvPosition = vec4( transformed, 1.0 );
            #ifdef USE_INSTANCING
              mvPosition = instanceMatrix * mvPosition;
            #endif
            {
              float hgt = max(mvPosition.y - 1.2, 0.0);
              float ph = mvPosition.x * 0.21 + mvPosition.z * 0.17;
              float sw = (sin(uTime * 0.85 + ph) + 0.4 * sin(uTime * 2.1 + ph * 3.0)) * ${sway.toFixed(4)} * hgt;
              mvPosition.x += sw; mvPosition.z += sw * 0.45; mvPosition.y += sin(uTime * 1.7 + ph * 2.0) * ${(sway * 0.3).toFixed(4)} * hgt;
            }
            mvPosition = modelViewMatrix * mvPosition;
            gl_Position = projectionMatrix * mvPosition;`);
      }
    };
    mat.customProgramCacheKey = () => `tl-${trans}-${rim}-${glow}-${sway}`;
    return mat;
  }
  const petalMat = (map, opts = {}, tl = {}) => translucent(new THREE.MeshPhysicalMaterial({
    map, transparent: false, alphaTest: 0.32, side: THREE.DoubleSide,
    roughness: 0.42, metalness: 0.0,
    sheen: 0.8, sheenColor: new THREE.Color(0xffe8d8), sheenRoughness: 0.4,
    envMapIntensity: 0.65,
    ...opts,
  }), tl);
  const mats = {
    coral: petalMat(hibCoral || petalCoral, {}, { trans: 1.05, rim: 0.32 }),
    peach: petalMat(hibPeach || petalPeach, {}, { trans: 1.05, rim: 0.32 }),
    rose: petalMat(hibRose || petalRose, {}, { trans: 1.05, rim: 0.32 }),
    leaf: petalMat(leafTex, { roughness: 0.55, sheen: 0.3, clearcoat: 0.35, clearcoatRoughness: 0.4 }, { trans: 0.6, rim: 0.12, glow: 0.02 }),
    bPink: petalMat(blossPink),
    bWhite: petalMat(blossWhite),
    bCoral: petalMat(blossCoral),
    sakura: petalMat(sakWhite || blossWhite, { sheen: 0.5 }, { trans: 0.95, rim: 0.30, glow: 0.10 }),
    sakuraSway: petalMat(sakWhite || blossWhite, { sheen: 0.5 }, { trans: 0.95, rim: 0.30, glow: 0.10, sway: 0.016 }),
    leafSway: petalMat(leafTex, { roughness: 0.55, sheen: 0.3 }, { trans: 0.6, rim: 0.12, glow: 0.02, sway: 0.016 }),
    fallPetal: petalMat(petalFallTex || petalRose, { sheen: 0.6 }, { trans: 1.0, rim: 0.35, glow: 0.12 }),
  };
  // 杯狀／捲邊花瓣幾何：根部在原點，往 +Y 伸出
  function cupGeo(w, h, sx, sy, cup, curl, ruffle = 0, rootAtOrigin = true) {
    const g = new THREE.PlaneGeometry(w, h, sx, sy);
    if (rootAtOrigin) g.translate(0, h / 2, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const u = x / (w / 2);                         // -1..1
      const v = rootAtOrigin ? y / h : y / h + 0.5;  // 0..1
      let z = cup * u * u * h * 0.32 * (0.3 + v);    // 兩側往上翹成杯
      z += curl * v * v * h * 0.35;                  // 尖端往外捲
      z += ruffle * Math.sin(u * 7.0 + v * 3.0) * v * v * h * 0.06;
      p.setZ(i, z);
    }
    g.computeVertexNormals();
    return g;
  }
  const petalGeo = cupGeo(1, 1.15, 8, 10, 0.55, -0.35, 1.0);
  const leafGeo = cupGeo(1, 1.25, 4, 6, -0.35, 0.25, 0.0);
  const blossGeo = cupGeo(1, 1, 2, 2, 0.35, 0.0, 0, false);
  const fallGeo = cupGeo(0.7, 1, 3, 4, 0.8, 0.25, 0, false);
  const dropMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.02, metalness: 0.0,
    transmission: high ? 0.9 : 0.0, thickness: 0.12, ior: 1.33,
    transparent: true, opacity: high ? 0.65 : 0.55,
    envMapIntensity: 2.2, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1.0,
  });
  const filamentMat = new THREE.MeshStandardMaterial({ color: 0xf6d6c8, roughness: 0.45, emissive: 0x3a1010, emissiveIntensity: 0.12 });
  const antherMat = new THREE.MeshStandardMaterial({ color: 0xf2b13a, roughness: 0.5, emissive: 0x6a3000, emissiveIntensity: 0.25 });
  const stigmaMat = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.4, emissive: 0x400008, emissiveIntensity: 0.2 });
  const glints = [];
  const glintMat = new THREE.SpriteMaterial({ map: glintTex, color: 0xfff4dc, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });

  function hibiscus(scale, x, y, z, rotY, kind = 'coral', tiltX = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.set(tiltX, rotY, 0);
    const mat = mats[kind] || mats.coral;
    const nP = 5;
    for (let i = 0; i < nP; i++) {
      const a = (i / nP) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
      const arm = new THREE.Group();
      arm.rotation.y = a;
      g.add(arm);
      const p = new THREE.Mesh(petalGeo, mat);
      const open = 0.38 + Math.random() * 0.14;      // 花瓣仰角
      p.rotation.set(-(Math.PI / 2 - open), 0, (Math.random() - 0.5) * 0.18);
      p.position.y = 0.04 * scale;
      p.scale.set(1.55 * scale, 1.05 * scale, 1.05 * scale);
      p.castShadow = true;
      arm.add(p);
      if (high || mid) {
        const drops = high ? 2 : 1;
        for (let d = 0; d < drops; d++) {
          const rr = (0.32 + d * 0.22 + Math.random() * 0.1) * scale;
          const drop = new THREE.Mesh(new THREE.SphereGeometry((0.022 + Math.random() * 0.018) * scale, 14, 10), dropMat);
          drop.scale.set(1, 0.6, 1);
          drop.position.set((Math.random() - 0.5) * 0.15 * scale, 0.06 * scale + rr * Math.sin(open) * 0.9 + 0.02 * scale, -rr * Math.cos(open));
          arm.add(drop);
          if (high && d === 0) {
            const sp = new THREE.Sprite(glintMat);
            sp.position.copy(drop.position); sp.position.y += 0.02 * scale;
            sp.userData = { base: (0.35 + Math.random() * 0.25) * scale, ph: Math.random() * 6, sp: 1.2 + Math.random() * 1.6 };
            sp.scale.setScalar(sp.userData.base);
            arm.add(sp);
            glints.push(sp);
          }
        }
      }
    }
    // 雄蕊柱：從花心伸出、上段佈滿花藥、頂端五個紅柱頭
    const colCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(0, 0.25, -0.05), new THREE.Vector3(0, 0.48, -0.16), new THREE.Vector3(0, 0.62, -0.3),
    ].map((v) => v.multiplyScalar(scale)));
    const column = new THREE.Mesh(new THREE.TubeGeometry(colCurve, 16, 0.018 * scale, 8, false), filamentMat);
    g.add(column);
    const nA = high ? 22 : 12;
    for (let i = 0; i < nA; i++) {
      const t = 0.55 + (i / nA) * 0.4;
      const c = colCurve.getPointAt(t);
      const a = i * 2.4;
      const an = new THREE.Mesh(new THREE.SphereGeometry(0.016 * scale, 6, 5), antherMat);
      an.position.set(c.x + Math.cos(a) * 0.035 * scale, c.y + Math.sin(a) * 0.02 * scale, c.z + Math.sin(a) * 0.035 * scale);
      g.add(an);
    }
    const tip = colCurve.getPointAt(1);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.SphereGeometry(0.02 * scale, 8, 6), stigmaMat);
      st.position.set(tip.x + Math.cos(a) * 0.035 * scale, tip.y + 0.02 * scale, tip.z + Math.sin(a) * 0.035 * scale);
      g.add(st);
    }
    for (let i = 0; i < 4; i++) {
      const lf = new THREE.Mesh(leafGeo, mats.leaf);
      const a = (i / 4) * Math.PI * 2 + 0.6;
      const arm = new THREE.Group(); arm.rotation.y = a; g.add(arm);
      lf.rotation.set(-(Math.PI / 2 - 0.12), 0, 0);
      lf.position.set(0, -0.04 * scale, 0);
      const ls = scale > 4 ? 0.5 : 0.75;
      lf.scale.set(0.8 * scale * ls, 1.25 * scale * ls, scale * ls);
      lf.castShadow = true;
      arm.add(lf);
    }
    dressing.add(g);
    return g;
  }

  const heroFlowers = [
    // 廣場擴大後：巨型朱槿全部退到廣場外緣（|x|>42 或 z>50 的湖面／岸邊），不擋任何區域與走近視線
    hibiscus(5.6, 30.0, 0.15, 56.5, 0.25, 'coral', 0.95),
    hibiscus(5.0, 46.5, 0.2, 40.0, -0.25, 'rose', 0.8),
    hibiscus(4.4, -30.0, 0.2, 56.5, 0.15, 'coral', 0.85),
    hibiscus(3.6, 46.0, 0.25, 26.0, -0.3, 'coral', 0.5),
    hibiscus(3.0, -46.0, 0.2, 30.5, -0.35, 'rose', 0.45),
    hibiscus(3.2, 46.5, 0.2, 18.0, 0.25, 'coral', 0.4),
    hibiscus(2.6, -46.5, 0.15, 20.0, 0.5, 'peach', 0.4),
    hibiscus(3.8, -16.0, 0.15, 57.0, 0.35, 'rose', 0.9),
    hibiscus(3.0, 14.0, 0.15, 58.0, -0.4, 'peach', 0.85),
  ];

  /* 花圃：instanced 杯狀小花＋綠叢底，一次繪製 */
  const bedItems = [], bushItems = [];
  function flowerBed(cx, cz, n, spread, scale = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * spread;
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      const mound = (1 - r / spread) * 0.45;
      bedItems.push({ x, y: 0.22 + mound + Math.random() * 0.3, z, s: (0.32 + Math.random() * 0.42) * scale, rx: -1.25 + Math.random() * 0.6, ry: Math.random() * 6, k: i % 5 });
      if (i % 4 === 0) bushItems.push({ x, y: 0.1 + mound * 0.6, z, s: (0.35 + Math.random() * 0.4) * scale });
    }
  }
  const bedN = high ? 110 : mid ? 55 : 30;
  flowerBed(35, 30, bedN, 4.0, 0.85);
  flowerBed(-35, 30, bedN, 4.0, 0.85);
  flowerBed(12, 8, Math.round(bedN * 0.7), 3.5, 0.95);
  flowerBed(-11, 8, Math.round(bedN * 0.7), 3.5, 0.95);
  flowerBed(35, 42, Math.round(bedN * 0.68), 4.2, 0.9);
  flowerBed(-35, 42, Math.round(bedN * 0.68), 4.2, 0.9);
  flowerBed(16, -4, Math.round(bedN * 0.5), 4.0, 1.15);
  flowerBed(-16, -6, Math.round(bedN * 0.5), 4.0, 1.15);
  {
    const dm = new THREE.Object3D();
    const bedCols = [0xfff4f0, 0xffb7c8, 0xff7a6a, 0xffd0a8, 0xff9fbf].map((c) => new THREE.Color(c));
    const im = new THREE.InstancedMesh(blossGeo, mats.sakura, bedItems.length);
    bedItems.forEach((d, i) => {
      dm.position.set(d.x, d.y, d.z); dm.rotation.set(d.rx, d.ry, 0); dm.scale.setScalar(d.s); dm.updateMatrix();
      im.setMatrixAt(i, dm.matrix); im.setColorAt(i, bedCols[d.k]);
    });
    im.castShadow = true; im.receiveShadow = true;
    dressing.add(im);
    const bushMat = translucent(new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: 0.85, flatShading: false }), { trans: 0.35, rim: 0.15, glow: 0.02 });
    const bush = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), bushMat, Math.max(1, bushItems.length));
    bushItems.forEach((d, i) => {
      dm.position.set(d.x, d.y, d.z); dm.rotation.set(0, Math.random() * 6, 0); dm.scale.set(d.s * 1.3, d.s * 0.7, d.s * 1.2); dm.updateMatrix();
      bush.setMatrixAt(i, dm.matrix);
    });
    bush.receiveShadow = true;
    dressing.add(bush);
  }

  /* ----- 樹 v3：漸細分枝樹幹（樹皮貼圖＋法線）＋枝端花團（instanced，風在 GPU） ----- */
  const barkMat = new THREE.MeshStandardMaterial({
    map: barkMap, normalMap: barkNrm, normalScale: new THREE.Vector2(1.4, 1.4),
    color: barkMap ? 0xb39a8c : 0x5c3a28, roughness: 0.93, metalness: 0,
  });
  const tb = { pos: [], nrm: [], uv: [], idx: [] };
  const _N = new THREE.Vector3(), _B = new THREE.Vector3(), _P = new THREE.Vector3(), _D = new THREE.Vector3();
  function addTaperTube(curve, r0, r1, lenSeg, radSeg, flare = 0) {
    const frames = curve.computeFrenetFrames(lenSeg, false);
    const base = tb.pos.length / 3;
    const L = curve.getLength();
    for (let i = 0; i <= lenSeg; i++) {
      const t = i / lenSeg;
      curve.getPointAt(t, _P);
      const N = frames.normals[i], B = frames.binormals[i];
      let r = r0 + (r1 - r0) * Math.pow(t, 0.85);
      r *= 1 + flare * Math.exp(-t * 14);
      for (let j = 0; j <= radSeg; j++) {
        const a = (j / radSeg) * Math.PI * 2;
        const knob = 1 + 0.07 * Math.sin(a * 3 + i * 1.7) * (flare ? 1.6 : 1);
        _N.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)).normalize();
        tb.pos.push(_P.x + _N.x * r * knob, _P.y + _N.y * r * knob, _P.z + _N.z * r * knob);
        tb.nrm.push(_N.x, _N.y, _N.z);
        tb.uv.push(j / radSeg, (t * L) / (Math.PI * 2 * Math.max(r0, 0.05)) * 0.9);
      }
    }
    for (let i = 0; i < lenSeg; i++) {
      for (let j = 0; j < radSeg; j++) {
        const a = base + i * (radSeg + 1) + j, b = a + radSeg + 1;
        tb.idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const tips = [];       // {p, dir, s, pal}
  const maxLevel = high ? 3 : 2;
  function grow(start, dir, len, r0, level, s, pal) {
    const end = start.clone().addScaledVector(dir, len);
    const bend = new THREE.Vector3((Math.random() - 0.5), Math.random() * 0.3, (Math.random() - 0.5)).multiplyScalar(len * 0.18);
    const mid1 = start.clone().lerp(end, 0.5).add(bend);
    end.y += len * 0.06;
    const curve = new THREE.CatmullRomCurve3([start, mid1, end]);
    const r1 = r0 * (level === 0 ? 0.62 : 0.58);
    const radSeg = level === 0 ? (high ? 12 : 9) : level === 1 ? (high ? 8 : 6) : 5;
    addTaperTube(curve, r0, r1, level === 0 ? 10 : 6, radSeg, level === 0 ? 0.75 : 0);
    const endDir = curve.getTangentAt(1).normalize();
    if (level >= maxLevel) { tips.push({ p: end, dir: endDir, s, pal, len }); return; }
    const n = level === 0 ? 3 + (Math.random() < 0.4 ? 1 : 0) : level === 1 ? 3 : 2;
    const az0 = Math.random() * Math.PI * 2;
    for (let k = 0; k < n; k++) {
      const az = az0 + (k / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
      const tilt = (level === 0 ? 0.62 : 0.5) + Math.random() * 0.35;
      // 以父方向為軸轉出子枝
      const ortho = Math.abs(endDir.y) < 0.95 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      const u = new THREE.Vector3().crossVectors(endDir, ortho).normalize();
      const v = new THREE.Vector3().crossVectors(endDir, u).normalize();
      const cd = endDir.clone().multiplyScalar(Math.cos(tilt))
        .addScaledVector(u, Math.sin(tilt) * Math.cos(az)).addScaledVector(v, Math.sin(tilt) * Math.sin(az));
      cd.y += 0.22; cd.normalize();
      const from = k === n - 1 && level === 0 ? curve.getPointAt(0.78) : end.clone();
      grow(from, cd, len * (0.68 + Math.random() * 0.12), r1 * 0.92, level + 1, s, pal);
    }
  }
  function addTree(x, z, scale = 1, palette = 'pink', lean = 0) {
    const dir = new THREE.Vector3(Math.sin(lean) * 0.9 + (Math.random() - 0.5) * 0.12, 1, (Math.random() - 0.5) * 0.12).normalize();
    grow(new THREE.Vector3(x, -0.15, z), dir, 2.05 * scale, 0.21 * scale, 0, scale, palette);
  }
  const treeList = [
    [-14, 10, 2.4, 'pink'], [-18, 2, 2.1, 'white'], [16, 4, 2.2, 'coral'],
    [18, -8, 2.6, 'pink'], [-16, -12, 2.3, 'white'], [-22, 16, 1.8, 'coral'],
    [22, 14, 1.7, 'pink'], [14, 22, 1.5, 'white'], [-37.5, 33.0, 1.6, 'pink'], // 釣魚區走近視線：櫻花移到左外緣
    [-28, -4, 2.0, 'coral'], [26, -2, 2.1, 'pink'], [8, -22, 2.4, 'white'],
    [-8, -24, 2.2, 'pink'], [-36, -8, 2.6, 'pink'], [40, -6, 2.8, 'white'],
    [-30, -28, 2.4, 'coral'], [32, -26, 2.5, 'pink'], [20, -36, 2.2, 'white'],
    [-18, -34, 2.3, 'coral'], [28, 18, 1.9, 'white'], [-37.0, 22.0, 1.7, 'pink'], // 釣魚區左側櫻花外移
  ];
  treeList.forEach(([x, z, sc, pal]) => addTree(x, z, sc, pal, 0));
  addTree(-12.2, 31.5, 2.4, 'pink', 0.42);
  addTree(29.5, 41.0, 1.6, 'rose', -0.2);
  addTree(-25.0, 42.0, 1.8, 'peach', 0.25);
  {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(tb.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(tb.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(tb.uv, 2));
    g.setIndex(tb.idx);
    g.computeTangents && barkNrm && g.index && (() => { try { g.computeTangents(); } catch (e) { /* 法線貼圖用螢幕空間導數 */ } })();
    const trunks = new THREE.Mesh(g, barkMat);
    trunks.castShadow = true; trunks.receiveShadow = true;
    trunks.name = 'beautyTrunks';
    dressing.add(trunks);
  }

  // 枝端花團：外層朝外的小櫻花＋內層填充球體，讓樹冠有體積不透光
  const palCols = {
    pink: [0xffc2d4, 0xffb0c8, 0xffd9e4, 0xff9fbd, 0xffe6ee],
    white: [0xfff6f8, 0xffeaf0, 0xffffff, 0xffdfe8],
    coral: [0xff6f78, 0xff8a86, 0xff5a72, 0xf0465f, 0xff9a90],
    rose: [0xf0507e, 0xff7096, 0xff92b0],
    peach: [0xffb89e, 0xffcbb4, 0xffa68c],
  };
  const fillCols = { pink: 0xb8607c, white: 0xb89aa4, coral: 0x8e2a38, rose: 0x8e2c50, peach: 0xa86a58 };
  const perTip = high ? 120 : mid ? 60 : 26;
  const canopyItems = [], leafItems = [], fillItems = [];
  const _q = new THREE.Quaternion(), _z = new THREE.Vector3(0, 0, 1), _o = new THREE.Vector3();
  tips.forEach((tp) => {
    const s = tp.s;
    const R = (0.5 + Math.random() * 0.2) * s;
    const c0 = tp.p.clone().addScaledVector(tp.dir, R * 0.35);
    const subOff = [0, 1, 2].map(() => new THREE.Vector3(Math.random() - 0.5, (Math.random() - 0.3) * 0.7, Math.random() - 0.5).multiplyScalar(R * 1.2));
    const c = c0;
    for (let i = 0; i < perTip; i++) {
      _o.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1);
      if (_o.lengthSq() > 1 || _o.lengthSq() < 0.01) { i--; continue; }
      _o.normalize();
      if (_o.y < 0) _o.y *= 0.55;
      const c = c0.clone().add(subOff[i % 3]);
      const rr = R * (0.25 + 0.75 * Math.cbrt(Math.random()));
      const pos = c.clone().addScaledVector(_o, rr);
      _q.setFromUnitVectors(_z, _o.clone().add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).multiplyScalar(0.9)).normalize());
      const roll = new THREE.Quaternion().setFromAxisAngle(_o, Math.random() * 6.28);
      const q = roll.multiply(_q);
      const isLeaf = Math.random() < 0.1;
      if (!isLeaf && Math.random() < 0.14) pos.addScaledVector(_o, R * (0.25 + Math.random() * 0.45));
      const shade = Math.min(1, (0.35 + 0.65 * rr / R) * (0.78 + 0.22 * (_o.y * 0.5 + 0.5)));
      const item = { p: pos, q, s: (isLeaf ? 0.2 : 0.15 + Math.random() * 0.12) * s, pal: tp.pal, shade };
      (isLeaf ? leafItems : canopyItems).push(item);
    }
    const nf = high ? 2 : 1;
    for (let k = 0; k < nf; k++) {
      const off = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.4 - 0.1, Math.random() - 0.5).multiplyScalar(R * 0.6);
      fillItems.push({ p: c.clone().add(off), s: R * (0.30 + Math.random() * 0.12), pal: tp.pal });
    }
  });
  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const deepCols = { pink: 0xd94f84, white: 0xd99ab4, coral: 0xc42e4c, rose: 0xb8285a, peach: 0xd8775e };
  const _deep = new THREE.Color();
  const canopyIM = new THREE.InstancedMesh(blossGeo, mats.sakuraSway, Math.max(1, canopyItems.length));
  canopyItems.forEach((d, i) => {
    dummy.position.copy(d.p); dummy.quaternion.copy(d.q); dummy.scale.setScalar(d.s); dummy.updateMatrix();
    canopyIM.setMatrixAt(i, dummy.matrix);
    const pc = palCols[d.pal] || palCols.pink;
    tmpCol.setHex(pc[(Math.random() * pc.length) | 0]);
    tmpCol.lerp(_deep.setHex(deepCols[d.pal] || deepCols.pink), (1 - d.shade) * 0.85);
    canopyIM.setColorAt(i, tmpCol);
  });
  canopyIM.name = 'sakuraCanopy';
  canopyIM.castShadow = true; canopyIM.receiveShadow = true; canopyIM.frustumCulled = false;
  const leafIM = new THREE.InstancedMesh(leafGeo, mats.leafSway, Math.max(1, leafItems.length));
  leafItems.forEach((d, i) => {
    dummy.position.copy(d.p); dummy.quaternion.copy(d.q); dummy.scale.set(d.s * 0.8, d.s, d.s); dummy.updateMatrix();
    leafIM.setMatrixAt(i, dummy.matrix);
    tmpCol.setHSL(0.27 + Math.random() * 0.06, 0.45, 0.42 + Math.random() * 0.12);
    leafIM.setColorAt(i, tmpCol);
  });
  leafIM.name = 'sakuraLeaves';
  leafIM.castShadow = true; leafIM.frustumCulled = false;
  const fillMat = translucent(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), { trans: 0.55, rim: 0.2, glow: 0.05, sway: 0.016 });
  const fillIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), fillMat, Math.max(1, fillItems.length));
  fillItems.forEach((d, i) => {
    dummy.position.copy(d.p); dummy.quaternion.identity(); dummy.rotation.set(Math.random(), Math.random() * 6, 0);
    dummy.scale.set(d.s, d.s * 0.82, d.s); dummy.updateMatrix();
    fillIM.setMatrixAt(i, dummy.matrix);
    fillIM.setColorAt(i, tmpCol.setHex(fillCols[d.pal] || fillCols.pink));
  });
  fillIM.name = 'sakuraFill';
  fillIM.castShadow = true; fillIM.receiveShadow = true; fillIM.frustumCulled = false;
  dressing.add(canopyIM, leafIM, fillIM);
  window.__FX_V3_STATS__ = { tips: tips.length, blossoms: canopyItems.length, leaves: leafItems.length, fills: fillItems.length, trunkVerts: tb.pos.length / 3 };

  // 漂在水面／地面的落瓣
  {
    const n = high ? 900 : mid ? 380 : 120;
    const im = new THREE.InstancedMesh(fallGeo, mats.fallPetal, n);
    const cols = [0xffc2d4, 0xffe6ee, 0xff9fb8, 0xfff4f4, 0xff8a86].map((c) => new THREE.Color(c));
    for (let i = 0; i < n; i++) {
      const nearTree = Math.random() < 0.55;
      let x, z;
      if (nearTree) {
        const t = treeList[(Math.random() * treeList.length) | 0];
        const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * t[2] * 1.9;
        x = t[0] + Math.cos(a) * r; z = t[1] + Math.sin(a) * r;
      } else { x = (Math.random() - 0.5) * 60; z = -6 + Math.random() * 60; }
      if (Math.abs(x) < 2.2 && z > 0 && z < 29) x += Math.sign(x || 1) * 2.4;
      dummy.position.set(x, 0.07 + Math.random() * 0.02, z);
      dummy.rotation.set(-Math.PI / 2 + (Math.random() - 0.5) * 0.3, 0, Math.random() * 6.28);
      dummy.scale.setScalar(0.12 + Math.random() * 0.16);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      im.setColorAt(i, cols[i % cols.length]);
    }
    im.receiveShadow = true;
    im.name = 'sakuraGroundPetals';
    dressing.add(im);
  }

  /* ----- 噪聲地形（取代半球丘） ----- */
  const hillMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.94, metalness: 0, flatShading: false,
  });
  function makeHill(cx, cz, radius, height, segs, pink = 0) {
    const geo = new THREE.PlaneGeometry(radius * 2, radius * 2, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const r = Math.hypot(x, z) / radius;
      const fall = Math.pow(Math.max(0, 1 - r), 1.55);
      const n = fbm2((x + cx) * 0.04, (z + cz) * 0.04);
      const ridge = fbm2((x + cx) * 0.09, (z + cz) * 0.09);
      pos.setY(i, (n * 0.72 + ridge * 0.28 + 0.22) * height * fall);
      const p = pink * (0.55 + n * 0.45);
      colors.push(
        0.24 + p * 0.42 + n * 0.06,
        0.34 + (1 - p) * 0.22 - n * 0.04,
        0.20 + n * 0.08,
      );
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, hillMat);
    mesh.position.set(cx, -height * 0.18, cz);
    mesh.receiveShadow = true;
    dressing.add(mesh);
    return mesh;
  }
  const hillSeg = high ? 48 : 28;
  makeHill(-48, -18, 28, 11, hillSeg, 0.05);
  makeHill(52, -16, 30, 12, hillSeg, 0.08);
  makeHill(-62, 14, 24, 9, hillSeg, 0.72);
  makeHill(66, 12, 26, 10, hillSeg, 0.78);
  makeHill(4, -58, 36, 14, hillSeg, 0.18);
  makeHill(-40, -42, 22, 8, 24, 0.55);
  makeHill(44, -44, 22, 8, 24, 0.15);
  makeHill(-70, -8, 18, 7, 20, 0.2);

  /* ----- 世界空間神光柱 + 太陽 ----- */
  const sunCore = new THREE.Mesh(
    new THREE.SphereGeometry(2.8, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe0a0, fog: false, depthWrite: false, transparent: true, opacity: 0.95 }),
  );
  sunCore.position.copy(sunWorld);
  dressing.add(sunCore);
  const sunHalo = new THREE.Mesh(
    new THREE.SphereGeometry(7.5, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffb060, fog: false, depthWrite: false, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending }),
  );
  sunHalo.position.copy(sunWorld);
  dressing.add(sunHalo);

  const shaftMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: high ? 0.22 : 0.14 },
      uColor: { value: new THREE.Color(1.0, 0.92, 0.72) },
    },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `
      uniform float uTime, uOpacity; uniform vec3 uColor; varying vec2 vUv;
      void main(){
        float x = abs(vUv.x - 0.5) * 2.0;
        float shaft = exp(-x * x * 6.5);
        float rays = 0.55 + 0.45 * sin(vUv.y * 22.0 + uTime * 0.18 + vUv.x * 8.0);
        float fade = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.62, vUv.y);
        float a = shaft * rays * fade * uOpacity;
        gl_FragColor = vec4(uColor * a * 1.4, a);
      }`,
  });
  const shaftGroup = new THREE.Group();
  dressing.add(shaftGroup);
  const sunDir = sunWorld.clone().normalize();
  const shaftCount = high ? 6 : 3;
  for (let i = 0; i < shaftCount; i++) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(3.2 + (i % 3) * 1.2, 56), shaftMat);
    // 放在偏太陽的高空，避免穿過鏡頭與廣場
    const k = 0.22 + i * 0.07;
    plane.position.set(
      sunWorld.x * (1 - k) + 10 * k,
      sunWorld.y * (1 - k) + 22 * k,
      sunWorld.z * (1 - k) + 26 * k,
    );
    plane.lookAt(sunWorld);
    plane.rotation.z += (i - 2.5) * 0.12;
    shaftGroup.add(plane);
  }
  // 門口一道暖金體積光（從樓後／上方打下，對齊進場片）
  const doorShaftGrp = new THREE.Group();
  dressing.add(doorShaftGrp);
  {
    const doorShaftMat = shaftMat.clone();
    doorShaftMat.uniforms = {
      uTime: shaftMat.uniforms.uTime,
      uOpacity: { value: high ? 0.16 : 0.11 },
      uColor: { value: new THREE.Color(1.0, 0.90, 0.68) },
    };
    keep(doorShaftMat);
    for (let i = 0; i < 2; i++) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.4 + i * 0.8, 18), doorShaftMat);
      pl.position.set((i - 0.5) * 1.1, 10.5, 5.5);
      pl.lookAt(0, 2, 8);
      doorShaftGrp.add(pl);
    }
  }

  /* ----- 絲緞飄帶 v3：扁平帶狀、沿長度扭轉，取代圓管 ----- */
  const ribbonCols = [0xff7a5a, 0x5cc9e0, 0xffe2c0, 0xff9fbf, 0xffc46a, 0xff6f8a];
  const ribbons = [];
  function ribbonGeo(curve, width, segs, twist) {
    const pos = [], nrm = [], uv = [], idx = [];
    const frames = curve.computeFrenetFrames(segs, false);
    const P = new THREE.Vector3(), S = new THREE.Vector3();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      curve.getPointAt(t, P);
      const a = twist * t * Math.PI * 2;
      const N = frames.normals[i], B = frames.binormals[i];
      S.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
      const w = width * (0.6 + 0.4 * Math.sin(t * Math.PI));
      pos.push(P.x + S.x * w, P.y + S.y * w, P.z + S.z * w, P.x - S.x * w, P.y - S.y * w, P.z - S.z * w);
      uv.push(0, t, 1, t);
      if (i) { const a0 = (i - 1) * 2; idx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  for (let k = 0; k < (high ? 6 : 4); k++) {
    const pts = [];
    const side = k % 2 ? 1 : -1;
    const z0 = 14 - (k >> 1) * 7.5;
    const x0 = side * (14 + (k % 3) * 1.8);
    for (let i = 0; i < 12; i++) {
      const u = i / 11;
      pts.push(new THREE.Vector3(
        x0 + side * Math.sin(u * Math.PI) * 4.2,
        14 - u * 12.2 + Math.sin(u * 5 + k) * 0.5,
        z0 + Math.cos(u * Math.PI * 1.3) * 2.8,
      ));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const mat = translucent(new THREE.MeshPhysicalMaterial({
      color: ribbonCols[k % ribbonCols.length], roughness: 0.32, metalness: 0.0,
      sheen: 1.0, sheenColor: new THREE.Color(0xfff2e6), sheenRoughness: 0.3,
      side: THREE.DoubleSide, envMapIntensity: 0.9,
    }), { trans: 0.8, rim: 0.25, glow: 0.06 });
    const mesh = new THREE.Mesh(ribbonGeo(curve, 0.34 + (k % 3) * 0.12, 140, 0.8 + (k % 3) * 0.35), mat);
    mesh.castShadow = true;
    mesh.userData.ph = k;
    dressing.add(mesh);
    ribbons.push(mesh);
  }

  /* ----- 熱氣球 ----- */
  const balloons = [];
  function balloon(x, y, z, color, s = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    const sph = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 12), new THREE.MeshStandardMaterial({
      color, roughness: 0.45, metalness: 0.05, emissive: color, emissiveIntensity: 0.08,
    }));
    g.add(sph);
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.38, 0.5), new THREE.MeshStandardMaterial({ color: 0x6a4428, roughness: 0.7 }));
    basket.position.y = -1.75;
    g.add(basket);
    g.userData.baseY = y;
    g.userData.ph = Math.random() * 6;
    dressing.add(g);
    balloons.push(g);
  }
  balloon(-10, 24, 6, 0x7ad7ff, 1.1);
  balloon(5, 28, -2, 0xffc14a, 1.35);
  balloon(16, 22, 8, 0xff8aa0, 0.95);
  balloon(-18, 20, -8, 0xff7a3c, 0.85);
  balloon(10, 30, -18, 0xf2e6c8, 1.05);
  balloon(-4, 26, 14, 0x50c878, 0.75);
  balloon(22, 26, 2, 0xc9a0ff, 0.7);

  /* ----- v4 生物：成群飛鳥（拍翅／滑翔，GPU 拍翅）＋多彩蝴蝶（貼圖集、繞花飛、近鏡頭散景） ----- */
  const lowQ = !high && !mid;
  const _cq = new THREE.Quaternion(), _cv = new THREE.Vector3(), _cv2 = new THREE.Vector3(), _cf = new THREE.Vector3(), _cr = new THREE.Vector3(), _cu = new THREE.Vector3();
  const cDummy = new THREE.Object3D();
  // 共用：翅膀繞身體軸（z）旋轉的頂點改寫
  function flapMat(mat, { fold = true, kindN = 0 } = {}) {
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (shader) => {
      if (prev) prev(shader);
      shader.uniforms.uTime = fxU.uTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
          uniform float uTime;
          attribute float aW; attribute vec3 aFl; ${kindN ? 'attribute float aKind;' : ''}
          vec3 flapP(vec3 p, float th){ float s = sign(p.x); float a = th * s; float c = cos(a), sn = sin(a);
            return vec3(p.x * c - p.y * sn, p.x * sn + p.y * c, p.z); }`)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          float th = ((sin(uTime * aFl.x + aFl.y) * 0.78 + 0.18) * aFl.z + (1.0 - aFl.z) * 0.16) * aW;
          { float a = th * sign(position.x); float ca = cos(a), sa = sin(a); objectNormal = vec3(objectNormal.x * ca - objectNormal.y * sa, objectNormal.x * sa + objectNormal.y * ca, objectNormal.z); }`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          ${fold ? 'transformed.x *= mix(0.35, 1.0, clamp(aFl.z * 4.0 + 0.25, 0.0, 1.0)) * aW + (1.0 - aW);' : ''}
          transformed = flapP(transformed, th);`)
        .replace('#include <uv_vertex>', kindN ? `#include <uv_vertex>
          #ifdef USE_MAP
            vMapUv.x = (vMapUv.x + aKind) / ${kindN.toFixed(1)};
          #endif` : '#include <uv_vertex>');
    };
    const k0 = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
    mat.customProgramCacheKey = () => `flap-${k0}-${fold}-${kindN}`;
    return mat;
  }
  /* 鳥：身體＋兩段式翅膀（展翼 1.0） */
  function birdGeometry() {
    const P = [], W = [];
    const tri = (a, b, c, w) => { P.push(...a, ...b, ...c); W.push(w[0], w[1], w[2]); };
    const nose = [0, 0.01, 0.34], tl = [0, 0, -0.26], top = [0, 0.05, 0.02], bot = [0, -0.05, 0.04], sl = [-0.055, 0, 0.06], sr = [0.055, 0, 0.06];
    tri(nose, sr, top, [0, 0, 0]); tri(nose, top, sl, [0, 0, 0]); tri(nose, bot, sr, [0, 0, 0]); tri(nose, sl, bot, [0, 0, 0]);
    tri(top, sr, tl, [0, 0, 0]); tri(top, tl, sl, [0, 0, 0]); tri(bot, tl, sr, [0, 0, 0]); tri(bot, sl, tl, [0, 0, 0]);
    tri([0, 0, -0.22], [0.1, 0, -0.42], [-0.1, 0, -0.42], [0, 0, 0]);
    [-1, 1].forEach((s) => {
      const r0 = [0.04 * s, 0.0, 0.11], r1 = [0.04 * s, 0.0, -0.09], m0 = [0.27 * s, 0.03, 0.12], m1 = [0.25 * s, 0.01, -0.13], tp = [0.52 * s, 0.0, -0.08];
      tri(r0, m0, r1, [0.2, 0.75, 0.2]); tri(r1, m0, m1, [0.2, 0.75, 0.75]); tri(m0, tp, m1, [0.75, 1.0, 0.75]);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 1));
    g.computeVertexNormals();
    return g;
  }
  const birdGeo = birdGeometry();
  const nWorld = high ? 3 : mid ? 2 : 1, perFlock = high ? 16 : mid ? 10 : 7;
  const nCamFlock = high ? 11 : mid ? 7 : 0, nTreeBirds = high ? 10 : mid ? 6 : 0;
  const birdTotal = nWorld * perFlock + nCamFlock + nTreeBirds;
  const birdMat = flapMat(translucent(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, side: THREE.DoubleSide }), { trans: 0.5, rim: 0.35, glow: 0.05 }));
  const birdIM = new THREE.InstancedMesh(birdGeo, birdMat, birdTotal);
  birdIM.frustumCulled = false; birdIM.castShadow = false;
  const bFl = new Float32Array(birdTotal * 3);
  const bFlAttr = new THREE.InstancedBufferAttribute(bFl, 3); bFlAttr.setUsage(THREE.DynamicDrawUsage);
  birdGeo.setAttribute('aFl', bFlAttr);
  const birdInfo = [];
  {
    const col = new THREE.Color();
    let k = 0;
    for (let f = 0; f < nWorld; f++) for (let i = 0; i < perFlock; i++, k++) {
      const dove = f === 0;
      birdInfo.push({ type: 'flock', f, i, off: new THREE.Vector3((hsh(k) - 0.5) * 9, (hsh(k + 7) - 0.5) * 2.6, (hsh(k + 13) - 0.5) * 6), ph: hsh(k + 3) * 6.28, sp: 9 + hsh(k + 5) * 3, s: dove ? 0.85 + hsh(k) * 0.2 : 0.62 + hsh(k) * 0.16 });
      birdIM.setColorAt(k, col.setHex(dove ? 0xfbf7f0 : 0x313844));
    }
    for (let i = 0; i < nCamFlock; i++, k++) {
      birdInfo.push({ type: 'cam', i, off: new THREE.Vector3((hsh(k * 3) - 0.5) * 3.2 - i * 0.18, (hsh(k * 5) - 0.5) * 1.3, (hsh(k * 7) - 0.5) * 2.4), ph: hsh(k + 1) * 6.28, sp: 10 + hsh(k + 2) * 2.5, s: 0.5 + hsh(k) * 0.12 });
      birdIM.setColorAt(k, col.setHex(i % 4 === 0 ? 0x3a4250 : 0xfffaf2));
    }
    for (let i = 0; i < nTreeBirds; i++, k++) {
      birdInfo.push({ type: 'tree', i, ph: hsh(k + 9) * 6.28, sp: 22 + hsh(k) * 6, s: 0.22 + hsh(k + 4) * 0.06, seed: k * 17.3 });
      birdIM.setColorAt(k, col.setHSL(hsh(k) < 0.5 ? 0.58 : 0.07, 0.55, 0.42));
    }
  }
  dressing.add(birdIM);
  const birdPerch = (typeof tips !== 'undefined' ? tips : []).filter((tp) => tp.p.y > 3.2 && tp.p.y < 11 && tp.p.z > -6 && tp.p.z < 46).map((tp) => tp.p.clone().add(new THREE.Vector3(0, 0.55 * tp.s, 0)));
  const flockDef = [
    { c: new THREE.Vector3(0, 24, 8), R: 38, w: 0.16, h: 3.5, ph: 0.0 },
    { c: new THREE.Vector3(-6, 32, 0), R: 46, w: -0.13, h: 4.0, ph: 2.1 },
    { c: new THREE.Vector3(8, 19, 24), R: 30, w: 0.19, h: 2.5, ph: 4.0 },
  ];

  /* 蝴蝶：8 種翅膀畫在同一張貼圖集 */
  const BF_KINDS = 8;
  const bfAtlas = cvTex(256 * BF_KINDS, 256, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const spec = [
      ['#ffb347', '#ff6a00', '#1a0d05', '#fff6e8', 1], ['#7fe9ff', '#1760ff', '#0b1838', '#bfe8ff', 0],
      ['#ffd6ea', '#ff7fb6', '#a8336a', '#ffffff', 1], ['#fff7a8', '#ffd23c', '#a07612', '#fffbe0', 0],
      ['#ffffff', '#f3efe6', '#3a3a3a', '#333333', 2], ['#efdcff', '#a77cff', '#4a2a8a', '#ffffff', 1],
      ['#fff07a', '#ffd84a', '#1b1408', '#fff7c0', 3], ['#ffc9a8', '#ff6f5e', '#7a2a20', '#fff0dc', 1],
    ];
    spec.forEach(([c0, c1, edge, spot, pat], k) => {
      g.save(); g.translate(k * 256, 0); g.scale(256, 256);
      const fore = new Path2D(); fore.moveTo(0.03, 0.52); fore.bezierCurveTo(0.25, 0.98, 0.75, 1.02, 0.97, 0.93); fore.bezierCurveTo(0.92, 0.72, 0.8, 0.58, 0.62, 0.5); fore.bezierCurveTo(0.4, 0.46, 0.2, 0.44, 0.03, 0.45); fore.closePath();
      const hind = new Path2D(); hind.moveTo(0.03, 0.47); hind.bezierCurveTo(0.42, 0.52, 0.8, 0.42, 0.78, 0.22); hind.bezierCurveTo(0.74, 0.06, 0.5, 0.0, 0.34, 0.02); hind.bezierCurveTo(0.2, 0.05, 0.08, 0.2, 0.03, 0.36); hind.closePath();
      [hind, fore].forEach((p, j) => {
        const gr = g.createRadialGradient(0.05, 0.47, 0.02, 0.1, 0.47, 0.95);
        gr.addColorStop(0, c0); gr.addColorStop(0.7, c1); gr.addColorStop(1, edge);
        g.fillStyle = gr; g.fill(p);
        g.lineWidth = 0.05; g.strokeStyle = edge; g.save(); g.clip(p); g.stroke(p);
        g.lineWidth = 0.007; g.strokeStyle = edge; g.globalAlpha = 0.55;
        for (let v = 0; v < 6; v++) { g.beginPath(); g.moveTo(0.04, 0.47); const a = (j ? 0.15 : -0.85) + v * 0.17; g.quadraticCurveTo(0.4 + Math.cos(a) * 0.1, 0.47 + Math.sin(a) * 0.25, 0.04 + Math.cos(a) * 1.0, 0.47 + Math.sin(a) * 0.62); g.stroke(); }
        g.globalAlpha = 1;
        if (pat === 1) { g.fillStyle = spot; for (let s = 0; s < 9; s++) { const t = s / 8; g.beginPath(); g.arc(j ? 0.3 + t * 0.6 : 0.2 + t * 0.5, j ? 0.9 - t * 0.02 + Math.sin(t * 3) * 0.02 : 0.06 + t * 0.1, 0.016, 0, 7); g.fill(); } }
        if (pat === 2 && j) { g.fillStyle = edge; g.beginPath(); g.ellipse(0.85, 0.88, 0.16, 0.1, 0.3, 0, 7); g.fill(); g.beginPath(); g.arc(0.55, 0.7, 0.04, 0, 7); g.fill(); }
        if (pat === 3) { g.fillStyle = edge; for (let s = 0; s < 4; s++) { g.save(); g.translate(0.2 + s * 0.17, 0.5); g.rotate(j ? -0.35 : 0.35); g.fillRect(-0.02, -0.45, 0.04, 0.9); g.restore(); } }
        g.restore();
      });
      // 身體（貼在翅根）
      g.fillStyle = '#2a1e14'; g.fillRect(0, 0.18, 0.035, 0.66);
      g.restore();
    });
  });
  bfAtlas.wrapS = THREE.ClampToEdgeWrapping;
  function bfGeometry() {
    const P = [], U = [], W = [], I = [];
    const span = 0.3, len = 0.3, z0 = -0.14;
    [-1, 1].forEach((s) => {
      const b = P.length / 3;
      for (let j = 0; j <= 2; j++) for (let i = 0; i <= 2; i++) {
        const u = i / 2, v = j / 2;
        P.push(s * u * span, 0, z0 + v * len); U.push(u * 0.995 + 0.0025, v); W.push(u < 0.01 ? 0 : 0.4 + 0.6 * u);
      }
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const a = b + j * 3 + i; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 1));
    g.setIndex(I); g.computeVertexNormals();
    return g;
  }
  const bfGeo = bfGeometry();
  const bfWorldN = high ? 72 : mid ? 34 : 12;
  const bfNearN = high ? 4 : mid ? 2 : 0;
  const bfTotal = bfWorldN + bfNearN;
  const bfMat = flapMat(translucent(new THREE.MeshStandardMaterial({ map: bfAtlas, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.05, envMapIntensity: 0.7 }), { trans: 0.9, rim: 0.22, glow: 0.07 }), { fold: false, kindN: BF_KINDS });
  const bfIM = new THREE.InstancedMesh(bfGeo, bfMat, bfTotal);
  bfIM.frustumCulled = false;
  const bfFl = new Float32Array(bfTotal * 3), bfKind = new Float32Array(bfTotal);
  const bfFlAttr = new THREE.InstancedBufferAttribute(bfFl, 3); bfFlAttr.setUsage(THREE.DynamicDrawUsage);
  bfGeo.setAttribute('aFl', bfFlAttr);
  bfGeo.setAttribute('aKind', new THREE.InstancedBufferAttribute(bfKind, 1));
  const bfInfo = [];
  const bfHomes = [];
  if (typeof heroFlowers !== 'undefined') heroFlowers.forEach((g) => { const p = new THREE.Vector3(); g.getWorldPosition(p); bfHomes.push(p); });
  for (let i = 0; i < bfTotal; i++) {
    const near = i >= bfWorldN;
    let home;
    if (!near && bfHomes.length && hsh(i * 3.1) < 0.45) {
      home = bfHomes[i % bfHomes.length].clone().add(new THREE.Vector3((hsh(i) - 0.5) * 4, 0.6 + hsh(i + 1) * 1.6, (hsh(i + 2) - 0.5) * 4));
    } else {
      let x = (hsh(i + 11) - 0.5) * 46, z = 2 + hsh(i + 12) * 44;
      if (Math.abs(x) < 2.6) x += Math.sign(x || 1) * 2.8;
      home = new THREE.Vector3(x, 0.7 + Math.pow(hsh(i + 13), 1.6) * 5.0, z);
    }
    bfKind[i] = (i * 5 + Math.floor(hsh(i + 20) * 3)) % BF_KINDS;
    bfInfo.push({ near, home, ph: hsh(i + 30) * 50, sp: 0.35 + hsh(i + 31) * 0.4, fsp: 11 + hsh(i + 32) * 6, s: near ? 1.0 : 0.85 + hsh(i + 33) * 0.6, gl: hsh(i + 34) * 6.28 });
  }
  dressing.add(bfIM);
  const butterflies = []; // 舊介面
  const birds = [];

  function bfPos(d, t, out) {
    const h = d.home, a = t * d.sp + d.ph;
    return out.set(
      h.x + Math.sin(a) * 1.7 + Math.sin(a * 2.3 + 1.3) * 0.6,
      h.y + Math.sin(a * 1.6 + 0.7) * 0.42 + Math.sin(a * 3.7) * 0.12,
      h.z + Math.cos(a * 0.8) * 1.5 + Math.sin(a * 1.9 + 2.1) * 0.55,
    );
  }
  function orient(dm, pos, vel, roll) {
    dm.position.copy(pos);
    _cv2.copy(pos).add(vel);
    dm.lookAt(_cv2);
    if (roll) dm.rotateZ(roll);
  }
  function tickCreatures(tAll, mode, introT) {
    const intro = mode === 'intro';
    // 鏡頭基底
    camera.getWorldDirection(_cf);
    _cr.crossVectors(_cf, camera.up).normalize();
    _cu.crossVectors(_cr, _cf).normalize();
    let shotLocal = 0, shotDur = 1, shotIdx = 0;
    if (intro && typeof shots !== 'undefined') {
      const tt = introT || 0;
      const it = Math.max(0, Math.min(CINE_END - 0.001, tt));
      shotIdx = Math.max(0, shots.findIndex((s) => it >= s.t0 && it < s.t1));
      const sh = shots[shotIdx] || shots[0];
      shotLocal = it - sh.t0; shotDur = sh.t1 - sh.t0;
    }
    const tanF = Math.tan((camera.fov || 42) * Math.PI / 360);
    for (let k = 0; k < birdTotal; k++) {
      const d = birdInfo[k];
      let amp = 1;
      if (d.type === 'flock') {
        const F = flockDef[d.f];
        const a = tAll * F.w + F.ph + d.off.x * 0.004;
        const cx = F.c.x + Math.cos(a) * F.R, cz = F.c.z + Math.sin(a) * F.R * 0.62, cy = F.c.y + Math.sin(tAll * 0.23 + F.ph) * F.h;
        const jt = tAll * 0.9 + d.ph;
        _cv.set(cx + d.off.x + Math.sin(jt) * 0.7, cy + d.off.y + Math.sin(jt * 1.3) * 0.45, cz + d.off.z + Math.cos(jt * 0.8) * 0.7);
        _cv2.set(-Math.sin(a) * F.R * F.w, Math.cos(tAll * 0.23 + F.ph) * F.h * 0.23, Math.cos(a) * F.R * 0.62 * F.w);
        const glide = Math.sin(tAll * 0.42 + d.ph * 0.5) > 0.35;
        amp = glide ? 0.12 : 1;
        cDummy.position.copy(_cv); cDummy.lookAt(_cv.x + _cv2.x, _cv.y + _cv2.y, _cv.z + _cv2.z); cDummy.rotateZ(F.w > 0 ? -0.22 : 0.22);
        cDummy.scale.setScalar(d.s);
      } else if (d.type === 'cam') {
        let vis = intro;
        const D = 11.5 - shotIdx * 0.6;
        const u = (shotLocal - 0.25) / Math.max(1, shotDur - 0.5);
        if (u < 0 || u > 1) vis = false;
        const dir = shotIdx % 2 ? -1 : 1;
        const halfW = D * tanF * (camera.aspect || 1.7) * 1.35;
        const x = dir * (-halfW + 2 * halfW * u);
        const y = D * tanF * (0.38 + 0.18 * u) + (shotIdx === 1 ? D * tanF * 0.2 : 0);
        _cv.copy(camera.position).addScaledVector(_cf, D + d.off.z).addScaledVector(_cr, x + d.off.x * dir).addScaledVector(_cu, y + d.off.y + Math.sin(tAll * 1.1 + d.ph) * 0.18);
        _cv2.copy(_cr).multiplyScalar(dir).addScaledVector(_cu, 0.12).addScaledVector(_cf, -0.15);
        const glide = Math.sin(tAll * 0.9 + d.ph) > 0.5;
        amp = glide ? 0.14 : 1;
        cDummy.position.copy(_cv); cDummy.lookAt(_cv.x + _cv2.x, _cv.y + _cv2.y, _cv.z + _cv2.z); cDummy.rotateZ(-dir * 0.1);
        cDummy.scale.setScalar(vis ? d.s : 0.0001);
      } else {
        // 小鳥：在樹梢之間短距離跳飛，停留時收翅
        const T = 3.2, n = birdPerch.length;
        if (!n) { cDummy.scale.setScalar(0.0001); cDummy.updateMatrix(); birdIM.setMatrixAt(k, cDummy.matrix); continue; }
        const tt = tAll + d.ph * 0.8;
        const seg = Math.floor(tt / T), fr = tt / T - seg;
        const A = birdPerch[Math.floor(hsh(seg * 1.7 + d.seed) * n)], B = birdPerch[Math.floor(hsh((seg + 1) * 1.7 + d.seed) * n)];
        if (fr < 0.55) {
          _cv.copy(A); _cv.y += Math.abs(Math.sin(tt * 5.0)) * 0.05;
          _cv2.set(Math.sin(seg + d.seed), 0, Math.cos(seg + d.seed));
          amp = 0.0;
        } else {
          const q = (fr - 0.55) / 0.45, e = q * q * (3 - 2 * q);
          _cv.lerpVectors(A, B, e); _cv.y += Math.sin(q * Math.PI) * 1.6;
          _cv2.subVectors(B, A); _cv2.y = Math.cos(q * Math.PI) * 2.2;
          amp = 1;
        }
        cDummy.position.copy(_cv); cDummy.lookAt(_cv.x + _cv2.x, _cv.y + _cv2.y, _cv.z + _cv2.z);
        cDummy.scale.setScalar(d.s);
      }
      cDummy.updateMatrix();
      birdIM.setMatrixAt(k, cDummy.matrix);
      bFl[k * 3] = d.sp; bFl[k * 3 + 1] = d.ph; bFl[k * 3 + 2] = amp;
    }
    birdIM.instanceMatrix.needsUpdate = true; bFlAttr.needsUpdate = true;

    for (let i = 0; i < bfTotal; i++) {
      const d = bfInfo[i];
      const gl = Math.sin(tAll * 0.8 + d.gl) > 0.55; // 偶爾滑翔
      if (d.near) {
        const j = i - bfWorldN;
        const vis = intro;
        const Dn = 2.9 + j * 0.6;
        const side = j % 2 ? 1 : -1;
        const hw = Dn * tanF * (camera.aspect || 1.7);
        const a = tAll * 0.5 + d.ph;
        _cv.copy(camera.position).addScaledVector(_cf, Dn + Math.sin(a * 0.7) * 0.3)
          .addScaledVector(_cr, side * hw * (0.62 + Math.sin(a) * 0.16))
          .addScaledVector(_cu, -Dn * tanF * (0.35 - 0.2 * Math.sin(a * 1.3 + 1.0)));
        _cv2.copy(_cr).multiplyScalar(-side * Math.cos(a)).addScaledVector(_cu, 0.3).addScaledVector(_cf, Math.sin(a * 0.7));
        cDummy.position.copy(_cv); cDummy.lookAt(_cv.x + _cv2.x, _cv.y + _cv2.y, _cv.z + _cv2.z);
        cDummy.rotateX(-0.35);
        cDummy.scale.setScalar(vis ? d.s * 0.62 : 0.0001);
      } else {
        bfPos(d, tAll, _cv); bfPos(d, tAll + 0.05, _cv2); _cv2.sub(_cv);
        _cv.y += Math.sin(tAll * d.fsp + d.ph) * 0.035;
        cDummy.position.copy(_cv); cDummy.lookAt(_cv.x + _cv2.x, _cv.y + _cv2.y * 0.3, _cv.z + _cv2.z);
        cDummy.rotateX(-0.3);
        cDummy.scale.setScalar(d.s);
      }
      cDummy.updateMatrix();
      bfIM.setMatrixAt(i, cDummy.matrix);
      bfFl[i * 3] = d.fsp; bfFl[i * 3 + 1] = d.ph; bfFl[i * 3 + 2] = gl ? 0.25 : 1.0;
    }
    bfIM.instanceMatrix.needsUpdate = true; bfFlAttr.needsUpdate = true;
  }

  /* ----- 光塵：散景圓點（離鏡頭近會自然變大變糊） ----- */
  const pollenN = high ? 520 : mid ? 200 : 0;
  let pollen = null;
  if (pollenN) {
    const pg = new THREE.BufferGeometry();
    const ppos = new Float32Array(pollenN * 3);
    for (let i = 0; i < pollenN; i++) {
      ppos.set([(Math.random() - 0.5) * 56, 0.5 + Math.random() * 14, -6 + Math.random() * 54], i * 3);
    }
    pg.setAttribute('position', new THREE.BufferAttribute(ppos, 3));
    pollen = new THREE.Points(pg, new THREE.PointsMaterial({
      map: moteTex, color: 0xffe9c6, size: 0.16, transparent: true, opacity: 0.75, depthWrite: false,
      sizeAttenuation: true, blending: THREE.AdditiveBlending,
    }));
    dressing.add(pollen);
  }
  /* 遠方雲朵：柔邊雲片，增加天空層次 */
  const clouds = [];
  if (high || mid) {
    const cm = new THREE.SpriteMaterial({ map: cloudTex, color: 0xffffff, transparent: true, depthWrite: false, fog: false, opacity: 0.88 });
    const nC = high ? 14 : 7;
    for (let i = 0; i < nC; i++) {
      const sp = new THREE.Sprite(cm);
      const a = -Math.PI * 0.5 + (i / nC - 0.5) * 2.6 + (Math.random() - 0.5) * 0.2;
      const r = 230 + Math.random() * 120;
      sp.position.set(Math.cos(a) * r, 34 + Math.random() * 46, Math.sin(a) * r + 20);
      const s = 70 + Math.random() * 70;
      sp.scale.set(s * 1.6, s, 1);
      sp.userData = { a, r, sp: 0.002 + Math.random() * 0.003 };
      sp.renderOrder = -5;
      dressing.add(sp);
      clouds.push(sp);
    }
  }
  /* 體積光柱：沿太陽方向的柔邊光錐（中心亮、邊緣淡、底部最亮往上漸隱），柱內有浮塵 */
  const beams = [];
  const beamDust = [];
  if (high || mid) {
    const bc = document.createElement('canvas'); bc.width = 64; bc.height = 256;
    { const g = bc.getContext('2d'); const img = g.createImageData(64, 256);
      for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) {
        const u = (x / 63) * 2 - 1, v = y / 255;           // v=0 頂端（往太陽）, 1 底端（地面）
        const across = Math.exp(-u * u * 4.5) * (0.8 + 0.2 * Math.sin(x * 0.9 + y * 0.05));
        const along = Math.min(1, (1 - v) * 18) * Math.pow(v, 0.9);
        const k = Math.max(0, Math.min(1, across * along)) * 255;
        const i = (y * 64 + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = k; img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0); }
    const beamTex = new THREE.CanvasTexture(bc);
    const beamMat = new THREE.MeshBasicMaterial({
      map: beamTex, color: new THREE.Color(1.0, 0.86, 0.62).multiplyScalar(high ? 0.26 : 0.22),
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    });
    const spots = [[-6, 20, 1.6], [5, 13, 1.2], [-3, 3, 1.8], [8, 30, 1.3], [-9, 35, 1.5], [3, -3, 2.0], [-14, 13, 1.4], [12, 21, 1.1], [-1, 9, 0.9], [15, 6, 1.6]];
    const L = 46;
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), sunDirW);
    spots.slice(0, high ? spots.length : 6).forEach(([x, z, r], i) => {
      const m = new THREE.Group();
      for (let c = 0; c < 3; c++) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.4, L), beamMat); pl.rotation.y = (c / 3) * Math.PI; pl.frustumCulled = false; m.add(pl); }
      m.quaternion.copy(q);
      m.position.set(x, 0, z).addScaledVector(sunDirW, L / 2);
      m.renderOrder = 5;
      m.frustumCulled = false;
      dressing.add(m);
      beams.push(m);
      // 柱內浮塵
      for (let k = 0; k < (high ? 34 : 16); k++) {
        const t = Math.random() * 9;
        const a = Math.random() * 6.28, rr = Math.sqrt(Math.random()) * r * 0.8;
        beamDust.push({ base: new THREE.Vector3(x + Math.cos(a) * rr, 0, z + Math.sin(a) * rr), t, sp: 0.05 + Math.random() * 0.08, ph: Math.random() * 6 });
      }
    });
  }
  let beamDustPts = null;
  if (beamDust.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(beamDust.length * 3), 3));
    beamDustPts = new THREE.Points(g, new THREE.PointsMaterial({
      map: moteTex, color: 0xfff0d0, size: 0.09, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
    }));
    beamDustPts.frustumCulled = false;
    dressing.add(beamDustPts);
  }
  function tickBeamDust(tAll) {
    if (!beamDustPts) return;
    const arr = beamDustPts.geometry.attributes.position.array;
    for (let i = 0; i < beamDust.length; i++) {
      const d = beamDust[i];
      const t = (d.t + tAll * d.sp) % 9;
      arr[i * 3] = d.base.x + sunDirW.x * t + Math.sin(tAll * 0.5 + d.ph) * 0.15;
      arr[i * 3 + 1] = 0.3 + sunDirW.y * t + Math.sin(tAll * 0.7 + d.ph) * 0.1;
      arr[i * 3 + 2] = d.base.z + sunDirW.z * t;
    }
    beamDustPts.geometry.attributes.position.needsUpdate = true;
  }

  /* ----- 落花 v3：杯狀小瓣、隨機色、翻飛 ----- */
  const petalN = high ? 420 : mid ? 200 : 90;
  const fall = new THREE.InstancedMesh(fallGeo, mats.fallPetal, petalN);
  fall.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fall.frustumCulled = false;
  fall.castShadow = high;
  fall.name = 'sakuraFallingPetals';
  dressing.add(fall);
  const petalData = [];
  {
    const fc = [0xffc2d4, 0xffe6ee, 0xff9fb8, 0xfff4f4, 0xff8a86, 0xffb89e].map((c) => new THREE.Color(c));
    for (let i = 0; i < petalN; i++) {
      petalData.push({
        x: (Math.random() - 0.5) * 50,
        y: 1 + Math.random() * 18,
        z: -8 + Math.random() * 60,
        s: 0.10 + Math.random() * 0.16,
        sp: 0.35 + Math.random() * 0.6,
        ph: Math.random() * 6,
        spin: 0.6 + Math.random() * 1.6,
      });
      fall.setColorAt(i, fc[i % fc.length]);
    }
  }

  /* ----- 大廳：地板、光柱、光塵 ----- */
  const floorOrig = floorMat ? { r: floorMat.roughness, m: floorMat.metalness, e: floorMat.envMapIntensity } : null;
  if (floorMat) {
    floorMat.roughness = 0.18;
    floorMat.metalness = 0.62;
    floorMat.envMapIntensity = 1.15;
  }
  if (hall) {
    hall.traverse((o) => { if (o.isMesh) { o.castShadow = o.castShadow || false; o.receiveShadow = true; } });
  }
  const shafts = new THREE.Group();
  shafts.name = 'lobbyShafts';
  if (hall) hall.add(shafts);
  const lobbyShaftMat = new THREE.MeshBasicMaterial({
    color: 0xfff0c8, transparent: true, opacity: 0.045,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 1.4, 8.5, 10, 1, true), lobbyShaftMat);
    m.position.set(-3 + i * 2.0, 4.2, 1.2);
    m.rotation.x = 0.18;
    shafts.add(m);
  }
  const dustN = high ? 200 : 90;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) dustPos.set([(Math.random() - 0.5) * 10, 0.4 + Math.random() * 5.5, -2 + Math.random() * 6], i * 3);
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0xffe8c0, size: 0.06, transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: true,
  }));
  shafts.add(dust);

  /* ----- 角色 v3：圓潤軀幹／四肢、絨毛感皮膚、邊緣光（不動換裝掛點） ----- */
  function furTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) {
      const x = Math.random() * 256, y = Math.random() * 256, l = 3 + Math.random() * 7, a = 1.35 + (Math.random() - 0.5) * 0.5;
      const v = 90 + Math.random() * 120 | 0;
      g.strokeStyle = `rgba(${v},${v},${v},0.55)`; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
    return t;
  }
  function rimMat(mat, strength = 0.5, col = 'vec3(1.0, 0.88, 0.72)') {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSunV = fxU.uSunV;
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uSunV;')
        .replace('#include <opaque_fragment>', `
          {
            vec3 Vv = normalize(vViewPosition); vec3 Nn = normalize(normal);
            float f = pow(1.0 - clamp(dot(Nn, Vv), 0.0, 1.0), 3.0);
            float side = 0.55 + 0.45 * clamp(dot(Nn, uSunV) + 0.3, 0.0, 1.0);
            outgoingLight += ${col} * f * side * ${strength.toFixed(3)};
          }
          #include <opaque_fragment>`);
    };
    mat.customProgramCacheKey = () => `rim-${strength}`;
    return mat;
  }
  function lathe(profile, segs = 40) {
    return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segs);
  }
  // 單位尺寸圓角幾何：保留原本的 scale（換裝系統會改 scale／材質），只換外形
  const unitPill = (() => {
    const pts = [];
    const n = 8, rr = 0.09;
    pts.push(new THREE.Vector2(0.0001, -0.5));
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI / 2; pts.push(new THREE.Vector2(0.5 - rr + Math.cos(a) * rr, -0.5 + rr + Math.sin(a) * rr)); }
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; pts.push(new THREE.Vector2(0.5 - rr + Math.cos(a) * rr, 0.5 - rr + Math.sin(a) * rr)); }
    pts.push(new THREE.Vector2(0.0001, 0.5));
    const g = new THREE.LatheGeometry(pts, 28); g.userData.v3 = true; return g;
  })();
  const unitRound = (() => { const g = new RoundedBoxGeometry(1, 1, 1, 4, 0.22); g.userData.v3 = true; return g; })();
  const fur = furTexture();
  const swap = new Map();
  function upgradeMat(m, kind) {
    if (!m || !m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) return m;
    if (m.emissive && m.emissive.getHex() !== 0 && m.emissiveIntensity > 0.3) return m;
    if (swap.has(m)) return swap.get(m);
    const n = new THREE.MeshPhysicalMaterial({
      color: m.color.clone(), map: m.map || null,
      roughness: kind === 'skin' ? 0.72 : Math.max(0.5, m.roughness), metalness: kind === 'skin' ? 0 : Math.min(m.metalness, 0.15),
      sheen: kind === 'skin' ? 1.0 : 0.8,
      sheenColor: new THREE.Color(kind === 'skin' ? 0xffd2a0 : 0xffffff), sheenRoughness: kind === 'skin' ? 0.5 : 0.35,
      bumpMap: kind === 'skin' ? fur : null, bumpScale: kind === 'skin' ? 0.6 : 0,
      envMapIntensity: 0.6,
    });
    rimMat(n, kind === 'skin' ? 0.55 : 0.4);
    swap.set(m, n);
    return n;
  }
  const torsoGeo = lathe([[0.001, -0.40], [0.22, -0.39], [0.31, -0.33], [0.355, -0.18], [0.36, -0.02], [0.35, 0.12], [0.34, 0.22], [0.31, 0.30], [0.24, 0.36], [0.14, 0.395], [0.001, 0.40]], 48);
  torsoGeo.userData.v3 = true;
  function cowFix(av, bd) {
    if (!av) return;
    av.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const g = o.geometry;
      if (!g.userData.v3) {
        if (bd && o.parent === bd && Math.abs(o.position.y - 1.17) < 0.03 && g.type === 'BoxGeometry' && Math.abs(o.scale.x - 1) < 0.01) {
          o.geometry = torsoGeo; o.scale.set(1.0, 1.0, 0.66); o.castShadow = true; o.name = 'beautyTorso';
        } else if (g.type === 'BoxGeometry' && g.parameters && g.parameters.width === 1 && g.parameters.height === 1 && g.parameters.depth === 1) {
          const leg = o.scale.y > 0.45 && o.scale.y > o.scale.x * 1.8;
          o.geometry = leg ? unitPill : unitRound;
          o.castShadow = true;
        } else if (g.type === 'SphereGeometry' && g.parameters && g.parameters.widthSegments < 16) {
          const p = g.parameters; const ng = new THREE.SphereGeometry(p.radius, 24, 16); ng.userData.v3 = true; o.geometry = ng;
        } else if (g.type === 'CylinderGeometry' && g.parameters && g.parameters.radialSegments < 12) {
          const p = g.parameters; const ng = new THREE.CylinderGeometry(p.radiusTop * 0.85, p.radiusBottom, p.height, 16, 3); ng.userData.v3 = true; o.geometry = ng;
        }
      }
      if (o.material && !Array.isArray(o.material) && o.material.isMeshStandardMaterial && !o.material.isMeshPhysicalMaterial) {
        const hex = o.material.color ? o.material.color.getHex() : 0;
        o.material = upgradeMat(o.material, (hex === 0xa8703f || hex === 0xe9c49a) ? 'skin' : 'cloth');
      }
    });
  }
  function refineCow(av, bd, hd) {
    if (!av) return;
    if (hd) {
      hd.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        const t = o.geometry.type;
        if (t === 'BoxGeometry' && o.position.length() < 0.08) {
          o.geometry = new THREE.SphereGeometry(0.40, 40, 28); o.geometry.userData.v3 = true;
          o.scale.set(1.08, 0.94, 1.08);
        } else if (t === 'BoxGeometry' && o.position.z > 0.2) {
          o.geometry = new THREE.SphereGeometry(0.22, 28, 20); o.geometry.userData.v3 = true;
          o.scale.set(1.2, 0.72, 1.08);
          o.position.set(0, -0.12, 0.36);
        }
      });
      hd.children.forEach((o) => {
        if (o.isMesh && o.geometry && o.geometry.type === 'SphereGeometry' && Math.abs(o.position.x) > 0.4 && o.position.y < 0.15) {
          o.scale.set(1.85, 0.7, 0.95);
          o.rotation.z = Math.sign(o.position.x || 1) * 0.35;
          o.position.y = -0.04;
        }
      });
    }
    if (bd) {
      bd.children.forEach((o) => {
        if (o.isGroup && Math.abs(Math.abs(o.position.x) - 0.47) < 0.02 && Math.abs(o.position.y - 1.5) < 0.02) o.position.x = Math.sign(o.position.x) * 0.43;
      });
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.2, 0.034, 12, 28, Math.PI),
        new THREE.MeshPhysicalMaterial({ color: 0xf7f4ef, roughness: 0.5, sheen: 0.6, sheenColor: new THREE.Color(0xffffff) }),
      );
      collar.geometry.userData.v3 = true;
      collar.position.set(0, 1.53, 0.1);
      collar.rotation.x = Math.PI / 2 + 0.18;
      collar.name = 'beautyCollar';
      bd.add(collar);
    }
    cowFix(av, bd);
  }
  // v4b：玩家角色維持正式版原樣（不換幾何、不換材質），避免影響走路動作與服裝字樣

  // 金牛雕像：圓角化
  streetClassic.children.forEach((o) => {
    if (!(o.isGroup && Math.abs(o.position.x + 9.5) < 0.3 && Math.abs(o.position.z - 9) < 0.3)) return;
    o.traverse((c) => {
      if (c.isMesh && c.geometry && c.geometry.type === 'BoxGeometry' && !c.geometry.userData.v3) {
        const w = c.scale.x, h = c.scale.y, dd = c.scale.z;
        c.geometry = new RoundedBoxGeometry(w, h, dd, 5, Math.min(w, h, dd) * 0.42); c.scale.set(1, 1, 1);
      }
      if (c.isMesh && c.material && c.material.metalness > 0.9) { c.material.roughness = 0.2; c.material.envMapIntensity = 1.5; }
      c.castShadow = true;
    });
  });

  /* ----- 後製 v3：深度霧＋遮擋神光＋景深（高畫質）→ 光暈 → 色調映射 → 顯示空間調色 ----- */
  const tm = params.get('tm');
  renderer.toneMapping = tm === 'aces' ? THREE.ACESFilmicToneMapping : tm === 'agx' ? THREE.AgXToneMapping : THREE.ACESFilmicToneMapping;
  const composer = new EffectComposer(renderer);
  let atmos = null;
  if (high || mid) {
    atmos = new AtmospherePass(scene, camera, { samples: high ? 4 : 0, rays: high ? 48 : 24, dof: high ? 24 : 0 });
    composer.addPass(atmos);
  } else {
    composer.addPass(new RenderPass(scene, camera));
  }
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), high ? 0.5 : 0.36, 0.6, 1.4);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass(FinalGradeShader);
  if (!high) { grade.uniforms.uGrain.value = 0.02; grade.uniforms.uCA.value = 0.0; }
  composer.addPass(grade);
  composer.setSize(innerWidth, innerHeight);
  const _sz = new THREE.Vector2();
  function syncGradeRes() { renderer.getDrawingBufferSize(_sz); grade.uniforms.uRes.value.copy(_sz); }
  syncGradeRes();
  const bloomStr0 = bloom.strength, bloomThr0 = bloom.threshold, bloomRad0 = bloom.radius;
  const exp0 = renderer.toneMappingExposure;
  const sat0 = grade.uniforms.uSat.value, soft0 = grade.uniforms.uSoft.value;
  const moonI0 = moon ? moon.intensity : 0;
  const sunOp0 = sunCore.material.opacity, haloOp0 = sunHalo.material.opacity;
  const entI0 = entL ? entL.intensity : 0;
  // 相容舊介面（v2 名稱）
  const bokeh = atmos && high ? { uniforms: atmos.uniforms } : null;
  const god = null;

  const sunNdc = new THREE.Vector3();

  /* ----- 電影運鏡（約 17.5 秒；第二鏡為角色背影看樓） ----- */
  const CINE_END = 17.5;
  function ease(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function lerp3(out, a, b, t) {
    out.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
  }
  const shots = [
    { t0: 0, t1: 4.0, p0: [24, 7.6, 54], p1: [19.5, 6.8, 45], l0: [2, 5.5, 8], l1: [0, 8, 2], focus: 12, ap: 0.0028, fov: 42 },
    { t0: 4.0, t1: 8.6, p0: [4.0, 1.88, 30.6], p1: [3.2, 2.05, 27.6], l0: [1.8, 7.2, 2], l1: [0.5, 12, -6], focus: 4.6, ap: 0.0042, fov: 42 },
    { t0: 8.6, t1: 12.8, p0: [4.0, 0.40, 25], p1: [0.6, 2.6, 16.5], l0: [3.2, 1.4, 12], l1: [0, 7, -4], focus: 9, ap: 0.006, fov: 46 },
    { t0: 12.8, t1: 17.5, p0: [18, 16, 54], p1: [0.9, 3.3, 13.8], l0: [0, 14, -2], l1: [0, 2.4, -2], focus: 26, ap: 0.005, fov: 44 },
  ];
  const _p = new THREE.Vector3(), _l = new THREE.Vector3();
  let shotAp = 0.006, introFov = false;
  function restoreGameFov() {
    if (!introFov) return; introFov = false;
    const a = camera.aspect || (innerWidth / innerHeight);
    camera.fov = a < 0.8 ? 72 : a < 1.2 ? 62 : 52; camera.updateProjectionMatrix();
  }
  function cameraAt(t, camPos, camLook, camObj) {
    const tt = Math.max(0, Math.min(CINE_END - 0.001, t));
    const sh = shots.find((s) => tt >= s.t0 && tt < s.t1) || shots[shots.length - 1];
    const k = ease((tt - sh.t0) / (sh.t1 - sh.t0));
    lerp3(_p, sh.p0, sh.p1, k);
    lerp3(_l, sh.l0, sh.l1, k);
    const asp = (camObj && camObj.aspect) || (innerWidth / innerHeight);
    let vf = sh.fov;
    if (asp < 1.3) {
      const want = Math.tan(sh.fov * Math.PI / 360) * Math.min(2.8, 1.45 / asp);
      vf = Math.min(70, Math.atan(want) * 360 / Math.PI);
      const rest = want / Math.tan(vf * Math.PI / 360);
      if (rest > 1.001) { _p.sub(_l).multiplyScalar(Math.min(1.25, rest)).add(_l); if (_p.y < 0.35) _p.y = 0.35; }
    }
    introFov = true;
    camPos.copy(_p);
    camLook.copy(_l);
    if (camObj) { camObj.fov = vf; camObj.updateProjectionMatrix(); }
    if (atmos) atmos.uniforms.uFocus.value = sh.focus;
    shotAp = sh.ap != null ? sh.ap : 0.006;
    return sh;
  }
  const captions = [
    [0, '黃金日光中的史塔金融大樓'],
    [4.0, '今天，也準時來上班'],
    [8.6, '沿水岸走進大門'],
    [12.8, '歡迎來到交易大廳'],
  ];

  let lookIsFx = true;
  function applyLook(fx) {
    lookIsFx = fx;
    for (const o of (fx ? lookFx : lookOrig)) { if (o.c && o.L !== backL) o.L.color.copy(o.c); if (o.g) o.L.groundColor.copy(o.g); o.L.intensity = o.i; }
    scene.environment = fx ? envFx : envOrig;
    if (floorMat && floorOrig) {
      if (fx) { floorMat.roughness = 0.18; floorMat.metalness = 0.62; floorMat.envMapIntensity = 1.15; }
      else { floorMat.roughness = floorOrig.r; floorMat.metalness = floorOrig.m; floorMat.envMapIntensity = floorOrig.e; }
    }
  }
  function setOutdoor(on) {
    dressing.visible = on && !isCyber;
    if (scene.fog) scene.fog.density = on ? ((high || mid) ? 0.0030 : 0.0056) : 0.0018;
    shafts.visible = !on;
    shaftGroup.visible = on;
    sunCore.visible = on;
    sunHalo.visible = on;
  }

  let fps = 0, fpsAcc = 0, frames = 0, walkStarted = false;

  function tick(dt, state) {
    const { tAll: tReal, mode, floorNow, introT } = state;
    if (mode !== 'intro') restoreGameFov();
    // 逐格輸出（凍結時間）時，所有動畫改跟鏡頭時間走，分段平行算圖也能接得上
    const tAll = tReal;
    const tP = tAll;
    frames++; fpsAcc += dt;
    if (fpsAcc >= 0.5) { fps = frames / fpsAcc; frames = 0; fpsAcc = 0; }

    const isLobby = !floorNow || floorNow === 'lobby';
    setOutdoor(isLobby && !isCyber);
    // 戶外廣場：降低曝光／bloom／陽光與步道反光，避免彩虹路過曝；室內維持原參數
    const outLook = !!state.outdoor && !isCyber;
    // 花園質感對 18s 範例：略回暖金曝光／神光，仍比室內溫和、不做賽博夜景
    bloom.strength = outLook ? (high ? 0.30 : 0.20) : bloomStr0;
    bloom.threshold = outLook ? 1.62 : bloomThr0;
    bloom.radius = outLook ? 0.52 : bloomRad0;
    renderer.toneMappingExposure = outLook ? (high ? 0.80 : 0.84) : exp0;
    grade.uniforms.uSat.value = outLook ? 1.14 : sat0;
    grade.uniforms.uSoft.value = outLook ? 0.016 : soft0;
    if (moon) moon.intensity = outLook ? moonI0 * 0.62 : moonI0;
    sunCore.material.opacity = outLook ? 0.78 : sunOp0;
    sunHalo.material.opacity = outLook ? 0.20 : haloOp0;
    if (entL) entL.intensity = outLook ? Math.min(entI0, 16) : entI0;
    pathMat.clearcoat = outLook ? 0.22 : pathLook0.clearcoat;
    pathMat.sheen = outLook ? 0.10 : pathLook0.sheen;
    pathMat.envMapIntensity = outLook ? 0.28 : pathLook0.env;
    pathMat.roughness = outLook ? 0.42 : pathLook0.rough;
    flowMats.forEach((m, i) => {
      const o = flowLook0[i] || flowLook0[0];
      m.clearcoat = outLook ? 0.16 : o.clearcoat;
      m.sheen = outLook ? 0.08 : o.sheen;
      m.envMapIntensity = outLook ? 0.20 : o.env;
      m.roughness = outLook ? 0.46 : o.rough;
    });
    // 進場強光柱；廣場遊玩保留弱暖金神光（對齊 18s），門口另有 doorShaft
    { const cine = mode === 'intro'; for (const b of beams) b.visible = cine; if (beamDustPts) beamDustPts.visible = cine;
      shaftGroup.visible = outLook || cine;
      if (typeof doorShaftGrp !== 'undefined' && doorShaftGrp) doorShaftGrp.visible = outLook || cine;
      shaftMat.uniforms.uOpacity.value = cine ? (high ? 0.22 : 0.14) : (high ? 0.10 : 0.07);
    }

    waterU.uTime.value = tAll;
    vista2Tick(tAll);
    if (finCity) finCity.tick(tAll);
    if (waterSwirl) waterSwirl.offset.set(tAll * 0.006, tAll * 0.003);
    if (causticsTex) causticsTex.offset.set(tAll * 0.02, tAll * 0.014);
    swirlMat.opacity = 0.36 + Math.sin(tAll * 0.25) * 0.05;
    shaftMat.uniforms.uTime.value = tAll;
    tickLed(tAll);

    fxU.uTime.value = tAll;
    camera.updateMatrixWorld();
    fxU.uSunV.value.copy(sunDirW).transformDirection(camera.matrixWorldInverse);
    balloons.forEach((b) => {
      b.position.y = b.userData.baseY + Math.sin(tAll * 0.55 + b.userData.ph) * 0.55;
      b.rotation.y = Math.sin(tAll * 0.12 + b.userData.ph) * 0.2;
    });
    heroFlowers.forEach((g, i) => { g.rotation.y += Math.sin(tAll * 0.2 + i) * dt * 0.05; });

    if (sparkles) {
      for (let i = 0; i < sparkData.length; i++) {
        const d = sparkData[i];
        const pulse = 0.3 + Math.abs(Math.sin(tAll * 2.2 + d.ph)) * d.s;
        dummy.position.set(d.x, 0.08, d.z);
        dummy.scale.setScalar(pulse);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        sparkles.setMatrixAt(i, dummy.matrix);
      }
      sparkles.instanceMatrix.needsUpdate = true;
    }

    for (let i = 0; i < petalN; i++) {
      const d = petalData[i];
      // 純時間函數（逐格輸出可分段平行算，結果一致）
      const fallH = 19.5;
      const yy = ((d.y - d.sp * 0.6 * tP) % fallH + fallH) % fallH + 0.12;
      const cyc = Math.floor((d.sp * 0.6 * tP - d.y) / fallH);
      const jx = Math.sin(cyc * 12.9898 + d.ph * 78.233) * 22, jz = Math.cos(cyc * 4.1414 + d.ph * 9.17) * 28;
      dummy.position.set(d.x + jx - Math.cos(tP * 0.4 + d.ph) * 1.1, yy, d.z + jz + Math.sin(tP * 0.3 + d.ph) * 0.9);
      if (dummy.position.z < -8) dummy.position.z += 60; if (dummy.position.z > 52) dummy.position.z -= 60;
      const near = dummy.position.distanceTo(camera.position);
      dummy.rotation.set(tP * d.spin + d.ph, Math.sin(tP * d.spin * 0.7 + d.ph) * 1.4, Math.sin(tP * 0.9 + d.ph) * 0.8);
      dummy.scale.setScalar(near < 1.6 ? 0.0001 : d.s);
      dummy.updateMatrix();
      fall.setMatrixAt(i, dummy.matrix);
    }
    fall.instanceMatrix.needsUpdate = true;

    tickCreatures(tAll, mode, introT);
    if (pollen) {
      const arr = pollen.geometry.attributes.position.array;
      for (let i = 0; i < pollenN; i++) {
        arr[i * 3 + 1] += dt * (0.15 + (i % 5) * 0.04);
        arr[i * 3] += Math.sin(tAll * 0.3 + i) * dt * 0.08;
        if (arr[i * 3 + 1] > 17) arr[i * 3 + 1] = 0.5;
      }
      pollen.geometry.attributes.position.needsUpdate = true;
    }

    glints.forEach((g) => {
      const u = g.userData;
      const tw = Math.pow(Math.abs(Math.sin(tAll * u.sp + u.ph)), 10);
      g.scale.setScalar(u.base * (0.15 + tw * 1.1));
      g.material.opacity = 0.95;
    });
    clouds.forEach((c) => { const u = c.userData; const a = u.a + tAll * u.sp * 0.05; c.position.x = Math.cos(a) * u.r; c.position.z = Math.sin(a) * u.r + 20; });
    ribbons.forEach((r, i) => { r.rotation.y = Math.sin(tAll * 0.35 + i) * 0.035; r.position.y = Math.sin(tAll * 0.6 + i * 1.3) * 0.12; });

    const outdoor = (mode === 'intro' || mode === 'orbit') && isLobby;
    if (outdoor !== lookIsFx) applyLook(outdoor);
    if (atmos) {
      const u = atmos.uniforms;
      sunNdc.copy(sunWorld).add(camera.position).applyMatrix4(camera.matrixWorldInverse);
      const inFront = sunNdc.z < 0;
      sunNdc.copy(camera.position).add(sunWorld).project(camera);
      u.uSunUv.value.set(sunNdc.x * 0.5 + 0.5, sunNdc.y * 0.5 + 0.5);
      u.uSunDir.value.copy(sunDirW);
      u.uSunFacing.value = inFront ? 1 : 0;
      // v4b：遊玩（室內）不加光芒與霧霾，保留正式版角色與服裝字樣的對比
      // 廣場遊玩也留一點神光（弱於進場），對齊 18s 範例暖金 God Rays
      const plazaRays = isLobby && !isCyber && !!state.outdoor;
      u.uRayStrength.value = isLobby && !isCyber && outdoor ? (high ? 1.20 : 0.90) : (plazaRays ? (high ? 0.78 : 0.52) : 0);
      u.uFogAmt.value = isLobby && !isCyber && outdoor ? 1 : (plazaRays ? 0.72 : 0);
      u.uFogDensity.value = high ? 0.0016 : 0.0018;
      u.uFogCol.value.set(0.92, 0.62, 0.50);
      u.uSunCol.value.set(1.0, 0.70, 0.38);
      u.uAperture.value = outdoor && high ? shotAp : 0.0;
      u.uTime.value = tAll;
    }
    grade.uniforms.uTime.value = tAll;
    tickBeamDust(tAll);

    if (dust) {
      const arr = dust.geometry.attributes.position.array;
      for (let i = 0; i < dustN; i++) {
        arr[i * 3 + 1] += dt * (0.12 + (i % 5) * 0.03);
        if (arr[i * 3 + 1] > 6) arr[i * 3 + 1] = 0.4;
      }
      dust.geometry.attributes.position.needsUpdate = true;
    }

    window.__FX_FPS__ = fps;
    window.__FX_T__ = mode === 'intro' ? introT : tAll;
    window.__FX_READY__ = true;
  }

  function driveIntro(introT, bag) {
    if (introT >= CINE_END) { restoreGameFov(); return false; }
    cameraAt(introT, bag.camPos, bag.camLook, camera);
    bag.camPosT.copy(bag.camPos);
    bag.camLookT.copy(bag.camLook);
    if (bag.caption) {
      let text = captions[0][1];
      for (const [tt, c] of captions) if (introT >= tt) text = c;
      bag.caption(text);
    }
    return true;
  }

  function placeAvatarOnPath(t, av) {
    let u;
    if (t < 4.0) u = 0.28;
    else if (t < 8.6) u = 0.30 + (t - 4.0) * 0.008;
    else if (t < 12.8) u = 0.36 + (t - 8.6) * 0.04;
    else u = Math.min(0.78, 0.53 + (t - 12.8) * 0.05);
    const pos = pathCurve.getPointAt(u);
    av.position.set(pos.x, 0, pos.z);
    av.rotation.set(0, Math.atan2(pos.x * 0.25 - pos.x, -10), 0);
  }

  addEventListener('resize', () => { composer.setSize(innerWidth, innerHeight); syncGradeRes(); });

  // 聖誕季節皮膚（12/15–12/29 台北時間自動；?xmas=1 預覽）。失敗不影響原畫面
  let xmas = null;
  if (!isCyber) {
    try { xmas = installXmas({ scene, dressing, camera, renderer, moon, grade, atmos, high, mid, keep, canopy: canopyItems.map((d) => d.p), trees: treeList.map(([x, z, sc]) => ({ x, z, s: sc })).concat([{ x: -12.2, z: 31.5, s: 2.4 }, { x: 29.5, z: 41.0, s: 1.6 }, { x: -25.0, z: 42.0, s: 1.8 }]) }); }
    catch (e) { console.warn('聖誕皮膚載入失敗', e); xmas = null; }
  }
  const api = {
    composer,
    high,
    atmos, bloom, grade, renderer, scene, fxU, avatar,
    CINE_END,
    tick: (dt, state) => { tick(dt, state); if (xmas) xmas.tick(dt, state); },
    driveIntro,
    cameraAt,
    placeAvatarOnPath,
    pathCurve,
    render() { composer.render(); },
    shouldStartWalk(introT) { return introT >= 14.2 && !walkStarted && (walkStarted = true); },
    fps: () => fps,
    setLedAnim(on) { ledAnimOn = !!on; if (xmas) xmas.setMotion(!!on); },
    /** 本機截圖用：0–1（或任意實數）對齊帶子循環位移；低動態時停捲，仍可見多檔。 */
    setTickerOffset(x) {
      if (!tickerState) return;
      const loop = tickerState.loopPx || 1;
      const u = Number(x);
      tickerState.scroll = (Number.isFinite(u) ? u : 0) * loop;
      tickerState.syncTapeUV();
    },
    getTickerSnapshot() {
      if (!tickerState) return [];
      const loop = tickerState.loopPx || 1;
      const vis = (tickerTexs[0] && tickerTexs[0].userData && tickerTexs[0].userData.visPx) || 0;
      return {
        source: tickerState.source,
        scroll: tickerState.scroll,
        loopPx: loop,
        visPx: vis,
        offset: loop ? (tickerState.scroll % loop) / loop : 0,
        items: (tickerState.items || []).map((it) => ({ title: it.title, name: it.name, symbol: it.symbol, quote: it.quote, date: it.date, dir: it.dir, src: it.src || null, stale: !!it.stale })),
      };
    },
    dispose() {},
  };
  window.__FX_READY__ = true;
  return api;
}
