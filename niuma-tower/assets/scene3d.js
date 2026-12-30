import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { STAR_LOGO_UI, TOWER_NAME, EVENT_NAME, isCyber, logoStyle } from './brand.js';
import { itemById } from './shop-catalog.js?v=20261229d';
import { LEO_HEAD } from './uikit.js'; // 董事長上課大頭（data URI 模組）
import { CLASSMATES, CLASSMATE_SCALE, boardLines } from './office.js';
import { installBeautyFx } from './beauty-fx.js?v=20261229a';
import { xmasActive, applyXmasHat, xmasTsmcLook } from './xmas.js?v=20261212c';
import { installLeisure3D } from './leisure.js?v=20261230a';
import { installNye2027_3D } from './nye2027.js?v=20261230a';
import { installOutdoor, orbitAt, introCamAt, introOrbitDeg, ORBIT_DUR, ORBIT_LOOK, INTRO_DUR, INTRO_A_END, INTRO_B_END, INTRO_WALK_AT, OUT_POS, OUT_SPOTS, isOutdoorPos, isNearDoor, clampOutdoorAvatar, routeOutdoor, detectFxTier, skyMood, limitUpState, PATH_DOTS } from './outdoor.js';

/* 史塔金融大樓：低面數程序生成場景（無外部模型） */
const FONT = '"Noto Sans CJK TC","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
const C = { cyan: 0x3ef2ff, gold: 0xffc85a, up: 0xff5468, down: 0x2fd38a, navy: 0x0b1630 };
const HUB = new THREE.Vector3(0, 0, -7.5);
// 兩層樓共用同一格局：obj＝物件位置、spot＝小人站位、f＝面向
const SLOT = {
  A: { obj: [-7.6, -3.2], spot: [-5.5, -3.2], f: [-1, 0] },
  B: { obj: [7.6, -3.2], spot: [5.5, -3.2], f: [1, 0] },
  C: { obj: [-8.2, -8], spot: [-6.2, -8], f: [-1, 0] },
  D: { obj: [6.6, -8], spot: [4.5, -8], f: [1, 0] },
  E: { obj: [-7.4, -12.4], spot: [-5.2, -12.4], f: [-1, 0] },
  F: { obj: [8.9, -11.8], spot: [6.5, -11.8], f: [1, 0] },
  G: { obj: [0, -15.9], spot: [0, -12.2], f: [0, -1] },
  H: { obj: [7.2, -15.9], spot: [7.2, -13.9], f: [0, -1] },
  J: { obj: [0, -7.2], spot: [0, -5.1], f: [0, -1] },
  I: { obj: [-7.4, -14.6], spot: [-5.2, -13.4], f: [-1, 0] },
};
const LIFT_IN = new THREE.Vector3(7.2, 0, -17.2);

export async function create3D(canvas, hooks) {
  const isDesk = matchMedia('(pointer:fine)').matches && innerWidth >= 900;
  let renderer;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  if (!renderer.getContext()) throw new Error('沒有 WebGL');
  let dprCap = 1.5;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, dprCap));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0a1030, 0.0105);
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 900);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = env;

  /* ---------- 小工具 ---------- */
  const disposables = [];
  const keep = o => (disposables.push(o), o);
  const std = (color, o = {}) => keep(new THREE.MeshStandardMaterial({ color, roughness: .5, metalness: .3, envMapIntensity: .35, ...o }));
  const glow = (color, k = 1) => { const m = keep(new THREE.MeshBasicMaterial({ color })); m.color.multiplyScalar(k); return m; };
  const G = {}; // 共用幾何
  const boxGeo = keep(new THREE.BoxGeometry(1, 1, 1));
  function box(w, h, d, mat, x, y, z, parent, ry = 0) {
    const m = new THREE.Mesh(boxGeo, mat); m.scale.set(w, h, d); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m;
  }
  function rbox(w, h, d, r, mat, x, y, z, parent) {
    const m = new THREE.Mesh(keep(new RoundedBoxGeometry(w, h, d, 2, r)), mat); m.position.set(x, y, z); parent.add(m); return m;
  }
  function cyl(rt, rb, h, seg, mat, x, y, z, parent) {
    const m = new THREE.Mesh(keep(new THREE.CylinderGeometry(rt, rb, h, seg)), mat); m.position.set(x, y, z); parent.add(m); return m;
  }
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
    const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t._g = g; t._c = c; return t;
  }
  function textTex(lines, { w = 1024, h = 256, bg = 'rgba(6,12,28,0.96)', color = '#ffc85a', size = 120, glowC = color, border = color, sub = '#9fdcff' } = {}) {
    return canvasTex(w, h, (g) => {
      if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
      if (border) { g.strokeStyle = border; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const L = Array.isArray(lines) ? lines : [lines];
      L.forEach((t, i) => {
        const s = i === 0 ? size : size * 0.42;
        g.font = `900 ${s}px ${FONT}`; g.shadowColor = glowC; g.shadowBlur = i === 0 ? 24 : 8;
        g.fillStyle = i === 0 ? color : sub;
        const y = L.length === 1 ? h / 2 : (i === 0 ? h * 0.42 : h * 0.8);
        g.fillText(t, w / 2, y);
      });
    });
  }
  function plane(w, h, tex, x, y, z, parent, ry = 0, basic = true) {
    const mat = keep(basic ? new THREE.MeshBasicMaterial({ map: tex, transparent: true }) : new THREE.MeshStandardMaterial({ map: tex }));
    const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h)), mat); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m;
  }
  const rng = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);

  /* ---------- UI BOT ui-kit 加件：輪播廣告屏（加入 LINE wuzakakak，放董事長上課大頭）。只加新物件，不動既有招牌 ---------- */
  const UK_IMG = 'assets/ui-kit/img/';
  const UK_REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ukScreens = [], ukMeshes = []; // ukMeshes：點廣告屏 → 開外牆影音看板（加入 LINE wuzakakak）
  function ukScreen(files, w, h, cap, x, y, z, parent, ry = 0) {
    const portrait = h > w, W = portrait ? 540 : 1024, Hh = portrait ? 960 : 576;
    const tex = canvasTex(W, Hh, g => { g.fillStyle = '#05070d'; g.fillRect(0, 0, W, Hh); });
    let i = 0;
    const imgs = files.map(f => { const im = new Image(); im.onload = () => { if (imgs[i] === im) draw(); }; im.src = (f.startsWith('assets/') || f.startsWith('data:')) ? f : UK_IMG + f; return im; });
    function draw() {
      const g = tex._g, im = imgs[i], pad = 18, bar = portrait ? 92 : 70;
      g.fillStyle = '#05070d'; g.fillRect(0, 0, W, Hh);
      if (im.complete && im.naturalWidth) {
        const bw = W - pad * 2, bh = Hh - pad * 2 - bar, r = Math.min(bw / im.naturalWidth, bh / im.naturalHeight);
        const dw = im.naturalWidth * r, dh = im.naturalHeight * r; g.drawImage(im, pad + (bw - dw) / 2, pad + (bh - dh) / 2, dw, dh);
      }
      g.fillStyle = 'rgba(8,14,32,.96)'; g.fillRect(0, Hh - bar - 6, W, bar + 6);
      g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#9ff3ff'; g.font = `800 ${portrait ? 34 : 30}px ${FONT}`; g.fillText(cap, 26, Hh - bar / 2 - 3);
      g.textAlign = 'right'; g.fillStyle = '#ffd66b'; g.fillText('LINE wuzakakak', W - 26, Hh - bar / 2 - 3);
      g.strokeStyle = '#3ef2ff'; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, Hh - 8);
      for (let k = 0; k < files.length; k++) { g.fillStyle = k === i ? '#3ef2ff' : 'rgba(255,255,255,.25)'; g.fillRect(W / 2 - files.length * 14 + k * 28, Hh - bar - 22, 18, 6); }
      tex.needsUpdate = true;
    }
    draw();
    ukScreens.push(() => { i = (i + 1) % imgs.length; draw(); });
    const m = plane(w, h, tex, x, y, z, parent, ry); m.userData.uk = cap; ukMeshes.push(m); return m;
  }
  const ukTimer = UK_REDUCED ? 0 : setInterval(() => ukScreens.forEach(f => f()), 6000);

  const FX = { t: { value: 0 } }; // 特效共用時間
  /* ---------- 天空、星星、城市 ---------- */
  const world = new THREE.Group(); scene.add(world);
  const exterior = new THREE.Group(); world.add(exterior);
  const streetClassic = new THREE.Group(); exterior.add(streetClassic);
  const streetCyber = new THREE.Group(); exterior.add(streetCyber);
  const cityGroup = new THREE.Group(); exterior.add(cityGroup);
  const CYBER = isCyber();
  const liteCyber = CYBER && !isDesk;
  let outdoorSky = null, outdoorStars = null, outdoor = null, hemiL = null;
  {
    const sky = new THREE.Mesh(keep(new THREE.SphereGeometry(500, 24, 12)), keep(new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(0x01030a) }, mid: { value: new THREE.Color(0x0b1238) }, hor: { value: new THREE.Color(0x2a1d55) }, uT: FX.t },
      vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 top,mid,hor; uniform float uT; varying vec3 vp;
        void main(){ float h = vp.y; vec3 c = mix(hor, mid, smoothstep(-0.02, 0.18, h)); c = mix(c, top, smoothstep(0.18, 0.7, h));
          float a = atan(vp.z, vp.x);
          float band = sin(a * 3.0 + uT * .08 + sin(a * 7.0 + uT * .13) * .6) * .5 + .5;
          float y0 = .22 + .07 * sin(a * 2.0 + uT * .05);
          float ribbon = exp(-pow((h - y0) / .07, 2.)) * band;
          float ribbon2 = exp(-pow((h - y0 - .1) / .05, 2.)) * (sin(a * 5.0 - uT * .1) * .5 + .5);
          c += vec3(.1, .95, .8) * ribbon * .85 + vec3(.75, .3, 1.) * ribbon2 * .5;
          c += vec3(.25, .1, .45) * exp(-pow(h / .08, 2.)) * .5;
          gl_FragColor = vec4(c,1.); }`,
    })));
    streetClassic.add(sky);
    const n = 700, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const th = rng() * Math.PI * 2, ph = Math.acos(1 - rng() * 0.9); pos.set([Math.sin(ph) * Math.cos(th) * 420, Math.cos(ph) * 420, Math.sin(ph) * Math.sin(th) * 420], i * 3); }
    const sg = keep(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const starPoints = new THREE.Points(sg, keep(new THREE.PointsMaterial({ color: 0xcfe6ff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: .8 })));
    streetClassic.add(starPoints);
    outdoorSky = sky; outdoorStars = starPoints;
  }
  function windowsTex(cols, rows, seed, warm = .55) {
    let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return canvasTex(256, 512, (g, w, h) => {
      g.fillStyle = '#060b18'; g.fillRect(0, 0, w, h);
      const cw = w / cols, ch = h / rows;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const v = r(); if (v < 0.52) { g.fillStyle = '#0d1630'; } else g.fillStyle = r() < warm ? `hsl(${36 + r() * 10},90%,${55 + r() * 25}%)` : `hsl(${188 + r() * 12},90%,${60 + r() * 20}%)`;
        g.globalAlpha = v < 0.52 ? 1 : 0.55 + r() * 0.45; g.fillRect(x * cw + cw * .14, y * ch + ch * .2, cw * .72, ch * .6);
      }
      g.globalAlpha = 1;
    });
  }
  {
    const tex = windowsTex(14, 44, 7, .6); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const mat = std(0x0a1022, { emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.5, map: tex, roughness: .7 });
    const count = 150, inst = new THREE.InstancedMesh(boxGeo, mat, count), m4 = new THREE.Matrix4();
    let k = 0;
    while (k < count) {
      const a = rng() * Math.PI * 2, r = 58 + rng() * 130, x = Math.cos(a) * r, z = Math.sin(a) * r - 10;
      if (z > 10 && Math.abs(x) < 22) continue;
      const w = 6 + rng() * 9, h = 12 + Math.pow(rng(), 1.6) * 70, d = 6 + rng() * 9;
      m4.compose(new THREE.Vector3(x, h / 2, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng() * .5), new THREE.Vector3(w, h, d));
      inst.setMatrixAt(k++, m4);
    }
    cityGroup.add(inst);
    const ground = new THREE.Mesh(keep(new THREE.PlaneGeometry(600, 600)), std(0x060a16, { roughness: .9, metalness: 0 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; streetClassic.add(ground);
  }

  /* ---------- 廣場 ---------- */
  {
    const plazaTex = canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#0c1326'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(120,200,255,.10)'; g.lineWidth = 2;
      for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
    });
    plazaTex.wrapS = plazaTex.wrapT = THREE.RepeatWrapping; plazaTex.repeat.set(10, 7);
    const plaza = new THREE.Mesh(keep(new THREE.PlaneGeometry(60, 40)), std(0xffffff, { map: plazaTex, roughness: .35, metalness: .4, envMapIntensity: .5 }));
    plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0, 14); streetClassic.add(plaza);
    // 走道與燈柱
    const walk = box(4.4, 0.04, 22, std(0x15203c, { roughness: .25, metalness: .6 }), 0, 0.02, 12, streetClassic);
    const strip = glow(C.cyan, 1.6);
    box(0.08, 0.05, 22, strip, -2.25, 0.05, 12, streetClassic); box(0.08, 0.05, 22, strip, 2.25, 0.05, 12, streetClassic);
    const bol = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(.09, .12, 1, 8)), std(0x1b2440, { metalness: .8, roughness: .3 }), 16);
    const cap = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(.1, .1, .12, 8)), glow(C.cyan, 2.2), 16);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < 8; i++) for (let s = 0; s < 2; s++) {
      const x = s ? 3 : -3, z = 3.5 + i * 2.6;
      bol.setMatrixAt(i * 2 + s, m4.makeTranslation(x, .5, z)); cap.setMatrixAt(i * 2 + s, m4.makeTranslation(x, 1.06, z));
    }
    streetClassic.add(bol, cap);
    // 金牛雕像
    const gm = std(0xd9a441, { metalness: 1, roughness: .28, envMapIntensity: 1.1, emissive: 0x2a1800 });
    const bull = new THREE.Group(); bull.position.set(-9.5, 0, 9); bull.rotation.y = 0.9; streetClassic.add(bull);
    cyl(2.2, 2.4, 1, 8, std(0x141c33, { metalness: .6 }), 0, .5, 0, bull);
    cyl(2.25, 2.25, .06, 32, glow(C.gold, 1.4), 0, 1.0, 0, bull);
    box(2.6, 1.3, 1.2, gm, 0, 2.4, 0, bull); box(1.1, 1.1, 1.05, gm, 1.55, 2.95, 0, bull);
    [[-1, -.4], [-1, .4], [1, -.4], [1, .4]].forEach(([x, z]) => box(.3, 1.1, .3, gm, x, 1.5, z, bull));
    const hornM = std(0xfff0c8, { metalness: .6, roughness: .3 });
    [-1, 1].forEach(s => { const h = cyl(.02, .12, .8, 6, hornM, 1.8, 3.65, s * .5, bull); h.rotation.x = s * -.7; });
    box(1, .12, .12, gm, -1.6, 2.7, 0, bull).rotation.z = -.6;
    // 廣告看板
    const pole = cyl(.15, .2, 7, 8, std(0x1b2440, { metalness: .8 }), 10, 3.5, 9, streetClassic);
    const bb = textTex(['今天也要準時上班', '牛馬交易上班日・每天打卡領薪水'], { w: 1024, h: 384, size: 110, color: '#ffe3a0', border: '#3ef2ff' });
    plane(6, 2.25, bb, 10, 7.8, 9, streetClassic, -0.5);
    ukScreen([LEO_HEAD], 1.5, 2.66, '加入 LINE', 9.88, 3.3, 9.22, streetClassic, -0.5);
  }

  /* ---------- 大樓外觀 ---------- */
  const tower = new THREE.Group(); exterior.add(tower);
  const armor = std(0x1a2236, { metalness: .85, roughness: .32, envMapIntensity: .6 });
  const armor2 = std(0x2a3550, { metalness: .9, roughness: .25, envMapIntensity: .7 });
  const cyanGlow = glow(C.cyan, 2.0), goldGlow = glow(C.gold, 1.6);
  const spine = glow(C.cyan, 2.4);
  const tiers = [[6.6, 30, 18.8, 16.4], [30, 52, 15.6, 13.6], [52, 68, 11.6, 10.4]];
  tiers.forEach(([y0, y1, w, d], i) => {
    const h = y1 - y0, wt = windowsTex(10, 24, 11 + i * 5, .5); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(w / 9, h / 11);
    const glass = std(0x0b1630, { metalness: .7, roughness: .22, envMapIntensity: .8, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: .75 });
    const tz = -d / 2 - (16.4 - d) / 2;
    if (i === 0) {
      // 第一層外牆底面與大廳天花板同在 y=H，拿掉底面，避免窗外燈光從天花閃出來
      const geo = keep(new THREE.BoxGeometry(1, 1, 1));
      const src = geo.getIndex().array, dst = [];
      for (let k = 0; k < src.length; k++) if (k < 18 || k >= 24) dst.push(src[k]); // 略過 ny 底面
      geo.setIndex(dst);
      const shell = new THREE.Mesh(geo, glass);
      shell.scale.set(w, h, d); shell.position.set(0, y0 + h / 2, tz); tower.add(shell);
    } else {
      box(w, h, d, glass, 0, y0 + h / 2, tz, tower);
    }
    const cz = -8.2;
    // 轉角裝甲柱
    [-1, 1].forEach(sx => [-1, 1].forEach(sz => {
      rbox(1.5, h + .4, 1.5, .18, armor, sx * (w / 2), y0 + h / 2, cz + sz * (d / 2), tower);
      box(.08, h, .08, cyanGlow, sx * (w / 2 - .78), y0 + h / 2, cz + sz * (d / 2 + .02) + (sz > 0 ? .76 : -.76), tower);
    }));
    // 金色腰帶與肩甲
    box(w + 1.8, .4, d + 1.8, goldGlow, 0, y1, cz, tower);
    box(w + 1.2, .9, d + 1.2, armor2, 0, y1 + .65, cz, tower);
    [-1, 1].forEach(sx => {
      const fin = new THREE.Mesh(keep(new THREE.CylinderGeometry(0, 1.6, 4.2, 3)), armor2);
      fin.position.set(sx * (w / 2 + .6), y1 - 1.6, cz); fin.rotation.z = sx * 0.25; fin.scale.set(.6, 1, 1.6); tower.add(fin);
      box(.08, 3.4, .08, cyanGlow, sx * (w / 2 + .95), y1 - 1.8, cz + d / 2 * .5, tower).rotation.z = sx * .25;
    });
  });
  // 正面光脊與 V 形面甲
  box(.3, 61, .12, spine, 0, 38, 0.08, tower);
  [-1, 1].forEach(s => { const b = box(.22, 5.2, .12, cyanGlow, s * 2.2, 11.4, 0.1, tower); b.rotation.z = s * 0.62; });
  [-1, 1].forEach(s => { const b = box(.16, 3.6, .12, goldGlow, s * 1.6, 25, 0.1, tower); b.rotation.z = s * 0.7; });
  // 皇冠與天線
  const crown = new THREE.Mesh(keep(new THREE.CylinderGeometry(2.2, 6.6, 8, 4)), armor2); crown.rotation.y = Math.PI / 4; crown.position.set(0, 73, -8.2); tower.add(crown);
  box(9.8, .3, 9.8, goldGlow, 0, 69.2, -8.2, tower);
  cyl(.12, .35, 18, 6, armor, 0, 85, -8.2, tower);
  const beacon = new THREE.Mesh(keep(new THREE.SphereGeometry(.5, 12, 8)), glow(0xff3355, 3)); beacon.position.set(0, 94.2, -8.2); tower.add(beacon);
  // 掃射探照燈
  const beamMat = keep(new THREE.MeshBasicMaterial({ color: 0x7fe8ff, transparent: true, opacity: .07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const beams = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * 4, 70, -8.2); const c = new THREE.Mesh(keep(new THREE.CylinderGeometry(.3, 7, 90, 16, 1, true)), beamMat); c.position.y = 45; g.add(c); tower.add(g); return g; });
  // 招牌與雨遮
  const signTex = textTex(['史塔金融大樓', '牛馬交易上班日・交易大廳'], { w: 2048, h: 560, size: 240 });
  const signPl = plane(9.4, 2.75, signTex, 0, 8.2, 0.28, tower); if (signPl) signPl.renderOrder = 4;
  ukScreen([LEO_HEAD], 5.2, 2.92, '外牆・加入 LINE', -6.3, 15, 0.16, tower);
  ukScreen([LEO_HEAD], 5.2, 2.92, '外牆・加入 LINE', 6.3, 15, 0.16, tower);
  box(8.6, .3, 3.4, armor2, 0, 6.15, 1.7, tower);
  box(8.6, .06, .1, cyanGlow, 0, 5.98, 3.38, tower);
  [-1, 1].forEach(s => cyl(.14, .14, 6, 8, armor, s * 4.1, 3, 3.2, tower));
  // 無人機
  const drones = [0, 1, 2].map(i => { const d = new THREE.Group(); box(.8, .18, .8, armor2, 0, 0, 0, d); const l = new THREE.Mesh(keep(new THREE.SphereGeometry(.18, 8, 6)), glow(i === 1 ? C.gold : C.cyan, 3)); l.position.y = -.2; d.add(l); tower.add(d); return d; });

  // 正面招牌已改為金融大樓；Logo 掛在雨遮上方
  let logoMesh = null;
  {
    const tex = await new Promise(res => {
      const loader = new THREE.TextureLoader();
      loader.load(STAR_LOGO_UI, t => { t.colorSpace = THREE.SRGBColorSpace; keep(t); res(t); }, undefined, () => res(null));
    });
    if (tex) {
      const sealOn = logoStyle() === 'seal' || logoStyle() === 'crest' || logoStyle() === 'bars';
      if (sealOn) {
        // Soft dark vignette behind the gold mark — no cyan glow plate
        const vig = canvasTex(256, 256, (ctx, w, h) => {
          const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.16, w / 2, h / 2, w * 0.5);
          g.addColorStop(0, 'rgba(4,8,18,0.94)');
          g.addColorStop(0.42, 'rgba(4,8,18,0.80)');
          g.addColorStop(0.70, 'rgba(4,8,18,0.28)');
          g.addColorStop(1, 'rgba(4,8,18,0)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        });
        const halo = new THREE.Mesh(
          keep(new THREE.PlaneGeometry(4.2, 4.2)),
          keep(new THREE.MeshBasicMaterial({ map: vig, transparent: true, depthWrite: false }))
        );
        halo.position.set(0, 11.15, 0.30); tower.add(halo); halo.renderOrder = 5;
        logoMesh = new THREE.Mesh(
          keep(new THREE.PlaneGeometry(3.15, 3.15)),
          keep(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }))
        );
        logoMesh.position.set(0, 11.15, 0.38); tower.add(logoMesh); logoMesh.renderOrder = 6;
      } else {
        const halo = new THREE.Mesh(keep(new THREE.CircleGeometry(1.55, 28)), keep(new THREE.MeshBasicMaterial({ color: 0x3ef2ff, transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false })));
        halo.position.set(0, 11.15, 0.30); tower.add(halo); halo.renderOrder = 5;
        logoMesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(2.55, 2.55)), keep(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })));
        logoMesh.position.set(0, 11.15, 0.38); tower.add(logoMesh); logoMesh.renderOrder = 6;
      }
    }
  }

  /* ---------- 賽博龐克接近街道（?exterior=cyber；預設關閉） ---------- */
  const cyberFX = { rainGeo: null, rainArr: null, rainN: 0, boards: [], ticker: null, vents: [], trails: [], gate: null };
  {
    const g = streetCyber;
    const mag = glow(0xff4de6, 2.0), vio = glow(0x9b5cff, 1.8), cya = glow(0x3ef2ff, 2.0);
    const skyC = new THREE.Mesh(keep(new THREE.SphereGeometry(500, liteCyber ? 16 : 24, liteCyber ? 8 : 12)), keep(new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(0x05010c) }, mid: { value: new THREE.Color(0x1a0836) }, hor: { value: new THREE.Color(0x4a1860) }, uT: FX.t },
      vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 top,mid,hor; uniform float uT; varying vec3 vp;
        void main(){ float h = vp.y; vec3 c = mix(hor, mid, smoothstep(-0.05, 0.16, h)); c = mix(c, top, smoothstep(0.16, 0.7, h));
          float a = atan(vp.z, vp.x);
          float ribbon = exp(-pow((h - .12 - .05*sin(a*2.+uT*.08)) / .06, 2.)) * (.5+.5*sin(a*4.+uT*.2));
          float ribbon2 = exp(-pow((h - .22) / .05, 2.)) * (.5+.5*sin(a*6.-uT*.16));
          c += vec3(1., .2, .85) * ribbon * .9 + vec3(.2, .9, 1.) * ribbon2 * .7;
          c += vec3(.5, .05, .3) * exp(-pow(h / .07, 2.)) * .7;
          gl_FragColor = vec4(c,1.); }`,
    })));
    g.add(skyC);
    // 濕地反射
    const wetTex = canvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#07040f'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) {
        ctx.strokeStyle = i % 2 ? 'rgba(62,242,255,.08)' : 'rgba(255,77,230,.07)';
        ctx.lineWidth = 1 + (i % 3); ctx.beginPath();
        const y = (i * 37) % h; ctx.moveTo(0, y); ctx.lineTo(w, y + 8); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(180,120,255,.12)'; ctx.lineWidth = 2;
      for (let i = 0; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(i * 64, 0); ctx.lineTo(i * 64, h); ctx.stroke(); }
    });
    wetTex.wrapS = wetTex.wrapT = THREE.RepeatWrapping; wetTex.repeat.set(8, 8);
    const wet = new THREE.Mesh(keep(new THREE.PlaneGeometry(600, 600)), std(0x12081c, { map: wetTex, roughness: .12, metalness: .92, envMapIntensity: 1.25 }));
    wet.rotation.x = -Math.PI / 2; wet.position.y = -0.01; g.add(wet);
    // 霓虹走道與門口光門
    box(4.6, 0.04, 24, std(0x10081c, { roughness: .1, metalness: .95, envMapIntensity: 1.2 }), 0, 0.03, 13, g);
    box(0.1, 0.06, 24, mag, -2.3, 0.07, 13, g); box(0.1, 0.06, 24, cya, 2.3, 0.07, 13, g);
    box(5.2, 0.08, 0.12, vio, 0, 0.08, 2.4, g);
    const arch = new THREE.Group(); arch.position.set(0, 0, 2.15); g.add(arch);
    box(.16, 4.2, .16, mag, -2.5, 2.1, 0, arch); box(.16, 4.2, .16, cya, 2.5, 2.1, 0, arch);
    box(5.2, .16, .16, vio, 0, 4.2, 0, arch);
    box(5.4, .05, .05, cya, 0, 4.35, 0, arch);
    cyberFX.gate = arch;
    // 直式霓虹招牌
    const vsign = canvasTex(256, 1024, (ctx, w, h) => {
      ctx.fillStyle = 'rgba(8,2,16,0.0)'; ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(10,4,20,.82)'; ctx.fillRect(18, 20, w - 36, h - 40);
      ctx.strokeStyle = '#ff4de6'; ctx.lineWidth = 8; ctx.strokeRect(18, 20, w - 36, h - 40);
      ctx.strokeStyle = '#3ef2ff'; ctx.lineWidth = 2; ctx.strokeRect(30, 32, w - 60, h - 64);
      const chars = [...TOWER_NAME];
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffe6ff'; ctx.shadowColor = '#ff4de6'; ctx.shadowBlur = 18;
      ctx.font = `900 92px ${FONT}`;
      chars.forEach((ch, i) => ctx.fillText(ch, w / 2, 90 + i * (h - 160) / Math.max(1, chars.length - 1)));
      ctx.shadowBlur = 0;
    });
    plane(2.2, 9.4, vsign, 11.2, 14.2, 3.2, g, -0.35);
    box(.2, 10, .2, mag, 11.2, 14.2, 3.05, g);
    // 全息看板：K 線（無數字）＋箭號跑馬燈
    function mkCandleBoard() {
      const tex = canvasTex(512, 320, () => {});
      tex.userData.cs = Array.from({ length: 24 }, (_, i) => 140 + Math.sin(i * .5) * 30 + (i % 5) * 3);
      return tex;
    }
    function drawCyberBoard(tex, t) {
      const ctx = tex._g, w = 512, h = 320;
      ctx.fillStyle = 'rgba(8,2,20,.88)'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(62,242,255,.7)'; ctx.lineWidth = 3; ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.strokeStyle = 'rgba(255,77,230,.5)'; ctx.lineWidth = 1; ctx.strokeRect(14, 14, w - 28, h - 28);
      const cs = tex.userData.cs;
      const last = cs[cs.length - 1];
      cs.push(Math.max(80, Math.min(240, last + Math.sin(t * 1.3 + cs.length) * 8 + (Math.random() - .5) * 10))); cs.shift();
      const slot = (w - 40) / cs.length;
      for (let i = 0; i < cs.length; i++) {
        const up = i === 0 ? true : cs[i] >= cs[i - 1];
        const o = i === 0 ? cs[i] : cs[i - 1], c = cs[i];
        ctx.fillStyle = up ? '#ff4de6' : '#3ef2ff';
        const top = Math.min(o, c), bot = Math.max(o, c);
        ctx.fillRect(24 + i * slot + slot * .28, top, slot * .44, Math.max(4, bot - top));
        ctx.fillRect(24 + i * slot + slot * .48, top - 12, 2, (bot - top) + 24);
      }
      tex.needsUpdate = true;
    }
    const boardTex = mkCandleBoard();
    const b1 = plane(5.2, 3.2, boardTex, -6.8, 5.6, 13.2, g, 0.32);
    cyberFX.boards.push(boardTex);
    if (!liteCyber) {
      const boardTex2 = mkCandleBoard();
      plane(4.4, 2.7, boardTex2, 7.4, 6.2, 14.4, g, -0.38);
      cyberFX.boards.push(boardTex2);
    }
    const tickTex = canvasTex(1024, 128, () => {});
    cyberFX.ticker = tickTex;
    function drawTicker(tt) {
      const ctx = tickTex._g, w = 1024, h = 128;
      ctx.fillStyle = '#0a0416'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ff4de6'; ctx.fillRect(0, 0, w, 4); ctx.fillRect(0, h - 4, w, 4);
      const marks = ['▲', '▼', '◆', '▲', '▼', '◆', '▲', '▼'];
      ctx.font = `900 64px ${FONT}`; ctx.textBaseline = 'middle';
      const off = (tt * 80) % 280;
      for (let i = -1; i < 12; i++) {
        const ch = marks[(i + 8) % marks.length];
        ctx.fillStyle = ch === '▲' ? '#ff4de6' : ch === '▼' ? '#3ef2ff' : '#c890ff';
        ctx.fillText(ch, i * 140 - off + 40, h / 2);
      }
      tickTex.needsUpdate = true;
    }
    plane(10, 1.15, tickTex, 0, 4.55, 6.4, g, 0);
    // 蒸氣口
    const ventN = liteCyber ? 2 : 4;
    for (let i = 0; i < ventN; i++) {
      const s = i < 2 ? -1 : 1;
      const vg = new THREE.Group(); vg.position.set(s * (3.4 + (i % 2) * 1.2), 0.2, 3.6 + (i % 2) * 2);
      cyl(.18, .22, .3, 8, std(0x1a1228, { metalness: .6 }), 0, .15, 0, vg);
      const steam = new THREE.Mesh(keep(new THREE.PlaneGeometry(.7, 1.6)), keep(new THREE.MeshBasicMaterial({ color: 0xccaaff, transparent: true, opacity: .18, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })));
      steam.position.y = 1.1; vg.add(steam); g.add(vg); cyberFX.vents.push(steam);
    }
    // 飛光軌跡
    const trailN = liteCyber ? 2 : 5;
    for (let i = 0; i < trailN; i++) {
      const tr = box(0.08, 0.08, 2.8, i % 2 ? mag : cya, 0, 16, 20, g);
      tr.material = tr.material.clone(); tr.material.transparent = true; tr.material.opacity = .7; keep(tr.material);
      tr.userData.ph = i * 1.3; cyberFX.trails.push(tr);
    }
    // 雨水
    const rainN = liteCyber ? 80 : 320;
    const rainArr = new Float32Array(rainN * 3);
    for (let i = 0; i < rainN; i++) rainArr.set([(Math.random() - .5) * 50, Math.random() * 28, Math.random() * 40 + 2], i * 3);
    const rainGeo = keep(new THREE.BufferGeometry()); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainArr, 3));
    const rainSprite = canvasTex(16, 48, (ctx, w, h) => {
      const grd = ctx.createLinearGradient(w / 2, 0, w / 2, h);
      grd.addColorStop(0, 'rgba(170,212,255,0)');
      grd.addColorStop(.4, 'rgba(190,225,255,.55)');
      grd.addColorStop(1, 'rgba(220,240,255,.95)');
      ctx.fillStyle = grd; ctx.fillRect(w / 2 - 1.5, 0, 3, h);
    });
    const rain = new THREE.Points(rainGeo, keep(new THREE.PointsMaterial({
      color: 0xc8e6ff, size: liteCyber ? 6 : 8, map: rainSprite, sizeAttenuation: false,
      transparent: true, opacity: .72, depthWrite: false, blending: THREE.AdditiveBlending,
    })));
    g.add(rain);
    cyberFX.rainGeo = rainGeo; cyberFX.rainArr = rainArr; cyberFX.rainN = rainN;
    // 大樓上再加一層洋紅飾帶（只在賽博模式看得到）
    const trim = new THREE.Group(); tower.add(trim); trim.visible = CYBER;
    box(19.2, .12, .12, mag, 0, 30, 0.16, trim);
    box(16, .12, .12, cya, 0, 52, 0.16, trim);
    box(.12, 20, .12, vio, -9.4, 20, 0.16, trim);
    box(.12, 20, .12, mag, 9.4, 20, 0.16, trim);
  }
  streetClassic.visible = !CYBER;
  streetCyber.visible = CYBER;


  /* ---------- 大廳外殼（兩層樓共用） ---------- */
  const hall = new THREE.Group(); world.add(hall);
  const W = 9, D = 16, H = 6.6;
  const PAL = {
    lobby: { acc: '62,242,255', hex: C.cyan, base: '#0b1224', emb: '史塔', fog: 0x0a1030, bg: null, back: C.cyan, wall: 0x111a2e },
    f2: { acc: '255,154,60', hex: 0xff9a3c, base: '#1c130c', emb: '晨會', fog: 0x1c1110, bg: 0x140b08, back: 0xff7a3c, wall: 0x2a1c14 },
    f3: { acc: '140,255,90', hex: 0x8cff5a, base: '#08160f', emb: '訓練', fog: 0x0a1a12, bg: 0x04100a, back: 0x5aff8c, wall: 0x0f2219 },
    f4: { acc: '255,77,109', hex: 0xff4d6d, base: '#1a0a10', emb: '榮耀', fog: 0x1a0a12, bg: 0x10050a, back: 0xff4d6d, wall: 0x2a1018 },
    f5: { acc: '120,170,255', hex: 0x78aaff, base: '#0a0f22', emb: '目標', fog: 0x0a1028, bg: 0x050818, back: 0xc890ff, wall: 0x141a36 },
    f6: { acc: '46,255,196', hex: 0x2effc4, base: '#03120f', emb: '實驗', fog: 0x03141a, bg: 0x020b0d, back: 0x2effc4, wall: 0x0a2024 },
    f7: { acc: '212,168,75', hex: 0xd4a84b, base: '#120e08', emb: '辦公', fog: 0x120c08, bg: 0x0a0806, back: 0xd4a84b, wall: 0x1a140c },
    f8: { acc: '255,214,138', hex: 0xffd68a, base: '#16110c', emb: '學院', fog: 0x15100c, bg: 0x0c0907, back: 0xffc85a, wall: 0x231a12 },
    insider: { acc: '255,200,90', hex: C.gold, base: '#140f1e', emb: '自己人', fog: 0x120c1e, bg: 0x07060f, back: 0xb070ff, wall: 0x161226 },
  };
  const FNUM = { lobby: 1, f2: 2, f3: 3, f4: 4, f5: 5, f6: 6, f7: 7, f8: 8, insider: 68 };
  const floorTex = f => canvasTex(1024, 1024, (g, w, h) => {
    const P = PAL[f], acc = P.acc;
    g.fillStyle = P.base; g.fillRect(0, 0, w, h);
    if (f === 'f2') { for (let y = 0; y < 32; y++) { g.fillStyle = y % 2 ? 'rgba(255,190,120,.05)' : 'rgba(0,0,0,.15)'; g.fillRect(0, y * h / 32, w, h / 32); } }
    else for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) { g.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.12)'; g.fillRect(x * w / 9, y * h / 8, w / 9, h / 8); }
    g.strokeStyle = `rgba(${acc},.18)`; g.lineWidth = 2;
    for (let i = 0; i <= 9; i++) { g.beginPath(); g.moveTo(i * w / 9, 0); g.lineTo(i * w / 9, h); g.stroke(); }
    for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(0, i * h / 8); g.lineTo(w, i * h / 8); g.stroke(); }
    if (f === 'f3') { g.strokeStyle = `rgba(${acc},.6)`; g.lineWidth = 8; g.strokeRect(120, 120, w - 240, h - 200); g.beginPath(); g.moveTo(120, h * .47); g.lineTo(w - 120, h * .47); g.stroke(); }
    if (f === 'f4') { const gr = g.createLinearGradient(w / 2 - 110, 0, w / 2 + 110, 0); gr.addColorStop(0, 'rgba(150,20,40,.0)'); gr.addColorStop(.15, 'rgba(150,20,40,.75)'); gr.addColorStop(.85, 'rgba(150,20,40,.75)'); gr.addColorStop(1, 'rgba(150,20,40,0)'); g.fillStyle = gr; g.fillRect(w / 2 - 110, 0, 220, h); g.strokeStyle = 'rgba(255,200,90,.6)'; g.lineWidth = 4; g.strokeRect(w / 2 - 96, -10, 192, h + 20); }
    if (f === 'f5') { g.strokeStyle = `rgba(${acc},.35)`; g.lineWidth = 2; const R = 46; for (let yy = 0; yy < h + R; yy += R * 1.5) for (let xx = 0; xx < w + R; xx += R * 1.732) { const ox = ((yy / (R * 1.5)) % 2) * R * .866; g.beginPath(); for (let k = 0; k < 6; k++) { const an = Math.PI / 6 + k * Math.PI / 3; g[k ? 'lineTo' : 'moveTo'](xx + ox + R * Math.cos(an), yy + R * Math.sin(an)); } g.closePath(); g.stroke(); } }
    if (f === 'f8') { g.strokeStyle = 'rgba(255,214,138,.22)'; g.lineWidth = 3; for (let r = 230; r < 760; r += 90) { g.beginPath(); g.arc(w / 2, h * (7.5 / 16), r, 0, 7); g.stroke(); } g.fillStyle = 'rgba(255,200,90,.10)'; g.fillRect(w / 2 - 70, h * .6, 140, h * .4); }
    if (f === 'f6') { g.lineWidth = 3; [[.22, 'rgba(46,255,196,.32)', 9], [.78, 'rgba(255,200,90,.22)', 5]].forEach(([yy, col, fq]) => { g.strokeStyle = col; g.beginPath(); for (let x = 0; x <= w; x += 8) { const v = h * yy + Math.sin(x / w * Math.PI * fq) * 34 + Math.sin(x / w * Math.PI * fq * 3.1) * 12; x ? g.lineTo(x, v) : g.moveTo(x, v); } g.stroke(); });
      g.fillStyle = 'rgba(46,255,196,.22)'; for (let y = 32; y < h; y += 64) for (let x = 32; x < w; x += 64) g.fillRect(x - 2, y - 2, 4, 4); }
    const cx = w / 2, cy = h * (7.5 / 16);
    g.strokeStyle = 'rgba(255,200,90,.75)'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, 150, 0, 7); g.stroke();
    g.strokeStyle = `rgba(${acc},.55)`; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 185, 0, 7); g.stroke();
    g.fillStyle = 'rgba(255,200,90,.85)'; g.font = `900 70px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(P.emb, cx, cy);
  });
  const floorTexs = {}; Object.keys(PAL).forEach(f => floorTexs[f] = floorTex(f));
  const floorMat = std(0xffffff, { map: floorTexs.lobby, roughness: .34, metalness: .45, envMapIntensity: .6 });
  const fl = new THREE.Mesh(keep(new THREE.PlaneGeometry(W * 2, D)), floorMat); fl.rotation.x = -Math.PI / 2; fl.position.set(0, .03, -D / 2); hall.add(fl);
  const wallMat = std(0x111a2e, { roughness: .55, metalness: .5 });
  // 天花燈略降，避免與天花板共面閃爍（各樓層與 GM 共用 hall）
  const ceilMat = std(0x0a1020, { roughness: .8 });
  box(W * 2 + .8, .3, D + .4, ceilMat, 0, H + .15, -D / 2, hall);
  box(.4, H, D, wallMat, -W - .2, H / 2, -D / 2, hall); box(.4, H, D, wallMat, W + .2, H / 2, -D / 2, hall);
  // 後牆（留電梯門洞 6.1~8.3）
  box(15.1 + .2, H, .4, wallMat, (-W + 6.1) / 2 - .1, H / 2, -D - .2, hall);
  box(.9, H, .4, wallMat, 8.75, H / 2, -D - .2, hall);
  box(2.2, H - 3.2, .4, wallMat, 7.2, 3.2 + (H - 3.2) / 2, -D - .2, hall);
  const accent = glow(C.cyan, 1.8); // 換樓層時換色
  for (let z = -1.5; z > -D; z -= 3) { box(.06, H - .6, .06, accent, -W + .02, H / 2, z, hall); box(.06, H - .6, .06, accent, W - .02, H / 2, z, hall); }
  box(W * 2, .08, .08, accent, 0, H - .1, -D + .05, hall);
  const ring = new THREE.Mesh(keep(new THREE.TorusGeometry(3, .07, 6, 64)), accent); ring.rotation.x = Math.PI / 2; ring.position.set(0, H - .16, -7.5); hall.add(ring);
  const ring2 = new THREE.Mesh(keep(new THREE.TorusGeometry(4.2, .04, 6, 64)), goldGlow); ring2.rotation.x = Math.PI / 2; ring2.position.set(0, H - .16, -7.5); hall.add(ring2);
  const ceilLamp = glow(0xdfefff, 1.2);
  ceilLamp.polygonOffset = true; ceilLamp.polygonOffsetFactor = -1; ceilLamp.polygonOffsetUnits = -1;
  [-5.5, 5.5].forEach(x => box(.25, .05, 13, ceilLamp, x, H - .08, -8, hall));
  // 電梯車廂
  const cab = new THREE.Group(); hall.add(cab);
  const cabMat = std(0x2a2416, { metalness: .9, roughness: .3, envMapIntensity: .9 });
  box(2.4, .1, 2.2, cabMat, 7.2, 0, -17.4, cab); box(2.4, .1, 2.2, cabMat, 7.2, 3.3, -17.4, cab);
  box(.1, 3.3, 2.2, cabMat, 6.0, 1.65, -17.4, cab); box(.1, 3.3, 2.2, cabMat, 8.4, 1.65, -17.4, cab); box(2.4, 3.3, .1, cabMat, 7.2, 1.65, -18.5, cab);
  box(2, .05, .05, glow(0xfff1cf, 2), 7.2, 3.16, -17.4, cab);
  ukScreen([LEO_HEAD], .82, 1.46, '電梯・加入 LINE', 7.2, 1.85, -18.43, cab);
  // 電梯門與框
  box(2.5, .14, .2, goldGlow, 7.2, 3.25, -15.95, hall); [-1, 1].forEach(s => box(.14, 3.3, .2, goldGlow, 7.2 + s * 1.18, 1.65, -15.95, hall));
  const doorMat = std(0x9aa6bf, { metalness: 1, roughness: .2, envMapIntensity: 1 });
  const liftL = box(1.1, 3.15, .08, doorMat, 6.65, 1.6, -15.9, hall), liftR = box(1.1, 3.15, .08, doorMat, 7.75, 1.6, -15.9, hall);
  const liftInd = canvasTex(512, 160, () => {}); plane(2.2, .7, liftInd, 7.2, 3.9, -15.88, hall);
  function paintHonorBoard(tex, info) {
    const g = tex._g, w = 768, h = 1280;
    const names = (info && info.rankNames && info.rankNames.length) ? info.rankNames : [];
    const cur = (info && info.rank) | 0;
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#0a1220'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffc85a'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffe3a0'; g.font = `900 54px ${FONT}`; g.fillText('升職之路', w / 2, 58);
    g.fillStyle = '#8fa3c4'; g.font = `600 28px ${FONT}`; g.fillText('最高階・資深副總', w / 2, 102);
    const n = names.length || 16, rowH = 68, top = 140;
    names.forEach((name, i) => {
      const y = top + i * rowH, on = i === cur, got = i < cur;
      g.fillStyle = on ? 'rgba(62,242,255,.16)' : (got ? 'rgba(255,200,90,.08)' : 'rgba(255,255,255,.03)');
      g.fillRect(36, y, w - 72, rowH - 8);
      g.fillStyle = on ? '#9ff4ff' : (got ? '#ffe3a0' : '#8fa3c4');
      g.textAlign = 'left'; g.font = `${on ? 800 : 600} 32px ${FONT}`;
      g.fillText(`${i + 1}  ${name}`, 56, y + (rowH - 8) / 2);
      g.textAlign = 'right'; g.font = `600 26px ${FONT}`;
      g.fillText(on ? '目前' : (got ? '已通過' : ''), w - 52, y + (rowH - 8) / 2);
    });
    tex.needsUpdate = true;
  }
  function drawInd(rankName) {
    const g = liftInd._g, w = 512, h = 160; g.clearRect(0, 0, w, h); g.fillStyle = '#070b16'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffc85a'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffe3a0'; g.shadowColor = '#ffc85a'; g.shadowBlur = 16;
    g.font = `900 64px ${FONT}`; g.fillText(`${FNUM[floorNow]} 樓`, 130, h / 2);
    g.font = `800 ${(rankName && rankName.length > 4) ? 32 : 36}px ${FONT}`; g.fillStyle = '#9ff4ff'; g.shadowColor = '#3ef2ff'; g.fillText(rankName || '', 360, h / 2);
    liftInd.needsUpdate = true;
  }
  // 一樓正面玻璃與自動門
  const front = new THREE.Group(); hall.add(front);
  const glassMat = keep(new THREE.MeshStandardMaterial({ color: 0x8fe9ff, transparent: true, opacity: .14, roughness: .05, metalness: .2, depthWrite: false }));
  box(7.4, H, .08, glassMat, -5.3, H / 2, 0, front); box(7.4, H, .08, glassMat, 5.3, H / 2, 0, front);
  box(3.2, H - 3.4, .08, glassMat, 0, 3.4 + (H - 3.4) / 2, 0, front);
  [-1.6, 1.6].forEach(x => box(.12, 3.4, .14, cyanGlow, x, 1.7, 0, front)); box(3.32, .12, .14, cyanGlow, 0, 3.4, 0, front);
  for (let x = -8; x <= 8; x += 2.6) if (Math.abs(x) > 2) box(.08, H, .1, armor, x, H / 2, 0, front);
  const doorGlass = keep(new THREE.MeshStandardMaterial({ color: 0x9ff4ff, transparent: true, opacity: .28, roughness: .05, metalness: .5, depthWrite: false }));
  const doorL = box(1.6, 3.3, .06, doorGlass, -.8, 1.65, .02, front), doorR = box(1.6, 3.3, .06, doorGlass, .8, 1.65, .02, front);
  // 其他樓層正面：實牆＋夜景窗
  const insFront = new THREE.Group(); hall.add(insFront); insFront.visible = false;
  const viewTex = canvasTex(1024, 360, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#03050f'); gr.addColorStop(1, '#2a1d55'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) { const bw = 10 + r() * 40, bh = 40 + r() * 220, x = r() * w; g.fillStyle = '#0a1024'; g.fillRect(x, h - bh, bw, bh); for (let k = 0; k < bh / 12; k++) if (r() > .5) { g.fillStyle = r() > .5 ? 'rgba(255,210,140,.8)' : 'rgba(150,230,255,.7)'; g.fillRect(x + 3 + r() * (bw - 6), h - bh + k * 12, 3, 4); } }
  });
  box(W * 2, H, .3, wallMat, 0, H / 2, .1, insFront).rotation.y = 0;
  plane(16, 3.4, viewTex, 0, 3.3, -.08, insFront, Math.PI, true);

  /* ---------- 夢幻特效：漂浮光點、地板發光邊框、掃描線、電梯光束 ---------- */
  const fxCol = { value: new THREE.Color(C.cyan) };
  { const n = isDesk ? 420 : 160, pos = new Float32Array(n * 3), sd = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos.set([(rng() * 2 - 1) * (W - .5), rng() * H, -rng() * D], i * 3); sd[i] = rng(); }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('sd', new THREE.BufferAttribute(sd, 1));
    const m = keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uT: FX.t, uC: fxCol, uS: { value: isDesk ? 70 : 90 } },
      vertexShader: `attribute float sd; uniform float uT, uS; varying float vA;
        void main(){ vec3 p = position; p.y = mod(p.y + uT * (.12 + sd * .25), ${H.toFixed(1)}); p.x += sin(uT * .5 + sd * 20.) * .3;
          vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
          gl_PointSize = uS * (.4 + sd) / -mv.z; vA = (.35 + .65 * (sin(uT * 2. + sd * 40.) * .5 + .5)) * smoothstep(0., .8, p.y) * smoothstep(${H.toFixed(1)}, ${(H - 1).toFixed(1)}, p.y); }`,
      fragmentShader: `uniform vec3 uC; varying float vA; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., d); gl_FragColor = vec4(mix(uC, vec3(1.), a * a * .6), a * vA); }`,
    }));
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; hall.add(pts); }
  // 地板發光邊框
  { const e = .04; box(W * 2 - .4, .02, .07, accent, 0, e, -.4, hall); box(W * 2 - .4, .02, .07, accent, 0, e, -D + .4, hall);
    box(.07, .02, D - .8, accent, -W + .2, e, -D / 2, hall); box(.07, .02, D - .8, accent, W - .2, e, -D / 2, hall); }
  // 掃描線（沿地板往後掃）
  const scanMat = keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: fxCol },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 uC; varying vec2 vU; void main(){ float a = pow(1. - abs(vU.y - .5) * 2., 3.) * smoothstep(0., .15, vU.x) * smoothstep(1., .85, vU.x); gl_FragColor = vec4(uC, a * .55); }' }));
  const scan = new THREE.Mesh(keep(new THREE.PlaneGeometry(W * 2 - .4, .9)), scanMat); scan.rotation.x = -Math.PI / 2; scan.position.y = .05; hall.add(scan);
  // 光束（電梯門與一樓入口）
  const fxBeamMat = keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: FX.t, uC: { value: new THREE.Color(0xffd68a) } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uT; uniform vec3 uC; varying vec2 vU; void main(){ float stripe = fract(vU.y * 3. - uT * .6); float a = (1. - vU.y) * (.25 + .35 * smoothstep(.0, .25, stripe) * smoothstep(.5, .25, stripe)); gl_FragColor = vec4(uC, a * .8); }' }));
  const fxBeamGeo = keep(new THREE.CylinderGeometry(.9, 1.3, 3.6, 24, 1, true));
  const liftBeam = new THREE.Mesh(fxBeamGeo, fxBeamMat); liftBeam.position.set(7.2, 1.8, -14.9); hall.add(liftBeam);
  const fxBeamMat2 = fxBeamMat.clone(); fxBeamMat2.uniforms = { uT: FX.t, uC: { value: new THREE.Color(0x3ef2ff) } }; keep(fxBeamMat2);
  const doorBeam = new THREE.Mesh(fxBeamGeo, fxBeamMat2); doorBeam.scale.set(1.4, 1.1, 1); doorBeam.position.set(0, 1.95, 1.2); front.add(doorBeam);

  /* ---------- 文字招牌（牆上） ---------- */
  function wallSign(text, sub, slotKey, parent, gold = false, y = 4.8) {
    const s = SLOT[slotKey]; const [fx, fz] = s.f; const t = textTex(sub ? [text, sub] : text, { w: 768, h: 240, size: 104, color: gold ? '#ffd68a' : '#9ff4ff', border: gold ? '#ffc85a' : '#3ef2ff', glowC: gold ? '#ffc85a' : '#3ef2ff' });
    let x, z, ry;
    if (fx) { x = fx * (W - .05); z = s.obj[1]; ry = -fx * Math.PI / 2; } else { x = s.obj[0]; z = -D + .05; ry = 0; }
    return plane(2.8, .875, t, x, y, z, parent, ry);
  }

  /* ---------- 牛馬小人 ---------- */
  const avatar = new THREE.Group(); scene.add(avatar);
  const skin = std(0xa8703f, { roughness: .6, metalness: 0 }), snoutM = std(0xe9c49a, { roughness: .6, metalness: 0 });
  const shirt = std(0xf2f5fb, { roughness: .55, metalness: 0 }), pants = std(0x1d2640, { roughness: .6, metalness: 0 });
  const black = std(0x111111, { roughness: .3 }), hornM2 = std(0xf4e3c0, { roughness: .4 });
  const body = new THREE.Group(); avatar.add(body);
  const defaultPantsMat = pants, defaultShoeMat = black;
  const legPants = [], legShoes = [], wearLegs = [];
  const legs = [-1, 1].map(s => {
    const p = new THREE.Group(); p.position.set(s * .17, .78, 0); body.add(p);
    legPants.push(box(.24, .7, .26, pants, 0, -.35, 0, p));
    legShoes.push(box(.27, .12, .38, black, 0, -.72, .05, p));
    const w = new THREE.Group(); p.add(w); wearLegs.push(w);
    return p;
  });
  const playerShin = legs.map((lg, i) => {
    const shin = new THREE.Group(); shin.position.set(0, -.36, 0); lg.add(shin);
    const shoe = legShoes[i]; lg.remove(shoe); shoe.position.y = -.36; shin.add(shoe);
    return shin;
  });
  rbox(.74, .78, .46, .14, shirt, 0, 1.17, 0, body);
  const defaultTie = box(.12, .5, .04, goldGlow, 0, 1.2, .24, body);
  const defaultBadge = box(.14, .09, .03, cyanGlow, .22, 1.3, .24, body);
  const wearArms = [];
  const arms = [-1, 1].map(s => {
    const p = new THREE.Group(); p.position.set(s * .47, 1.5, 0); body.add(p);
    box(.19, .62, .22, shirt, 0, -.3, 0, p);
    const hnd = new THREE.Mesh(keep(new THREE.SphereGeometry(.11, 8, 6)), skin); hnd.position.y = -.66; p.add(hnd);
    const w = new THREE.Group(); p.add(w); wearArms.push(w);
    return p;
  });
  box(.42, .3, .12, std(0x6b3f1c, { roughness: .5 }), 0, -.82, .05, arms[1]);
  const head = new THREE.Group(); head.position.y = 1.95; body.add(head);
  rbox(.78, .62, .66, .2, skin, 0, 0, 0, head); rbox(.56, .3, .24, .1, snoutM, 0, -.14, .32, head);
  const defaultHorns = [];
  [-1, 1].forEach(s => {
    const e = new THREE.Mesh(keep(new THREE.SphereGeometry(.065, 8, 6)), black); e.position.set(s * .2, .07, .33); head.add(e);
    const hl = new THREE.Mesh(keep(new THREE.SphereGeometry(.02, 6, 4)), glow(0xffffff)); hl.position.set(s * .2 + .02, .1, .39); head.add(hl);
    const n = new THREE.Mesh(keep(new THREE.SphereGeometry(.035, 6, 4)), std(0x5b3a1e)); n.position.set(s * .1, -.13, .45); head.add(n);
    const ear = new THREE.Mesh(keep(new THREE.SphereGeometry(.14, 8, 6)), skin); ear.scale.set(1.6, .6, .8); ear.position.set(s * .5, .02, 0); head.add(ear);
    const hb = cyl(.07, .1, .28, 6, hornM2, s * .38, .3, 0, head); hb.rotation.z = s * -1.1;
    const ht = cyl(.01, .07, .3, 6, hornM2, s * .55, .48, 0, head); ht.rotation.z = s * -.35;
    defaultHorns.push(hb, ht);
  });
  const wearHead = new THREE.Group(); head.add(wearHead);
  // 捏自己的牛馬（11/27 加件）：髮型群組＋預設領帶／工牌換色（材質各自複製，不影響場景其他發光物）
  const hairRoot = new THREE.Group(); head.add(hairRoot);
  defaultTie.material = defaultTie.material.clone(); defaultBadge.material = defaultBadge.material.clone();
  function applyLook(L = {}) {
    clearGroup(hairRoot);
    const hm = std(0x3a2414, { roughness: .7 });
    if (L.hair === 'bangs') { box(.74, .1, .62, hm, 0, .33, -.01, hairRoot); box(.66, .14, .12, hm, 0, .27, .3, hairRoot); }
    else if (L.hair === 'slick') { rbox(.78, .14, .66, .06, hm, 0, .36, -.03, hairRoot); box(.34, .1, .34, hm, -.12, .44, .06, hairRoot); }
    else if (L.hair === 'spiky') { [[-.22, -.05], [0, -.1], [.22, -.05], [-.11, .14], [.11, .14], [0, .2]].forEach(([x, z]) => { const c = cyl(.005, .09, .24, 6, hm, x, .44, z, hairRoot); c.rotation.x = z * .9; }); box(.7, .06, .56, hm, 0, .32, 0, hairRoot); }
    else if (L.hair === 'curly') { for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) { const b = new THREE.Mesh(keep(new THREE.SphereGeometry(.1, 8, 6)), hm); b.position.set(i * .14, .36 + (j === 0 ? .03 : 0), j * .18); hairRoot.add(b); } }
    if (L.tie != null) defaultTie.material.color.setHex(L.tie).multiplyScalar(1.6);
    if (L.badge != null) defaultBadge.material.color.setHex(L.badge).multiplyScalar(2.0);
  }
  const wearRoot = new THREE.Group(); body.add(wearRoot);
  const klineTexCache = {};
  function klineTex(mode) {
    if (klineTexCache[mode]) return klineTexCache[mode];
    const t = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = mode === 'gold' ? '#3a2a10' : mode === 'green' ? '#062316' : '#0b1220';
      g.fillRect(0, 0, w, h);
      const n = 10, bw = w / (n + 1);
      for (let i = 0; i < n; i++) {
        const up = mode === 'green' ? false : (i % 3 !== 1);
        g.fillStyle = mode === 'green' ? '#2fd38a' : up ? '#ff5468' : '#2fd38a';
        const x = bw * (i + .55);
        const bodyH = 36 + (i * 19) % 90;
        const mid = h * .52;
        const y = up ? mid - bodyH : mid;
        g.fillRect(x, y, bw * .55, bodyH);
        g.fillRect(x + bw * .22, y - 18, 2, bodyH + 36);
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    klineTexCache[mode] = t; return t;
  }
  function lookMat(look, extra = {}) {
    look = xmasTsmcLook(look) || look;
    const pat = look && look.pattern;
    const map = pat === 'kline' ? klineTex('mix') : pat === 'kline-gold' ? klineTex('gold') : pat === 'green' ? klineTex('green') : (pat === 'yageo' && look.type === 'pants') ? resistorTex() : (pat === 'tsmc' && look.type === 'pants') ? tsmcStripeTex() : null;
    return std(look.color, { roughness: look.rough ?? .45, metalness: look.metal ?? .3, map, ...extra });
  }
  const yageoCache = {};
  function yageoChestTex() {
    if (yageoCache.chest) return yageoCache.chest;
    const t = canvasTex(1024, 1024, (g, w, h) => {
      g.fillStyle = '#04180f'; g.fillRect(0, 0, w, h);
      const candle = (x, y, bh, bw) => { g.fillStyle = '#2fd38a'; g.fillRect(x, y, bw, bh); g.fillRect(x + bw * .4, y - 16, Math.max(2, bw * .15), bh + 32); };
      for (let i = 0; i < 12; i++) {
        const bh = 36 + (i * 41) % 120;
        candle(28 + (i % 2) * 30, 40 + i * 78, bh, 16);
        candle(w - 62 - (i % 2) * 30, 30 + i * 80, bh, 16);
      }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = '#2fd38a'; g.shadowBlur = 28;
      g.fillStyle = '#f2fff4'; g.font = `900 250px ${FONT}`;
      g.fillText('國巨', w / 2, h * 0.36);
      g.fillStyle = '#c8ffd8'; g.font = `900 210px ${FONT}`;
      g.fillText('2327', w / 2, h * 0.58);
      g.shadowBlur = 0;
      const tw = 300, th = 96, tx = w / 2 - tw / 2, ty = h * 0.73, r = 22;
      g.fillStyle = '#2fd38a';
      g.beginPath();
      g.moveTo(tx + r, ty); g.arcTo(tx + tw, ty, tx + tw, ty + th, r);
      g.arcTo(tx + tw, ty + th, tx, ty + th, r); g.arcTo(tx, ty + th, tx, ty, r);
      g.arcTo(tx, ty, tx + tw, ty, r); g.closePath(); g.fill();
      g.fillStyle = '#04180f'; g.font = `900 76px ${FONT}`;
      g.fillText('跌停', w / 2, ty + th / 2 + 2);
    });
    yageoCache.chest = t; return t;
  }
  function resistorTex() {
    if (yageoCache.res) return yageoCache.res;
    const t = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#0a3d28'; g.fillRect(0, 0, w, h);
      const bands = ['#062316', '#7dffc4', '#0a3d28', '#2fd38a', '#0a3d28', '#b8ff9a', '#0a3d28', '#145c3a', '#7dffc4'];
      let y = 12;
      bands.forEach((c, i) => { const bh = i % 2 === 0 ? 26 : 16; g.fillStyle = c; g.fillRect(0, y, w, bh); y += bh + 6; });
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    yageoCache.res = t; return t;
  }
  function yageoWatchTex() {
    if (yageoCache.watch) return yageoCache.watch;
    const t = canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#04180f'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#2fd38a'; g.lineWidth = 22; g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#f2fff4'; g.font = `900 150px ${FONT}`;
      g.fillText('2327', w / 2, h * 0.44);
      g.fillStyle = '#2fd38a'; g.font = `900 92px ${FONT}`;
      g.fillText('-10%', w / 2, h * 0.68);
    });
    yageoCache.watch = t; return t;
  }
  const tsmcCache = {};
  function tsmcTheme() { return xmasActive() ? 'xmas' : 'norm'; }
  function tsmcChestTex() {
    const th = tsmcTheme();
    if (tsmcCache['chest_' + th]) return tsmcCache['chest_' + th];
    const xmas = th === 'xmas';
    const t = canvasTex(1024, 1024, (g, w, h) => {
      g.fillStyle = xmas ? '#ecc77a' : '#180408'; g.fillRect(0, 0, w, h);
      const bodyC = xmas ? '#a8762a' : '#ff3a4c';
      const wickC = xmas ? '#fff1cf' : '#ffe3a0';
      const candle = (x, y, bh, bw) => { g.fillStyle = bodyC; g.fillRect(x, y, bw, bh); g.fillStyle = wickC; g.fillRect(x + bw * .4, y - 20, Math.max(2, bw * .15), bh + 40); };
      for (let i = 0; i < 12; i++) {
        const bh = 40 + (i * 41) % 130;
        candle(28 + (i % 2) * 30, 80 + i * 72, bh, 16);
        candle(w - 62 - (i % 2) * 30, 70 + i * 74, bh, 16);
      }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = xmas ? '#fff4d6' : '#ff3a4c'; g.shadowBlur = 36;
      g.fillStyle = xmas ? '#3a2508' : '#fff6e8'; g.font = `900 210px ${FONT}`;
      g.fillText('台積電', w / 2, h * 0.36);
      g.fillStyle = xmas ? '#4a2e08' : '#ffd68a'; g.font = `900 180px ${FONT}`;
      g.fillText('2330', w / 2, h * 0.58);
      g.shadowBlur = 0;
      const tw = 320, thh = 96, tx = w / 2 - tw / 2, ty = h * 0.73, r = 22;
      g.fillStyle = xmas ? '#fff1cf' : '#ff3a4c';
      g.beginPath();
      g.moveTo(tx + r, ty); g.arcTo(tx + tw, ty, tx + tw, ty + thh, r);
      g.arcTo(tx + tw, ty + thh, tx, ty + thh, r); g.arcTo(tx, ty + thh, tx, ty, r);
      g.arcTo(tx, ty, tx + tw, ty, r); g.closePath(); g.fill();
      if (xmas) { g.strokeStyle = '#a8762a'; g.lineWidth = 8; g.stroke(); }
      g.fillStyle = xmas ? '#2a1e0c' : '#fff6e8'; g.font = `900 76px ${FONT}`;
      g.fillText('漲停', w / 2, ty + thh / 2 + 2);
    });
    tsmcCache['chest_' + th] = t; return t;
  }
  function tsmcStripeTex() {
    const th = tsmcTheme();
    if (tsmcCache['stripe_' + th]) return tsmcCache['stripe_' + th];
    const xmas = th === 'xmas';
    const t = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = xmas ? '#f1d79a' : '#3a1014'; g.fillRect(0, 0, w, h);
      const bands = xmas
        ? ['#e3bb66', '#fff6e0', '#ecc77a', '#e8c370', '#e3bb66', '#fff6e0', '#ecc77a', '#d9ae55', '#fff6e0']
        : ['#180408', '#ff3a4c', '#3a1014', '#ff5468', '#3a1014', '#ffd68a', '#3a1014', '#6a1820', '#ff3a4c'];
      let y = 12;
      bands.forEach((c, i) => { const bh = i % 2 === 0 ? 26 : 16; g.fillStyle = c; g.fillRect(0, y, w, bh); y += bh + 6; });
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    tsmcCache['stripe_' + th] = t; return t;
  }
  function tsmcWatchTex() {
    const th = tsmcTheme();
    if (tsmcCache['watch_' + th]) return tsmcCache['watch_' + th];
    const xmas = th === 'xmas';
    const t = canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = xmas ? '#e3bb66' : '#180408'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2); g.fill();
      g.strokeStyle = xmas ? '#e8c370' : '#ff3a4c'; g.lineWidth = 22; g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = xmas ? '#3a2508' : '#fff6e8'; g.font = `900 150px ${FONT}`;
      g.fillText('2330', w / 2, h * 0.44);
      g.fillStyle = xmas ? '#ffe2a0' : '#ffd68a'; g.font = `900 92px ${FONT}`;
      g.fillText('漲停', w / 2, h * 0.68);
    });
    tsmcCache['watch_' + th] = t; return t;
  }
  function addLimitBar(parent, x, y, z, scale = 1) {
    const bodyH = 0.90 * scale, bodyW = 0.22 * scale, wick = 0.20 * scale;
    const red = std(0xff3a4c, { roughness: .32, metalness: .18, emissive: 0xff1e30, emissiveIntensity: .25 });
    const gold = std(0xffe3a0, { metalness: .55, roughness: .28 });
    box(bodyW, bodyH, bodyW, red, x, y, z, parent);
    box(bodyW * .18, bodyH + wick * 2, bodyW * .18, gold, x, y, z + .01, parent);
    return { bodyH };
  }
  function addResistor(parent, x, y, z, len, rad, axis = 'x') {
    const g = new THREE.Group(); g.position.set(x, y, z);
    if (axis === 'z') g.rotation.x = Math.PI / 2;
    if (axis === 'x') g.rotation.z = Math.PI / 2;
    parent.add(g);
    const body = std(0x0a3d28, { roughness: .45 });
    const caps = std(0x9ee6c4, { metalness: .7, roughness: .3 });
    cyl(rad, rad, len, 10, body, 0, 0, 0, g);
    cyl(rad * 1.18, rad * 1.18, rad * .85, 10, caps, 0, len / 2 - rad * .3, 0, g);
    cyl(rad * 1.18, rad * 1.18, rad * .85, 10, caps, 0, -len / 2 + rad * .3, 0, g);
    [0x7dffc4, 0x2fd38a, 0x145c3a, 0xb8ff9a].forEach((c, i) => {
      cyl(rad * 1.14, rad * 1.14, rad * .42, 10, std(c, { roughness: .4 }), 0, -len * .2 + i * rad * .7, 0, g);
    });
    return g;
  }
  function addChipCap(parent, x, y, z, scale = 1) {
    const body = std(0x1a6b44, { roughness: .5 });
    const cap = std(0xb8ffd4, { metalness: .8, roughness: .25 });
    box(.26 * scale, .11 * scale, .08 * scale, body, x, y, z, parent);
    box(.05 * scale, .125 * scale, .09 * scale, cap, x - .135 * scale, y, z, parent);
    box(.05 * scale, .125 * scale, .09 * scale, cap, x + .135 * scale, y, z, parent);
  }
  function addCandles(parent, x, y, z, scale, pattern, n = 5, along = 'x') {
    if (!pattern || (pattern !== 'kline' && pattern !== 'kline-gold' && pattern !== 'green' && pattern !== 'yageo' && pattern !== 'tsmc')) return;
    const wickC = pattern === 'kline-gold' ? 0xffd56a : pattern === 'tsmc' ? (xmasActive() ? 0xfff1cf : 0xffe3a0) : 0xeeeeee;
    for (let i = 0; i < n; i++) {
      const up = (pattern === 'green' || pattern === 'yageo') ? false : (pattern === 'tsmc' ? true : (i % 3 !== 1));
      const c = (pattern === 'green' || pattern === 'yageo') ? 0x2fd38a : (pattern === 'tsmc' || up) ? (pattern === 'tsmc' && xmasActive() ? 0xe8c370 : 0xff3a4c) : 0x2fd38a;
      const bh = (0.07 + (i % 3) * 0.03) * scale;
      const off = (i - (n - 1) / 2) * 0.08 * scale;
      const px = along === 'x' ? x + off : x;
      const pz = along === 'z' ? z + off : z;
      const py = y + (up ? bh * .25 : -bh * .15);
      box(.028 * scale, bh, .028 * scale, std(c, { roughness: .35, metalness: .15 }), px, py, z, parent);
      box(.008 * scale, bh + .05 * scale, .008 * scale, std(wickC, { metalness: .4 }), px, y, z + .01, parent);
    }
  }
  /* ---------- 耶誕限定套裝（耶誕老人／麋鹿／雪人）：純程式 3D，無外部素材 ---------- */
  const _cUp = new THREE.Vector3(0, 1, 0);
  function cStick(parent, a, b, r0, r1, mat, seg = 7) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
    const m = new THREE.Mesh(keep(new THREE.CylinderGeometry(r1, r0, len, seg)), mat);
    m.position.copy(A).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(_cUp, d.normalize()); parent.add(m); return m;
  }
  function cBall(parent, r, mat, x, y, z, sx = 1, sy = 1, sz = 1, seg = 12) {
    const m = new THREE.Mesh(keep(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 3))), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m;
  }
  function cTorus(parent, R, r, mat, x, y, z, sz = 1) {
    const m = new THREE.Mesh(keep(new THREE.TorusGeometry(R, r, 10, 26)), mat); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); m.scale.set(1, sz, 1); parent.add(m); return m;
  }
  const cNow = () => performance.now() / 1000;
  const furMat = () => std(0xfbf7ee, { roughness: .95, metalness: 0, emissive: 0xfff6e0, emissiveIntensity: .12 });
  let scarfTexC = null;
  function scarfTex() {
    if (scarfTexC) return scarfTexC;
    scarfTexC = canvasTex(128, 32, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#e8c370' : '#b3162e'; g.fillRect(i * w / 8, 0, w / 8, h); } });
    scarfTexC.wrapS = scarfTexC.wrapT = THREE.RepeatWrapping; return scarfTexC;
  }
  function costumeHat(look) {
    const sh = look.shape, hm = lookMat(look);
    if (sh === 'santa') {
      const fur = furMat();
      const hat = new THREE.Group(); hat.position.set(0, .3, .01); wearHead.add(hat);
      cTorus(hat, .37, .095, fur, 0, .02, 0, .92);
      const lower = cyl(.2, .37, .3, 20, hm, 0, .17, -.01, hat);
      const tip = new THREE.Group(); tip.position.set(0, .3, -.02); tip.rotation.set(-1.05, 0, .35); hat.add(tip);
      const upper = new THREE.Mesh(keep(new THREE.ConeGeometry(.2, .42, 18)), hm); upper.position.y = .2; tip.add(upper);
      const pom = cBall(tip, .1, fur, 0, .43, 0, 1, 1, 1, 14);
      upper.onBeforeRender = () => { const t = cNow(); tip.rotation.x = -1.05 + Math.sin(t * 2.6) * .12; tip.rotation.z = .35 + Math.sin(t * 1.9 + 1) * .1; pom.position.y = .43 + Math.sin(t * 5.2) * .025; };
      // 蓬蓬白鬍子（包住口鼻下緣，不擋眼睛）
      const beard = new THREE.Group(); wearHead.add(beard);
      [[-.24, -.24, .3, .11], [-.12, -.3, .38, .12], [0, -.32, .41, .13], [.12, -.3, .38, .12], [.24, -.24, .3, .11], [-.16, -.42, .33, .11], [0, -.47, .36, .12], [.16, -.42, .33, .11], [0, -.58, .3, .09]].forEach(([x, y, z, r]) => cBall(beard, r, fur, x, y, z, 1, 1, .8, 10));
      [-1, 1].forEach(k => { const mu = cBall(beard, .085, fur, k * .1, -.2, .46, 1.35, .7, .8, 10); mu.rotation.z = k * -.25; });
    } else if (sh === 'antlers') {
      const am = std(look.color, { roughness: .6, metalness: .05 });
      [-1, 1].forEach(k => {
        const B = [k * .17, .26, -.04], M = [k * .27, .5, -.07], T = [k * .36, .76, -.12];
        cStick(wearHead, B, M, .055, .045, am); cStick(wearHead, M, T, .045, .03, am);
        cStick(wearHead, M, [k * .5, .58, -.02], .035, .022, am); cStick(wearHead, [k * .32, .64, -.1], [k * .2, .84, -.08], .03, .02, am);
        cStick(wearHead, T, [k * .52, .9, -.12], .03, .018, am);
        [[k * .5, .58, -.02], [k * .2, .84, -.08], [k * .52, .9, -.12], T].forEach(p => cBall(wearHead, .026, am, p[0], p[1], p[2], 1, 1, 1, 8));
      });
      const nm = std(look.color2 || 0xe0182e, { roughness: .25, metalness: .1, emissive: 0xff1a30, emissiveIntensity: .9 });
      const nose = cBall(wearHead, .09, nm, 0, -.07, .47, 1, .9, .9, 16);
      cBall(wearHead, .025, glow(0xffffff), .03, -.04, .55, 1, 1, 1, 6);
      nose.onBeforeRender = () => { nm.emissiveIntensity = .75 + Math.sin(cNow() * 3.4) * .35; };
    } else if (sh === 'snowtop') {
      const hat = new THREE.Group(); hat.position.set(.04, .3, 0); hat.rotation.z = -.12; wearHead.add(hat);
      cyl(.4, .4, .045, 24, hm, 0, .03, 0, hat);
      cyl(.25, .27, .4, 22, hm, 0, .24, 0, hat);
      cyl(.255, .275, .02, 22, hm, 0, .44, 0, hat);
      cyl(.278, .278, .07, 22, std(look.color2 || 0xe2b95e, { roughness: .35, metalness: .6 }), 0, .1, 0, hat);
      const lm = std(0x2c7a3c, { roughness: .5 }), bm = std(0xd01e30, { roughness: .3, emissive: 0x600010, emissiveIntensity: .4 });
      [-1, 1].forEach(k => { const lf = cBall(hat, .07, lm, .2 + k * .045, .13, .16, 1.5, .5, .35, 8); lf.rotation.set(0, -.9, k * .55); });
      [[.18, .15, .2], [.22, .16, .19], [.2, .11, .21]].forEach(p => cBall(hat, .024, bm, p[0], p[1], p[2], 1, 1, 1, 8));
      const cm = std(0xf07a1c, { roughness: .55, metalness: 0 });
      const nose = new THREE.Mesh(keep(new THREE.ConeGeometry(.06, .3, 12)), cm); nose.rotation.x = Math.PI / 2; nose.position.set(0, -.08, .58); wearHead.add(nose);
    }
  }
  function costumeSleeves(main, cuffMat) {
    wearArms.forEach(w => { box(.25, .54, .28, main, 0, -.27, 0, w); if (cuffMat) box(.28, .12, .31, cuffMat, 0, -.55, 0, w); });
  }
  function costumeJacket(look, m) {
    const sh = look.shape;
    if (sh === 'santa') {
      const fur = furMat();
      rbox(.9, .9, .6, .14, m, 0, 1.2, 0, wearRoot);
      rbox(.96, .15, .66, .06, fur, 0, .79, 0, wearRoot);
      cTorus(wearRoot, .27, .085, fur, 0, 1.6, .01, .9);
      box(.15, .64, .05, fur, 0, 1.2, .31, wearRoot);
      box(.94, .11, .64, std(0x111111, { roughness: .3, metalness: .2 }), 0, 1.0, 0, wearRoot);
      const gold = std(look.color3 || 0xe2b95e, { roughness: .25, metalness: .9, emissive: 0x5a3a08, emissiveIntensity: .35 });
      box(.2, .16, .04, gold, 0, 1.0, .335, wearRoot); box(.11, .07, .03, std(0x111111, { roughness: .3 }), 0, 1.0, .35, wearRoot);
      costumeSleeves(m, fur);
    } else if (sh === 'reindeer') {
      rbox(.9, .9, .6, .16, m, 0, 1.2, 0, wearRoot);
      rbox(.54, .58, .08, .04, std(look.color2 || 0xf3e2c4, { roughness: .95, metalness: 0 }), 0, 1.12, .29, wearRoot);
      const sm = std(look.color4 || 0x9c1428, { roughness: .85, metalness: 0 }), gold = std(look.color3 || 0xe2b95e, { roughness: .3, metalness: .8 });
      cTorus(wearRoot, .28, .08, sm, 0, 1.61, .01, .9);
      cTorus(wearRoot, .28, .02, gold, 0, 1.53, .01, .9);
      const tail = new THREE.Group(); tail.position.set(.15, 1.6, .3); wearRoot.add(tail);
      const tm = box(.15, .36, .05, sm, 0, -.18, 0, tail); box(.15, .04, .055, gold, 0, -.33, 0, tail);
      tm.onBeforeRender = () => { tail.rotation.x = .12 + Math.sin(cNow() * 2.2) * .07; tail.rotation.z = Math.sin(cNow() * 1.7) * .06; };
      cBall(wearRoot, .1, std(0xfbf7ee, { roughness: 1, metalness: 0 }), 0, .9, -.33, 1, 1, 1, 10);
      costumeSleeves(m, std(look.color2 || 0xf3e2c4, { roughness: .95, metalness: 0 }));
    } else if (sh === 'snowman') {
      const snow = std(look.color, { roughness: .9, metalness: 0, emissive: 0xdfe8ff, emissiveIntensity: .12 });
      cBall(wearRoot, .5, snow, 0, .98, 0, .9, .7, .8, 20);
      cBall(wearRoot, .44, snow, 0, 1.38, 0, .95, .75, .8, 20);
      const coal = std(look.color2 || 0x1a1a1e, { roughness: .9, metalness: 0 });
      [[1.48, .345], [1.32, .355], [1.08, .4], [.9, .41]].forEach(([y, z]) => cBall(wearRoot, .045, coal, 0, y, z, 1, 1, .7, 8));
      costumeSleeves(snow, null);
      wearArms.forEach(w => cBall(w, .13, snow, 0, -.58, 0, 1, 1, 1, 10));
    }
  }
  function costumeNeck(look) {
    if (look.shape === 'bell') {
      const gm = std(look.color, { roughness: .25, metalness: .9, emissive: 0x5a3a08, emissiveIntensity: .3 });
      const band = cyl(.21, .21, .045, 20, std(look.color2 || 0x7a4a24, { roughness: .6 }), 0, 1.57, .04, wearRoot); band.rotation.x = Math.PI / 2;
      const bell = cBall(wearRoot, .075, gm, 0, 1.44, .3, 1, 1, 1, 14);
      cTorus(wearRoot, .03, .01, gm, 0, 1.53, .29); box(.11, .012, .02, std(0x2a1a08, { roughness: .5 }), 0, 1.42, .37, wearRoot);
      bell.onBeforeRender = () => { bell.rotation.z = Math.sin(cNow() * 6) * .25; };
    } else if (look.shape === 'scarf') {
      const tex = scarfTex(), sm = std(0xffffff, { roughness: .9, metalness: 0, map: tex });
      cTorus(wearRoot, .29, .085, sm, 0, 1.6, .01, .9);
      const tail = new THREE.Group(); tail.position.set(-.17, 1.58, .37); wearRoot.add(tail);
      const red = std(look.color || 0xb3162e, { roughness: .9, metalness: 0 }), gold = std(look.color2 || 0xe8c370, { roughness: .8, metalness: .1 });
      const tm = box(.16, .44, .05, red, 0, -.22, 0, tail);
      [-.1, -.22, -.34].forEach(y => box(.165, .045, .055, gold, 0, y, 0, tail));
      for (let i = 0; i < 4; i++) box(.025, .06, .03, gold, -.06 + i * .04, -.47, 0, tail);
      tm.onBeforeRender = () => { const t = cNow(); tail.rotation.x = .38 + Math.sin(t * 3.1) * .12; tail.rotation.z = -.08 + Math.sin(t * 2.3 + .6) * .1; };
    }
  }
  function clearGroup(g) { while (g.children.length) g.remove(g.children[0]); }
  function applyOutfit(eq) {
    eq = eq || {};
    clearGroup(wearRoot); clearGroup(wearHead);
    wearLegs.forEach(clearGroup); wearArms.forEach(clearGroup);
    legPants.forEach(m => { m.material = defaultPantsMat; m.scale.set(.24, .7, .26); m.visible = true; });
    legShoes.forEach(m => { m.material = defaultShoeMat; m.scale.set(.27, .12, .38); m.visible = true; });
    const cJk = itemById(eq.jacket), cJs = cJk && cJk.look && cJk.look.shape;
    const cJacket = cJs === 'santa' || cJs === 'reindeer' || cJs === 'snowman';
    defaultTie.visible = !eq.tie && !cJacket; defaultBadge.visible = !eq.tie && !cJacket;
    const it = slot => itemById(eq[slot]);
    const cHat = it('hat') && it('hat').look && it('hat').look.costume ? it('hat') : null;
    defaultHorns.forEach(h => h.visible = !eq.horns && !(cHat && cHat.look.hideHorns));
    hairRoot.visible = !cHat;

    const jacket = it('jacket');
    if (jacket) {
      const look = jacket.look || {}, m = lookMat(look);
      const shape = look.shape || 'suit';
      const yageo = look.pattern === 'yageo';
      const tsmc = look.pattern === 'tsmc';
      if (shape === 'santa' || shape === 'reindeer' || shape === 'snowman') {
        costumeJacket(look, m);
      } else if (yageo) {
        rbox(.88, .88, .56, .12, m, 0, 1.2, 0, wearRoot);
        plane(.74, .66, yageoChestTex(), 0, 1.16, .305, wearRoot);
        addCandles(wearRoot, -.34, 1.28, .36, .9, 'yageo', 4);
        addCandles(wearRoot, .34, 1.28, .36, .9, 'yageo', 4);
      } else if (tsmc) {
        rbox(.88, .88, .56, .12, m, 0, 1.2, 0, wearRoot);
        plane(.86, .70, tsmcChestTex(), 0, 1.16, .305, wearRoot);
        addCandles(wearRoot, -.36, 1.28, .36, .9, 'tsmc', 4);
        addCandles(wearRoot, .36, 1.28, .36, .9, 'tsmc', 4);
      } else if (shape === 'hoodie') {
        rbox(.9, .9, .58, .14, m, 0, 1.18, 0, wearRoot);
        box(.62, .22, .5, m, 0, 1.68, -.06, wearRoot);
        box(.5, .28, .16, m, 0, 1.92, -.22, wearRoot);
      } else if (shape === 'shirt') {
        rbox(.78, .82, .5, .1, m, 0, 1.18, 0, wearRoot);
        box(.14, .64, .05, std(look.color2 || 0xe8eef6, { roughness: .6 }), 0, 1.16, .26, wearRoot);
      } else {
        rbox(.86, .86, .56, .12, m, 0, 1.2, 0, wearRoot);
        box(.16, .7, .06, std(look.color2 || 0xe8eef6, { roughness: .6, metalness: look.color2 ? (look.metal || .4) : 0 }), 0, 1.18, .28, wearRoot);
      }
      if (!yageo && !tsmc && !look.swatch) addCandles(wearRoot, 0, 1.25, .36, 1.15, look.pattern, 6);
    }

    const tie = it('tie');
    if (tie) {
      const look = tie.look || {}, tm = lookMat(look);
      if (look.shape === 'bow') { box(.28, .1, .06, tm, 0, 1.38, .32, wearRoot); box(.08, .08, .05, tm, 0, 1.38, .34, wearRoot); }
      else box(.11, .5, .04, tm, 0, 1.2, .32, wearRoot);
    }

    const cape = it('cape');
    if (cape) {
      const cm = lookMat(cape.look || {}, { side: THREE.DoubleSide });
      const mesh = box(.9, 1.15, .06, cm, 0, 1.15, -.32, wearRoot); mesh.rotation.x = .12; mesh.userData.cape = true;
    }

    const neck = it('necklace');
    if (neck) {
      const look = neck.look || {}, nm = lookMat(look);
      if (look.shape === 'bell' || look.shape === 'scarf') {
        costumeNeck(look);
      } else if (look.shape === 'chip' || look.pattern === 'yageo') {
        const ring = cyl(.2, .2, .035, 18, std(0x9ee6c4, { metalness: .7, roughness: .3 }), 0, 1.58, .04, wearRoot);
        ring.rotation.x = Math.PI / 2;
        addChipCap(wearRoot, 0, 1.52, .22, 1);
      } else if (look.pattern === 'tsmc' || look.shape === 'candle') {
        const ring = cyl(.2, .2, .035, 18, std(xmasActive() ? 0xfff1cf : 0xffe3a0, { metalness: .8, roughness: .25 }), 0, 1.58, .04, wearRoot);
        ring.rotation.x = Math.PI / 2;
        addLimitBar(wearRoot, 0, 1.38, .22, .22);
      } else {
        const thick = look.shape === 'thick';
        const ring = cyl(thick ? .23 : .2, thick ? .23 : .2, thick ? .07 : .035, 18, nm, 0, 1.58, .04, wearRoot);
        ring.rotation.x = Math.PI / 2;
        if (look.shape === 'pendant') box(.08, .1, .04, lookMat({ ...look, color: look.color2 || look.color }), 0, 1.46, .22, wearRoot);
        if (look.shape === 'cross') { const cm2 = lookMat({ ...look, color: look.color2 || look.color }); box(.035, .16, .035, cm2, 0, 1.43, .23, wearRoot); box(.11, .035, .035, cm2, 0, 1.46, .23, wearRoot); }
      }
    }

    const pantsIt = it('pants');
    if (pantsIt) {
      const look = pantsIt.look || {}, pm = lookMat(look);
      if (pm && look.pattern === 'tsmc' && xmasActive()) { pm.emissive = new THREE.Color(0xf0c878); pm.emissiveIntensity = 0.55; pm.metalness = 0.15; }
      legPants.forEach(m => { m.material = pm; });
      wearLegs.forEach((w, i) => {
        if (look.pattern === 'yageo') {
          const bands = [0x7dffc4, 0x0a3d28, 0x2fd38a, 0x145c3a, 0xb8ff9a];
          bands.forEach((c, k) => box(.27, .07, .29, std(c, { roughness: .4, metalness: k === 4 ? .35 : .15 }), 0, -.08 - k * .11, 0, w));
        } else if (look.pattern === 'tsmc') {
          const bands = xmasActive() ? [0xfff6e0, 0xe3bb66, 0xfff1cf, 0xecc77a, 0xfff6e0] : [0xff5468, 0x3a1014, 0xff3a4c, 0x180408, 0xffd68a];
          bands.forEach((c, k) => box(.27, .07, .29, std(c, xmasActive() ? { roughness: .4, metalness: 0.1, emissive: c, emissiveIntensity: 0.45 } : { roughness: .4, metalness: k === 4 ? .45 : .15 }), 0, -.08 - k * .11, 0, w));
        } else {
          if (look.color2 && look.pattern === 'stripe') box(.03, .68, .28, std(look.color2, { roughness: .5 }), 0, -.35, .01, w);
          if (look.color2 && look.pattern !== 'stripe' && look.pattern !== 'kline' && look.pattern !== 'kline-gold' && look.pattern !== 'green')
            box(.02, .68, .28, std(look.color2, { roughness: .4, metalness: .5 }), .12, -.35, 0, w);
          addCandles(w, 0, -.3, .16, .85, look.pattern, 4, 'x');
        }
      });
    }

    const shoesIt = it('shoes');
    if (shoesIt) {
      const look = shoesIt.look || {}, sm = lookMat(look);
      const shape = look.shape || 'oxford';
      legShoes.forEach((m, i) => {
        m.material = sm;
        if (shape === 'sneaker') m.scale.set(.3, .16, .42);
        else if (shape === 'boot') m.scale.set(.29, .2, .4);
        else if (shape === 'loafer') m.scale.set(.28, .12, .4);
      });
      wearLegs.forEach((w, i) => {
        if (shape === 'boot') box(.28, .22, .3, sm, 0, -.58, .02, w);
        if (look.cuff) box(.32, .1, .34, std(look.cuff, { roughness: .95, metalness: 0 }), 0, -.46, .02, w);
        if (look.color2 && shape !== 'sneaker') box(.27, .03, .4, std(look.color2, { roughness: .4, metalness: look.metal || .3 }), 0, -.79, .05, w);
        if (shape === 'sneaker') box(.3, .04, .44, std(look.color2 || 0xf2f5fb, { roughness: .7 }), 0, -.8, .06, w);
        if (look.pattern === 'yageo') {
          [0x7dffc4, 0x2fd38a, 0xb8ff9a].forEach((c, k) => box(.29, .03, .4, std(c, { roughness: .4 }), 0, -.66 - k * .05, .05, w));
        } else if (look.pattern === 'tsmc') {
          const cols = xmasActive() ? [0xe8c370, 0xd9ae55, 0xfff1cf] : [0xff5468, 0xff3a4c, 0xffd68a];
          cols.forEach((c, k) => box(.29, .03, .4, std(c, { roughness: .4 }), 0, -.66 - k * .05, .05, w));
        } else addCandles(w, 0, -.7, .28, .55, look.pattern, 3, 'x');
      });
    }

    const hat = it('hat');
    if (cHat) costumeHat(cHat.look);
    else if (hat && !xmasActive()) {
      const look = hat.look || {}, hm = lookMat(look);
      const sh = look.shape || 'bowler';
      if (sh === 'candle' || look.pattern === 'tsmc' && sh === 'candle') {
        const bodyH = 0.90;
        addLimitBar(wearHead, 0, .50 + bodyH / 2, 0, 1);
      } else if (sh === 'cap') { box(.7, .16, .7, hm, 0, .47, 0, wearHead); box(.5, .06, .36, hm, 0, .41, .42, wearHead); }
      else if (sh === 'beanie') { cyl(.4, .44, .32, 16, hm, 0, .5, 0, wearHead); }
      else if (sh === 'beret') { cyl(.5, .5, .1, 18, hm, .06, .44, 0, wearHead); }
      else if (sh === 'bucket') { cyl(.4, .5, .22, 16, hm, 0, .42, 0, wearHead); cyl(.52, .52, .05, 16, hm, 0, .32, 0, wearHead); }
      else if (sh === 'newsboy') { cyl(.36, .4, .18, 16, hm, 0, .48, 0, wearHead); box(.7, .05, .7, hm, 0, .38, .06, wearHead); }
      else if (sh === 'wide') { cyl(.36, .36, .18, 16, hm, 0, .48, 0, wearHead); cyl(.72, .72, .05, 20, hm, 0, .38, 0, wearHead); }
      else if (sh === 'tophat') { cyl(.32, .32, .46, 16, hm, 0, .66, 0, wearHead); cyl(.55, .55, .06, 20, hm, 0, .4, 0, wearHead); }
      else if (sh === 'crown') {
        cyl(.36, .38, .16, 8, hm, 0, .48, 0, wearHead);
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3;
          box(.08, .22, .08, hm, Math.cos(a) * .34, .62, Math.sin(a) * .34, wearHead);
        }
      } else { cyl(.42, .4, .22, 16, hm, 0, .51, 0, wearHead); cyl(.62, .62, .05, 20, hm, 0, .4, 0, wearHead); }
      if (look.color2 && sh !== 'crown' && look.pattern !== 'yageo' && sh !== 'candle') cyl(.46, .46, .03, 16, std(look.color2, { metalness: .8, roughness: .3 }), 0, .38, 0, wearHead);
      if (look.pattern === 'yageo') addResistor(wearHead, 0, .56, .38, .55, .045, 'x');
      else if (sh !== 'candle') addCandles(wearHead, 0, .5, .4, .7, look.pattern, 4);
    }

    const glasses = it('glasses');
    if (glasses) {
      const look = glasses.look || {}, gm = lookMat(look, { metalness: look.metal ?? .8, roughness: .25 });
      const lens = std(look.lens || 0x111118, { metalness: .9, roughness: .15, opacity: .85, transparent: true });
      const sh = look.shape || 'square';
      box(.16, .02, .02, gm, 0, .09, .38, wearHead);
      if (look.pattern === 'yageo') {
        [-1, 1].forEach(s => {
          const l = new THREE.Mesh(keep(new THREE.CircleGeometry(.1, 12)), lens); l.position.set(s * .16, .07, .4); wearHead.add(l);
          addResistor(wearHead, s * .28, .07, .12, .52, .028, 'z');
        });
      } else if (look.pattern === 'tsmc') {
        [-1, 1].forEach(s => {
          const l = new THREE.Mesh(keep(new THREE.CircleGeometry(.1, 12)), lens); l.position.set(s * .16, .07, .4); wearHead.add(l);
          const r = new THREE.Mesh(keep(new THREE.TorusGeometry(.1, .016, 6, 14)), gm); r.position.set(s * .16, .07, .4); wearHead.add(r);
        });
      } else
      [-1, 1].forEach(s => {
        if (sh === 'round') {
          const l = new THREE.Mesh(keep(new THREE.CircleGeometry(.11, 14)), lens); l.position.set(s * .16, .07, .4); wearHead.add(l);
          const r = new THREE.Mesh(keep(new THREE.TorusGeometry(.11, .015, 6, 14)), gm); r.position.set(s * .16, .07, .4); wearHead.add(r);
        } else if (sh === 'aviator') {
          const l = new THREE.Mesh(keep(new THREE.CircleGeometry(.12, 10)), lens); l.scale.set(1, .85, 1); l.position.set(s * .17, .06, .4); wearHead.add(l);
        } else if (sh === 'thin') {
          const l = new THREE.Mesh(keep(new THREE.CircleGeometry(.1, 12)), lens); l.position.set(s * .16, .07, .4); wearHead.add(l);
        } else if (sh === 'half') {
          box(.2, .1, .02, lens, s * .16, .05, .4, wearHead);
          box(.2, .015, .02, gm, s * .16, .1, .41, wearHead);
        } else if (sh === 'sport') {
          box(.22, .1, .04, lens, s * .16, .07, .4, wearHead);
          box(.02, .1, .04, gm, s * .27, .07, .4, wearHead);
        } else {
          const l = new THREE.Mesh(keep(new THREE.CircleGeometry(.1, 12)), lens); l.position.set(s * .16, .07, .4); wearHead.add(l);
        }
      });
      if (look.pattern !== 'yageo' && look.pattern !== 'tsmc') addCandles(wearHead, 0, .07, .46, .45, look.pattern, 4);
    }

    // 耶誕期間：頭上改戴暖金／奶油聖誕帽（取代原帽子顯示；眼鏡保留；不改擁有資料）
    if (xmasActive() && !cHat) {
      applyXmasHat(wearHead, { keep, std, cyl, box });
      // 聖誕帽會清掉 wearHead，眼鏡需重畫
      const glasses2 = it('glasses');
      if (glasses2) {
        const look = glasses2.look || {}, gm = lookMat(look, { metalness: look.metal ?? .8, roughness: .25 });
        const lens = std(look.lens || 0x111118, { metalness: .9, roughness: .15, opacity: .85, transparent: true });
        box(.16, .02, .02, gm, 0, .09, .38, wearHead);
        [-1, 1].forEach(s => {
          const l = new THREE.Mesh(keep(new THREE.CircleGeometry(.1, 12)), lens); l.position.set(s * .16, .07, .4); wearHead.add(l);
          if (look.pattern === 'tsmc') {
            const r = new THREE.Mesh(keep(new THREE.TorusGeometry(.1, .016, 6, 14)), gm); r.position.set(s * .16, .07, .4); wearHead.add(r);
          }
        });
      }
    }

    const horns = it('horns');
    if (horns && !(cHat && cHat.look.hideHorns)) {
      const hm = lookMat(horns.look || {}, { metalness: horns.look?.metal ?? 1, roughness: .25, envMapIntensity: 1.1 });
      [-1, 1].forEach(s => { const hb = cyl(.07, .1, .28, 6, hm, s * .38, .3, 0, wearHead); hb.rotation.z = s * -1.1; const ht = cyl(.01, .07, .3, 6, hm, s * .55, .48, 0, wearHead); ht.rotation.z = s * -.35; });
    }

    const ear = it('earring');
    if (ear) {
      const em = lookMat(ear.look || {}, { metalness: ear.look?.metal ?? .9, roughness: .25 });
      [-1, 1].forEach(s => { cyl(.03, .03, .08, 8, em, s * .5, -.08, .06, wearHead); const drop = new THREE.Mesh(keep(new THREE.SphereGeometry(.045, 8, 6)), em); drop.position.set(s * .5, -.16, .06); wearHead.add(drop); });
    }

    const watch = it('watch');
    if (watch) {
      const look = watch.look || {}, wm = lookMat(look);
      box(.16, .06, .16, wm, 0, -.56, 0, wearArms[0]);
      if (look.pattern === 'yageo') {
        cyl(.1, .1, .05, 20, wm, 0, -.56, .11, wearArms[0]).rotation.x = Math.PI / 2;
        const face = keep(new THREE.MeshBasicMaterial({ map: yageoWatchTex() }));
        cyl(.085, .085, .02, 20, face, 0, -.56, .145, wearArms[0]).rotation.x = Math.PI / 2;
      } else if (look.pattern === 'tsmc') {
        cyl(.1, .1, .05, 20, wm, 0, -.56, .11, wearArms[0]).rotation.x = Math.PI / 2;
        const face = keep(new THREE.MeshBasicMaterial({ map: tsmcWatchTex() }));
        cyl(.085, .085, .02, 20, face, 0, -.56, .145, wearArms[0]).rotation.x = Math.PI / 2;
      } else {
        cyl(.07, .07, .04, 16, wm, 0, -.56, .1, wearArms[0]).rotation.x = Math.PI / 2;
        const face = std(look.color2 || 0x111111, { roughness: .3, metalness: .4, map: look.pattern ? klineTex(look.pattern === 'kline-gold' ? 'gold' : look.pattern === 'green' ? 'green' : 'mix') : null });
        cyl(.055, .055, .02, 16, face, 0, -.56, .13, wearArms[0]).rotation.x = Math.PI / 2;
        addCandles(wearArms[0], 0, -.56, .16, .35, look.pattern, 3);
      }
    }

    const ring = it('ring');
    if (ring) {
      const rm = lookMat(ring.look || {}, { metalness: ring.look?.metal ?? .95, roughness: .2 });
      const rg = cyl(.04, .04, .02, 10, rm, .06, -.68, .06, wearArms[1]); rg.rotation.x = Math.PI / 2;
      if (ring.look && ring.look.color2) { const gem = new THREE.Mesh(keep(new THREE.SphereGeometry(.02, 6, 4)), std(ring.look.color2, { metalness: .8, roughness: .2 })); gem.position.set(.06, -.68, .09); wearArms[1].add(gem); }
    }

    if (hooks.outfitReady) hooks.outfitReady();
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.load('900 80px "Noto Sans CJK TC"').catch(() => {});
    document.fonts.ready.then(() => {
      yageoCache.chest = yageoCache.watch = null;
      Object.keys(tsmcCache).forEach(k => { tsmcCache[k] = null; });
      if (hooks.outfit) applyOutfit(hooks.outfit());
    });
  }
  const shadowTex = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 60); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const shadow = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.4, 1.4)), keep(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }))); shadow.rotation.x = -Math.PI / 2; shadow.position.y = .05; avatar.add(shadow);
  avatar.scale.setScalar(1.05);

  /* ---------- 燈光 ---------- */
  hemiL = new THREE.HemisphereLight(0x7088cc, 0x0a0a18, .7); scene.add(hemiL);
  const moon = new THREE.DirectionalLight(0xa8c4ff, .9); moon.position.set(-30, 60, 40); scene.add(moon);
  const hubLight = new THREE.PointLight(0xfff0d8, 30, 22, 1.4); hubLight.position.set(0, 5.6, -7.5); scene.add(hubLight);
  const backL = new THREE.PointLight(C.cyan, 16, 16, 1.4); backL.position.set(-5, 4, -13); scene.add(backL);
  const backR = new THREE.PointLight(C.gold, 16, 16, 1.4); backR.position.set(5, 4, -13); scene.add(backR);
  const entL = new THREE.PointLight(0xffe2b0, 22, 14, 1.4); entL.position.set(0, 5, 3); scene.add(entL);

  /* ---------- 區域物件 ---------- */
  const floors = { lobby: new THREE.Group(), f2: new THREE.Group(), f3: new THREE.Group(), f4: new THREE.Group(), f5: new THREE.Group(), f6: new THREE.Group(), f7: new THREE.Group(), f8: new THREE.Group(), insider: new THREE.Group() };
  Object.values(floors).forEach(g => { hall.add(g); g.visible = false; });
  const zoneObj = {}; const hitBoxes = []; const publicScreens = [];
  const hitMat = keep(new THREE.MeshBasicMaterial({ visible: false }));
  function zoneGroup(id, slotKey, parent) {
    const g = new THREE.Group(); const s = SLOT[slotKey]; g.position.set(s.obj[0], 0, s.obj[1]); parent.add(g);
    const hb = new THREE.Mesh(boxGeo, hitMat); hb.scale.set(2.6, 3.4, 2.6); hb.position.y = 1.7; hb.userData.zone = id; hb.userData.fg = parent; g.add(hb); hitBoxes.push(hb);
    zoneObj[id] = g;
    const rg = new THREE.Mesh(keep(new THREE.RingGeometry(.55, .68, 40)), keep(new THREE.MeshBasicMaterial({ color: C.cyan, transparent: true, opacity: .5, depthWrite: false })));
    rg.rotation.x = -Math.PI / 2; rg.position.set(s.spot[0], .05, s.spot[1]); parent.add(rg); g.userData.ring = rg;
    return g;
  }
  const L = floors.lobby, F2 = floors.f2, F3 = floors.f3, F4 = floors.f4, F5 = floors.f5, F6 = floors.f6, F7 = floors.f7, F8 = floors.f8, I = floors.insider;
  if (!outdoor) {
    outdoor = installOutdoor({
      THREE, keep, std, glow, box, cyl, plane, textTex, canvasTex, C, FONT,
      streetClassic, hitBoxes, boxGeo, hitMat, floorsLobby: L, starPoints: outdoorStars,
    });
    outdoor.applySky(skyMood(), { skyMat: outdoorSky && outdoorSky.material, fog: scene.fog, hemi: hemiL, moon, renderer });
    outdoor.applyTier(detectFxTier(false), false);
    const lu = limitUpState();
    outdoor.setFireworks(!!(lu && (lu.sample || lu.mode === 'live') && (lu.items || []).length));
  }
  const darkPanel = std(0x151d33, { metalness: .7, roughness: .35 });
  const goldM = std(0xd9a441, { metalness: 1, roughness: .28, envMapIntensity: 1.1 });
  const wood = std(0x3a2414, { roughness: .45, metalness: .1 });
  function plant(x, z, parent) {
    cyl(.45, .35, .7, 10, armor2, x, .35, z, parent);
    for (let i = 0; i < 5; i++) { const lf = new THREE.Mesh(keep(new THREE.ConeGeometry(.3, 1.6, 5)), std(0x1f6b4a, { roughness: .7, metalness: 0 })); lf.position.set(x + Math.cos(i * 1.3) * .2, 1.4, z + Math.sin(i * 1.3) * .2); lf.rotation.z = Math.cos(i * 1.3) * .3; parent.add(lf); }
  }
  function liveTex(name, seed) { const t = canvasTex(512, 320, () => {}); t.userData = { name, seed, pts: Array.from({ length: 40 }, (_, k) => 160 + Math.sin(k * .4 + seed) * 40) }; return t; }

  // ---- 1 樓：交易大廳 ----
  { const t = textTex(['68 樓・自己人專區', '搭電梯・輸入暗號上樓'], { w: 1024, h: 300, size: 96 }); plane(3.4, 1, t, -W + .05, 3.4, -12.4, L, Math.PI / 2); plant(-7.8, -10.6, L); }
  plant(7.8, -5.2, L); plant(7.8, -11.2, L);
  { const t = textTex(['每天打卡', '累積天數，解鎖新樓層'], { w: 1024, h: 300, size: 110, color: '#9ff4ff', border: '#3ef2ff', glowC: '#3ef2ff', sub: '#ffd68a' }); plane(3.4, 1, t, W - .05, 3.6, -8.2, L, -Math.PI / 2); }
  // 樓層導覽看板（動態）
  const dirTex = canvasTex(1024, 640, () => {});
  { const g = zoneGroup('directory', 'G', L); box(6.4, 4, .14, armor, 0, 3, .06, g); plane(6.2, 3.88, dirTex, 0, 3, .15, g); box(6.6, .1, .2, goldGlow, 0, 5.05, .08, g); }
  function drawDir(info) {
    const g = dirTex._g, w = 1024, h = 640; g.clearRect(0, 0, w, h);
    // 暗底金字：廣場透過玻璃遠看也要對比夠
    g.fillStyle = '#040810'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e8d090'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = 'rgba(232,208,144,0.12)'; g.fillRect(24, 24, w - 48, 88);
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillStyle = '#ffe6a8'; g.font = `900 68px ${FONT}`; g.shadowColor = '#ffc85a'; g.shadowBlur = 18; g.fillText('樓層導覽', 48, 68); g.shadowBlur = 0;
    (info && info.floors || []).forEach((f, i) => {
      const n = info.floors.length, step = Math.min(86, 500 / Math.max(1, n)), y = 150 + i * step;
      g.fillStyle = f.here ? 'rgba(255,200,90,.18)' : 'rgba(255,230,170,.06)';
      g.fillRect(40, y - step * .42, w - 80, step * .84);
      g.fillStyle = '#ffd27a'; g.font = `900 48px ${FONT}`; g.fillText(f.num + 'F', 64, y);
      g.fillStyle = '#ffe9b0'; g.font = `800 42px ${FONT}`; g.fillText(f.name, 200, y);
      g.textAlign = 'right'; g.font = `800 34px ${FONT}`;
      g.fillStyle = f.here ? '#ffe082' : f.open ? '#f0d080' : '#c9a86a';
      g.fillText(f.here ? '你在這裡' : f.open ? '已開放' : f.status, w - 64, y); g.textAlign = 'left';
    });
    dirTex.needsUpdate = true;
  }
  // 打卡櫃台
  { const g = zoneGroup('checkin', 'A', L);
    rbox(1.3, 1.1, 3.6, .12, darkPanel, 0, .55, 0, g); box(1.36, .06, 3.66, goldGlow, 0, 1.12, 0, g); box(.04, .08, 3.4, cyanGlow, .66, .7, 0, g);
    const clock = textTex(['上班打卡', '刷卡領薪水'], { w: 512, h: 300, size: 96, color: '#ffe3a0' });
    rbox(.5, .9, .3, .06, armor2, 0, 1.6, 0, g); plane(.42, .25, clock, .16, 1.75, 0, g, Math.PI / 2);
    wallSign('打卡櫃台', '每日上班・連續有獎', 'A', L, true);
    g.userData.coinSrc = new THREE.Vector3(-7.4, 2, -3.2); }
  // 接引櫃台
  { const g = zoneGroup('guide', 'B', L);
    cyl(1.1, 1.2, 1.05, 24, darkPanel, 0, .52, 0, g); cyl(1.15, 1.15, .06, 32, cyanGlow, 0, 1.06, 0, g);
    const holo = new THREE.Mesh(keep(new THREE.OctahedronGeometry(.42)), keep(new THREE.MeshBasicMaterial({ color: C.gold, wireframe: true }))); holo.position.y = 1.9; g.add(holo); g.userData.spin = holo;
    wallSign('接引櫃台', '加入 LINE 領取', 'B', L, true); }
  // 心法籤機
  { const g = zoneGroup('fortune', 'C', L);
    const cabm = std(0x3a1c22, { metalness: .6, roughness: .35 });
    const body = rbox(1.2, 2.6, 1.7, .12, cabm, 0, 1.3, 0, g); g.userData.shake = body;
    const scr = textTex(['心法籤', '每日一抽'], { w: 512, h: 420, size: 130, color: '#ffd68a' });
    plane(1.3, 1.05, scr, .62, 1.75, 0, g, Math.PI / 2);
    box(.04, .08, .9, goldGlow, .62, .8, 0, g); box(1.26, .06, 1.76, goldGlow, 0, 2.62, 0, g);
    wallSign('心法籤機', '每日一張心法籤', 'C', L, true, 4.9); }
  // 服裝店
  { const g = zoneGroup('shop', 'D', L);
    rbox(1.5, 2.4, 1.3, .08, std(0x3a2a18, { roughness: .4, metalness: .3 }), 0, 1.2, 0, g);
    box(1.56, .08, 1.36, goldGlow, 0, 2.42, 0, g);
    box(.04, 1.8, 1.1, cyanGlow, .74, 1.3, 0, g);
    rbox(.5, .9, .28, .06, std(0x1a2744, { roughness: .4 }), 0, 1.5, .7, g);
    rbox(.4, .2, .4, .04, std(0x111, { metalness: .3 }), 0, 2.15, .7, g);
    wallSign('服裝店', '薪水換裝扮', 'D', L, true); }

  { const g = zoneGroup('hr', 'E', L);
    cyl(1.05, 1.15, 1.0, 24, darkPanel, 0, .5, 0, g); cyl(1.1, 1.1, .06, 32, goldGlow, 0, 1.02, 0, g);
    rbox(.7, .08, 1.1, .04, goldM, 0, 1.08, .15, g);
    wallSign('人資室', '錄取與升職', 'E', L, true); }
  { const g = zoneGroup('honor', 'I', L);
    const honorTex = canvasTex(768, 1280, () => {});
    rbox(1.72, 2.86, .12, .06, darkPanel, 0, 1.85, .08, g);
    box(1.78, .05, .16, goldGlow, 0, 3.3, .08, g);
    plane(1.58, 2.64, honorTex, 0, 1.85, .15, g);
    g.userData.honorTex = honorTex;
    wallSign('升職之路', '你現在在哪一階', 'I', L, false, 4.9); }

  // ---- 2 樓：晨會室（暖色晨光） ----
  // 晨會室
  { const g = zoneGroup('guess', 'D', F2);
    cyl(1.35, 1.35, .1, 32, darkPanel, 0, .8, 0, g); cyl(.25, .4, .8, 12, armor, 0, .4, 0, g); cyl(1.38, 1.38, .04, 48, cyanGlow, 0, .86, 0, g);
    [0, 1, 2, 3, 4].forEach(i => { const a = Math.PI * .5 + i * 1.256; rbox(.5, .7, .5, .08, armor2, Math.cos(a) * 1.9, .35, Math.sin(a) * 1.9, g); });
    const upA = new THREE.Mesh(keep(new THREE.ConeGeometry(.3, .6, 4)), glow(C.up, 1.6)); upA.position.set(-.35, 1.7, 0); g.add(upA);
    const dnA = new THREE.Mesh(keep(new THREE.ConeGeometry(.3, .6, 4)), glow(C.down, 1.4)); dnA.rotation.z = Math.PI; dnA.position.set(.35, 1.5, 0); g.add(dnA);
    g.userData.arrows = [upA, dnA];
    wallSign('猜盤桌', '台股・美股 猜漲跌', 'D', F2); }
  { const sun = canvasTex(1024, 360, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a1840'); gr.addColorStop(.6, '#ff8a3c'); gr.addColorStop(1, '#ffd08a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,240,200,.9)'; g.beginPath(); g.arc(w * .5, h * .78, 70, 0, 7); g.fill(); g.fillStyle = '#1a0f12'; for (let i = 0; i < 40; i++) { const bw = 14 + (i * 37 % 40), bh = 30 + (i * 53 % 150); g.fillRect(i * 26, h - bh, bw, bh); } });
    plane(7, 2.4, sun, -W + .05, 3.4, -5.5, F2, Math.PI / 2); }
  const leadTex = canvasTex(1024, 640, () => {});
  { const g = zoneGroup('leader', 'G', F2); box(6.4, 4, .14, armor, 0, 3, .06, g); plane(6.2, 3.88, leadTex, 0, 3, .15, g); box(6.6, .1, .2, glow(0xff9a3c, 1.6), 0, 5.05, .08, g); }
  function paintWeekBoard(g, w, h, info, theme) {
    const warm = theme === 'warm';
    g.clearRect(0, 0, w, h);
    g.fillStyle = warm ? '#140a06' : '#06101f'; g.fillRect(0, 0, w, h);
    if (!warm) { g.strokeStyle = '#3ef2ff'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); }
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillStyle = warm ? '#ffcf8a' : '#9ff4ff'; g.font = `900 56px ${FONT}`; g.fillText('牛馬排行榜', 48, 64);
    const rows = (info && info.board) || [];
    const me = info && info.meBoard;
    const mark = (side, rec) => {
      if (!rec) return '—';
      if (!(rec.n | 0) && rec.pending) return '已猜';
      if (!(rec.n | 0)) return '—';
      return `對${rec.win | 0}錯${rec.lose | 0}`;
    };
    if (!rows.length) {
      g.textAlign = 'center';
      g.fillStyle = warm ? '#e9d9c8' : '#8fa3c4'; g.font = `800 42px ${FONT}`;
      g.fillText('還沒有人上榜', w / 2, 260);
      g.fillStyle = warm ? '#ffe3a0' : '#ffe3a0'; g.font = `600 28px ${FONT}`;
      if (me) {
        g.fillText(`我的本週成績　${me.name || '牛馬'}　名次 —`, w / 2, 340);
        g.fillText(`台股 ${mark('tw', me.tw)}　美股 ${mark('us', me.us)}　總分 ${me.pts | 0}`, w / 2, 400);
      } else {
        g.fillText('先顯示自己的本週積分', w / 2, 360);
      }
      g.textAlign = 'left';
    } else {
      rows.slice(0, 6).forEach((r, i) => {
        const y = 150 + i * 78;
        g.fillStyle = r.me ? (warm ? 'rgba(255,154,60,.25)' : 'rgba(62,242,255,.18)') : 'rgba(255,255,255,.04)';
        g.fillRect(40, y - 32, w - 80, 64);
        g.fillStyle = warm ? '#ffd68a' : '#9ff4ff'; g.font = `900 36px ${FONT}`; g.fillText(String(r.rank || (i + 1)), 64, y);
        g.fillStyle = r.me ? '#fff' : (warm ? '#e9d9c8' : '#d7e7ff'); g.font = `800 32px ${FONT}`; g.fillText(r.name || '', 150, y);
        g.font = `700 24px ${FONT}`; g.fillStyle = warm ? '#e9d9c8' : '#d7e7ff';
        g.fillText(`台 ${mark('tw', r.tw)}  美 ${mark('us', r.us)}`, 150, y + 22);
        g.textAlign = 'right'; g.fillStyle = warm ? '#ff9a3c' : '#3ef2ff'; g.font = `800 34px ${FONT}`; g.fillText((r.pts | 0) + ' 分', w - 64, y); g.textAlign = 'left';
      });
    }
  }
  function drawLeader(info) {
    paintWeekBoard(leadTex._g, 1024, 640, info, 'warm');
    leadTex.needsUpdate = true;
    if (f4BoardTex && f4BoardTex._g) { paintWeekBoard(f4BoardTex._g, 1024, 640, info, 'cool'); f4BoardTex.needsUpdate = true; }
  }
  { const g = new THREE.Group(); g.position.set(7.4, 0, -3.2); F2.add(g); rbox(1.2, 1.05, 3, .1, wood, 0, .52, 0, g); box(1.24, .05, 3.04, glow(0xff9a3c, 1.4), 0, 1.06, 0, g);
    rbox(.5, .7, .5, .08, armor2, 0, 1.4, -.8, g); [0, .3, .6].forEach(k => cyl(.1, .08, .2, 10, std(0xf2f5fb), 0, 1.16, .3 + k, g));
    wallSign('咖啡吧', '晨會前來一杯', 'B', F2, false, 4.6); }
  zoneGroup('tea', 'B', F2);
  { const wb = textTex(['今日晨會', '一 打卡　二 猜盤　三 看戰報'], { w: 1024, h: 560, size: 120, color: '#ffcf8a', border: '#ff9a3c', glowC: '#ff9a3c', sub: '#fff' }); plane(3.2, 1.75, wb, -W + .05, 2.8, -12.2, F2, Math.PI / 2); }
  [[-3, -11], [3, -11], [-3, -4.5]].forEach(([x, z]) => rbox(.55, .5, .55, .1, std(0x5a3a22, { roughness: .6 }), x, .25, z, F2));

  // ---- 3 樓：訓練場（綠色球場） ----
  function arcade(id, slotKey, title, color, sub) {
    const g = zoneGroup(id, slotKey, F3); const sx = SLOT[slotKey].f[0];
    rbox(1.3, 2.7, 1.4, .14, std(0x10221a, { metalness: .6, roughness: .35 }), 0, 1.35, 0, g);
    const scr = canvasTex(512, 420, (c, w, h) => {
      c.fillStyle = '#03100a'; c.fillRect(0, 0, w, h);
      let y = 260; for (let i = 0; i < 14; i++) { const o = y, cl = o + (Math.sin(i * 1.9 + title.length) * 50); const up = cl < o; c.fillStyle = up ? '#ff5468' : '#2fd38a'; c.fillRect(30 + i * 32, Math.min(o, cl), 20, Math.max(6, Math.abs(cl - o))); c.fillRect(39 + i * 32, Math.min(o, cl) - 16, 2, Math.abs(cl - o) + 32); y = cl; }
      c.fillStyle = color; c.font = `900 56px ${FONT}`; c.textAlign = 'center'; c.shadowColor = color; c.shadowBlur = 14; c.fillText(title, w / 2, 70); c.shadowBlur = 0; c.font = `600 26px ${FONT}`; c.fillStyle = '#cfe'; c.fillText(sub, w / 2, h - 30);
    });
    plane(1.2, .98, scr, sx * -.71, 1.75, 0, g, sx < 0 ? Math.PI / 2 : -Math.PI / 2);
    box(.06, .06, 1.3, glow(0x8cff5a, 2), sx * -.68, .95, 0, g);
    [-1, 1].forEach(k => { const b = cyl(.08, .08, .08, 10, glow(k < 0 ? C.up : C.down, 2), sx * -.72, 1.1, k * .3, g); b.rotation.z = Math.PI / 2; });
    return g;
  }
  arcade('kline', 'C', '看K線猜下一根', '#8cff5a', '練習盤・隨機產生'); wallSign('看K線猜下一根', '小遊戲', 'C', F3, false, 4.9);
  arcade('fakeout', 'D', '躲假突破', '#ffc85a', '反應小遊戲'); wallSign('躲假突破', '反應小遊戲', 'D', F3, true, 4.9);
  { const g = zoneGroup('tips', 'G', F3); box(5.6, 3, .14, armor, 0, 2.9, .06, g);
    const t = textTex(['心法小提醒', '每玩完一局送一句董事長的心法'], { w: 1400, h: 760, size: 150, color: '#bfffa0', border: '#8cff5a', glowC: '#8cff5a', sub: '#ffd68a' }); plane(5.4, 2.9, t, 0, 2.9, .15, g); }
  [[-4, -4], [4, -4], [-4, -11], [4, -11]].forEach(([x, z]) => { const c = new THREE.Mesh(keep(new THREE.ConeGeometry(.25, .6, 8)), glow(0xffa63c, 1.2)); c.position.set(x, .3, z); F3.add(c); });
  [-1, 1].forEach(s => { const hb = new THREE.Group(); hb.position.set(s * 6.6, 0, -3.2); F3.add(hb); [-.8, .8].forEach(z => box(.08, 1, .08, armor2, 0, .5, z, hb)); box(.08, .08, 1.7, glow(0x8cff5a, 1.6), 0, 1, 0, hb); });
  { const bag = cyl(.4, .4, 1.4, 10, std(0x3a1414, { roughness: .6 }), -7.4, 2.2, -12.4, F3); cyl(.03, .03, 2, 4, armor, -7.4, 4.6, -12.4, F3); }
  zoneGroup('bag', 'E', F3);
  { const t = textTex(['訓練場', '練盤感，不練運氣'], { w: 1024, h: 300, size: 120, color: '#bfffa0', border: '#8cff5a', glowC: '#8cff5a', sub: '#fff' }); plane(3.4, 1, t, W - .05, 3.8, -11.8, F3, -Math.PI / 2); }

  // ---- 4 樓：戰報與榮譽牆（紅金殿堂） ----
  // 戰報牆（一樓：台股、美股公開，A股在 68 樓）
  { const g = zoneGroup('reports', 'G', F4);
    ['台股', '美股'].forEach((n, i) => {
      box(3.5, 2.2, .12, armor, (i - .5) * 3.9, 2.9, .06, g);
      const t = canvasTex(512, 320, () => {}); t.userData = { name: n, seed: i * 7 + 1, pts: Array.from({ length: 40 }, (_, k) => 160 + Math.sin(k * .4 + i) * 40) };
      plane(3.3, 2.06, t, (i - .5) * 3.9, 2.9, .14, g); publicScreens.push(t);
    });
    const banner = textTex(['戰報牆', '台股・美股每日多空戰報'], { w: 1400, h: 300, size: 120, color: '#9ff4ff', border: '#3ef2ff', glowC: '#3ef2ff', sub: '#ffd68a' });
    plane(6.5, 1.4, banner, 0, 5.0, .14, g); }
  // 大廳大螢幕：本週猜盤總榜（與 2 樓同一張榜、同一總分；未接通則只顯示自己的積分）
  const f4BoardTex = canvasTex(1024, 640, () => {});
  { const g = zoneGroup('weekboard', 'F', F4);
    plane(5.2, 3.2, f4BoardTex, 0, 2.8, 0, g, -Math.PI / 2);
    box(.2, .08, 5.4, goldGlow, 0, 1.1, 0, g);
    wallSign('牛馬排行榜', '大廳大螢幕', 'F', F4, true, 4.9); }
  [[-6.5, -4.5], [-6.5, -11.5]].forEach(([x, z]) => { cyl(.35, .45, 1, 8, armor2, x, .5, z, F4); cyl(.28, .14, .5, 10, goldM, x, 1.25, z, F4); });

  // ---- 5 樓：目標值研究室（藍紫實驗室・六角地板・懸浮靶環） ----
  const f5Rings = [];
  { const g = zoneGroup('target', 'G', F5);
    rbox(2.4, .5, 2.4, .12, darkPanel, 0, .25, 1.2, g); cyl(1, 1, .06, 6, glow(0x78aaff, 2), 0, .52, 1.2, g);
    [1.6, 1.15, .7].forEach((r, i) => { const t = new THREE.Mesh(keep(new THREE.TorusGeometry(r, .05, 6, 6 + i * 0 + 48)), glow(i === 2 ? C.gold : 0x78aaff, 2.2)); t.position.set(0, 2.6, 1.2); g.add(t); f5Rings.push(t); });
    const core = new THREE.Mesh(keep(new THREE.IcosahedronGeometry(.26)), goldGlow); core.position.set(0, 2.6, 1.2); g.add(core);
    const t = textTex(['目標值系統', `打卡滿天數解鎖・加入 LINE 領取`], { w: 1400, h: 300, size: 120, color: '#c9dcff', border: '#78aaff', glowC: '#78aaff', sub: '#ffd68a' });
    box(6, 1.5, .12, armor, 0, 5, .06, g); plane(5.8, 1.3, t, 0, 5, .14, g); }
  // 兩側裝飾儀器（不可點選，用來平衡左右佈局）
  [[-8.2, -8], [6.6, -8]].forEach(([x, z]) => {
    rbox(.9, .7, .9, .08, std(0x1a2244, { metalness: .65, roughness: .35 }), x, .35, z, F5);
    cyl(.7, .7, .05, 6, glow(0x78aaff, 1.8), x, .72, z, F5);
    const crystal = new THREE.Mesh(keep(new THREE.OctahedronGeometry(.28)), glow(0xc890ff, 1.8));
    crystal.position.set(x, 1.25, z); F5.add(crystal);
  });
  { const g = zoneGroup('cta5', 'B', F5);
    cyl(1.1, 1.2, 1.05, 6, darkPanel, 0, .52, 0, g); cyl(1.15, 1.15, .06, 6, glow(0x78aaff, 1.8), 0, 1.06, 0, g);
    const holo = new THREE.Mesh(keep(new THREE.OctahedronGeometry(.42)), keep(new THREE.MeshBasicMaterial({ color: C.gold, wireframe: true }))); holo.position.y = 1.9; g.add(holo); g.userData.spin = holo;
    wallSign('加入 LINE', '領取目標值系統', 'B', F5, true); }
  [[-6.6, -4.2], [-6.6, -11.6]].forEach(([x, z]) => { const p = new THREE.Mesh(keep(new THREE.CylinderGeometry(.35, .35, 2.4, 6)), keep(new THREE.MeshStandardMaterial({ color: 0x78aaff, transparent: true, opacity: .22, emissive: 0x2a3a88, emissiveIntensity: .8 }))); p.position.set(x, 1.2, z); F5.add(p); cyl(.4, .4, .1, 6, glow(0xc890ff, 1.6), x, .05, z, F5); });
  { const t = textTex(['目標值研究室', '最高獎勵在這裡'], { w: 1024, h: 300, size: 110, color: '#c9dcff', border: '#78aaff', glowC: '#78aaff', sub: '#ffd68a' }); plane(3.4, 1, t, -W + .05, 3.8, -11.8, F5, Math.PI / 2); }

  // ---- 6 樓：交易實驗室（青綠示波器風・模擬驅動的大螢幕） ----
  const labFX = { screens: [], knobs: [], holos: [], ring: null };
  // 練習盤示意：隨機種子產生，不是真實行情
  function labSeries(seed, n) { let s = seed, p = 160; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const out = []; for (let i = 0; i < n; i++) { const o = p, c = o + (Math.sin(i / 4 + seed) * 7) + (r() - .5) * 14; out.push({ o, c, h: Math.max(o, c) + r() * 8, l: Math.min(o, c) - r() * 8 }); p = Math.max(60, Math.min(260, c)); } return out; }
  function drawLabScreen(t, k) {
    const g = t._g, u = t.userData, w = t._c.width, h = t._c.height;
    if ((u.n = (u.n || 0) + 1) % 2 === 0) { const L = u.bars[u.bars.length - 1], o = L.c, c = Math.max(70, Math.min(250, o + Math.sin(k * .9 + u.seed) * 6 + (Math.random() - .5) * 16)); u.bars.push({ o, c, h: Math.max(o, c) + Math.random() * 7, l: Math.min(o, c) - Math.random() * 7 }); u.bars.shift(); }
    g.fillStyle = '#021014'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(46,255,196,.10)'; g.lineWidth = 1; for (let x = 0; x < w; x += w / 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += h / 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    const top = u.big ? 90 : 50, bot = h - 18, B = u.bars, hi = Math.max(...B.map(b => b.h)) + 6, lo = Math.min(...B.map(b => b.l)) - 6, Y = v => top + (hi - v) / (hi - lo) * (bot - top), cw = (w - 30) / B.length;
    // 前高、前低流動性
    let iH = 0, iL = 0; B.forEach((b, i) => { if (i < B.length - 4) { if (b.h > B[iH].h) iH = i; if (b.l < B[iL].l) iL = i; } });
    g.setLineDash([10, 8]); g.lineWidth = 2; g.strokeStyle = 'rgba(255,200,90,.8)'; g.beginPath(); g.moveTo(15 + iH * cw, Y(B[iH].h)); g.lineTo(w - 15, Y(B[iH].h)); g.stroke();
    g.strokeStyle = 'rgba(255,122,224,.8)'; g.beginPath(); g.moveTo(15 + iL * cw, Y(B[iL].l)); g.lineTo(w - 15, Y(B[iL].l)); g.stroke(); g.setLineDash([]);
    B.forEach((b, i) => { const up = b.c >= b.o, col = up ? '#ff5468' : '#2fd38a', x = 15 + i * cw + cw / 2; g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(x, Y(b.h)); g.lineTo(x, Y(b.l)); g.stroke(); g.fillStyle = col; const t0 = Y(Math.max(b.o, b.c)); g.fillRect(x - cw * .32, t0, cw * .64, Math.max(3, Y(Math.min(b.o, b.c)) - t0)); });
    g.font = `800 ${u.big ? 26 : 20}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillStyle = '#ffd68a'; g.fillText('前高流動性', w - (u.big ? 190 : 140), Y(B[iH].h) - 16); g.fillStyle = '#ff9ae8'; g.fillText('前低流動性', w - (u.big ? 190 : 140), Y(B[iL].l) + 18);
    const sx = (k * (u.big ? 120 : 90)) % w, sg = g.createLinearGradient(sx - 120, 0, sx, 0); sg.addColorStop(0, 'rgba(46,255,196,0)'); sg.addColorStop(1, 'rgba(46,255,196,.28)'); g.fillStyle = sg; g.fillRect(sx - 120, 0, 120, h);
    if (u.big) {
      g.fillStyle = 'rgba(2,16,20,.86)'; g.fillRect(0, 0, w, 70); g.fillStyle = '#7dffe0'; g.font = `900 40px ${FONT}`; g.textAlign = 'left'; g.fillText('模擬引擎', 24, 36);
      const up = B[B.length - 1].c >= B[B.length - 12].c; const items = [['結構', up ? '多頭結構' : '空頭結構', up ? '#ff5468' : '#2fd38a'], ['波動度', String(4 + Math.round(Math.sin(k * .3) * 2 + 2)), '#9ff4ff'], ['掃單', String(1 + (Math.floor(k / 6) % 4)) + ' 次', '#ff9ae8']];
      items.forEach(([a, b, col], i) => { const x = 250 + i * 250; g.font = `700 24px ${FONT}`; g.fillStyle = 'rgba(159,244,255,.7)'; g.fillText(a, x, 36); g.font = `900 30px ${FONT}`; g.fillStyle = col; g.fillText(b, x + 74, 36); });
      g.font = `600 20px ${FONT}`; g.fillStyle = 'rgba(159,244,255,.55)'; g.textAlign = 'right'; g.fillText('隨機種子・練習盤', w - 20, h - 30);
    } else { g.font = `800 24px ${FONT}`; g.fillStyle = '#7dffe0'; g.textAlign = 'left'; g.fillText(u.name, 16, 26); g.font = `600 16px ${FONT}`; g.fillStyle = 'rgba(159,244,255,.55)'; g.textAlign = 'right'; g.fillText('示意畫面', w - 12, 24);
      if (u.lines) { const L = B[B.length - 1].c; [['布局', L, '#ffc85a'], ['停損', L + 28, '#ff8a4c'], ['目標', L - 56, '#2effc4']].forEach(([n, v, col]) => { const yy = Math.max(top, Math.min(bot, Y(v))); g.strokeStyle = col; g.lineWidth = 2; g.setLineDash(n === '布局' ? [] : [8, 6]); g.beginPath(); g.moveTo(w * .55, yy); g.lineTo(w - 10, yy); g.stroke(); g.setLineDash([]); g.fillStyle = col; g.font = `800 16px ${FONT}`; g.textAlign = 'right'; g.fillText(n, w - 14, yy - 10); }); } }
    t.needsUpdate = true;
  }
  const tealGlow = glow(0x2effc4, 2);
  { const g = zoneGroup('labsim', 'G', F6);
    box(7.4, 3.7, .14, armor, 0, 3.05, .06, g); box(7.6, .08, .2, tealGlow, 0, 4.95, .08, g); box(7.6, .08, .2, tealGlow, 0, 1.15, .08, g);
    const t = canvasTex(1280, 620, () => {}); t.userData = { big: true, seed: 3, bars: labSeries(3, 44) }; plane(7.2, 3.5, t, 0, 3.05, .15, g); labFX.screens.push(t); drawLabScreen(t, 0);
    // 控制台：四個參數推桿
    rbox(3.6, .95, 1.1, .1, darkPanel, 0, .48, 1.7, g); box(3.62, .05, 1.12, tealGlow, 0, .97, 1.7, g);
    [-1.2, -.4, .4, 1.2].forEach((x, i) => { box(.06, .02, .8, glow(0x2effc4, .9), x, 1.0, 1.7, g); const kn = new THREE.Mesh(keep(new THREE.SphereGeometry(.09, 12, 10)), i % 2 ? goldGlow : tealGlow); kn.position.set(x, 1.06, 1.7); g.add(kn); labFX.knobs.push({ m: kn, ph: i * 1.7 }); });
    const ban = textTex(['參數實驗台', '拖動參數・看市場結構即時變化'], { w: 1400, h: 300, size: 120, color: '#b8ffee', border: '#2effc4', glowC: '#2effc4', sub: '#ffd68a' });
    plane(5.6, 1.2, ban, 0, 5.6, .14, g); }
  { const g = zoneGroup('labdrill', 'D', F6);
    rbox(1.3, .82, 3.4, .1, darkPanel, .2, .41, 0, g); box(1.32, .05, 3.42, goldGlow, .2, .84, 0, g);
    [-.9, .9].forEach((z, i) => { box(.08, 1.2, 1.6, armor, .55, 1.62, z, g); const t = canvasTex(512, 384, () => {}); t.userData = { name: i ? '走勢回放' : '結構觀察', seed: 11 + i * 5, bars: labSeries(11 + i * 5, 26), lines: false }; plane(1.5, 1.12, t, .5, 1.62, z, g, -Math.PI / 2); labFX.screens.push(t); drawLabScreen(t, 0); });
    const holo = new THREE.Mesh(keep(new THREE.TorusGeometry(.32, .03, 8, 40)), goldGlow); holo.position.set(-.2, 1.5, 0); g.add(holo); labFX.holos.push(holo);
    const dot = new THREE.Mesh(keep(new THREE.SphereGeometry(.08, 12, 10)), tealGlow); dot.position.set(-.2, 1.5, 0); g.add(dot);
    wallSign('結構觀察', '看懂這段結構怎麼走', 'D', F6, true, 4.9); }
  { const g = zoneGroup('labwiki', 'C', F6);
    [['市場結構', 0xff5468, new THREE.OctahedronGeometry(.26)], ['流動性', 0xff7ae0, new THREE.TorusGeometry(.22, .07, 10, 28)]].forEach(([n, col, geo], i) => {
      const z = (i - 1) * 1.15;
      cyl(.34, .4, .16, 24, darkPanel, .3, .08, z, g); cyl(.36, .36, .03, 24, glow(col, 1.8), .3, .17, z, g);
      const tube = new THREE.Mesh(keep(new THREE.CylinderGeometry(.3, .3, 1.8, 24, 1, true)), keep(new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .12, depthWrite: false, side: THREE.DoubleSide }))); tube.position.set(.3, 1.08, z); g.add(tube);
      const ic = new THREE.Mesh(keep(geo), glow(col, 1.8)); ic.position.set(.3, 1.2, z); g.add(ic); labFX.holos.push(ic);
      const t = textTex(n, { w: 384, h: 128, size: 72, bg: null, border: null, color: '#e9fff8', glowC: '#' + col.toString(16).padStart(6, '0') }); plane(.9, .3, t, .32, 2.3, z, g, Math.PI / 2);
    });
    wallSign('概念圖鑑', '結構・流動性', 'C', F6, false, 4.9); }
  // 天花板下的全息 K 線環
  { const ring = new THREE.Group(); ring.position.set(0, 4.4, -7.5); F6.add(ring); labFX.ring = ring;
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, hgt = .25 + Math.abs(Math.sin(i * 1.7)) * .6, up = Math.sin(i * 2.3) > 0; const m = box(.12, hgt, .12, glow(up ? 0xff5468 : 0x2fd38a, 1.6), Math.cos(a) * 2.4, Math.sin(i * .9) * .25, Math.sin(a) * 2.4, ring); m.rotation.y = -a; }
    const halo = new THREE.Mesh(keep(new THREE.TorusGeometry(2.4, .02, 6, 80)), tealGlow); halo.rotation.x = Math.PI / 2; ring.add(halo); }
  [[-6.6, -4.2], [6.6, -4.2]].forEach(([x, z]) => { cyl(.32, .4, .9, 10, armor2, x, .45, z, F6); const c = new THREE.Mesh(keep(new THREE.OctahedronGeometry(.22)), tealGlow); c.position.set(x, 1.25, z); F6.add(c); labFX.holos.push(c); });
  { const t = textTex(['交易實驗室', '模擬練習・非投資建議'], { w: 1024, h: 300, size: 110, color: '#b8ffee', border: '#2effc4', glowC: '#2effc4', sub: '#ffd68a' }); plane(3.4, 1, t, -W + .05, 3.8, -12.4, F6, Math.PI / 2); }


  // ---- 每層 STAR 牆面看板（不占格子）----
  function starBoard(parent, i) {
    const lines = boardLines(i);
    const t = textTex(lines, { w: 1024, h: 300, size: 96, color: '#ffd68a', border: '#d4a84b', glowC: '#d4a84b', sub: '#fff4d2' });
    plane(2.7, .82, t, W - .05, 5.22, -5.8, parent, -Math.PI / 2);
  }
  [L, F2, F3, F4, F5, F6, F7, I, F8].forEach((fg, i) => starBoard(fg, i));

  // ---- 7 樓：個人交易室＋STAR史塔財商教室 ----
  function chartTex(seed) {
    return canvasTex(256, 160, (c, w, h) => {
      c.fillStyle = '#070d16'; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(212,168,75,.35)'; c.lineWidth = 3; c.strokeRect(3, 3, w - 6, h - 6);
      c.strokeStyle = 'rgba(62,242,255,.1)'; c.lineWidth = 1;
      for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(10, i * h / 4); c.lineTo(w - 8, i * h / 4); c.stroke(); }
      let y = h * 0.58, rng = ((seed + 7) * 1103515245) >>> 0;
      const n = 18, bw = (w - 24) / n;
      for (let i = 0; i < n; i++) {
        rng = (rng * 1103515245 + 12345) >>> 0;
        const mid = ((rng % 97) - 48) / 85;
        const open = y, close = Math.max(18, Math.min(h - 18, y + mid * 26));
        const hi = Math.min(open, close) - 5 - (rng % 6), lo = Math.max(open, close) + 4 + ((rng >> 3) % 5);
        const up = close <= open;
        c.strokeStyle = c.fillStyle = up ? '#ff5468' : '#2fd38a';
        const x = 12 + i * bw + bw * 0.22;
        c.beginPath(); c.moveTo(x + bw * 0.22, hi); c.lineTo(x + bw * 0.22, lo); c.stroke();
        c.fillRect(x, Math.min(open, close), Math.max(3, bw * 0.44), Math.max(3, Math.abs(close - open)));
        y = close;
      }
    });
  }
  function putChart(w, h, tex, x, y, z, parent, ry = 0) {
    const m = plane(w, h, tex, x, y, z, parent, ry);
    m.material.transparent = false;
    return m;
  }

  function putChair(kind, ddesk, g) {
    const z = ddesk / 2 + .35;
    const chrome = std(0xb8bcc8, { metalness: .95, roughness: .22 });
    const leather = std(0x1c1c24, { metalness: .15, roughness: .45 });
    const ergoS = std(0x2a2d3a, { metalness: .1, roughness: .5 });
    const ergoB = std(0x4a5568, { metalness: .2, roughness: .55 });
    const game = std(0x14141c, { metalness: .2, roughness: .4 });
    const pillow = std(0x3a2a12, { roughness: .5, metalness: .15 });
    if (kind === 'chair-office' || kind === 'chair-ergo' || kind === 'chair-gaming') {
      cyl(.04, .04, .32, 8, chrome, 0, .22, z, g);
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 2 / 5;
        const arm = box(.34, .04, .06, chrome, Math.sin(a) * .12, .06, z + Math.cos(a) * .12, g);
        arm.rotation.y = a;
      }
    }
    if (kind === 'chair-office') {
      rbox(.52, .07, .48, .04, leather, 0, .42, z, g);
      rbox(.5, .62, .08, .04, leather, 0, .78, z + .22, g);
      [-1, 1].forEach(s => {
        box(.04, .22, .04, chrome, s * .24, .5, z, g);
        rbox(.06, .04, .28, .02, leather, s * .26, .62, z - .02, g);
      });
    } else if (kind === 'chair-ergo') {
      rbox(.54, .08, .5, .05, ergoS, 0, .42, z, g);
      rbox(.42, .7, .06, .03, ergoB, 0, .86, z + .23, g);
      rbox(.32, .14, .08, .03, ergoS, 0, 1.22, z + .22, g);
      rbox(.36, .12, .07, .03, ergoS, 0, .72, z + .2, g);
      [-1, 1].forEach(s => {
        box(.04, .26, .04, chrome, s * .26, .52, z, g);
        rbox(.07, .05, .3, .02, ergoS, s * .28, .66, z - .02, g);
      });
    } else if (kind === 'chair-gaming') {
      rbox(.56, .09, .5, .05, game, 0, .42, z, g);
      rbox(.5, .88, .09, .04, game, 0, .95, z + .24, g);
      box(.02, .8, .02, goldM, -.24, .95, z + .28, g);
      box(.02, .8, .02, goldM, .24, .95, z + .28, g);
      rbox(.3, .12, .1, .04, pillow, 0, 1.36, z + .22, g);
      rbox(.28, .12, .08, .03, pillow, 0, .7, z + .2, g);
      [-1, 1].forEach(s => {
        box(.05, .24, .05, goldM, s * .28, .52, z, g);
        rbox(.08, .05, .32, .02, game, s * .3, .66, z - .02, g);
      });
    } else {
      const dark = std(0x151d33, { metalness: .7, roughness: .35 });
      rbox(.5, .07, .46, .04, dark, 0, .42, z, g);
      rbox(.5, .55, .07, .04, dark, 0, .74, z + .19, g);
    }
  }
  function putDeskProps(g, lv, decor) {
    const owned = decor && Array.isArray(decor.owned) ? decor.owned : [];
    const has = id => owned.includes(id);
    const wdesk = lv >= 3 ? 2.2 : 1.7, ddesk = lv >= 3 ? 1.0 : .8;
    const top = .8;
    if (has('plant')) {
      const x = -wdesk / 2 + .18, z = ddesk / 2 - .18;
      const pot = std(0x6a3a24, { roughness: .7, metalness: .05 });
      const leaf = std(0x2a7a48, { roughness: .55, metalness: .05 });
      cyl(.07, .055, .09, 8, pot, x, top + .045, z, g);
      cyl(.05, .05, .02, 8, std(0x3a2a18, { roughness: .9 }), x, top + .09, z, g);
      const s1 = new THREE.Mesh(keep(new THREE.SphereGeometry(.08, 10, 8)), leaf); s1.position.set(x, top + .18, z); g.add(s1);
      const s2 = new THREE.Mesh(keep(new THREE.SphereGeometry(.06, 10, 8)), leaf); s2.position.set(x + .05, top + .22, z - .02); g.add(s2);
      const s3 = new THREE.Mesh(keep(new THREE.SphereGeometry(.055, 10, 8)), leaf); s3.position.set(x - .04, top + .2, z + .03); g.add(s3);
    }
    if (has('lamp')) {
      const x = wdesk / 2 - .18, z = ddesk / 2 - .16;
      const chrome = std(0xc5c8d0, { metalness: .95, roughness: .2 });
      cyl(.07, .07, .03, 10, chrome, x, top + .015, z, g);
      box(.025, .28, .025, chrome, x, top + .16, z, g);
      box(.16, .02, .02, chrome, x - .06, top + .31, z, g);
      cyl(.08, .1, .1, 10, glow(0xffc878, 1.5), x - .14, top + .28, z, g);
      const bulb = new THREE.Mesh(keep(new THREE.SphereGeometry(.035, 8, 8)), glow(0xffe0a0, 2.2));
      bulb.position.set(x - .14, top + .24, z); g.add(bulb);
    }
    if (has('charm')) {
      const x = -.12, z = ddesk / 2 - .18;
      rbox(.16, .06, .1, .02, goldM, x, top + .04, z, g);
      rbox(.12, .05, .08, .02, goldM, x, top + .09, z, g);
      const knot = new THREE.Mesh(keep(new THREE.SphereGeometry(.025, 8, 8)), std(0xa01a1a, { roughness: .5, metalness: .1 }));
      knot.position.set(x, top + .14, z); g.add(knot);
    }
    if (has('coffee')) {
      const x = -wdesk / 2 - .34, z = .08;
      const wood = std(0x3a2414, { roughness: .5, metalness: .08 });
      const body = std(0x1a1a22, { metalness: .6, roughness: .35 });
      rbox(.4, .05, .32, .02, wood, x, .52, z, g);
      [-1, 1].forEach(s => box(.05, .5, .05, wood, x + s * .14, .26, z + .1, g));
      [-1, 1].forEach(s => box(.05, .5, .05, wood, x + s * .14, .26, z - .1, g));
      rbox(.22, .28, .18, .03, body, x, .7, z, g);
      cyl(.07, .07, .08, 10, std(0x2a3040, { metalness: .4, roughness: .3 }), x, .9, z, g);
      box(.04, .04, .1, body, x + .12, .68, z, g);
      cyl(.035, .03, .05, 8, std(0xf2e6c4, { roughness: .5 }), x + .16, .58, z, g);
    }
    if (has('cert-star')) {
      const x = wdesk / 2 + .02, z = .12;
      rbox(.32, .44, .04, .02, std(0x1a1408, { roughness: .4, metalness: .3 }), x, 1.05, z, g);
      box(.34, .02, .08, goldM, x, .81, z, g);
      const tex = textTex(['STAR史塔財商', '結業證書'], { w: 640, h: 400, size: 88, color: '#ffd68a', border: '#d4a84b', glowC: '#d4a84b', sub: '#fff4d2' });
      plane(.28, .36, tex, x, 1.06, z + .025, g);
    }
  }
  function makeDesk(lv, slots, goldFr, decor) {

    const g = new THREE.Group();
    const wood2 = std(0x3a2414, { roughness: .45, metalness: .1 });
    const crate = std(0x6a4a28, { roughness: .7, metalness: 0 });
    const dark = std(0x151d33, { metalness: .7, roughness: .35 });
    if (lv <= 0) {
      rbox(1.1, .7, .8, .04, crate, 0, .35, 0, g);
      rbox(.6, .45, .55, .04, crate, .35, .92, .05, g);
      // 紙箱也可坐：在紙箱後方放一只矮凳
      rbox(.5, .16, .46, .04, crate, 0, .40, .62, g);
      rbox(.5, .32, .07, .04, crate, 0, .64, .82, g);
    } else {
      const wdesk = lv >= 3 ? 2.2 : 1.7, ddesk = lv >= 3 ? 1.0 : .8;
      rbox(wdesk, .08, ddesk, .03, lv >= 4 ? goldM : wood2, 0, .76, 0, g);
      [-1, 1].forEach(s => box(.08, .74, .08, wood2, s * (wdesk / 2 - .12), .37, ddesk / 2 - .12, g));
      [-1, 1].forEach(s => box(.08, .74, .08, wood2, s * (wdesk / 2 - .12), .37, -ddesk / 2 + .12, g));
      const zScr = -ddesk / 2 + .13;
      if (lv === 1) {
        // 折疊桌：筆電，螢幕上是示意 K 線（無點位、無金額）
        rbox(.58, .025, .4, .02, dark, 0, .805, .08, g);
        box(.56, .006, .32, std(0x1a2744, { roughness: .45 }), 0, .82, .1, g);
        const lid = new THREE.Group(); lid.position.set(0, .82, -.11); lid.rotation.x = -1.05; g.add(lid);
        box(.58, .38, .03, dark, 0, .19, 0, lid);
        const sc = plane(.5, .32, chartTex(11), 0, .19, .018, lid);
        sc.material.transparent = false;
      } else {
        const screens = lv === 2 ? 2 : 3;
        const span = screens === 3 ? 1.55 : 1.0;
        for (let i = 0; i < screens; i++) {
          const x = (i - (screens - 1) / 2) * (span / Math.max(1, screens - 1));
          const stand = new THREE.Group(); stand.position.set(x, 0, zScr); g.add(stand);
          if (screens === 3 && i === 0) stand.rotation.y = .32;
          if (screens === 3 && i === 2) stand.rotation.y = -.32;
          box(.08, .28, .08, dark, 0, .9, 0, stand);
          box(.64, .46, .05, dark, 0, 1.22, 0, stand);
          putChart(.56, .38, chartTex(20 + lv * 5 + i), 0, 1.22, .03, stand);
        }
      }
      putChair(decor && decor.chair, ddesk, g);
    }
    if (goldFr || lv >= 4) {
      const fw = 2.6, fh = 2.2, fd = 1.8;
      box(fw, .05, .05, goldGlow, 0, 2.05, 0, g);
      box(.05, fh, .05, goldGlow, -fw / 2, 1.1, -fd / 2, g);
      box(.05, fh, .05, goldGlow, fw / 2, 1.1, -fd / 2, g);
      box(.05, fh, .05, goldGlow, -fw / 2, 1.1, fd / 2, g);
      box(.05, fh, .05, goldGlow, fw / 2, 1.1, fd / 2, g);
    }
    if (slots && slots.cup) {
      cyl(.12, .08, .28, 10, std(0xd9a441, { metalness: 1, roughness: .25 }), -.55, 1.05, .1, g);
    }
    if (slots && slots.cert) {
      rbox(.28, .4, .04, .02, std(0xf2e6c4, { roughness: .5 }), .55, 1.12, .05, g);
      box(.3, .02, .08, goldM, .55, .9, .05, g);
    }
    if (lv >= 1) putDeskProps(g, lv, decor);
    g.userData.decor = {
      chair: (decor && decor.chair) || '',
      owned: (decor && Array.isArray(decor.owned) ? decor.owned.slice() : [])
    };
    return g;
  }
  // ui-kit 工位牆（uk-deskwall 的 3D 版）：稱號＋已收藏知識卡格
  const deskWall = { tex: null, st: { title: '尚未設定稱號', lit: 0, total: 0 } };
  function drawDeskWall() {
    if (!deskWall.tex) return; const g = deskWall.tex._g, W = 768, H = 300, st = deskWall.st;
    g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(14,10,4,.94)'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#d4a84b'; g.lineWidth = 6; g.strokeRect(6, 6, W - 12, H - 12);
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#ffd68a'; g.font = `900 54px ${FONT}`; g.fillText(st.title || '尚未設定稱號', 30, 58);
    g.textAlign = 'right'; g.fillStyle = '#fff4d2'; g.font = `700 32px ${FONT}`; g.fillText(`已收藏 ${st.lit} 張`, W - 30, 58);
    const n = 8, on = Math.min(n, st.lit), sw = 72, gap = (W - 60 - n * sw) / (n - 1);
    for (let k = 0; k < n; k++) { const x = 30 + k * (sw + gap), y = 112;
      g.fillStyle = k < on ? '#ffd66b' : 'rgba(255,255,255,.06)'; g.shadowColor = '#ffd66b'; g.shadowBlur = k < on ? 18 : 0; g.fillRect(x, y, sw, 150); g.shadowBlur = 0;
      g.strokeStyle = k < on ? '#fff1c2' : 'rgba(212,168,75,.45)'; g.lineWidth = 3; g.strokeRect(x, y, sw, 150); }
    deskWall.tex.needsUpdate = true;
  }
  const officeNbors = new THREE.Group(); F7.add(officeNbors);
  { const g = zoneGroup('desk', 'J', F7);
    const t = textTex(['我的工位', '紙箱升到頂樓交易室'], { w: 768, h: 240, size: 104, color: '#ffd68a', border: '#d4a84b', glowC: '#d4a84b' });
    plane(1.55, .48, t, 0, 2.12, .58, g);
    deskWall.tex = canvasTex(768, 300, () => {}); plane(1.55, .6, deskWall.tex, 0, 2.78, .58, g); drawDeskWall(); }
  { const g = zoneGroup('academy', 'G', F7);
    const t = textTex(['STAR史塔財商教室', '加入 LINE 進教室'], { w: 1400, h: 640, size: 120, color: '#ffd68a', border: '#d4a84b', glowC: '#d4a84b', sub: '#fff4d2' });
    box(6.4, 4, .14, armor, 0, 3, .06, g); plane(6.2, 3.88, t, 0, 3, .15, g); box(6.6, .1, .2, goldGlow, 0, 5.05, .08, g); }
  { const t = textTex(['個人交易室', '你的工位・同期學員'], { w: 1024, h: 300, size: 110, color: '#ffd68a', border: '#d4a84b', glowC: '#d4a84b', sub: '#fff4d2' }); plane(3.4, 1, t, -W + .05, 3.8, -12.4, F7, Math.PI / 2); }
  let officeKey = '';
  let officeState = { lv: 0, slots: {}, decor: { owned: [], chair: '' } };
  function layoutOffice(off) {
    if (!off) return;
    officeState = off;
    const dec = off.decor || {};
    const ownedKey = Array.isArray(dec.owned) ? dec.owned.slice().sort().join(',') : '';
    const key = [off.lv | 0, (off.slots && off.slots.cup) || '', (off.slots && off.slots.cert) || '', dec.chair || '', ownedKey].join('|');
    if (key === officeKey) return;
    officeKey = key;
    const host = zoneObj.desk;
    [...host.children].forEach(c => { if (c.userData && c.userData.zone) return; if (c.type === 'Mesh' && c.material && c.material.visible === false) return; /* keep hitbox */ });
    // remove previous desk models only
    host.children.slice().forEach(c => { if (c.userData.deskModel) host.remove(c); });
    const model = makeDesk(off.lv | 0, off.slots || {}, (off.lv | 0) >= 4, dec);
    model.userData.deskModel = true;
    host.add(model);
    // 同期學員桌在 init 時就放好，升級只改玩家自己的工位
  }
  layoutOffice({ lv: 0, slots: {} });
  CLASSMATES.forEach(c => {
    const g = new THREE.Group();
    const d = makeDesk(c.lv, {}, false);
    d.scale.setScalar(CLASSMATE_SCALE);
    g.add(d);
    const plate = textTex([c.name.replace('同期學員 ', ''), c.deskName], { w: 640, h: 200, size: 96, color: '#ffd68a', border: '#d4a84b', glowC: '#d4a84b', sub: '#fff4d2' });
    const ddesk = c.lv >= 3 ? 1.0 : .8;
    const zPlate = (c.lv === 1 ? -0.18 : -ddesk / 2 + 0.16) * CLASSMATE_SCALE;
    const pl = plane(.9, .28, plate, 0, 1.58, zPlate, g);
    pl.material.side = THREE.DoubleSide;
    g.position.set(c.desk[0], 0, c.desk[1]);
    officeNbors.add(g);
  });

  // 每層都有電梯
  [['lift_lobby', L], ['lift_f2', F2], ['lift_f3', F3], ['lift_f4', F4], ['lift_f5', F5], ['lift_f6', F6], ['lift_f7', F7], ['lift_f8', F8], ['lift_insider', I]].forEach(([id, fg]) => { zoneGroup(id, 'H', fg); wallSign('電梯', '各樓層・職級', 'H', fg, true, 5.3); });

  // ---- 8 樓：STAR史塔財商學院展覽館（三館＋學院展位，走進式展位） ----
  const acFX = { cards: [], rings: [] };
  function acCardTex(title, sub, col) {
    return canvasTex(360, 504, (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#2a1f10'); bg.addColorStop(.5, '#0d0a07'); bg.addColorStop(1, '#2a1f10'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
      const gd = g.createLinearGradient(0, 0, w, h); gd.addColorStop(0, '#8a6424'); gd.addColorStop(.45, '#ffe3a0'); gd.addColorStop(.55, '#fff4d2'); gd.addColorStop(1, '#8a6424');
      g.strokeStyle = gd; g.lineWidth = 16; g.strokeRect(12, 12, w - 24, h - 24); g.lineWidth = 3; g.strokeRect(34, 34, w - 68, h - 68);
      g.fillStyle = col; g.globalAlpha = .9; g.beginPath(); g.arc(w / 2, h * .4, 74, 0, 7); g.fill(); g.globalAlpha = 1;
      g.strokeStyle = '#fff4d2'; g.lineWidth = 5; g.beginPath(); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * 4 / 5; g[k ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(a) * 52, h * .4 + Math.sin(a) * 52); } g.closePath(); g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffe3a0'; g.font = `900 46px ${FONT}`; g.fillText(title, w / 2, h * .7);
      g.fillStyle = '#d8c9a0'; g.font = `700 24px ${FONT}`; g.fillText(sub, w / 2, h * .8);
    });
  }
  function acBooth(id, slotKey, title, sub, col, cardTitle) {
    const g = zoneGroup(id, slotKey, F8), s = SLOT[slotKey], [fx] = s.f, side = fx !== 0;
    const ry = side ? -fx * Math.PI / 2 : 0; // 展位正面朝大廳中央
    const fr = new THREE.Group(); fr.rotation.y = ry; g.add(fr);
    const pillar = std(0x2a2014, { metalness: .85, roughness: .3, envMapIntensity: 1 });
    [-1.25, 1.25].forEach(x => { box(.18, 3.2, .18, pillar, x, 1.6, 0, fr); box(.06, 3.0, .06, glow(col, 1.6), x, 1.6, .1, fr); });
    box(2.8, .2, .24, goldM, 0, 3.25, 0, fr); box(2.9, .05, .26, goldGlow, 0, 3.38, 0, fr);
    const sign = textTex([title, sub], { w: 1024, h: 300, size: 104, color: '#ffe3a0', border: '#d4a84b', glowC: '#ffc85a', sub: '#fff4d2' });
    plane(2.5, .74, sign, 0, 2.75, .14, fr);
    cyl(.55, .65, .5, 28, darkPanel, 0, .25, .2, fr); cyl(.58, .58, .04, 28, glow(col, 1.8), 0, .51, .2, fr);
    const card = plane(.9, 1.26, acCardTex(cardTitle, title, '#' + col.toString(16).padStart(6, '0')), 0, 1.45, .2, fr);
    card.material.side = THREE.DoubleSide; acFX.cards.push(card);
    const halo = new THREE.Mesh(keep(new THREE.TorusGeometry(.72, .02, 6, 48)), glow(col, 1.8)); halo.position.set(0, 1.45, .2); fr.add(halo); acFX.rings.push(halo);
    return g;
  }
  acBooth('ac_intro', 'A', '入門觀念館', '工具・算錢・風險', 0x3ef2ff, '入門');
  acBooth('ac_ta', 'B', '技術分析館', 'K線・均線・結構', 0xff7ae0, '看圖');
  acBooth('ac_mkt', 'D', '市場觀察館', '台股・美股', 0x2fd38a, '市場');
  acBooth('ac_book', 'C', '知識卡圖鑑', '收集・徽章', 0xffc85a, '圖鑑');
  { const g = zoneGroup('ac_star', 'G', F8);
    const t = textTex(['STAR史塔財商學院展位', '1、5共振・內容準備中'], { w: 1400, h: 640, size: 120, color: '#ffd68a', border: '#d4a84b', glowC: '#d4a84b', sub: '#fff4d2' });
    box(6.4, 4, .14, armor, 0, 3, .06, g); plane(6.2, 3.88, t, 0, 3, .15, g); box(6.6, .1, .2, goldGlow, 0, 5.05, .08, g); }
  { const t = textTex(['董事長 LEO易凡 語錄牆', '內容準備中'], { w: 1024, h: 300, size: 96, color: '#ffd68a', border: '#d4a84b', glowC: '#d4a84b', sub: '#fff4d2' }); plane(3.4, 1, t, -W + .05, 3.8, -12.4, F8, Math.PI / 2); }
  acBooth('ac_gate', 'F', '入口大廳', '3 題程度測驗', 0x9ff4ff, '測驗');
  { const t = textTex(['STAR史塔財商學院展覽館', '入門・技術・市場三館'], { w: 1024, h: 300, size: 92, color: '#ffd68a', border: '#d4a84b', glowC: '#d4a84b', sub: '#fff4d2' }); plane(3.4, 1, t, W - .05, 4.1, -8.6, F8, -Math.PI / 2); }
  plant(-7.8, -14.6, F8); plant(7.8, -5.6, F8);

  // ---- 68 樓 ----
  { const g = zoneGroup('boss', 'A', I);
    rbox(1.4, .9, 3.2, .1, wood, 0, .45, 0, g); box(1.44, .05, 3.24, goldGlow, 0, .92, 0, g);
    rbox(.8, 1.5, .8, .15, std(0x1a1414, { roughness: .4 }), -.9, .75, 0, g);
    const plaque = textTex(['掌門辦公室', '董事長 LEO易凡'], { w: 768, h: 260, size: 100 }); plane(1.2, .4, plaque, .72, .62, 0, g, Math.PI / 2);
    wallSign('掌門辦公室', '董事長 LEO易凡', 'A', I, true);
    const intro = textTex(['董事長 LEO易凡', '13 年全職交易・經歷過三次牛熊轉換・加入 LINE'], { w: 1024, h: 360, size: 96, color: '#ffe3a0', border: '#d4a84b', glowC: '#d4a84b', sub: '#fff4d2' });
    plane(1.9, .67, intro, -1.55, 2.1, 0, g, Math.PI / 2); } // ui-kit 加件：董事長室介紹
  { const g = zoneGroup('hall', 'B', I);
    rbox(1.3, 1, 3, .1, darkPanel, 0, .5, 0, g); box(1.34, .05, 3.04, cyanGlow, 0, 1.02, 0, g);
    const board = textTex(['公告欄', '即將公開'], { w: 768, h: 520, size: 110, color: '#9ff4ff', border: '#3ef2ff', glowC: '#3ef2ff', sub: '#ffd68a' });
    plane(2.4, 1.6, board, .25, 2.7, 0, g, -Math.PI / 2);
    wallSign('執事堂', '公告與排程', 'B', I, false, 4.9); }
  { const g = zoneGroup('library', 'C', I);
    [-1, 0, 1].forEach(k => { box(.7, 3.2, 1.1, wood, 0, 1.6, k * 1.15, g); for (let s = 0; s < 4; s++) { box(.72, .05, 1.12, goldGlow, .02, .55 + s * .75, k * 1.15, g); for (let b = 0; b < 5; b++) box(.4, .55, .12, std([0x7a2a2a, 0x2a4a7a, 0x6b5a2a, 0x2a6b4a][(b + s + k + 3) % 4], { roughness: .6 }), .1, .85 + s * .75, k * 1.15 - .4 + b * .2, g); } });
    wallSign('藏經閣講義', '三卷九章', 'C', I, true, 4.9); }
  { const g = zoneGroup('course', 'D', I);
    rbox(.7, 1.2, .6, .08, wood, 0, .6, 0, g); box(.74, .04, .64, goldGlow, 0, 1.22, 0, g);
    const scr = textTex(['STAR史塔財商教室入口', '加入 LINE 進教室'], { w: 1024, h: 560, size: 110, color: '#ffd68a', border: '#d4a84b', glowC: '#d4a84b', sub: '#fff4d2' });
    plane(3, 1.65, scr, 2.25, 3, 0, g, -Math.PI / 2);
    [0, 1, 2].forEach(i => rbox(.5, .45, .5, .08, armor2, -1.4, .22, -1 + i, g));
    wallSign('教室入口', 'STAR史塔財商', 'D', I, true, 5.3); }
  { const g = zoneGroup('review', 'E', I);
    rbox(1, .5, 2.6, .15, std(0x2a2040, { roughness: .7, metalness: 0 }), -.2, .3, 0, g); rbox(.35, .9, 2.6, .15, std(0x2a2040, { roughness: .7, metalness: 0 }), -.62, .7, 0, g);
    cyl(.35, .35, .5, 16, wood, .6, .25, 1.6, g); const lamp = new THREE.Mesh(keep(new THREE.SphereGeometry(.2, 12, 8)), glow(0xffd9a0, 2)); lamp.position.set(.6, .7, 1.6); g.add(lamp);
    const moonN = new THREE.Mesh(keep(new THREE.TorusGeometry(.5, .06, 6, 30, Math.PI * 1.3)), goldGlow); moonN.position.set(-.95, 2.8, 0); moonN.rotation.y = Math.PI / 2; g.add(moonN);
    wallSign('下班複盤', '寫下今天的心得', 'E', I, true, 4.4); }
  { const g = zoneGroup('arena', 'F', I);
    const mat = new THREE.Mesh(keep(new THREE.CircleGeometry(1.6, 8)), std(0x3a1414, { roughness: .6 })); mat.rotation.x = -Math.PI / 2; mat.position.set(-1.8, .04, 0); g.add(mat);
    const t = textTex(['演武場', '即將公開'], { w: 1024, h: 600, size: 120 });
    plane(3.4, 2, t, -.04, 2.7, 0, g, -Math.PI / 2); }
  // 三市戰報室（自己人）：會動的示意螢幕，連結只在面板裡
  const liveScreens = [];
  { const g = zoneGroup('ireports', 'G', I);
    ['A股', '總控台', '台股盤前'].forEach((n, i) => {
      box(3.5, 2.2, .12, armor, (i - 1) * 3.9, 2.9, .06, g);
      const t = canvasTex(512, 320, () => {}); t.userData = { name: n, seed: i * 7 + 1, pts: Array.from({ length: 40 }, (_, k) => 160 + Math.sin(k * .4 + i) * 40) };
      plane(3.3, 2.06, t, (i - 1) * 3.9, 2.9, .14, g); liveScreens.push(t);
    });
    const banner = textTex(['三市戰報室', '自己人專屬・A股戰報與總控台'], { w: 1400, h: 300, size: 120 });
    plane(6.5, 1.4, banner, 0, 5.0, .14, g); }
  function drawScreen(t, k) {
    const g = t._g, w = 512, h = 320, u = t.userData;
    u.pts.shift(); const last = u.pts[u.pts.length - 1]; u.pts.push(Math.max(70, Math.min(270, last + (Math.sin(k * 1.7 + u.seed) + (Math.random() - .5) * 1.2) * 14)));
    g.fillStyle = '#04101e'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(62,242,255,.12)'; g.lineWidth = 1; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 50); g.lineTo(x, h); g.stroke(); }
    g.strokeStyle = '#3ef2ff'; g.lineWidth = 4; g.shadowColor = '#3ef2ff'; g.shadowBlur = 10; g.beginPath();
    u.pts.forEach((p, i) => { const x = i * (w / 39); i ? g.lineTo(x, p) : g.moveTo(x, p); }); g.stroke(); g.shadowBlur = 0;
    g.fillStyle = '#ffe3a0'; g.font = `900 40px ${FONT}`; g.textAlign = 'left'; g.fillText(u.name.endsWith('台') || u.name.endsWith('前') ? u.name : u.name + '戰報', 20, 42);
    g.fillStyle = 'rgba(159,244,255,.7)'; g.font = `600 22px ${FONT}`; g.textAlign = 'right'; g.fillText('示意畫面', w - 16, 36);
    t.needsUpdate = true;
  }
  const insDecor = [];
  { const t = textTex(['68', '自己人專區'], { w: 512, h: 512, size: 260, color: '#ffd68a' }); plane(1.7, 1.7, t, -7.2, 3.6, -D + .06, I); }


  /* ---------- 任務 NPC（資料來自 quests.js，由 app.js 呼叫 api.setNpcs(floor, npcs)） ---------- */
  // 有 station／slot 的 NPC 站在自己的櫃檯／機台前；其餘才用大廳備位
  const NPC_POS = [[-3.4, -10.0], [3.8, -11.2], [-2.8, -13.8]];
  function clerkStand(slotKey, idx, count) {
    const s = SLOT[slotKey]; if (!s) return null;
    const ox = s.obj[0], oz = s.obj[1], sx = s.spot[0], sz = s.spot[1];
    const dx = sx - ox, dz = sz - oz, len = Math.hypot(dx, dz) || 1;
    const ux = dx / len, uz = dz / len, px = -uz, pz = ux;
    const spread = count > 1 ? (idx - (count - 1) / 2) * 1.15 : 0;
    const x = ox + ux * 1.05 + px * spread, z = oz + uz * 1.05 + pz * spread;
    return { x, z, rot: Math.atan2(sx - x, sz - z) };
  }
  function standFor(n, i, peers) {
    if (Array.isArray(n.stand) && n.stand.length >= 2) {
      const x = n.stand[0], z = n.stand[1];
      if (n.face != null && isFinite(n.face)) return { x, z, rot: n.face };
      const lookX = n.desk ? n.desk[0] : (x < 0 ? x - 1 : x + 1);
      const lookZ = n.desk ? n.desk[1] : z;
      return { x, z, rot: Math.atan2(lookX - x, lookZ - z) };
    }
    const z = n.station && (hooks.ZONES || []).find(x => x.id === n.station);
    const slotKey = (z && z.slot) || n.slot;
    if (slotKey && SLOT[slotKey]) {
      const mates = (peers || []).filter(p => n.station ? p.station === n.station : (!p.station && p.slot === n.slot));
      const idx = Math.max(0, mates.findIndex(p => p.id === n.id));
      return clerkStand(slotKey, idx, Math.max(1, mates.length));
    }
    const [px, pz] = NPC_POS[i % NPC_POS.length];
    return { x: px, z: pz, rot: Math.atan2(HUB.x - px, HUB.z - pz) };
  }
  // 馬的毛色（[毛色, 鬃毛]）：女性偏柔和、男性偏深
  const HORSE_F = [[0xd9b06a, 0xf6e7c1], [0xe9e2d8, 0xb9a9c9], [0xa85a2c, 0xf0d9a8], [0xc9a27a, 0x5a3420], [0x8a5236, 0x2b1a12]];
  const HORSE_M = [[0x6b3a1e, 0x1a1210], [0x2e2724, 0x0e0c0b], [0xb08850, 0x3a2a18], [0x8b4a24, 0x4a2412], [0x8f8f94, 0x3a3a3f]];
  // 服裝：top 上衣、sleeve 袖子、bottom 下身款式（pants/skirt/pencil/dress/shorts/robe）、bc 下身顏色、shoe 鞋、hair 女性髮型、extra 配件
  const NPC_OUTFIT = {
    reception: { top: 0x1a2744, bottom: 'pencil', bc: 0x1a2744, shoe: 0x111111, hair: 'bun', extra: ['blouseV', 'scarf', 'badge'] },
    apron: { top: 0xe8d6c2, bottom: 'skirt', bc: 0x7a4a5a, shoe: 0x5a3a2a, hair: 'bun', extra: ['apron'] },
    office: { top: 0xf4eef6, bottom: 'pencil', bc: 0x2a2d3e, shoe: 0x2a2d3e, hair: 'long', extra: ['collar', 'necklace'] },
    tracksuit: { top: 0xd9466f, bottom: 'pants', bc: 0xd9466f, shoe: 0xf2f5fb, hair: 'ponytail', extra: ['stripes', 'whistle'] },
    curator: { top: 0x15151c, bottom: 'pencil', bc: 0x15151c, shoe: 0x111111, hair: 'long', extra: ['blouseV', 'pin', 'gloves'] },
    skirtsuit: { top: 0x5a2338, bottom: 'pencil', bc: 0x5a2338, shoe: 0x2a1018, hair: 'long', extra: ['blouseV', 'pearls'] },
    blouse: { top: 0xbfd8ff, bottom: 'skirt', bc: 0x1f2a48, shoe: 0x1f2a48, hair: 'bob', extra: ['collar', 'glassesThin'] },
    hanfu: { top: 0x2f6f6a, bottom: 'dress', bc: 0x2f6f6a, shoe: 0x1a1a1a, hair: 'bun', extra: ['crossCollar', 'sash'] },
    traditional: { top: 0x5a2f1e, bottom: 'robe', bc: 0x5a2f1e, shoe: 0x111111, coat: [0x9a948c, 0xf2f0ea], extra: ['frogs', 'skullcap', 'glassesRound', 'beard'] },
    tailor: { top: 0xf2f5fb, bottom: 'pants', bc: 0x3b3f4a, shoe: 0x3a2414, extra: ['vest', 'tape', 'pincushion'] },
    suit: { top: 0x1a2744, bottom: 'pants', bc: 0x1a2744, shoe: 0x111111, extra: ['shirtTie', 'pocket'] },
    polo: { top: 0x0f3b3a, bottom: 'pants', bc: 0x9c8a6a, shoe: 0x3a2414, extra: ['collar', 'candles', 'whistle'] },
    sport: { top: 0xc0392b, sleeve: 'bare', bottom: 'shorts', bc: 0x15151c, shoe: 0xf2f5fb, big: true, extra: ['headband'] },
    vest: { top: 0xcfe3f7, bottom: 'pants', bc: 0x3a3a44, shoe: 0x2a1a10, extra: ['vest', 'shirtTie', 'glassesThin', 'paper'] },
    labcoat: { top: 0xf4f6f8, bottom: 'pants', bc: 0x2a2d3e, shoe: 0x111111, extra: ['shirtTie', 'labcoat', 'glassesThin', 'pen'] },
    hoodie: { top: 0x2a2f45, bottom: 'pants', bc: 0x2c4a7a, shoe: 0xf2f5fb, extra: ['hood', 'strings', 'headphones'] },
    robe: { top: 0x1c1c28, bottom: 'robe', bc: 0x1c1c28, shoe: 0x111111, extra: ['crossCollar', 'goldTrim', 'sashRed'] },
    labcoatf: { top: 0xdfe9f7, bottom: 'pants', bc: 0x2a2d3e, shoe: 0x2a2d3e, hair: 'bun', extra: ['collar', 'labcoat', 'glassesThin', 'pen', 'badge'] },
    gi: { top: 0xf4f2ec, bottom: 'pants', bc: 0xf4f2ec, shoe: 0x1a1a1a, extra: ['crossCollar', 'blackBelt'] },
  };
  const NPC_TIES = [C.gold, C.cyan, C.up];
  const npcHits = [], npcMap = {}, npcData = {};
  const npcHash = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  function bangTex(ready) {
    return canvasTex(256, 256, g => {
      const r = g.createRadialGradient(128, 118, 12, 128, 118, 126);
      if (ready) {
        r.addColorStop(0, 'rgba(255,250,220,.98)'); r.addColorStop(.32, 'rgba(255,230,120,.95)');
        r.addColorStop(.62, 'rgba(255,200,70,.7)'); r.addColorStop(1, 'rgba(255,180,40,0)');
      } else {
        r.addColorStop(0, 'rgba(255,230,140,.96)'); r.addColorStop(.38, 'rgba(255,200,90,.92)');
        r.addColorStop(.7, 'rgba(255,170,40,.5)'); r.addColorStop(1, 'rgba(255,170,40,0)');
      }
      g.fillStyle = r; g.beginPath(); g.arc(128, 118, 126, 0, Math.PI * 2); g.fill();
      g.fillStyle = ready ? '#fff8d0' : '#ffc85a';
      g.strokeStyle = '#2a1700'; g.lineWidth = 16; g.lineJoin = 'round'; g.lineCap = 'round';
      g.beginPath(); g.moveTo(128, 38); g.lineTo(112, 150); g.lineTo(144, 150); g.closePath(); g.stroke(); g.fill();
      g.beginPath(); g.arc(128, 196, 22, 0, Math.PI * 2); g.stroke(); g.fill();
    });
  }
  const markMat = keep(new THREE.SpriteMaterial({ map: bangTex(false), transparent: true, depthWrite: false, depthTest: false, sizeAttenuation: true }));
  const markMatReady = keep(new THREE.SpriteMaterial({ map: bangTex(true), transparent: true, depthWrite: false, depthTest: false, sizeAttenuation: true }));
  const lighten = (hex, k) => new THREE.Color(hex).lerp(new THREE.Color(0xf4e6d4), k).getHex();
  // 任務 NPC＝穿衣服的馬（和玩家的牛同一套積木風格）：長臉長嘴、直立尖耳、鬃毛、尾巴、沒有角
  function buildNpc(n, i, parent, peers) {
    const h = npcHash(n.id), fem = n.gender === 'f';
    const O = NPC_OUTFIT[n.outfit] || NPC_OUTFIT[fem ? 'office' : 'suit'];
    const pair = O.coat || (fem ? HORSE_F : HORSE_M)[h % 5];
    const coatM = std(pair[0], { roughness: .6, metalness: 0 }), maneM = std(pair[1], { roughness: .55, metalness: .05 });
    const muzM = std(lighten(pair[0], .35), { roughness: .6, metalness: 0 });
    const topM = std(O.top, { roughness: .55, metalness: .08 }), botM = std(O.bc, { roughness: .6, metalness: .05 }), shoeM = std(O.shoe, { roughness: .35, metalness: .2 });
    const whiteM = std(0xf7f7f4, { roughness: .5, metalness: 0 }), goldM2 = std(C.gold, { metalness: .85, roughness: .25 });
    const has = k => O.extra && O.extra.includes(k);
    const root = new THREE.Group(); const st = standFor(n, i, peers) || { x: 0, z: -10, rot: 0 };
    root.position.set(st.x, 0, st.z); root.rotation.y = st.rot; parent.add(root);
    const bd = new THREE.Group(); root.add(bd); if (O.big) bd.scale.set(1.12, 1, 1.08);
    const tw = fem ? .66 : .74; // 女性身形較窄
    const sit = n.pose === 'sit';
    const sitY = sit ? -0.38 : 0;
    if (sit) bd.position.y = sitY;
    // 腿與鞋（sit：大腿朝桌子、小腿垂下，坐在椅面上）
    const lowLeg = O.bottom === 'skirt' || O.bottom === 'pencil' || O.bottom === 'shorts';
    [-1, 1].forEach(sg => {
      const lg = new THREE.Group(); lg.position.set(sg * (fem ? .13 : .17), .78, sit ? .06 : 0); bd.add(lg);
      if (sit) {
        lg.rotation.x = -Math.PI / 2; // 大腿朝馬的前方（面向桌子）
        const thighH = .36;
        if (lowLeg) {
          if (O.bottom === 'shorts') box(.25, .22, .27, botM, 0, -.1, 0, lg);
          box(fem ? .17 : .21, thighH, fem ? .19 : .22, coatM, 0, -thighH / 2, 0, lg);
        } else box(fem ? .2 : .24, thighH, fem ? .22 : .26, botM, 0, -thighH / 2, 0, lg);
        const shin = new THREE.Group(); shin.position.set(0, -thighH, 0); shin.rotation.x = Math.PI / 2; lg.add(shin);
        const shinH = .4;
        if (lowLeg) box(fem ? .17 : .21, shinH, fem ? .19 : .22, coatM, 0, -shinH / 2, 0, shin);
        else box(fem ? .2 : .24, shinH, fem ? .22 : .26, botM, 0, -shinH / 2, 0, shin);
        if (fem && lowLeg) { box(.2, .09, .3, shoeM, 0, -shinH - .02, .04, shin); box(.06, .12, .06, shoeM, 0, -shinH - .06, -.09, shin); }
        else box(.27, .12, .38, shoeM, 0, -shinH - .02, .05, shin);
      } else {
        if (lowLeg) {
          if (O.bottom === 'shorts') box(.25, .3, .27, botM, 0, -.15, 0, lg);
          box(fem ? .17 : .21, .7, fem ? .19 : .22, coatM, 0, -.35, 0, lg);
        } else box(fem ? .2 : .24, .7, fem ? .22 : .26, botM, 0, -.35, 0, lg);
        if (fem && lowLeg) { box(.2, .09, .3, shoeM, 0, -.72, .04, lg); box(.06, .12, .06, shoeM, 0, -.76, -.09, lg); }
        else box(.27, .12, .38, shoeM, 0, -.72, .05, lg);
        if (has('stripes')) box(.03, .7, .03, whiteM, sg * (fem ? .1 : .12), -.35, 0, lg);
      }
    });
    // 下身：裙子／長袍
    if (O.bottom === 'skirt') cyl(tw * .5, tw * .64, .5, 14, botM, 0, .6, 0, bd);
    if (O.bottom === 'pencil') cyl(tw * .52, tw * .5, .5, 14, botM, 0, .6, 0, bd);
    if (O.bottom === 'dress') cyl(tw * .52, tw * .78, .8, 16, botM, 0, .46, 0, bd);
    if (O.bottom === 'robe') cyl(tw * .55, tw * .66, .66, 12, botM, 0, .52, 0, bd);
    // 上身
    rbox(tw, .78, .44, .14, topM, 0, 1.17, 0, bd);
    if (has('blouseV')) { const v = box(.17, .17, .03, whiteM, 0, 1.46, .215, bd); v.rotation.z = Math.PI / 4; }
    if (has('shirtTie')) { box(.26, .5, .03, whiteM, 0, 1.27, .215, bd); box(.1, .44, .04, glow(NPC_TIES[h % 3], .9), 0, 1.2, .235, bd); }
    if (has('collar')) [-1, 1].forEach(sg => { const c = box(.16, .08, .05, has('candles') ? topM : whiteM, sg * .1, 1.53, .2, bd); c.rotation.z = sg * -.35; });
    if (has('scarf')) { const s1 = box(.28, .14, .06, glow(C.gold, .8), 0, 1.52, .2, bd); s1.rotation.z = .2; box(.08, .2, .04, glow(C.gold, .8), .08, 1.38, .23, bd); }
    if (has('badge')) box(.13, .07, .03, cyanGlow, -.2, 1.34, .225, bd);
    if (has('pin')) box(.07, .07, .03, goldGlow, -.2, 1.36, .225, bd);
    if (has('pearls')) for (let k = 0; k < 7; k++) { const a = (k / 6) * Math.PI; const b = new THREE.Mesh(keep(new THREE.SphereGeometry(.03, 6, 4)), whiteM); b.position.set(Math.cos(a) * .15, 1.5 - Math.sin(a) * .1, .22); bd.add(b); }
    if (has('necklace')) { const r = cyl(.17, .17, .02, 16, goldM2, 0, 1.52, .05, bd); r.rotation.x = Math.PI / 2 - .3; }
    if (has('apron')) { box(tw * .78, .62, .03, whiteM, 0, .95, .23, bd); box(.3, .3, .03, whiteM, 0, 1.32, .225, bd); box(.12, .06, .03, glow(C.gold, .6), 0, .98, .25, bd); }
    if (has('vest')) { box(tw + .02, .5, .46, std(n.outfit === 'tailor' ? 0x3b2a18 : 0x3a3f5a, { roughness: .6 }), 0, 1.06, 0, bd); [1.16, 1.02, .9].forEach(y => box(.04, .04, .02, goldM2, 0, y, .24, bd)); }
    if (has('tape')) [-1, 1].forEach(sg => { box(.06, .7, .02, std(0xffd84a, { roughness: .5 }), sg * .14, 1.2, .245, bd); for (let k = 0; k < 6; k++) box(.03, .01, .01, black, sg * .13, .9 + k * .11, .26, bd); });
    if (has('labcoat')) { box(tw + .06, .45, .48, whiteM, 0, .68, 0, bd); [-1, 1].forEach(sg => box(.22, .74, .03, whiteM, sg * .26, 1.17, .235, bd)); }
    if (has('pen')) box(.03, .14, .03, cyanGlow, -.22, 1.34, .24, bd);
    if (has('candles')) [[-.08, 1, C.up], [0, .8, C.down], [.08, 1.2, C.up]].forEach(([cx, hh, c]) => box(.05, .14 * hh, .02, glow(c, 1), cx + .14, 1.3, .225, bd));
    if (has('whistle')) { box(.01, .3, .01, black, 0, 1.4, .23, bd); cyl(.035, .035, .1, 8, goldM2, 0, 1.24, .25, bd).rotation.z = Math.PI / 2; }
    if (has('hood')) rbox(.6, .2, .3, .08, topM, 0, 1.56, -.18, bd);
    if (has('strings')) [-1, 1].forEach(sg => box(.02, .26, .02, cyanGlow, sg * .08, 1.38, .23, bd));
    if (has('headphones')) { const hp = new THREE.Mesh(keep(new THREE.TorusGeometry(.2, .035, 6, 16, Math.PI)), std(0x111118, { metalness: .6, roughness: .3 })); hp.position.set(0, 1.56, .05); hp.rotation.x = Math.PI / 2 + .3; bd.add(hp); }
    if (has('crossCollar')) { const lap = n.outfit === 'gi' ? whiteM : std(n.outfit === 'hanfu' ? 0xf0e6cc : 0x2c2c3c); [-1, 1].forEach(sg => { const l = box(.1, .5, .03, lap, sg * .08, 1.3, .225, bd); l.rotation.z = sg * -.55; }); }
    if (has('goldTrim')) { box(.04, .74, .02, goldM2, .05, 1.17, .23, bd); }
    if (has('frogs')) [1.4, 1.25, 1.1, .95].forEach(y => box(.1, .03, .02, goldM2, .05, y, .225, bd));
    if (has('sash')) box(tw + .02, .1, .46, glow(C.gold, .7), 0, .92, 0, bd);
    if (has('sashRed')) box(tw + .02, .1, .46, std(0x9b1c24, { roughness: .5 }), 0, .9, 0, bd);
    if (has('blackBelt')) { box(tw + .02, .08, .46, black, 0, .86, 0, bd); box(.08, .2, .03, black, .1, .76, .24, bd); }
    // 手臂
    const armsN = [-1, 1].map(sg => {
      const ag = new THREE.Group(); ag.position.set(sg * (tw / 2 + .1), 1.5, 0); bd.add(ag);
      box(fem ? .16 : .19, .62, fem ? .19 : .22, O.sleeve === 'bare' ? coatM : (has('labcoat') ? whiteM : topM), 0, -.3, 0, ag);
      if (has('stripes')) box(.03, .62, .03, whiteM, sg * .09, -.3, 0, ag);
      const hn = new THREE.Mesh(keep(new THREE.SphereGeometry(.1, 8, 6)), has('gloves') ? whiteM : coatM); hn.position.y = -.66; ag.add(hn);
      return ag;
    });
    if (has('pincushion')) { const pc = new THREE.Mesh(keep(new THREE.SphereGeometry(.08, 8, 6)), std(0xd03a3a)); pc.position.set(0, -.5, .1); armsN[0].add(pc); }
    if (has('paper')) { const pp = box(.1, .32, .08, whiteM, 0, -.62, .14, armsN[1]); pp.rotation.x = .3; }
    if (n.pose === 'desk') { armsN[1].rotation.x = -.9; const tab = box(.24, .17, .03, cyanGlow, 0, -.62, .14, armsN[1]); tab.rotation.x = 1.1; }
    if (sit) armsN.forEach(ag => { ag.rotation.x = -.8; });
    // 頭：馬臉（長臉＋往前伸的長嘴）
    const hd = new THREE.Group(); hd.position.y = 1.98; bd.add(hd);
    if (sit) hd.rotation.x = .18;
    box(.3, .34, .3, coatM, 0, -.26, -.1, hd); // 脖子
    rbox(.52, .56, .54, .16, coatM, 0, .1, -.06, hd); // 頭頂
    const snout = new THREE.Group(); snout.position.set(0, -.04, .16); snout.rotation.x = .32; hd.add(snout); // 往前下方伸的長嘴
    rbox(.4, .34, .5, .12, coatM, 0, 0, .16, snout);
    rbox(.36, .3, .26, .1, muzM, 0, -.03, .4, snout);
    if (h % 3 === 0) box(.1, .5, .02, whiteM, 0, .14, .21, hd); // 額頭白斑
    [-1, 1].forEach(sg => {
      box(.06, .05, .02, black, sg * .09, -.02, .535, snout); // 鼻孔
      const e = new THREE.Mesh(keep(new THREE.SphereGeometry(fem ? .068 : .058, 8, 6)), black); e.position.set(sg * .25, .16, .1); hd.add(e);
      const hl = new THREE.Mesh(keep(new THREE.SphereGeometry(.02, 6, 4)), glow(0xffffff)); hl.position.set(sg * .27, .19, .15); hd.add(hl);
      const ear = cyl(.01, .085, .3, 4, coatM, sg * .17, .5, -.14, hd); ear.rotation.z = sg * -.15;
      const inEar = cyl(.005, .048, .2, 4, std(0xe8a8a8, { roughness: .7 }), sg * .17, .48, -.1, hd); inEar.rotation.z = sg * -.15;
      if (fem) [0, 1, 2].forEach(k => { const l = box(.016, .07, .016, black, sg * (.27 + k * .025), .24 + k * .005, .1 - k * .02, hd); l.rotation.z = sg * -(.35 + k * .3); }); // 睫毛
      else box(.11, .025, .03, maneM, sg * .23, .27, .12, hd); // 眉毛
    });
    box(.22, .015, .02, std(0x2a1a12), 0, -.17, .5, snout); // 嘴
    // 鬃毛
    if (fem) {
      box(.26, .14, .3, maneM, 0, .38, .22, hd); // 瀏海
      const side = O.hair === 'bob' ? .4 : O.hair === 'long' ? .7 : .3;
      [-1, 1].forEach(sg => box(.1, side, .24, maneM, sg * .3, .2 - side / 2, -.08, hd));
      box(.5, .2, .42, maneM, 0, .38, -.12, hd);
      if (O.hair === 'long') box(.5, .9, .14, maneM, 0, -.12, -.36, hd);
      if (O.hair === 'bob') box(.52, .4, .14, maneM, 0, .1, -.34, hd);
      if (O.hair === 'bun') { const bn = new THREE.Mesh(keep(new THREE.SphereGeometry(.17, 10, 8)), maneM); bn.position.set(0, .38, -.38); hd.add(bn); box(.46, .3, .12, maneM, 0, .2, -.33, hd); }
      if (O.hair === 'ponytail') { box(.46, .3, .12, maneM, 0, .2, -.33, hd); const pt = box(.14, .5, .14, maneM, 0, .05, -.5, hd); pt.rotation.x = .5; box(.16, .06, .16, glow(C.cyan, .8), 0, .3, -.42, hd); }
      const clip = box(.12, .06, .04, glow(n.outfit === 'hanfu' ? C.gold : 0xff8fb8, .9), .2, .44, .16, hd); clip.rotation.z = -.4; // 髮夾
      [-1, 1].forEach(sg => { const er = new THREE.Mesh(keep(new THREE.SphereGeometry(.035, 8, 6)), goldM2); er.position.set(sg * .31, -.1, -.02); hd.add(er); }); // 耳環
    } else if (!has('skullcap')) {
      for (let k = 0; k < 5; k++) box(.12, .14, .14, maneM, 0, .38 - k * .1, .18 - k * .14, hd); // 短鬃
      box(.12, .4, .12, maneM, 0, -.22, -.3, hd);
    } else box(.12, .4, .12, maneM, 0, -.12, -.32, hd);
    if (has('skullcap')) { cyl(.31, .32, .14, 14, black, 0, .38, -.04, hd); const bt = new THREE.Mesh(keep(new THREE.SphereGeometry(.04, 6, 4)), std(0x9b1c24)); bt.position.set(0, .47, -.04); hd.add(bt); }
    if (has('beard')) box(.2, .14, .1, maneM, 0, -.2, .48, snout);
    if (has('headband')) box(.62, .08, .62, std(0xf2f5fb, { roughness: .7 }), 0, .26, -.04, hd);
    if (has('glassesThin') || has('glassesRound')) { const gm = std(0x1a1a22, { metalness: .9, roughness: .2 }); box(.36, .02, .02, gm, 0, .17, .24, hd); [-1, 1].forEach(sg => { const r = new THREE.Mesh(keep(new THREE.TorusGeometry(.075, .012, 6, 14)), gm); r.position.set(sg * .2, .16, .22); hd.add(r); }); }
    // 尾巴
    const tail = new THREE.Group(); tail.position.set(0, .9, -.24); bd.add(tail);
    const tl = box(fem ? .14 : .12, fem ? .72 : .6, .12, maneM, 0, -.32, 0, tail); tail.rotation.x = .45;
    const sh = new THREE.Mesh(shadow.geometry, shadow.material); sh.rotation.x = -Math.PI / 2; sh.position.y = .05; root.add(sh);
    const ring = new THREE.Mesh(keep(new THREE.RingGeometry(.5, .6, 36)), keep(new THREE.MeshBasicMaterial({ color: C.gold, transparent: true, opacity: .35, depthWrite: false })));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .06; root.add(ring);
    const mark = new THREE.Sprite(markMat); mark.scale.set(1.15, 1.15, 1); mark.position.y = 3.05; mark.visible = false; mark.renderOrder = 8; root.add(mark);
    const hit = new THREE.Mesh(boxGeo, hitMat); hit.scale.set(1.1, sit ? 2.2 : 2.7, 1.1); hit.position.y = sit ? 1.05 : 1.35; hit.userData.npc = n.id; hit.userData.fg = parent; root.add(hit); npcHits.push(hit);
    const ph = (h % 628) / 100;
    return { id: n.id, floor: null, root, bd, hd, tail, mark, ring, ph, data: n, sit, sitY };
  }
  function npcSpot(o) {
    const p = o.root.position;
    if (o.sit || (o.data && o.data.pose === 'sit')) {
      const f = new THREE.Vector3(0, 0, -1);
      return { spot: new THREE.Vector3(p.x, 0, p.z + 1.4), f };
    }
    const f = new THREE.Vector3(HUB.x - p.x, 0, HUB.z - p.z).normalize();
    return { spot: p.clone().addScaledVector(f, 1.3), f };
  }
  function npcTick(dt) {
    (npcData[floorNow] || []).forEach(d => {
      const o = npcMap[d.id]; if (!o) return;
      const baseY = o.sitY || 0;
      o.bd.position.y = baseY + Math.sin(tAll * 2 + o.ph) * (o.sit ? .006 : .015);
      o.hd.rotation.y = Math.sin(tAll * .7 + o.ph) * (o.sit ? .08 : .18);
      if (o.sit) o.hd.rotation.x = .18;
      if (o.tail) o.tail.rotation.z = Math.sin(tAll * 1.6 + o.ph) * .18;
      const show = !!(d.pending || d.ready);
      o.mark.visible = show;
      if (show) {
        const dest = walkTargetId === d.id, ready = !!d.ready;
        o.mark.material = ready ? markMatReady : markMat;
        o.mark.position.y = 3.05 + Math.sin(tAll * 3 + o.ph) * .14;
        const base = dest ? 1.55 : ready ? 1.35 : 1.15;
        const pulse = (dest || ready) ? 1 + Math.sin(tAll * 5.2) * .1 : 1 + Math.sin(tAll * 3 + o.ph) * .04;
        o.mark.scale.set(base * pulse, base * pulse, 1);
      }
      o.ring.material.opacity = walkTargetId === d.id ? .95 : activeZone === 'npc:' + d.id ? .9 : d.ready ? .5 + Math.sin(tAll * 3) * .18 : d.pending ? .32 : .22;
    });
  }
  function npcLabelHTML(d) { return `<i></i>${d.name}${(d.pending || d.ready) ? '<span class="bang">！</span>' : ''}`; }
  function npcCam(o) {
    const { spot, f } = npcSpot(o), mid = o.root.position.clone().add(spot).multiplyScalar(.5);
    const side = new THREE.Vector3(-f.z, 0, f.x), portrait = camera.aspect < 0.8;
    const sd = ((mid.x - HUB.x) * side.x + (mid.z - HUB.z) * side.z) > 0 ? -1 : 1; // 從靠大廳中央那一側看，兩個角色都入鏡
    camPosT.copy(mid).addScaledVector(side, sd * (portrait ? 4.4 : 3.6)).addScaledVector(f, portrait ? 1.8 : 1.4).setY(portrait ? 3.2 : 2.7); clampHall(camPosT);
    camLookT.copy(mid).setY(1.55); mode = 'zone'; camK = 2.6;
  }

  /* ---------- 標籤（HTML） ---------- */
  const labelsEl = document.getElementById('labels');
  let labels = [];
  function buildLabels() {
    labelsEl.innerHTML = '';
    labels = hooks.ZONES.filter(z => z.floor === floorNow && !z.hidden && !z.outdoor && SLOT[z.slot] && !(hooks.stationNpc && hooks.stationNpc(z.id))).map(z => {
      const b = document.createElement('button'); b.className = 'zlabel' + (z.gold ? ' gold' : ''); b.dataset.zone = z.id;
      b.innerHTML = `<i></i>${z.name}${z.lock ? '・鎖' : ''}`; b.onclick = () => api.go(z.id); labelsEl.appendChild(b);
      const s = SLOT[z.slot]; const anchor = new THREE.Vector3(s.obj[0] * (s.f[0] ? .86 : 1), z.slot === 'G' ? 4.2 : 3.4, z.slot === 'G' ? -14.5 : s.obj[1]);
      if (z.slot === 'H') anchor.set(7.2, 4.6, -15.6);
      return { el: b, anchor, z };
    });
    if (floorNow === 'lobby') {
      // 廣場不放「走進大樓」浮標（會壓住大廳目錄）；進門只靠底部 zonePrompt
      const outs = [
        ['obboard', OUT_POS.board.x, 2.8, OUT_POS.board.z, '每日戰報'],
        ['obscreen', OUT_POS.screen.x, 5.2, OUT_POS.screen.z, '猜盤總榜'],
        ['omail', OUT_POS.mail.x, 2.1, OUT_POS.mail.z, '郵筒打卡'],
      ];
      outs.forEach(([id, x, y, z, name]) => {
        const b = document.createElement('button'); b.className = 'zlabel gold'; b.dataset.zone = id;
        b.innerHTML = `<i></i>${name}`; b.onclick = () => api.go(id); labelsEl.appendChild(b);
        labels.push({ el: b, anchor: new THREE.Vector3(x, y, z), z: { id, gold: true, outdoor: true } });
      });
    }
    (npcData[floorNow] || []).forEach(d => {
      const o = npcMap[d.id]; if (!o) return;
      const b = document.createElement('button'); b.className = 'zlabel gold'; b.dataset.npc = d.id;
      b.innerHTML = npcLabelHTML(d); b.onclick = () => api.goNpc(d.id); labelsEl.appendChild(b);
      labels.push({ el: b, anchor: o.root.position.clone().setY(3.3), z: { id: 'npc:' + d.id }, npc: d.id });
    });
  }

  /* ---------- 狀態 ---------- */
  let floorNow = hooks.floor ? hooks.floor() : 'lobby';
  let mode = 'orbit'; // orbit | intro | follow | zone | overview | ride
  let tAll = 0, introT = 0, introResolve = null, captionCb = null, captionStep = -1, introWalkOn = false, introFreeze = null;
  let path = [], speed = 2.6, onArrive = null, walkPhase = 0, waveT = 0, jumpT = 0, faceTarget = null, walkTargetId = null, walkGen = 0;
  let doorOpen = 0, liftOpen = 0, liftWant = 0, activeZone = null, panelOpen = false, viewShift = 0, viewShiftX = 0;
  const camPos = new THREE.Vector3(4, 8, 52), camLook = new THREE.Vector3(0, 25, -8);
  const camPosT = camPos.clone(), camLookT = camLook.clone();
  let camK = 2.2;
  avatar.position.set(0, 0, 13); avatar.rotation.y = Math.PI;

  function setFloorVisual(f) {
    floorNow = f; const P = PAL[f];
    Object.entries(floors).forEach(([k, g]) => g.visible = k === f);
    exterior.visible = f === 'lobby'; front.visible = f === 'lobby'; insFront.visible = f !== 'lobby';
    floorMat.map = floorTexs[f]; floorMat.needsUpdate = true;
    accent.color.set(P.hex).multiplyScalar(1.8); wallMat.color.set(P.wall);
    backL.color.set(P.back); fxCol.value.set(P.hex);
    scene.fog.color.set(CYBER && f === 'lobby' ? 0x1a0a28 : P.fog);
    scene.fog.density = (CYBER && f === 'lobby') ? 0.016 : 0.0105;
    scene.background = P.bg === null ? null : new THREE.Color(P.bg);
    entL.visible = f === 'lobby';
    hitBoxes.forEach(h => { h.userData.active = h.userData.fg === floors[f]; });
    const [ri, rn] = hooks.rank(); drawInd(rn); refresh(lastInfo || (hooks.boardInfo && hooks.boardInfo()));
    buildLabels();
  }
  let lastInfo = null;
  function refresh(info) {
    if (!info) info = hooks.boardInfo && hooks.boardInfo();
    if (!info) return; lastInfo = info;
    drawDir(info); drawLeader(info);
    const ht = zoneObj.honor && zoneObj.honor.userData.honorTex;
    if (ht) paintHonorBoard(ht, info);
    if (info.office) layoutOffice(info.office);
  }
  setFloorVisual(floorNow);

  const fovFor = () => {
    const out = floorNow === 'lobby' && isOutdoorPos(avatar.position, floorNow);
    if (out && camera.aspect < 0.8) return 84;
    return camera.aspect < 0.8 ? 72 : camera.aspect < 1.2 ? 62 : 52;
  };
  // 縮放上下限：最遠只拉到廳內能看整層，相機不得穿出天花（H=6.6，天花材質近黑）或外牆
  const ORBIT_DIST_MIN = 3.8, ORBIT_DIST_MAX = 10, ORBIT_PITCH_MIN = 0.18, ORBIT_PITCH_MAX = 1.02;
  const CAM_Y_MAX = 5.7;
  let orbitYaw = 0.55, orbitPitch = 0.48, orbitDist = 7.4, orbitIdle = 0, orbitDragging = false;
  let steerX = 0, steerY = 0, lastNear = undefined, didDrag = false, pinch0 = 0;
  let playerSitting = false;
  const pointers = new Map(), held = new Set();
  const KEYMAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  const pokeCam = () => { orbitIdle = 0; };
  // 戶外自由縮放：可拉近看寵物／咖啡／角色，也可拉遠看整個開放廣場
  const OUT_DIST_MIN = 4.6, OUT_DIST_MAX = 36;
  function clampOrbit() {
    const outNow = floorNow === 'lobby' && isOutdoorPos(avatar.position, floorNow);
    if (outNow) {
      orbitDist = Math.max(OUT_DIST_MIN, Math.min(OUT_DIST_MAX, orbitDist));
      orbitPitch = Math.max(-0.12, Math.min(1.25, orbitPitch));
    } else {
      orbitDist = Math.max(ORBIT_DIST_MIN, Math.min(ORBIT_DIST_MAX, orbitDist));
      orbitPitch = Math.max(ORBIT_PITCH_MIN, Math.min(ORBIT_PITCH_MAX, orbitPitch));
    }
  }
  // 戶外旋轉慣性（放開手指後順勢滑行再停下）
  let yawVel = 0, pitchVel = 0, lastMoveMs = 0, lastDragMs = 0;
  const isOutNow = () => floorNow === 'lobby' && isOutdoorPos(avatar.position, floorNow);
  function clampCamInside(v) {
    const out = floorNow === 'lobby' && isOutdoorPos(avatar.position, floorNow);
    if (out) {
      v.x = Math.max(-96, Math.min(96, v.x));
      v.z = Math.max(-96, Math.min(96, v.z));
      v.y = Math.max(1.8, Math.min(44, v.y));
      // 鏡頭不要進大樓殼：推進最近的外牆面，環繞時沿著牆滑過去，不會突然跳到另一側
      const door = Math.abs(v.x) <= 2.4 && v.z > -3 && v.z < 4;
      if (!door && Math.abs(v.x) < 9.2 && v.z < 0.2 && v.z > -16.5 && v.y < 6.6) {
        const dFront = 0.2 - v.z, dBack = v.z + 16.5, dLeft = v.x + 9.2, dRight = 9.2 - v.x;
        const m = Math.min(dFront, dBack, dLeft, dRight);
        if (m === dFront) v.z = 1.3;
        else if (m === dBack) v.z = -17.3;
        else if (m === dLeft) v.x = -9.9;
        else v.x = 9.9;
      }
      return v;
    }
    v.x = Math.max(-8.3, Math.min(8.3, v.x));
    v.z = Math.max(-15.4, Math.min(floorNow === 'lobby' ? 3.2 : -0.45, v.z));
    v.y = Math.max(1.55, Math.min(CAM_Y_MAX, v.y));
    return v;
  }
  // 戶外鏡頭防穿模：鏡頭與角色之間若有看板／樹／柱子／大樓，就把鏡頭沿視線拉近到障礙物前方；
  // 大樓正面（含門廊柱）前方保留一段距離，環繞到角色背後時鏡頭不會被推進牆或柱子裡。
  const camRay = new THREE.Raycaster();
  const camDir = new THREE.Vector3(), camFrom = new THREE.Vector3();
  const camFrom2 = new THREE.Vector3(), camRight = new THREE.Vector3(), camUp = new THREE.Vector3(), camUp0 = new THREE.Vector3(0, 1, 0);
  const CAM_OFFS = [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.7], [0, -0.7], [0.65, 0.5], [-0.65, 0.5], [0.65, -0.5], [-0.65, -0.5]];
  const camHitOk = (o) => {
    if (o.isPoints || o.isSprite || o.isLine || o.isLineSegments) return false;
    let q = o;
    while (q) { if (!q.visible) return false; if (q === avatar) return false; q = q.parent; }
    if (o.name === 'nye2027SkyDome') return false;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!m) return false;
    if (m.transparent && m.opacity < 0.6) return false;
    if (m.depthWrite === false) return false;
    return true;
  };
  // 會在鏡頭旁邊造成黑片的高物件（世界座標 AABB）：週榜看板、公告欄、兩側金色柱燈座
  let tallOccluders = null;
  function nearTallOccluder(v) {
    if (!tallOccluders) {
      tallOccluders = [];
      scene.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh) return;
        let q = o, inScreen = false, inBoard = false; while (q) { if (q.name === 'obscreen') inScreen = true; if (q.name === 'obboard') inBoard = true; q = q.parent; }
        if (!inScreen && !inBoard) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
        tallOccluders.push(bb);
      });
      // 合併成每個物件一個框
      const merged = [];
      for (const bb of tallOccluders) {
        const cx = (bb.min.x + bb.max.x) / 2;
        const m = merged.find(b => Math.abs((b.min.x + b.max.x) / 2 - cx) < 3);
        if (m) m.union(bb); else merged.push(bb.clone());
      }
      tallOccluders = merged;
    }
    for (const bb of tallOccluders) {
      if (v.y > bb.max.y + 1.2) continue;
      const cx = Math.max(bb.min.x, Math.min(bb.max.x, v.x));
      const cz = Math.max(bb.min.z, Math.min(bb.max.z, v.z));
      const dist = Math.hypot(v.x - cx, v.z - cz);
      if (dist < 4.2) return true;
    }
    return false;
  }
  function resolveOutdoorCam(v) {
    clampCamInside(v);
    // 大樓與門廊：鏡頭不得進入 z < 5.0 且 |x| < 13.6 的範圍（門廊柱在 z≈3.2–3.7）
    if (v.z < 5.0 && Math.abs(v.x) < 13.6 && v.y < 22) v.z = 5.0;
    camFrom.set(avatar.position.x, 1.7, avatar.position.z);
    camDir.copy(v).sub(camFrom);
    const len = camDir.length();
    if (len < 0.5) return v;
    camDir.multiplyScalar(1 / len);
    // 中央一條＋鏡頭四周的平行射線（鏡頭有體積，旁邊的箱子／看板邊緣也要避開）
    camRight.crossVectors(camDir, camUp0).normalize();
    if (camRight.lengthSq() < 0.5) camRight.set(1, 0, 0);
    camUp.crossVectors(camRight, camDir).normalize();
    // 戶外自由視角：裝飾物／看板／樹／燈串／特效都不推鏡頭，只保留離地高度與大樓外牆限制，360° 環繞與縮放不被拉近或穿進黑牆
    if (false) {
    camRay.near = 0.6; camRay.far = len + 0.35;
    camRay.camera = camera;
    let best = Infinity;
    for (const [ox, oy] of CAM_OFFS) {
      camFrom2.copy(camFrom).addScaledVector(camRight, ox).addScaledVector(camUp, oy);
      camRay.set(camFrom2, camDir);
      const hits = camRay.intersectObjects(scene.children, true);
      for (const h of hits) {
        if (!camHitOk(h.object)) continue;
        if (h.distance < best) best = h.distance;
        break;
      }
    }
    if (best < Infinity) {
      const d = Math.max(2.6, best - 0.9);
      if (d < len) v.copy(camFrom).addScaledVector(camDir, d);
    }
    }
    // 側邊擦過：鏡頭沒被擋住，但旁邊的高看板／柱子離鏡頭太近，會在畫面邊緣糊成一整片黑。
    // 沿視線往角色方向拉近，直到鏡頭離這些物件夠遠。
    {
      const ax = avatar.position.x, az = avatar.position.z;
      let guard = 0;
      while (false && guard++ < 24 && nearTallOccluder(v)) {
        const dx = v.x - ax, dz = v.z - az;
        const hz2 = Math.hypot(dx, dz);
        if (hz2 < 3.0) break;
        const f = (hz2 - 0.5) / hz2;
        v.x = ax + dx * f; v.z = az + dz * f;
        v.y = 1.7 + (v.y - 1.7) * f;
      }
    }
    if (v.z < 5.0 && Math.abs(v.x) < 13.6 && v.y < 22) v.z = 5.0;
    v.y = Math.max(1.8, v.y);
    return v;
  }
  function playCam() {
    clampOrbit();
    const out = floorNow === 'lobby' && isOutdoorPos(avatar.position, floorNow);
    const narrow = innerWidth < 900;
    const dist = orbitDist; // 戶外直接使用使用者縮放距離，不再壓縮範圍
    const hz = Math.cos(orbitPitch) * dist;
    const y = Math.max(out ? 2.2 : 1.55, 1.15 + Math.sin(orbitPitch) * dist);
    camPosT.set(avatar.position.x + Math.sin(orbitYaw) * hz, y, avatar.position.z + Math.cos(orbitYaw) * hz);
    if (out) resolveOutdoorCam(camPosT); else clampCamInside(camPosT);
    let lookY = out ? 1.6 : 1.25;
    // 戶外壓低鏡頭時把視線往上抬，方便抬頭看天空煙火與 101
    if (out && orbitPitch < 0.34) lookY = 1.6 + (0.34 - orbitPitch) * 17;
    camLookT.set(avatar.position.x, lookY, avatar.position.z);
    camera.fov = fovFor(); camera.updateProjectionMatrix();
    camK = orbitDragging ? 10 : 3.3;
  }
  function playerSeatOffset(lv) {
    const ddesk = (lv | 0) <= 0 ? .8 : ((lv | 0) >= 3 ? 1.0 : .8);
    return ddesk / 2 + .35;
  }
  function sitCam() {
    const lv = (officeState && officeState.lv) | 0;
    const chairZ = -7.2 + playerSeatOffset(lv);
    const portrait = camera.aspect < 0.8;
    camPosT.set(portrait ? 1.15 : 1.05, portrait ? 2.05 : 1.82, chairZ + (portrait ? 2.45 : 2.1));
    clampCamInside(camPosT);
    camLookT.set(-0.1, lv >= 1 ? 1.12 : 0.95, -7.2 - (lv >= 1 ? 0.25 : 0.02));
    camK = 5.2;
  }
  function applyPlayerSitPose() {
    body.position.y = -0.38 + Math.sin(tAll * 2) * 0.006;
    legs[0].rotation.x = -Math.PI / 2; legs[1].rotation.x = -Math.PI / 2;
    legs[0].position.z = .06; legs[1].position.z = .06;
    playerShin.forEach(s => { s.rotation.x = Math.PI / 2; });
    legPants.forEach(m => { m.scale.y = .36; m.position.y = -.18; });
    arms[0].rotation.x = .25; arms[1].rotation.x = .25;
    head.rotation.x = .12; head.rotation.z = 0;
  }
  function sitAtDesk() {
    if (floorNow !== 'f7') return false;
    cancelAutoWalk();
    const lv = (officeState && officeState.lv) | 0;
    avatar.position.set(0, 0, -7.2 + playerSeatOffset(lv));
    avatar.rotation.y = Math.PI; faceTarget = Math.PI;
    playerSitting = true; mode = 'sit';
    applyPlayerSitPose(); sitCam();
    camPos.copy(camPosT); camLook.copy(camLookT);
    lastNear = undefined; pokeCam();
    return true;
  }
  function standUp() {
    if (!playerSitting) return false;
    playerSitting = false;
    legs.forEach(lg => { lg.rotation.x = 0; lg.position.z = 0; });
    playerShin.forEach(s => { s.rotation.x = 0; });
    legPants.forEach(m => { m.scale.y = .7; m.position.y = -.35; });
    head.rotation.x = 0; body.position.y = 0;
    const lv = (officeState && officeState.lv) | 0;
    avatar.position.z = Math.min(-0.95, -7.2 + playerSeatOffset(lv) + 0.7);
    clampAvatar(avatar.position);
    mode = 'follow'; playCam(); lastNear = undefined; pokeCam();
    return true;
  }
  function overview() { mode = 'overview'; camK = 2.6; playCam(); }
  function clampHall(v) { v.x = Math.max(-8.3, Math.min(8.3, v.x)); v.z = Math.max(-15.3, Math.min(-.6, v.z)); v.y = Math.min(6.1, v.y); return v; }
  function clampAvatar(p) {
    if (mode === 'intro' || mode === 'ride' || mode === 'orbit' || mode === 'circle' || mode === 'circle') return p;
    if (floorNow !== 'lobby') {
      p.x = Math.max(-7.55, Math.min(7.55, p.x)); p.z = Math.max(-14.55, Math.min(-0.95, p.z)); return p;
    }
    return clampOutdoorAvatar(p);
  }
  function zoneCam(slotKey) {
    const s = SLOT[slotKey], f = new THREE.Vector3(s.f[0], 0, s.f[1]), sp = new THREE.Vector3(s.spot[0], 0, s.spot[1]);
    const side = new THREE.Vector3(-f.z, 0, f.x), portrait = camera.aspect < 0.8;
    const dist = portrait ? 6.2 : 4.8, lat = slotKey === 'G' ? 0 : (portrait ? 2.6 : 1.8);
    camPosT.copy(sp).addScaledVector(f, -dist).addScaledVector(side, s.spot[1] < -10 ? -lat : lat).setY(portrait ? 4.4 : 3.3); clampHall(camPosT);
    camLookT.set(s.obj[0], 0, s.obj[1]).lerp(sp, slotKey === 'G' || slotKey === 'H' ? .55 : .35).setY(slotKey === 'G' ? 2.4 : 1.6);
    mode = 'zone'; camK = 2.6;
  }
  function walkTo(points, done) { path = points.map(p => p.clone()); onArrive = done || null; }
  function cancelAutoWalk() {
    if (mode === 'intro' || mode === 'ride') return false;
    if (!path.length && !onArrive && !walkTargetId) return false;
    path = []; onArrive = null; walkTargetId = null;
    if (activeZone && String(activeZone).startsWith('npc:')) activeZone = null;
    return true;
  }
  function routeTo(target) {
    if (floorNow === 'lobby') {
      return routeOutdoor(avatar.position, target, HUB).map(o => new THREE.Vector3(o.x, 0, o.z));
    }
    const p = avatar.position; const pts = [];
    if (p.distanceTo(target) > 3.6 && p.distanceTo(HUB) > 1) pts.push(HUB.clone());
    pts.push(target); return pts;
  }

  /* ---------- 主要 API ---------- */
  const api = {
    kind: '3d',
    setDeskWall(st = {}) { Object.assign(deskWall.st, st); drawDeskWall(); },
    _dbg: () => ({ x: avatar.position.x, z: avatar.position.z, mode, moving: path.length > 0, floor: floorNow, yaw: orbitYaw, pitch: orbitPitch, dist: orbitDist, cyber: CYBER, walkTarget: walkTargetId }),
    setOutfit(eq) { applyOutfit(eq); },
    setLook(L) { applyLook(L); },
    lookInfo() { return { hair: hairRoot.children.length, tie: '#' + defaultTie.material.color.getHexString(), badge: '#' + defaultBadge.material.color.getHexString() }; }, // 測試用
    adScreens() { const v = new THREE.Vector3(); return ukMeshes.map(m => { let o = m, vis = true; for (; o; o = o.parent) if (!o.visible) vis = false; m.getWorldPosition(v); return { cap: m.userData.uk, vis, x: +v.x.toFixed(2), y: +v.y.toFixed(2), z: +v.z.toFixed(2) }; }); }, // 測試用：廣告屏位置（拍特寫）
    setSteer(x, y) { steerX = x; steerY = y; if (Math.hypot(x, y) > .08) { if (playerSitting) standUp(); pokeCam(); cancelAutoWalk(); } },
    setOrbit(o = {}) { if (o.yaw != null) orbitYaw = o.yaw; if (o.pitch != null) orbitPitch = o.pitch; if (o.dist != null) orbitDist = o.dist; clampOrbit(); pokeCam(); if (mode === 'sit') sitCam(); else playCam(); camPos.copy(camPosT); camLook.copy(camLookT); camera.position.copy(camPos); camera.lookAt(camLook); },
    setZoom(kind) {
      if (mode === 'intro' || mode === 'ride' || mode === 'orbit' || mode === 'circle') return null;
      if (playerSitting) standUp();
      const out = kind === 'out' || kind === 'min' || kind === 'far';
      const outNowZ = isOutNow();
      orbitDist = out ? (outNowZ ? OUT_DIST_MAX : ORBIT_DIST_MAX) : (outNowZ ? OUT_DIST_MIN : ORBIT_DIST_MIN);
      orbitPitch = out ? 0.85 : 0.48;
      clampOrbit();
      if (mode === 'zone' || mode === 'sit' || mode === 'hold') mode = 'follow';
      playCam();
      camPos.copy(camPosT); camLook.copy(camLookT);
      camera.position.copy(camPos); camera.lookAt(camLook);
      return api.orbitRange();
    },
    orbitRange() {
      return { min: isOutNow() ? OUT_DIST_MIN : ORBIT_DIST_MIN, max: isOutNow() ? OUT_DIST_MAX : ORBIT_DIST_MAX, dist: +orbitDist.toFixed(3), pitch: +orbitPitch.toFixed(3),
        cam: { x: +camPos.x.toFixed(3), y: +camPos.y.toFixed(3), z: +camPos.z.toFixed(3) } };
    },
    sitAtDesk, standUp,
    isSitting() { return !!playerSitting; },
    playerSit() {
      const lv = (officeState && officeState.lv) | 0;
      const dec = (officeState && officeState.decor) || {};
      return { sit: !!playerSitting, x: +avatar.position.x.toFixed(3), z: +avatar.position.z.toFixed(3), rot: +avatar.rotation.y.toFixed(3), sitY: +body.position.y.toFixed(3), lv, chair: dec.chair || '', seatZ: +(-7.2 + playerSeatOffset(lv)).toFixed(3) };
    },
    holdCam(px, py, pz, lx, ly, lz) {
      mode = 'hold'; camK = 24;
      camPosT.set(px, py, pz); camLookT.set(lx, ly, lz);
      camPos.copy(camPosT); camLook.copy(camLookT);
      labelsEl.style.display = 'none';
    },
    poke: pokeCam,
    idle() { mode = 'orbit'; labelsEl.style.display = 'none'; },
    intro(caption, opt = {}) {
      return new Promise(res => {
        // 低動態：略過 360 度環繞，直接從廣場跟拍位置走進大樓（約 3–4 秒）
        captionCb = caption; introResolve = res; introT = opt.low ? INTRO_WALK_AT : 0; captionStep = -1; introWalkOn = false; mode = 'circle'; introFreeze = null;
        if (!opt.low) { const p0 = introCamAt(0); camPos.set(p0.x, p0.y, p0.z); camLook.set(p0.lx, p0.ly, p0.lz); camPosT.copy(camPos); camLookT.copy(camLook); }
        avatar.position.set(OUT_POS.spawn.x, 0, OUT_POS.spawn.z); avatar.rotation.y = Math.PI; labelsEl.style.display = 'none';
        speed = 2.25;
      });
    },
    /** 本機截圖用：凍結進場時間 t（秒）；傳 null 解除。只在進場環繞中有效，不寫存檔。 */
    freezeIntro(t) {
      introFreeze = (t == null) ? null : Math.max(0, Math.min(Number(t) || 0, INTRO_WALK_AT - 0.001));
      if (introFreeze != null) { introT = introFreeze; const p = introCamAt(introT); camPosT.set(p.x, p.y, p.z); camLookT.set(p.lx, p.ly, p.lz); camPos.copy(camPosT); camLook.copy(camLookT); camera.position.copy(camPos); camera.lookAt(camLook); }
      return { introT, deg: introOrbitDeg(introT), mode };
    },
    introState() { return { mode, introT, deg: introOrbitDeg(Math.min(introT, INTRO_A_END)), walking: introWalkOn, pending: !!introResolve, avatar: { x: +avatar.position.x.toFixed(2), z: +avatar.position.z.toFixed(2) } }; },
    skipIntro() {
      introFreeze = null;
      const r = introResolve; introResolve = null; introWalkOn = false; path = []; onArrive = null;
      this.enterDirect(); r && r();
    },
    enterOutdoor() {
      if (hooks.floor && floorNow !== hooks.floor()) setFloorVisual(hooks.floor());
      path = []; onArrive = null; walkTargetId = null; speed = 2.6; introResolve = null;
      avatar.position.set(OUT_POS.spawn.x, 0, OUT_POS.spawn.z); avatar.rotation.y = Math.PI; faceTarget = Math.PI;
      if (hooks.outfit) applyOutfit(hooks.outfit());
      orbitYaw = 0;
      const narrow = innerWidth < 900;
      orbitPitch = narrow ? 0.50 : 0.46; orbitDist = narrow ? 17 : 14;
      mode = 'follow'; camK = 2.4;
      playCam(); camPos.copy(camPosT); camLook.copy(camLookT);
      camera.fov = fovFor(); camera.updateProjectionMatrix();
      camera.position.copy(camPos); camera.lookAt(camLook);
      labelsEl.style.display = '';
    },
    enterBuilding() {
      if (mode === 'intro' || mode === 'ride' || mode === 'orbit' || mode === 'circle' || mode === 'circle') return Promise.resolve(false);
      if (floorNow !== 'lobby') return Promise.resolve(false);
      speed = 5.2; mode = 'follow'; camK = 3.2;
      const spot = new THREE.Vector3(OUT_POS.lobbyStand.x, 0, OUT_POS.lobbyStand.z);
      return new Promise(res => {
        let done = false;
        const finish = (ok) => { if (done) return; done = true; faceTarget = 0; res(!!ok); };
        walkTo(routeTo(spot), () => finish(true));
        setTimeout(() => { if (done) return; avatar.position.copy(spot); path = []; onArrive = null; finish(true); }, 9000);
      });
    },
    exitToPlaza(stand) {
      if (mode === 'intro' || mode === 'ride' || mode === 'orbit' || mode === 'circle' || mode === 'circle') return Promise.resolve(false);
      if (floorNow !== 'lobby') return Promise.resolve(false);
      const z = (stand && stand.z) || OUT_POS.exitStand.z;
      const spot = new THREE.Vector3(0, 0, z);
      speed = 5.2; mode = 'follow'; camK = 3.2;
      return new Promise(res => {
        let done = false;
        const finish = (ok) => { if (done) return; done = true; faceTarget = 0; res(!!ok); };
        walkTo(routeTo(spot), () => finish(true));
        setTimeout(() => { if (done) return; avatar.position.copy(spot); path = []; onArrive = null; finish(true); }, 9000);
      });
    },
    enterDirect() {
      if (floorNow !== hooks.floor()) setFloorVisual(hooks.floor());
      path = []; onArrive = null; walkTargetId = null; speed = 2.6;
      avatar.position.set(0, 0, floorNow === 'lobby' ? -6.6 : -9); avatar.rotation.y = 0; faceTarget = 0;
      if (hooks.outfit) applyOutfit(hooks.outfit());
      overview(); camPos.copy(camPosT); camLook.copy(camLookT); labelsEl.style.display = '';
    },
    go(id) {
      if (mode === 'intro' || mode === 'ride' || mode === 'orbit' || mode === 'circle' || mode === 'circle') return Promise.resolve(false);
      if (id === 'ogate' || id === 'ogate_out') return this.exitToPlaza();
      if (id === 'ogate_in') return this.enterBuilding();
      const nid = hooks.stationNpc && hooks.stationNpc(id);
      if (nid) return this.goNpc(nid);
      const os = OUT_SPOTS[id];
      if (os && floorNow === 'lobby') {
        document.getElementById('panelClose') && document.getElementById('panelClose').click();
        walkTargetId = null; activeZone = id;
        speed = 4.6; mode = 'follow'; camK = 3.0;
        const spot = new THREE.Vector3(os.spot[0], 0, os.spot[1]);
        const already = avatar.position.distanceTo(spot) < 0.9;
        const gen = ++walkGen;
        return new Promise(res => {
          let done = false;
          const finish = () => {
            if (done) return; done = true;
            if (gen !== walkGen) { res(false); return; }
            faceTarget = Math.atan2(os.f[0], os.f[1]);
            setTimeout(() => { hooks.open(id); res(true); }, already ? 160 : 380);
          };
          if (already) { finish(); return; }
          walkTo(routeTo(spot), finish);
          setTimeout(() => { if (done) return; avatar.position.copy(spot); path = []; onArrive = null; finish(); }, 14000);
        });
      }
      const z = hooks.ZONES.find(z => z.id === id); if (!z || z.floor !== floorNow) return Promise.resolve(false);
      const sl = SLOT[z.slot]; if (!sl) return Promise.resolve(false);
      document.getElementById('panelClose').click();
      walkTargetId = null; activeZone = id;
      speed = 2.8; mode = 'follow'; camK = 2.2;
      const spot = new THREE.Vector3(sl.spot[0], 0, sl.spot[1]);
      const already = avatar.position.distanceTo(spot) < 0.85;
      const gen = ++walkGen;
      return new Promise(res => {
        let done = false;
        const finish = () => {
          if (done) return; done = true;
          if (gen !== walkGen) { res(false); return; }
          faceTarget = Math.atan2(sl.f[0], sl.f[1]);
          zoneCam(z.slot);
          if (z.slot === 'H') liftWant = 1;
          setTimeout(() => { hooks.open(id); res(true); }, already ? 160 : 380);
        };
        if (already) { finish(); return; }
        walkTo(routeTo(spot), finish);
        setTimeout(() => {
          if (done) return;
          avatar.position.copy(spot);
          path = []; onArrive = null;
          finish();
        }, 12000);
      });
    },
    setFloorNow(to) {
      setFloorVisual(to);
      const s = SLOT.H;
      path = []; onArrive = null; mode = 'follow'; activeZone = null;
      avatar.position.set(2.5, 0, -9.5);
      avatar.rotation.y = 0; faceTarget = 0;
      overview(); camPos.copy(camPosT); camLook.copy(camLookT);
      labelsEl.style.display = '';
    },
    arrive(id) {
      const z = (hooks.ZONES || []).find(z => z.id === id);
      if (!z || z.floor !== floorNow || !SLOT[z.slot]) return false;
      const sl = SLOT[z.slot];
      path = []; onArrive = null;
      avatar.position.set(sl.spot[0], 0, sl.spot[1]);
      faceTarget = Math.atan2(sl.f[0], sl.f[1]);
      avatar.rotation.y = faceTarget;
      activeZone = id;
      zoneCam(z.slot);
      if (id === 'weekboard' || id === 'leader' || id === 'reports') {
        camLookT.y = id === 'reports' ? 3.2 : 2.8;
        camPosT.y = Math.max(camPosT.y, 3.6);
      }
      camPos.copy(camPosT); camLook.copy(camLookT);
      labelsEl.style.display = '';
      mode = 'zone';
      return true;
    },
    ride(to, cb) {
      return new Promise(async res => {
        if (playerSitting) standUp();
        const s = SLOT.H; mode = 'follow'; activeZone = null; labelsEl.style.display = 'none';
        const wait = ms => new Promise(r => setTimeout(r, ms));
        const walkP = pts => new Promise(r => {
          speed = 2.6;
          let done = false;
          const finish = () => { if (done) return; done = true; r(); };
          walkTo(pts || [], finish);
          setTimeout(() => {
            if (done) return;
            const last = pts && pts.length ? pts[pts.length - 1] : null;
            if (last) avatar.position.copy(last);
            path = []; onArrive = null;
            finish();
          }, 8000);
        });
        if (avatar.position.distanceTo(new THREE.Vector3(s.spot[0], 0, s.spot[1])) > .3) await walkP(routeTo(new THREE.Vector3(s.spot[0], 0, s.spot[1])));
        zoneCam('H'); mode = 'ride'; liftWant = 1; await wait(500);
        await walkP([LIFT_IN]); faceTarget = 0; await wait(350);
        liftWant = 0; await wait(700);
        await cb.between();
        setFloorVisual(to); labelsEl.style.display = 'none';
        avatar.position.copy(LIFT_IN); avatar.rotation.y = 0; zoneCam('H'); mode = 'ride'; camPos.copy(camPosT); camLook.copy(camLookT);
        cb.after(); await wait(350);
        liftWant = 1; await wait(650);
        await walkP([new THREE.Vector3(s.spot[0], 0, s.spot[1]), new THREE.Vector3(2.5, 0, -9.5)]);
        liftWant = 0; faceTarget = 0; overview(); labelsEl.style.display = '';
        res();
      });
    },
    // 任務 NPC：floor 的 NPC 清單（pending＝進行中／未領，ready＝可領）；同一樓層重複呼叫只更新標記
    setNpcs(f, list) {
      const g = floors[f]; if (!g || !Array.isArray(list)) return;
      const ids = list.map(n => n.id).join('|'), prev = (npcData[f] || []).map(n => n.id).join('|');
      list.forEach((n, i) => { if (!npcMap[n.id]) { npcMap[n.id] = buildNpc(n, i, g, list); npcMap[n.id].floor = f; } npcMap[n.id].data = n; });
      npcData[f] = list.filter(n => npcMap[n.id]);
      if (f !== floorNow) return;
      if (ids !== prev) { buildLabels(); return; }
      labels.forEach(l => { if (!l.npc) return; const d = npcData[f].find(n => n.id === l.npc); if (d) l.el.innerHTML = npcLabelHTML(d); });
    },
    goNpc(id) {
      if (mode === 'intro' || mode === 'ride' || mode === 'orbit' || mode === 'circle') return Promise.resolve(false);
      const o = npcMap[id]; if (!o || o.floor !== floorNow) return Promise.resolve(false);
      document.getElementById('panelClose').click();
      const key = 'npc:' + id; activeZone = key; walkTargetId = id;
      const { spot } = npcSpot(o), np = o.root.position;
      speed = 2.8; mode = 'follow'; camK = 2.2;
      const already = avatar.position.distanceTo(spot) < 0.85;
      const gen = ++walkGen;
      return new Promise(res => {
        let done = false;
        const finish = () => {
          if (done) return; done = true;
          if (gen !== walkGen) { res(false); return; }
          walkTargetId = null;
          faceTarget = Math.atan2(np.x - spot.x, np.z - spot.z);
          npcCam(o);
          setTimeout(() => { hooks.openNpc && hooks.openNpc(id); res(true); }, already ? 160 : 380);
        };
        if (already) { finish(); return; }
        walkTo(routeTo(spot), finish);
        setTimeout(() => {
          if (done) return;
          avatar.position.copy(spot);
          path = []; onArrive = null;
          finish();
        }, 12000);
      });
    },
    npcScreen(id) { // 測試用：NPC 頭頂在畫面上的座標
      const o = npcMap[id]; if (!o || o.floor !== floorNow) return null;
      const v = o.root.position.clone().setY(1.3).project(camera);
      return { x: (v.x * .5 + .5) * innerWidth, y: (-v.y * .5 + .5) * innerHeight, onScreen: v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 };
    },
    npcCue(id) { // 測試用：任務「！」與距離
      const o = npcMap[id]; if (!o || o.floor !== floorNow) return null;
      const d = (npcData[floorNow] || []).find(n => n.id === id) || o.data || {};
      return { visible: !!o.mark.visible, pending: !!d.pending, ready: !!d.ready, walkTarget: walkTargetId === id, dist: avatar.position.distanceTo(o.root.position) };
    },
    npcInfo(id) { // 測試用：坐姿與座標
      const o = npcMap[id]; if (!o || o.floor !== floorNow) return null;
      const p = o.root.position, d = o.data || {};
      return { sit: !!o.sit, sitY: o.sitY || 0, pose: d.pose || '', x: +p.x.toFixed(3), z: +p.z.toFixed(3), rot: o.root.rotation.y, face: d.face };
    },
    // 休閒用：沿既有路徑（routeTo）用走路動畫走到戶外指定位置，不瞬移、不設逾時傳送
    walkLeisureTo(x, z, face) {
      if (mode === 'intro' || mode === 'ride' || mode === 'orbit' || mode === 'circle') return Promise.resolve(false);
      if (playerSitting) standUp();
      const spot = new THREE.Vector3(x, 0, z);
      const gen = ++walkGen;
      walkTargetId = null; activeZone = null;
      speed = 4.6; mode = 'follow'; camK = 3.0;
      return new Promise(res => {
        let done = false;
        const finish = (ok) => {
          if (done) return; done = true;
          clearInterval(watch);
          if (ok && face != null && isFinite(face)) faceTarget = face;
          res(!!ok);
        };
        const watch = setInterval(() => {
          if (done) return;
          if (gen !== walkGen) { finish(false); return; }
          // 路徑被玩家操作或其他移動取消：視為沒走到，不補傳送
          if (!path.length && avatar.position.distanceTo(spot) > 0.12) finish(false);
        }, 200);
        if (avatar.position.distanceTo(spot) < 0.12) { finish(true); return; }
        const pts = routeTo(spot);
        if (!pts.length) pts.push(spot);
        walkTo(pts, () => finish(gen === walkGen));
      });
    },
    placeAvatar(x, z, rot) { // 測試用：把玩家放到指定位置再拍照
      path = []; onArrive = null; walkTargetId = null;
      avatar.position.set(x, 0, z);
      if (rot != null && isFinite(rot)) { avatar.rotation.y = rot; faceTarget = rot; }
    },
    deskDecor() { // 測試用：讀玩家工位上的小擺設
      const host = zoneObj.desk;
      const m = host && host.children.find(c => c.userData && c.userData.deskModel);
      const d = m && m.userData && m.userData.decor;
      return { chair: (d && d.chair) || '', owned: (d && Array.isArray(d.owned) ? d.owned.slice() : []) };
    },
    onPanel(open, id) {
      panelOpen = open;
      if (!open) { activeZone = null; liftWant = 0; if (mode === 'zone') overview(); }
    },
    setRank(i, name) { drawInd(name); },
    refresh(info) { refresh(info); }, directoryLabels() { return (lastInfo && lastInfo.floors || []).map(f => ({ num: f.num, name: f.name, open: !!f.open, here: !!f.here, label: f.here ? '你在這裡' : f.open ? '已開放' : f.status })); },
    setLowMotion(on, tier) { if (outdoor) outdoor.applyTier(tier || detectFxTier(!!on), !!on); if (beauty && beauty.setLedAnim) beauty.setLedAnim(!on && (tier || detectFxTier(!!on)) !== 'low'); },
    setTickerOffset(x) { if (beauty && beauty.setTickerOffset) beauty.setTickerOffset(x); },
    getTickerSnapshot() { return beauty && beauty.getTickerSnapshot ? beauty.getTickerSnapshot() : []; },
    setSkyMood(mood) { if (outdoor) outdoor.applySky(mood, { skyMat: outdoorSky && outdoorSky.material, fog: scene.fog, hemi: hemiL, moon, renderer }); },
    setPathStep(i) { if (outdoor) outdoor.setPathStep(i); },
    setFireworks(on) { if (outdoor) outdoor.setFireworks(!!on); },
    isOutdoor() { return floorNow === 'lobby' && isOutdoorPos(avatar.position, floorNow); },
    outdoorPos() { return { x: +avatar.position.x.toFixed(3), z: +avatar.position.z.toFixed(3), mode, floor: floorNow }; },
    plazaInfo() {
      const g = outdoor && outdoor.group;
      if (!g) return { ok: false };
      let hiddenBy = null, n = g;
      while (n) { if (n.visible === false) { hiddenBy = n.name || n.type; break; } n = n.parent; }
      const props = {};
      ['obboard', 'obscreen', 'ofountain', 'omail'].forEach(id => {
        const o = g.getObjectByName(id);
        if (!o) { props[id] = { ok: false }; return; }
        let vis = true, p = o;
        while (p) { if (p.visible === false) { vis = false; break; } p = p.parent; }
        const meshes = [];
        o.traverse(c => { if (c.isMesh) meshes.push(1); });
        props[id] = { ok: true, vis, meshes: meshes.length, x: +o.position.x.toFixed(2), z: +o.position.z.toFixed(2) };
      });
      return { ok: true, groupVisible: !!g.visible, hiddenBy, childCount: g.children.length, props };
    },
    previewIntro(t) {
      const p = introCamAt(t);
      api.holdCam(p.x, p.y, p.z, p.lx, p.ly, p.lz);
      camPos.copy(camPosT); camLook.copy(camLookT);
      camera.position.copy(camPos); camera.lookAt(camLook);
      return { t, x: p.x, y: p.y, z: p.z, lx: p.lx, ly: p.ly, lz: p.lz };
    },
    enterWalkStats() {
      const from = { x: avatar.position.x, y: 0, z: avatar.position.z };
      const target = { x: OUT_POS.lobbyStand.x, y: 0, z: OUT_POS.lobbyStand.z };
      const pts = routeOutdoor(from, target);
      let dist = 0, px = from.x, pz = from.z;
      pts.forEach(q => { dist += Math.hypot(q.x - px, q.z - pz); px = q.x; pz = q.z; });
      return { dist: +dist.toFixed(2), speedEnter: 5.2, expectSec: +(dist / 5.2).toFixed(2), oldSec: +(dist / 2.8).toFixed(2), pts: pts.map(q => [+q.x.toFixed(1), +q.z.toFixed(1)]) };
    },
    celebrate(kind) {
      if (kind === 'checkin') { jumpT = .6; burst(new THREE.Vector3(-7.2, 1.8, -3.2)); }
      if (kind === 'fortune') { shakeT = 1.0; }
    },
    dispose() {
      clearInterval(ukTimer);
      cancelAnimationFrame(raf); removeEventListener('resize', onResize);
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('wheel', onWheel);
      removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onUp);
      removeEventListener('keydown', onKey); removeEventListener('keyup', onKey);
      document.removeEventListener('visibilitychange', onVis);
      labelsEl.innerHTML = ''; labelsEl.style.display = '';
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      disposables.forEach(d => d.dispose && d.dispose()); env.dispose(); pmrem.dispose();
      composer && composer.dispose && composer.dispose();
      renderer.renderLists.dispose(); renderer.dispose();
      const ctx = canvas.getContext('webgl2') || canvas.getContext('webgl'); ctx && ctx.clear && ctx.clear(ctx.COLOR_BUFFER_BIT);
    },
  };

  /* ---------- 金幣粒子 ---------- */
  const coins = []; let shakeT = 0;
  const coinGeo = keep(new THREE.CylinderGeometry(.14, .14, .04, 12)), coinMat = glow(C.gold, 1.8);
  function burst(p) { for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(coinGeo, coinMat); m.position.copy(p); m.userData.v = new THREE.Vector3((Math.random() - .5) * 3, 3 + Math.random() * 3, (Math.random() - .5) * 3); m.userData.t = 1.4; scene.add(m); coins.push(m); } }

  /* ---------- 特效後製與戶外佈景（v4） ---------- */
  let composer = null, bloomOn = false;
  let beauty = null;
  try {
    beauty = await installBeautyFx({
      scene, renderer, camera, pmrem, env,
      streetClassic, cityGroup, tower, hall, floorMat,
      moon, hubLight, backL, backR, entL,
      isDesk, isCyber: CYBER, keep,
      avatar, body, head,
    });
    composer = beauty.composer;
    window.__niumaBeauty = beauty;
    bloomOn = !!composer;
    if (outdoor && outdoor.group) outdoor.group.visible = true;
  } catch (e) {
    console.warn('特效層載入失敗，退回原後製', e);
    beauty = null;
    if (isDesk) {
      try {
        const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
          import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/RenderPass.js'),
          import('three/addons/postprocessing/UnrealBloomPass.js'), import('three/addons/postprocessing/OutputPass.js')]);
        composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
        composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), .6, .5, .9)); composer.addPass(new OutputPass());
        composer.setSize(innerWidth, innerHeight); bloomOn = true;
      } catch (e2) { console.warn('光暈關閉', e2); }
    }
  }

  /* ---------- 互動（拖曳環繞、滾輪／雙指縮放、點地走路） ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let downAt = null;
  const onDown = e => {
    if (e.target.closest && e.target.closest('#joy,#zonePrompt,#panel,#dock,#hud,#bakTip')) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    downAt = [e.clientX, e.clientY]; didDrag = false;
    yawVel = 0; pitchVel = 0; lastMoveMs = performance.now();
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };
  const onMove = e => {
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (mode === 'intro' || mode === 'ride' || mode === 'orbit' || mode === 'circle') return;
    if (pointers.size === 2 && pinch0) {
      const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      { const o = isOutNow(); orbitDist = Math.max(o ? OUT_DIST_MIN : ORBIT_DIST_MIN, Math.min(o ? OUT_DIST_MAX : ORBIT_DIST_MAX, orbitDist * (pinch0 / Math.max(20, d)))); } pinch0 = d; didDrag = true; pokeCam(); if (mode === 'zone') mode = 'follow'; if (mode === 'sit') standUp(); return;
    }
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    if (Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8) {
      didDrag = true; orbitDragging = true; pokeCam();
      const outDrag = isOutNow();
      const touch = e.pointerType === 'touch' || e.pointerType === 'pen';
      const yawK = outDrag ? (touch ? 0.0135 : 0.0095) : 0.0055;
      const pitchK = outDrag ? (touch ? 0.0085 : 0.006) : 0.004;
      const dYaw = -dx * yawK;
      orbitYaw += dYaw;
      const pBefore = orbitPitch;
      if (outDrag) orbitPitch = Math.max(-0.12, Math.min(1.25, orbitPitch + dy * pitchK));
      else orbitPitch = Math.max(0.16, Math.min(1.15, orbitPitch + dy * 0.004));
      if (outDrag) {
        const nowMs = performance.now();
        const dtm = Math.max(0.008, (nowMs - lastMoveMs) / 1000);
        lastMoveMs = nowMs; lastDragMs = nowMs;
        yawVel = yawVel * 0.55 + (dYaw / dtm) * 0.45;
        pitchVel = pitchVel * 0.55 + ((orbitPitch - pBefore) / dtm) * 0.45;
      }
      if (mode === 'zone') mode = 'follow';
    }
  };
  const onUp = e => {
    pointers.delete(e.pointerId); orbitDragging = pointers.size > 0; if (pointers.size < 2) pinch0 = 0;
    if (!orbitDragging) {
      // 停住超過 90ms 才放開＝不要慣性；快速甩動才滑行
      if (performance.now() - lastDragMs > 90) { yawVel = 0; pitchVel = 0; }
      yawVel = Math.max(-7, Math.min(7, yawVel));
      pitchVel = Math.max(-2.5, Math.min(2.5, pitchVel));
    }
    if (e.type !== 'pointerup' && e.type !== 'pointercancel') return;
    if (!downAt) return;
    const tap = !didDrag && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) <= 8;
    downAt = null; didDrag = false;
    if (!tap || mode === 'intro' || mode === 'ride' || mode === 'orbit' || mode === 'circle') return;
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    try {
      if (window.__niumaXmas && typeof window.__niumaXmas.pick === 'function') {
        const xr = window.__niumaXmas.pick(ray);
        if (xr) return;
      }
      if (window.__niumaLeisure && typeof window.__niumaLeisure.pick === 'function') {
        const lr = window.__niumaLeisure.pick(ray);
        if (lr) return;
      }
    } catch (err) { /* ignore */ }
    const cand = hitBoxes.filter(h => h.userData.active).concat(npcHits.filter(h => h.userData.fg === floors[floorNow]));
    const hit = ray.intersectObjects(cand, false)[0];
    const adHit = ray.intersectObjects(ukMeshes.filter(m => { for (let o = m; o; o = o.parent) if (!o.visible) return false; return true; }), false)[0];
    if (adHit && (!hit || adHit.distance < hit.distance)) { dispatchEvent(new CustomEvent('niuma-ad', { detail: adHit.object.userData.uk })); return; }
    if (hit) return hit.object.userData.npc ? api.goNpc(hit.object.userData.npc) : api.go(hit.object.userData.zone);
    const fh = ray.intersectObject(fl)[0];
    if (fh) { document.getElementById('panelClose').click(); mode = 'follow'; activeZone = null; walkTargetId = null; const p = clampAvatar(fh.point.clone().setY(0)); walkTo([p], () => overview()); }
    else if (floorNow === 'lobby' && isOutdoorPos(avatar.position, floorNow)) {
      // 戶外地面不是大廳地板 fl，點地要打在 y=0 平面才能走過去
      const groundPt = new THREE.Vector3();
      if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), groundPt)) {
        const pc = document.getElementById('panelClose'); if (pc) pc.click();
        mode = 'follow'; activeZone = null; walkTargetId = null;
        const dest = clampAvatar(groundPt.clone().setY(0));
        const route = routeOutdoor(avatar.position, dest) || [];
        const pts = route.map(o => new THREE.Vector3(o.x, 0, o.z));
        if (!pts.length) pts.push(dest);
        walkTo(pts);
      }
    }
  };
  const onWheel = e => {
    if (mode === 'intro' || mode === 'ride' || mode === 'orbit' || mode === 'circle') return;
    e.preventDefault(); { const o = isOutNow(); orbitDist = Math.max(o ? OUT_DIST_MIN : ORBIT_DIST_MIN, Math.min(o ? OUT_DIST_MAX : ORBIT_DIST_MAX, orbitDist + e.deltaY * (o ? 0.02 : 0.01))); } pokeCam(); if (mode === 'zone') mode = 'follow'; if (mode === 'sit') standUp();
  };
  const onKey = e => {
    if (e.isComposing || e.keyCode === 229) return;
    const tgt = e.target;
    if (tgt && (tgt.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(tgt.tagName) || (tgt.closest && tgt.closest('input,textarea,select,[contenteditable="true"]')))) return;
    const k = KEYMAP[e.code]; if (!k) return;
    if (e.type === 'keydown') { held.add(k); pokeCam(); e.preventDefault(); } else held.delete(k);
  };
  canvas.addEventListener('pointerdown', onDown);
  addEventListener('pointermove', onMove);
  addEventListener('pointerup', onUp); addEventListener('pointercancel', onUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  addEventListener('keydown', onKey); addEventListener('keyup', onKey);
  const onResize = () => {
    camera.aspect = innerWidth / innerHeight; camera.fov = fovFor(); camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false); composer && composer.setSize(innerWidth, innerHeight);
    if (mode === 'overview') overview();
  };
  addEventListener('resize', onResize); onResize();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); hooks.fallback('立體畫面中斷，已切換為省電平面版'); }, { once: true });

  /* ---------- 效能監控：太慢就降級，再慢就切平面版 ----------
     降級只關光暈、降解析度；色調（grade）仍走 composer，避免顏色永久變淡。
     FPS 回升時恢復光暈與解析度。 */
  let fpsFrames = 0, fpsTime = 0, fpsLevel = 0, fpsWarm = 0, visible = true;
  const onVis = () => { visible = !document.hidden; fpsFrames = 0; fpsTime = 0; };
  document.addEventListener('visibilitychange', onVis);
  function applyFpsLevel(level) {
    fpsLevel = level;
    const hasBeautyBloom = !!(beauty && beauty.bloom);
    if (level === 0) {
      if (hasBeautyBloom) beauty.bloom.enabled = true;
      bloomOn = !!composer;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, dprCap));
    } else if (level === 1) {
      if (hasBeautyBloom) {
        beauty.bloom.enabled = false;
        bloomOn = true; /* 仍走 composer，保留調色 */
      } else {
        bloomOn = false; /* 無 beauty 的舊後製：只能整組關掉 */
      }
      renderer.setPixelRatio(1);
    } else {
      if (hasBeautyBloom) {
        beauty.bloom.enabled = false;
        bloomOn = true;
      } else {
        bloomOn = false;
      }
      renderer.setPixelRatio(.75);
    }
    renderer.setSize(innerWidth, innerHeight, false);
    if (composer) composer.setSize(innerWidth, innerHeight);
    if (beauty && beauty.grade && beauty.grade.uniforms && beauty.grade.uniforms.uRes) {
      const _sz = new THREE.Vector2();
      renderer.getDrawingBufferSize(_sz);
      beauty.grade.uniforms.uRes.value.copy(_sz);
    }
  }
  function perf(dt) {
    if (!hooks.autoFallback || !visible) return;
    fpsWarm += dt; if (fpsWarm < 2) return;
    fpsFrames++; fpsTime += dt;
    if (fpsTime >= 3) {
      const fps = fpsFrames / fpsTime; fpsFrames = 0; fpsTime = 0;
      if (fps < 26 && fpsLevel === 0) applyFpsLevel(1);
      else if (fps < 24 && fpsLevel === 1) applyFpsLevel(2);
      else if (fps < 18 && fpsLevel === 2) { fpsLevel = 3; hooks.fallback('偵測到畫面不順，已自動切換為省電平面版'); }
      else if (fps >= 30 && fpsLevel === 1) applyFpsLevel(0);
      else if (fps >= 28 && fpsLevel === 2) applyFpsLevel(1);
    }
  }
  /* 本機預覽／截圖：強制效能檔（0 滿配、1 關光暈 DPR1、2 DPR0.75），不寫存檔 */
  api.setPerfLevel = (n) => applyFpsLevel(Math.max(0, Math.min(2, n | 0)));
  api.getPerfLevel = () => fpsLevel;

  /* ---------- 主迴圈 ---------- */
  const clock = new THREE.Clock(); let raf = 0, screenT = 0;
  const tmp = new THREE.Vector3(), lerpAng = (a, b, k) => { let d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return a + d * k; };
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function caption(i, t) { if (captionStep < i) { captionStep = i; captionCb && captionCb(t); } }
  function stepFrame() {
    const rawDt = clock.getDelta(); const dt = Math.min(rawDt, .05); const moveDt = Math.min(rawDt, .10); tAll += dt; perf(dt); FX.t.value = tAll;
    scan.position.z = -((tAll * 3) % (D + 2)) + 1; liftBeam.scale.y = 1 + Math.sin(tAll * 2.4) * .04;
    // 小人移動
    let moving = false;
    if (path.length && mode !== 'intro' && mode !== 'ride' && mode !== 'orbit') {
      let mx = steerX, mz = steerY;
      if (held.has('u')) mz += 1; if (held.has('d')) mz -= 1; if (held.has('r')) mx += 1; if (held.has('l')) mx -= 1;
      if (Math.hypot(mx, mz) > .08) cancelAutoWalk();
    }
    if (path.length) {
      const tgt = path[0]; tmp.subVectors(tgt, avatar.position); tmp.y = 0; const d = tmp.length();
      if (d < .05) { path.shift(); if (!path.length) { const cb = onArrive; onArrive = null; cb && cb(); } }
      else { moving = true; const step = Math.min(d, speed * moveDt); avatar.position.addScaledVector(tmp.normalize(), step); avatar.rotation.y = lerpAng(avatar.rotation.y, Math.atan2(tmp.x, tmp.z), 1 - Math.exp(-moveDt * 12)); faceTarget = null; }
    } else if (mode !== 'intro' && mode !== 'ride' && mode !== 'orbit' && mode !== 'sit') {
      let ix = steerX, iz = steerY;
      if (held.has('u')) iz += 1; if (held.has('d')) iz -= 1; if (held.has('r')) ix += 1; if (held.has('l')) ix -= 1;
      const len = Math.hypot(ix, iz);
      if (len > .08) {
        pokeCam(); const n = Math.min(1, len); ix /= len; iz /= len;
        const fwdX = -Math.sin(orbitYaw), fwdZ = -Math.cos(orbitYaw), rightX = Math.cos(orbitYaw), rightZ = -Math.sin(orbitYaw);
        const dx = (fwdX * iz + rightX * ix) * 2.8 * moveDt * n, dz = (fwdZ * iz + rightZ * ix) * 2.8 * moveDt * n;
        avatar.position.x += dx; avatar.position.z += dz; clampAvatar(avatar.position);
        avatar.rotation.y = lerpAng(avatar.rotation.y, Math.atan2(dx, dz), 1 - Math.exp(-dt * 12));
        moving = true; faceTarget = null; if (mode === 'zone') mode = 'follow';
      } else if (faceTarget !== null) avatar.rotation.y = lerpAng(avatar.rotation.y, faceTarget, 1 - Math.exp(-dt * 8));
    } else if (faceTarget !== null) avatar.rotation.y = lerpAng(avatar.rotation.y, faceTarget, 1 - Math.exp(-dt * 8));
    if (hooks.nearZone && mode !== 'intro' && mode !== 'ride' && mode !== 'orbit' && mode !== 'circle') {
      let best = null, bd = 2.05;
      (hooks.ZONES || []).forEach(z => { if (z.floor !== floorNow) return; const s = SLOT[z.slot]; if (!s) return; const d = Math.hypot(avatar.position.x - s.spot[0], avatar.position.z - s.spot[1]); if (d < bd) { bd = d; best = z; } });
      if (floorNow === 'lobby') {
        Object.entries(OUT_SPOTS).forEach(([id, os]) => {
          const d = Math.hypot(avatar.position.x - os.spot[0], avatar.position.z - os.spot[1]);
          if (d < bd) { bd = d; best = { id, name: os.name, outdoor: true, floor: 'lobby' }; }
        });
        // 門口進出提示
        if (isNearDoor(avatar.position)) {
          const goingIn = isOutdoorPos(avatar.position, 'lobby') || avatar.position.z > 0.4;
          const gid = goingIn ? 'ogate_in' : 'ogate_out';
          const d = Math.hypot(avatar.position.x, avatar.position.z - 4.5);
          if (d < 3.2) { best = { id: gid, name: goingIn ? '走進大樓' : '走回戶外', outdoor: true, floor: 'lobby' }; }
        }
      }
      const id = best && best.id; if (id !== lastNear) { lastNear = id; hooks.nearZone(best); }
    }
    if (playerSitting) {
      moving = false; applyPlayerSitPose();
    } else {
    walkPhase += dt * (moving ? speed * 3.6 : 0);
    const sw = moving ? Math.sin(walkPhase) : 0;
    legs[0].rotation.x = sw * .65; legs[1].rotation.x = -sw * .65;
    arms[0].rotation.x = -sw * .55; arms[1].rotation.x = sw * .55;
    if (waveT > 0) { waveT -= dt; arms[0].rotation.z = -2.5 + Math.sin(tAll * 14) * .35; } else arms[0].rotation.z *= .85;
    body.position.y = moving ? Math.abs(Math.sin(walkPhase)) * .07 : Math.sin(tAll * 2) * .012;
    head.rotation.z = moving ? Math.sin(walkPhase) * .05 : 0;
    if (jumpT > 0) { jumpT -= dt; body.position.y += Math.sin((1 - jumpT / .6) * Math.PI) * .6; }
    }
    // 門
    const near = floorNow === 'lobby' && avatar.position.z < 6.5 && avatar.position.z > -3.2 ? 1 : 0;
    doorOpen += (near - doorOpen) * (1 - Math.exp(-dt * 5));
    doorL.position.x = -.8 - doorOpen * 1.55; doorR.position.x = .8 + doorOpen * 1.55;
    liftOpen += (liftWant - liftOpen) * (1 - Math.exp(-dt * 6));
    liftL.position.x = 6.65 - liftOpen * 1.0; liftR.position.x = 7.75 + liftOpen * 1.0;
    // 裝飾動畫
    beams.forEach((b, i) => { b.rotation.z = Math.sin(tAll * .35 + i * 2) * .35 + (i ? -.15 : .15); b.rotation.x = Math.cos(tAll * .3 + i) * .2; });
    drones.forEach((d, i) => { const a = tAll * (.25 + i * .07) + i * 2.1, r = 16 + i * 4; d.position.set(Math.cos(a) * r, 22 + i * 12 + Math.sin(tAll + i) * 1.5, -8.2 + Math.sin(a) * r); });
    if (CYBER && streetCyber.visible) {
      if (cyberFX.rainArr) {
        const arr = cyberFX.rainArr;
        for (let i = 0; i < cyberFX.rainN; i++) { arr[i * 3 + 1] -= (8 + (i % 5)) * dt; if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 26 + Math.random() * 6; }
        cyberFX.rainGeo.attributes.position.needsUpdate = true;
      }
      if ((tAll * 4 | 0) !== ((tAll - dt) * 4 | 0)) cyberFX.boards.forEach(tx => { const cs = tx.userData.cs; if (!cs) return; const last = cs[cs.length - 1]; cs.push(Math.max(80, Math.min(240, last + Math.sin(tAll * 1.3 + cs.length) * 8 + (Math.random() - .5) * 10))); cs.shift();
        const ctx = tx._g, w = 512, h = 320; ctx.fillStyle = 'rgba(8,2,20,.88)'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(62,242,255,.7)'; ctx.lineWidth = 3; ctx.strokeRect(6, 6, w - 12, h - 12);
        ctx.strokeStyle = 'rgba(255,77,230,.5)'; ctx.lineWidth = 1; ctx.strokeRect(14, 14, w - 28, h - 28);
        const slot = (w - 40) / cs.length;
        for (let i = 0; i < cs.length; i++) { const o = i ? cs[i - 1] : cs[i], c = cs[i], up = c >= o; ctx.fillStyle = up ? '#ff4de6' : '#3ef2ff'; const top = Math.min(o, c), bot = Math.max(o, c); ctx.fillRect(24 + i * slot + slot * .28, top, slot * .44, Math.max(4, bot - top)); ctx.fillRect(24 + i * slot + slot * .48, top - 12, 2, (bot - top) + 24); }
        tx.needsUpdate = true;
      });
      if (cyberFX.ticker) {
        const ctx = cyberFX.ticker._g, w = 1024, h = 128; ctx.fillStyle = '#0a0416'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#ff4de6'; ctx.fillRect(0, 0, w, 4); ctx.fillRect(0, h - 4, w, 4);
        const marks = ['▲', '▼', '◆', '▲', '▼', '◆']; ctx.font = `900 64px ${FONT}`; ctx.textBaseline = 'middle';
        const off = (tAll * 80) % 280;
        for (let i = -1; i < 12; i++) { const ch = marks[(i + 6) % 6]; ctx.fillStyle = ch === '▲' ? '#ff4de6' : ch === '▼' ? '#3ef2ff' : '#c890ff'; ctx.fillText(ch, i * 140 - off + 40, h / 2); }
        cyberFX.ticker.needsUpdate = true;
      }
      cyberFX.vents.forEach((s, i) => { s.position.y = 1.0 + (tAll * .4 + i) % 1.2; s.material.opacity = .12 + Math.sin(tAll * 2 + i) * .08; });
      cyberFX.trails.forEach((tr, i) => { const a = tAll * (.35 + i * .05) + tr.userData.ph, r = 20 + i * 3; tr.position.set(Math.cos(a) * r, 14 + i * 3 + Math.sin(tAll * 2 + i), 8 + Math.sin(a) * r * .4); tr.rotation.y = a + 1.2; });
      if (logoMesh) logoMesh.scale.setScalar(1 + Math.sin(tAll * 2) * .02);
    }
    beacon.material.color.setRGB(3 * (0.4 + 0.6 * (Math.sin(tAll * 3) > .6)), .3, .5);
    spine.color.setRGB(.4, 1.8 + Math.sin(tAll * 2) * .6, 2 + Math.sin(tAll * 2) * .6);
    ring.rotation.z += dt * .2;
    f5Rings.forEach((r, i) => { r.rotation.x = tAll * (.5 + i * .3); r.rotation.y = tAll * (.4 - i * .2); });
    if (floorNow === 'f8') { acFX.cards.forEach((c, i) => { c.rotation.y = Math.sin(tAll * .8 + i) * .45; c.position.y = 1.45 + Math.sin(tAll * 1.6 + i) * .06; }); acFX.rings.forEach((r, i) => { r.rotation.z += dt * (.6 + i * .05); }); }
    if (floorNow === 'f6') {
      labFX.knobs.forEach(k => { k.m.position.z = 1.7 + Math.sin(tAll * .8 + k.ph) * .32; });
      labFX.holos.forEach((h, i) => { h.rotation.y += dt * (.8 + i * .1); h.rotation.x += dt * .4; h.position.y += Math.sin(tAll * 2 + i) * .002; });
      if (labFX.ring) labFX.ring.rotation.y += dt * .25;
    }
    ['guide', 'cta5'].forEach(id => { const gz = zoneObj[id]; if (gz && gz.userData.spin) { gz.userData.spin.rotation.y += dt * 1.2; gz.userData.spin.position.y = 1.9 + Math.sin(tAll * 2) * .08; } });
    zoneObj.guess.userData.arrows[0].position.y = 1.7 + Math.sin(tAll * 2) * .12; zoneObj.guess.userData.arrows[1].position.y = 1.5 - Math.sin(tAll * 2) * .12;
    zoneObj.guess.userData.arrows.forEach(a => a.rotation.y += dt);
    if (shakeT > 0) { shakeT -= dt; zoneObj.fortune.userData.shake.rotation.x = Math.sin(tAll * 50) * .05 * shakeT; }
    Object.entries(zoneObj).forEach(([id, g]) => { const r = g.userData.ring; if (r) { r.material.opacity = id === activeZone ? .9 : .28 + Math.sin(tAll * 3) * .12; r.scale.setScalar(id === activeZone ? 1 + Math.sin(tAll * 6) * .06 : 1); } });
    for (let i = coins.length - 1; i >= 0; i--) { const c = coins[i]; c.userData.t -= dt; c.userData.v.y -= 9 * dt; c.position.addScaledVector(c.userData.v, dt); c.rotation.x += dt * 8; if (c.userData.t <= 0) { scene.remove(c); coins.splice(i, 1); } }
    screenT += dt; if (screenT > .25) { screenT = 0; if (floorNow === 'f6') labFX.screens.forEach(t => drawLabScreen(t, tAll)); else (floorNow === 'insider' ? liveScreens : publicScreens).forEach(t => drawScreen(t, tAll)); }
    // 鏡頭
    if (mode === 'orbit') {
      const p = orbitAt(tAll);
      camPosT.set(p.x, p.y, p.z); camLookT.set(ORBIT_LOOK.x, ORBIT_LOOK.y, ORBIT_LOOK.z); camK = 1.2;
    } else if (mode === 'circle') {
      introT = introFreeze != null ? introFreeze : introT + dt;
      const capAt = [[0, '環繞史塔金融大樓'], [INTRO_A_END, '戶外廣場可以散步'], [INTRO_WALK_AT, '走進大樓']];
      capAt.forEach(([tt, tx], i) => { if (introT >= tt) caption(i + 1, tx); });
      if (introT < INTRO_WALK_AT) {
        const p = introCamAt(introT);
        camPosT.set(p.x, p.y, p.z); camLookT.set(p.lx, p.ly, p.lz); camK = introFreeze != null ? 60 : 14;
      } else {
        if (avatar.position.z < -.5) caption(4, '歡迎來到交易大廳');
        if (!introWalkOn) {
          introWalkOn = true;
          path = []; onArrive = null;
          avatar.position.set(OUT_POS.spawn.x, 0, OUT_POS.spawn.z); avatar.rotation.y = Math.PI;
          speed = 5.2;
          const spot = new THREE.Vector3(OUT_POS.lobbyStand.x, 0, OUT_POS.lobbyStand.z);
          const finishIn = () => {
            if (!introResolve) return;
            const r = introResolve; introResolve = null; introWalkOn = false;
            path = []; onArrive = null;
            avatar.position.copy(spot); avatar.rotation.y = 0; faceTarget = 0;
            orbitYaw = 0; orbitPitch = 0.48; orbitDist = 8; mode = 'follow'; camK = 3.2;
            playCam(); camPos.copy(camPosT); camLook.copy(camLookT);
            camera.position.copy(camPos); camera.lookAt(camLook);
            labelsEl.style.display = '';
            setTimeout(r, 160);
          };
          walkTo(routeTo(spot), finishIn);
          setTimeout(() => { if (introResolve) { avatar.position.copy(spot); path = []; onArrive = null; finishIn(); } }, 9000);
        }
        const out = isOutdoorPos(avatar.position, floorNow);
        orbitYaw = 0; orbitPitch = out ? 0.45 : 0.48; orbitDist = out ? 10 : 8;
        playCam(); camK = 3.4;
      }
    } else if (mode === 'intro') {
      const freeze = null;
      introT = (freeze != null) ? freeze : introT + dt;
      if (beauty && beauty.driveIntro(introT, { camPos, camLook, camPosT, camLookT, camera, caption: (text) => { if (captionCb && text) captionCb(text); } })) {
        camK = 24;
        if (beauty.placeAvatarOnPath) beauty.placeAvatarOnPath(introT, avatar);
        if (freeze == null && beauty.shouldStartWalk && beauty.shouldStartWalk(introT)) {
          speed = 2.25; walkTo([new THREE.Vector3(0, 0, -6.6)], () => { faceTarget = 0; waveT = 1.4; });
        }
      } else {
        caption(1, '牛馬準時上班中…');
        if (doorOpen > .2) caption(2, '感應門開啟');
        if (avatar.position.z < -.5) caption(3, '歡迎來到交易大廳');
        camPosT.set(avatar.position.x + .8, 2.8, avatar.position.z + 5.2); camLookT.set(avatar.position.x, 1.5, avatar.position.z - 4); camK = 3.5;
        if (freeze == null && beauty && beauty.shouldStartWalk && beauty.shouldStartWalk(introT)) {
          speed = 2.25; walkTo([new THREE.Vector3(0, 0, -6.6)], () => { faceTarget = 0; waveT = 1.4; });
        }
        if (!path.length && waveT < .2 && introResolve) { const r = introResolve; introResolve = null; overview(); labelsEl.style.display = ''; setTimeout(r, 200); }
      }
    } else if (mode === 'sit') {
      sitCam();
    } else if (mode === 'follow' || mode === 'overview') {
      if (!panelOpen && !orbitDragging && Math.hypot(steerX, steerY) < .08 && !held.size && !path.length) {
        orbitIdle += dt; if (orbitIdle > 4 && !isOutNow()) orbitYaw += 0.18 * dt;
      } else pokeCam();
      if (isOutNow() && !orbitDragging && (Math.abs(yawVel) > 0.01 || Math.abs(pitchVel) > 0.01)) {
        orbitYaw += yawVel * dt;
        orbitPitch = Math.max(-0.12, Math.min(1.25, orbitPitch + pitchVel * dt));
        const damp = Math.exp(-dt * 3.2);
        yawVel *= damp; pitchVel *= damp;
        if (Math.abs(yawVel) <= 0.01) yawVel = 0;
        if (Math.abs(pitchVel) <= 0.01) pitchVel = 0;
        pokeCam();
      }
      playCam();
    }
    if (typeof leisure3d !== 'undefined' && leisure3d && leisure3d.applyCamera(camPosT, camLookT)) { camK = 10; }
    const k = 1 - Math.exp(-dt * camK);
    camPos.lerp(camPosT, k); camLook.lerp(camLookT, k);
    camera.position.copy(camPos); camera.lookAt(camLook);
    // 面板打開時把畫面往上（手機）或往左（電腦）推
    const narrow = innerWidth < 900;
    const vsT = panelOpen && narrow ? .26 : 0, vxT = panelOpen && !narrow ? .14 : 0;
    viewShift += (vsT - viewShift) * k; viewShiftX += (vxT - viewShiftX) * k;
    if (Math.abs(viewShift) > .002 || Math.abs(viewShiftX) > .002) camera.setViewOffset(innerWidth, innerHeight, innerWidth * viewShiftX, innerHeight * viewShift, innerWidth, innerHeight); else camera.clearViewOffset();
    npcTick(dt);
    // 標籤
    if (labelsEl.style.display !== 'none') {
      const vis = [];
      const outNow = floorNow === 'lobby' && isOutdoorPos(avatar.position, floorNow);
      const isOutLab = (l) => !!(l.z && (l.z.outdoor || /^(obboard|obscreen|ofountain|omail|ogate_in|ogate)$/.test(l.z.id || '')));
      for (const l of labels) {
        tmp.copy(l.anchor).project(camera);
        const placeOk = outNow ? isOutLab(l) : !isOutLab(l);
        const on = placeOk && tmp.z < 1 && Math.abs(tmp.x) < 1.02 && Math.abs(tmp.y) < 1.02 && !(panelOpen && l.z.id !== activeZone);
        l._sx = (tmp.x * .5 + .5) * innerWidth;
        l._sy = (-tmp.y * .5 + .5) * innerHeight;
        l._depth = tmp.z;
        l.el.classList.toggle('hidden', !on);
        if (on) vis.push(l);
      }
      vis.sort((a, b) => a._depth - b._depth);
      const placed = [];
      for (const l of vis) {
        const lw = Math.max(96, l._w || (l._w = l.el.offsetWidth || 120));
        const lh = Math.max(28, l._h || (l._h = l.el.offsetHeight || 28));
        let dy = 0;
        for (let pass = 0; pass < 6; pass++) {
          let hit = false;
          for (const o of placed) {
            const needX = (lw + o.w) * 0.5 + 6;
            const needY = (lh + o.h) * 0.5 + 4;
            if (Math.abs(l._sx - o.x) < needX && Math.abs((l._sy + dy) - o.y) < needY) {
              dy = (o.y + needY) - l._sy;
              hit = true;
              break;
            }
          }
          if (!hit) break;
        }
        if (dy > 110 || l._sy + dy > innerHeight - 60) { l.el.classList.add('hidden'); continue; }
        placed.push({ x: l._sx, y: l._sy + dy, w: lw, h: lh });
        l.el.style.transform = `translate(${l._sx}px,${l._sy + dy}px) translate(-50%,-100%)`;
      }
    }
    if (outdoor && outdoor.tick) outdoor.tick(dt, tAll);
    if (outdoor && hooks.pathGo && ((tAll * 2 | 0) !== ((tAll - dt) * 2 | 0))) {
      outdoor.setPathStep(hooks.pathGo(avatar.position, floorNow));
    }
    if (beauty && beauty.tick) beauty.tick(dt, { tAll, mode, floorNow, introT, outdoor: floorNow === 'lobby' && isOutdoorPos(avatar.position, floorNow) });
    if (typeof leisure3d !== 'undefined' && leisure3d) leisure3d.tick(dt, tAll);
    if (typeof nye3d !== 'undefined' && nye3d) nye3d.tick(dt, tAll);
    if (bloomOn && composer) composer.render(); else renderer.render(scene, camera);
  }
  function frame() {
    raf = requestAnimationFrame(frame);
    stepFrame();
  }
  const leisure3d = installLeisure3D({ THREE, scene, streetClassic, avatar, body, head, arms, legs, camera, renderer, getComposer: () => composer, getBloomOn: () => bloomOn, isOutdoor: () => floorNow === 'lobby' && isOutdoorPos(avatar.position, floorNow) });
  const nye3d = installNye2027_3D({ THREE, scene, streetClassic, tower, avatar, camera, renderer, isOutdoor: () => floorNow === 'lobby' && isOutdoorPos(avatar.position, floorNow), getFloor: () => floorNow, isLowMotion: () => document.body.classList.contains('uk-lowmotion') });
  if (hooks.outfit) applyOutfit(hooks.outfit());
  frame();
  return api;
}
