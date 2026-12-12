/* 聖誕季節皮膚（花園版上層）：只在台北時間 12/10–12/29 自動開啟；?xmas=1 強制預覽、?xmas=0 強制關閉。
   全部程序生成（canvas 貼圖＋基本幾何），不載入外部素材。
   顏色只用暖金／奶油／白／棕（不用聖誕紅綠，避免和行情漲跌色混淆）。
   不擋：彩虹步道、跑馬燈、「非投資建議」橫樑、大廳目錄、金牛雕像。低動態／減少動態：不下雪、燈不閃、耶誕老人停在天上。 */
import * as THREE from 'three';

export const XMAS_START = '12-10';
export const XMAS_END = '12-29';
/** 每天點耶誕老人可領的禮物上限（台北日）。 */
export const XMAS_GIFT_DAILY_CAP = 5;

function tpeMonthDay(now = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', month: '2-digit', day: '2-digit' }).format(now); // "MM-DD"
  } catch (e) {
    const t = new Date(now.getTime() + 8 * 3600e3);
    return String(t.getUTCMonth() + 1).padStart(2, '0') + '-' + String(t.getUTCDate()).padStart(2, '0');
  }
}
export function tpeDayKey(now = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  } catch (e) {
    const t = new Date(now.getTime() + 8 * 3600e3);
    return t.getUTCFullYear() + '-' + String(t.getUTCMonth() + 1).padStart(2, '0') + '-' + String(t.getUTCDate()).padStart(2, '0');
  }
}
/** 活動是否開啟：?xmas=1／0 覆寫；否則看台北日期。 */
export function xmasActive(now = new Date()) {
  try {
    const q = new URLSearchParams(location.search).get('xmas');
    if (q === '1') return true;
    if (q === '0') return false;
  } catch (e) { /* ignore */ }
  const md = tpeMonthDay(now);
  return md >= XMAS_START && md <= XMAS_END;
}

function cv(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const softDisc = () => cv(64, 64, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});

/* 點光（燈串／雪）共用著色器：uTw＝閃爍量，uFall＝下雪 */
function pointsMat({ map, size, fall = 0, tw = 0, opacity = 1, additive = true, gain = 1 }) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: map }, uTime: { value: 0 }, uSize: { value: size }, uScale: { value: 400 },
      uFall: { value: fall }, uTw: { value: tw }, uOpacity: { value: opacity }, uGain: { value: gain },
      uBox: { value: new THREE.Vector3(64, 24, 36) }, uOrigin: { value: new THREE.Vector3(-32, 0, 3.5) },
    },
    vertexShader: `
      attribute float aPhase; attribute vec3 aColor;
      uniform float uTime, uSize, uScale, uFall, uTw;
      uniform vec3 uBox, uOrigin;
      varying vec3 vCol; varying float vA;
      void main(){
        vec3 p = position;
        if (uFall > 0.0) {
          float sp = 0.55 + fract(aPhase * 7.13) * 0.5;
          p.y = uOrigin.y + mod(p.y - uOrigin.y - uTime * sp * uFall, uBox.y);
          p.x += sin(uTime * 0.6 + aPhase * 6.28) * 0.55 + sin(uTime * 0.23 + p.y * 0.35) * 0.6;
          p.z += cos(uTime * 0.5 + aPhase * 4.1) * 0.35;
        }
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 1.0 - uTw * (0.5 + 0.5 * sin(uTime * (1.6 + fract(aPhase * 3.7) * 2.2) + aPhase * 40.0));
        vA = mix(0.55, 1.0, tw);
        vCol = aColor;
        float sz = uFall > 0.0 ? uSize * (0.55 + fract(aPhase * 13.7) * 0.9) : uSize;
        gl_PointSize = clamp(sz * uScale / max(0.5, -mv.z), 1.0, 56.0);
      }`,
    fragmentShader: `
      uniform sampler2D uMap; uniform float uOpacity, uGain;
      varying vec3 vCol; varying float vA;
      void main(){
        vec4 t = texture2D(uMap, gl_PointCoord);
        float a = t.a * vA * uOpacity;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vCol * vA * uGain, a);
      }`,
    transparent: true, depthWrite: false, fog: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}

/** 台積電漲停套裝：耶誕期間改成暖金／奶油色（只影響外觀參數，不改商店資料）。 */
export function xmasTsmcLook(look) {
  if (!look || look.pattern !== 'tsmc' || !xmasActive()) return look;
  return {
    ...look,
    color: 0xe3bb66,
    color2: 0xfff1cf,
    _xmas: true,
  };
}

/**
 * @param ctx { scene, dressing, camera, renderer, moon, grade, atmos, high, mid, canopy, trees, keep }
 * 回傳 null（活動未開）或 { tick, setMotion, info, dispose, pick, dropGift }
 */
export function installXmas(ctx) {
  if (!xmasActive()) { window.__niumaXmas = { active: false }; return null; }
  const { scene, dressing, camera, renderer, moon, grade, atmos, high, mid } = ctx;
  const phone = !high;
  const keep = ctx.keep || ((o) => o);
  const root = new THREE.Group(); root.name = 'xmasSkin'; dressing.add(root);
  const disc = keep(softDisc());
  const WARM = [new THREE.Color(1.0, 0.80, 0.45), new THREE.Color(1.0, 0.90, 0.66), new THREE.Color(1.0, 0.97, 0.88)];
  const bulbs = [];
  const addBulb = (x, y, z) => bulbs.push(x, y, z);

  /* 1) 燈串：樓頂各層金色欄杆（垂掛弧線）＋大圓頂金環 */
  [[30.6, 18.8, 16.4], [52.6, 15.6, 13.6], [68.4, 11.6, 10.4]].forEach(([y, w, d]) => {
    const z = -8.2 + d / 2 + 0.75, n = Math.round(w * 2.2), seg = 6;
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = -w / 2 - 0.5 + (w + 1) * u;
      const k = (u * seg) % 1;
      addBulb(x, y + 1.8 - Math.sin(k * Math.PI) * 0.45, z);
    }
  });
  for (let i = 0; i < 56; i++) { const a = i / 56 * Math.PI * 2; addBulb(Math.cos(a) * 4.55, 73.6, -8.2 + Math.sin(a) * 4.55); }

  /* 2) 櫻花樹 → 金色耶誕樹（只在耶誕期間；?xmas=0 時 installXmas 不執行，櫻花完全原樣）
     隱藏粉紅樹冠（canopyIM）、內層填充（fillIM）、綠葉（leafIM）、飄落花瓣（fall）與地面落瓣。
     v4：整棵櫻花樹都改成耶誕樹，所以深色樹幹＋樹枝（beautyTrunks，只有櫻花樹用 bark 材質）也一起隱藏，
     避免深色枯枝從金色耶誕樹上方／兩側穿出來。dispose() 會把這些全部恢復原樣。 */
  const sakuraHidden = [];
  ['sakuraCanopy', 'sakuraFill', 'sakuraLeaves', 'sakuraFallingPetals', 'sakuraGroundPetals', 'beautyTrunks'].forEach((nm) => {
    const o = dressing.getObjectByName(nm) || scene.getObjectByName(nm);
    if (o && o.visible) { o.visible = false; sakuraHidden.push(o); }
  });

  /* 3) 金色耶誕樹：大金樹移到右側、右塔前方、右側彩虹路旁（電腦版概念圖）；
        其餘每棵櫻花樹的位置各放一棵同風格金色耶誕樹。 */
  // 右塔在 (10.4, 0.9)；門口 x∈[-4.35,4.35]；中央彩虹路 x≈0–2.8；右側彩虹彩帶 x≈7.4–11.8
  const TREE = new THREE.Vector3(9.2, 0, 7.4);
  const TREE_SCALE = 2.45;
  const SIDE_TREE_K = 1.5; // v6：側邊耶誕樹 = 原櫻花樹 scale × 1.5（舊 0.82）
  const treeGold = keep(new THREE.MeshStandardMaterial({ color: 0xd9ae55, metalness: 0.75, roughness: 0.32, emissive: 0x3a2508, emissiveIntensity: 0.6 }));
  const treeCream = keep(new THREE.MeshStandardMaterial({ color: 0xfff1cf, metalness: 0.2, roughness: 0.4, emissive: 0xffe2a0, emissiveIntensity: 1.2 }));
  const treeBaseGeo = keep(new THREE.CylinderGeometry(0.72, 0.85, 0.22, 24));
  const treePotGeo = keep(new THREE.CylinderGeometry(0.42, 0.36, 0.38, 16));
  const treeConeGeos = [[1.55, 1.7, 1.05], [1.2, 1.45, 2.05], [0.82, 1.2, 2.95]].map(([r, h, y]) => [keep(new THREE.ConeGeometry(r, h, 18, 1)), y]);
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.16 : 0.38; const px = Math.cos(a) * rr, py = Math.sin(a) * rr; i ? starShape.lineTo(px, py) : starShape.moveTo(px, py); }
  const starGeo = keep(new THREE.ExtrudeGeometry(starShape, { depth: 0.08, bevelEnabled: false }));
  const starHaloMat = keep(new THREE.SpriteMaterial({ map: disc, color: 0xffd98a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  const ballG = keep(new THREE.SphereGeometry(0.09, 10, 8));
  function buildGoldTree(x, z, scale, name, bulbN, ballN) {
    const g = new THREE.Group(); g.name = name; g.position.set(x, 0, z); root.add(g);
    const base = new THREE.Mesh(treeBaseGeo, treeGold); base.position.y = 0.11; g.add(base);
    const pot = new THREE.Mesh(treePotGeo, treeGold); pot.position.y = 0.38; g.add(pot);
    treeConeGeos.forEach(([geo, y]) => { const c = new THREE.Mesh(geo, treeGold); c.position.y = y; c.castShadow = high; g.add(c); });
    const star = new THREE.Mesh(starGeo, treeCream); star.position.set(0, 3.85, -0.04); star.name = 'xmasStar'; g.add(star);
    const halo = new THREE.Sprite(starHaloMat);
    halo.scale.set(1.6, 1.6, 1); halo.position.set(0, 3.85, 0.05); g.add(halo);
    for (let i = 0; i < ballN; i++) {
      const u = (i + 0.5) / ballN, y = 0.7 + u * 2.6, r = (1 - u) * 1.45 + 0.1, a = i * 2.4;
      const b = new THREE.Mesh(ballG, i % 2 ? treeCream : treeGold); b.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.add(b);
    }
    g.scale.setScalar(scale);
    for (let i = 0; i < bulbN; i++) {
      const u = i / bulbN, y = 0.55 + u * 3.0, r = (1 - u) * 1.55 + 0.06, a = u * Math.PI * 2 * 5.5;
      addBulb(x + Math.cos(a) * r * 1.02 * scale, y * scale, z + Math.sin(a) * r * 1.02 * scale);
    }
    return g;
  }
  /* v6：側邊金色耶誕樹裝飾
     - 蓬鬆「針葉／花簇」：沿用櫻花杯狀花瓣幾何（beauty-fx cupGeo 做法），小片、密密貼在三層錐面外緣，暖金為主、少量奶油
     - 耶誕花：五瓣小花，奶油／白色，點綴在外緣
     - 奶油圓球、小星星、蝴蝶結
     全部 InstancedMesh，座標在樹的本地空間（跟著樹一起放大）。只用暖金／奶油／白。 */
  function cupPetalGeo(w, h, cup, curl) {
    const g = new THREE.PlaneGeometry(w, h, 2, 3);
    g.translate(0, h / 2, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const u = x / (w / 2), v = y / h;
      p.setZ(i, cup * u * u * h * 0.32 * (0.3 + v) + curl * v * v * h * 0.35);
    }
    g.computeVertexNormals();
    return g;
  }
  function mergeGeos(list) {
    const geos = list.map((g) => (g.index ? g.toNonIndexed() : g));
    let n = 0; geos.forEach((g) => { n += g.attributes.position.count; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    let o = 0;
    geos.forEach((g) => { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; });
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    return out;
  }
  // 針葉簇：5 片細長杯狀葉，從同一點往外呈扇形散開（本地 +y 為葉尖）
  const tuftGeo = keep((() => {
    const parts = [];
    for (let k = 0; k < 5; k++) {
      const g = cupPetalGeo(0.22, 1.0, 0.5, -0.15);
      g.rotateZ((k - 2) * 0.30);
      g.rotateY((k - 2) * 0.18);
      parts.push(g);
    }
    return mergeGeos(parts);
  })());
  // 五瓣花瓣簇（櫻花杯狀花瓣 blossGeo 的做法：置中的杯狀小片），組成一團蓬鬆小花簇，本地 +z 為正面
  const blossGeo = keep((() => {
    const g = new THREE.PlaneGeometry(1, 1, 2, 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.35 * (x * x + y * y) * 0.32 * 2); }
    g.computeVertexNormals();
    return g;
  })());
  const blossomClusterGeo = keep((() => {
    const parts = [];
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI * 2 / 6 + 0.3;
      const g = blossGeo.clone();
      g.scale(0.62, 0.62, 0.62);
      g.rotateZ(a);
      g.translate(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.02 * k);
      parts.push(g);
    }
    const c = blossGeo.clone(); c.scale(0.5, 0.5, 0.5); c.translate(0, 0, 0.12); parts.push(c);
    return mergeGeos(parts);
  })());
  function petalShapeGeo() {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.40, 0.10, 0.52, 0.55, 0.24, 0.98);
    s.quadraticCurveTo(0.10, 1.08, 0, 0.90);
    s.quadraticCurveTo(-0.10, 1.08, -0.24, 0.98);
    s.bezierCurveTo(-0.52, 0.55, -0.40, 0.10, 0, 0);
    const g = new THREE.ShapeGeometry(s, 4);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      p.setZ(i, 0.30 * x * x * (0.4 + y) + 0.10 * y * y);
    }
    g.computeVertexNormals();
    return g;
  }
  // 五瓣耶誕花：花面朝本地 +z
  const flowerGeo = keep((() => {
    const petal = petalShapeGeo();
    const parts = [];
    for (let k = 0; k < 5; k++) {
      const g = petal.clone();
      g.rotateZ(k * Math.PI * 2 / 5 + Math.PI / 2);   // 花瓣沿 +Y 伸出 → 轉到放射方向
      parts.push(g);
    }
    const c = new THREE.SphereGeometry(0.2, 8, 6); c.scale(1, 1, 0.6); c.translate(0, 0, 0.05);
    parts.push(c);
    return mergeGeos(parts);
  })());
  const bowGeo = keep((() => {
    const parts = [];
    [-1, 1].forEach((sd) => {
      const l = new THREE.TorusGeometry(0.26, 0.085, 5, 12);
      l.scale(1.25, 0.8, 0.6); l.rotateZ(sd * 0.15); l.translate(sd * 0.30, 0.05, 0);
      parts.push(l);
      const t = new THREE.BoxGeometry(0.11, 0.55, 0.04);
      t.rotateZ(sd * 0.35); t.translate(sd * 0.14, -0.42, 0);
      parts.push(t);
    });
    parts.push(new THREE.SphereGeometry(0.12, 8, 6));
    return mergeGeos(parts);
  })());
  const starDecoGeo = keep((() => { const g = starGeo.clone(); g.translate(0, 0, -0.04); return g; })());
  const ballDecoGeo = keep(new THREE.SphereGeometry(0.13, 12, 9));

  const tuftGold = keep(new THREE.MeshStandardMaterial({ color: 0xe9bb5c, metalness: 0.45, roughness: 0.38, emissive: 0x8a5e14, emissiveIntensity: 0.7, side: THREE.DoubleSide }));
  const tuftCream = keep(new THREE.MeshStandardMaterial({ color: 0xffe8b8, metalness: 0.3, roughness: 0.45, emissive: 0x9a7430, emissiveIntensity: 0.55, side: THREE.DoubleSide }));
  const flowerCream = keep(new THREE.MeshStandardMaterial({ color: 0xfff1d6, metalness: 0.1, roughness: 0.5, emissive: 0xa08050, emissiveIntensity: 0.45, side: THREE.DoubleSide }));
  const flowerWhite = keep(new THREE.MeshStandardMaterial({ color: 0xfffcf5, metalness: 0.05, roughness: 0.55, emissive: 0xa89a84, emissiveIntensity: 0.4, side: THREE.DoubleSide }));
  const decorBall = keep(new THREE.MeshStandardMaterial({ color: 0xfff4dc, metalness: 0.2, roughness: 0.15, emissive: 0x8a6a30, emissiveIntensity: 0.5 }));
  const decorStar = keep(new THREE.MeshStandardMaterial({ color: 0xffe2a0, metalness: 0.6, roughness: 0.25, emissive: 0xffc860, emissiveIntensity: 1.2, side: THREE.DoubleSide }));
  const decorBow = keep(new THREE.MeshStandardMaterial({ color: 0xf8e0a8, metalness: 0.3, roughness: 0.4, emissive: 0x8a6620, emissiveIntensity: 0.55, side: THREE.DoubleSide }));

  // 三層錐面（本地座標）：[底半徑, 高, 中心 y]
  const CONES = [[1.55, 1.7, 1.05], [1.2, 1.45, 2.05], [0.82, 1.2, 2.95]];
  function coneSurface(ci, v, a, out = 0) {
    const [r, h, cy] = CONES[ci];
    const y = cy - h / 2 + v * h;
    const rad = r * (1 - v) + out;
    const slope = Math.atan2(r, h);
    const n = new THREE.Vector3(Math.cos(a) * Math.cos(slope), Math.sin(slope), Math.sin(a) * Math.cos(slope)).normalize();
    return { p: new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad), n };
  }
  const _zAxis = new THREE.Vector3(0, 0, 1), _yAxis = new THREE.Vector3(0, 1, 0);
  const decorBuckets = { tg: [], tc: [], bg: [], bc: [], fc: [], fw: [], ball: [], star: [], bow: [] };
  let seedState = 20261215;
  const rnd = () => { seedState = (seedState * 1664525 + 1013904223) >>> 0; return seedState / 4294967296; };
  function addDeco(tree, key, local, quat, scale) {
    tree.updateMatrixWorld(true);
    const m = new THREE.Matrix4().compose(local, quat, new THREE.Vector3(scale, scale, scale));
    m.premultiply(tree.matrixWorld);
    decorBuckets[key].push(m);
  }
  // 讓本地 +axis 對準 n，再繞 n 隨機滾轉
  function alignQuat(axis, n, roll) {
    const q = new THREE.Quaternion().setFromUnitVectors(axis, n);
    return new THREE.Quaternion().setFromAxisAngle(n, roll).multiply(q);
  }
  function decorateTree(tree, tuftN) {
    CONES.forEach((_, ci) => {
      // 針葉簇：只排在每層錐面的下緣，沿錐面往下垂，形成耶誕樹層層交疊的裙邊；錐面中段保留金色本體
      const nt = Math.round([tuftN * 0.55, tuftN * 0.42, tuftN * 0.28][ci]);
      for (let i = 0; i < nt; i++) {
        const v = rnd() * 0.16;
        const a = rnd() * Math.PI * 2;
        const s = coneSurface(ci, v, a, 0.03 + rnd() * 0.05);
        const horiz = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
        const dir = horiz.multiplyScalar(0.55).add(new THREE.Vector3(0, -1, 0)).normalize();
        const q = alignQuat(_yAxis, dir, (rnd() - 0.5) * 0.8);
        addDeco(tree, rnd() < 0.75 ? 'tg' : 'tc', s.p, q, 0.30 + rnd() * 0.12);
      }
      // 蓬鬆花簇：櫻花式小杯狀花瓣團，暖金為主，鋪在錐面中上段
      const nc = [34, 24, 12][ci];
      for (let i = 0; i < nc; i++) {
        const v = 0.18 + rnd() * 0.72;
        const a = rnd() * Math.PI * 2;
        const s = coneSurface(ci, v, a, 0.06);
        const q = alignQuat(_zAxis, s.n, rnd() * Math.PI * 2);
        addDeco(tree, rnd() < 0.7 ? 'bg' : 'bc', s.p, q, 0.30 + rnd() * 0.14);
      }
      // 耶誕花：奶油／白五瓣花，貼在外緣
      const nf = [12, 8, 5][ci];
      for (let i = 0; i < nf; i++) {
        const v = 0.2 + rnd() * 0.65;
        const a = rnd() * Math.PI * 2;
        const s = coneSurface(ci, v, a, 0.16);
        const q = alignQuat(_zAxis, s.n, rnd() * Math.PI * 2);
        addDeco(tree, rnd() < 0.55 ? 'fc' : 'fw', s.p, q, 0.24 + rnd() * 0.08);
      }
      // 奶油圓球
      const nb = [6, 4, 3][ci];
      for (let i = 0; i < nb; i++) {
        const a = (i + rnd() * 0.6) / nb * Math.PI * 2 + ci * 0.7;
        const s = coneSurface(ci, 0.12 + rnd() * 0.25, a, 0.2);
        addDeco(tree, 'ball', s.p, new THREE.Quaternion(), 0.9 + rnd() * 0.3);
      }
      // 小星星
      const ns = [3, 2, 2][ci];
      for (let i = 0; i < ns; i++) {
        const a = (i + 0.5 + rnd() * 0.5) / ns * Math.PI * 2 + ci * 1.1;
        const s = coneSurface(ci, 0.35 + rnd() * 0.4, a, 0.2);
        const q = alignQuat(_zAxis, s.n, rnd() * 0.6);
        addDeco(tree, 'star', s.p, q, 0.45 + rnd() * 0.2);
      }
    });
    // 蝴蝶結
    [1.0, 2.2, 4.1, 5.3].forEach((a) => {
      const s = coneSurface(0, 0.45 + rnd() * 0.25, a, 0.24);
      const q = alignQuat(_zAxis, s.n, 0);
      addDeco(tree, 'bow', s.p, q, 0.75);
    });
  }
  buildGoldTree(TREE.x, TREE.z, TREE_SCALE, 'xmasTree', 140, 28);
  const sideTrees = [];
  (ctx.trees || []).forEach((t, i) => {
    const cs = Number(t.s) || 1.8;
    // v6：放大到接近原本櫻花樹冠的寬高（櫻花樹冠半徑約 2.5×s、頂高約 5.5×s；耶誕樹底半徑 1.55、星頂 4.2）
    const sc = Math.max(1.3, Math.min(4.3, cs * SIDE_TREE_K));
    const far = Math.hypot(t.x, t.z + 8) > 34;
    sideTrees.push(buildGoldTree(t.x, t.z, sc, 'xmasSideTree' + i, far ? 40 : (high ? 90 : 50), far ? 8 : 18));
  });
  // 裝飾：大金樹＋所有側邊耶誕樹
  decorateTree(root.getObjectByName('xmasTree'), high ? 150 : 80);
  sideTrees.forEach((g) => decorateTree(g, high ? 120 : 64));
  const decorMeshes = {};
  const mkIM = (key, geo, mat, name) => {
    const arr = decorBuckets[key]; if (!arr.length) return;
    const im = new THREE.InstancedMesh(geo, mat, arr.length);
    arr.forEach((m, i) => im.setMatrixAt(i, m));
    im.instanceMatrix.needsUpdate = true; im.name = name; im.frustumCulled = false;
    root.add(im); decorMeshes[key] = im;
  };
  mkIM('tg', tuftGeo, tuftGold, 'xmasTuftGold');
  mkIM('tc', tuftGeo, tuftCream, 'xmasTuftCream');
  mkIM('bg', blossomClusterGeo, tuftGold, 'xmasBlossomGold');
  mkIM('bc', blossomClusterGeo, tuftCream, 'xmasBlossomCream');
  mkIM('fc', flowerGeo, flowerCream, 'xmasFlowerCream');
  mkIM('fw', flowerGeo, flowerWhite, 'xmasFlowerWhite');
  mkIM('ball', ballDecoGeo, decorBall, 'xmasDecoBalls');
  mkIM('star', starDecoGeo, decorStar, 'xmasDecoStars');
  mkIM('bow', bowGeo, decorBow, 'xmasDecoBows');

  /* 4) 大門兩側金柱：金色緞帶纏繞＋柱頂蝴蝶結（不碰樓名下方「非投資建議」橫樑） */
  {
    const rib = keep(new THREE.MeshStandardMaterial({ color: 0xe8c370, metalness: 0.55, roughness: 0.3, emissive: 0x2a1a04, emissiveIntensity: 0.5 }));
    [-4.35, 4.35].forEach((x) => {
      const pts = [];
      for (let i = 0; i <= 80; i++) { const u = i / 80, a = u * Math.PI * 2 * 3.5 * Math.sign(x); pts.push(new THREE.Vector3(x + Math.cos(a) * 0.3, 0.5 + u * 5.1, 3.45 + Math.sin(a) * 0.3)); }
      root.add(new THREE.Mesh(keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.045, 5, false)), rib));
      const bow = new THREE.Group(); bow.position.set(x, 5.75, 3.78); root.add(bow);
      [-1, 1].forEach((s) => { const l = new THREE.Mesh(keep(new THREE.TorusGeometry(0.2, 0.06, 6, 14)), rib); l.scale.set(1.3, 0.75, 0.6); l.position.x = s * 0.24; bow.add(l); });
      const knot = new THREE.Mesh(keep(new THREE.SphereGeometry(0.09, 8, 6)), rib); bow.add(knot);
      [-1, 1].forEach((s) => { const t = new THREE.Mesh(keep(new THREE.BoxGeometry(0.08, 0.42, 0.02)), rib); t.position.set(s * 0.1, -0.25, 0); t.rotation.z = s * 0.3; bow.add(t); });
    });
  }

  /* 4b) 大門耶誕佈置（v7）：大紅絲絨蝴蝶結＋金邊、門口兩條松枝燈串垂掛、金柱燈串螺旋、柱上花圈。
        紅／綠只用在 3D 建築裝飾，離樓名上方行情跑馬燈很遠（蝴蝶結頂 y≈5.3，行情帶 y≈8 以上）。 */
  const facadeDecor = new THREE.Group(); facadeDecor.name = 'xmasFacadeDecor'; root.add(facadeDecor);
  const fBulbs = [];
  {
    const addBulb = (x, y, z) => fBulbs.push(x, y, z); // 門口燈串放自己的點雲，進大樓跟著佈置一起隱藏
    const velvet = keep(new THREE.MeshPhysicalMaterial({ color: 0xb81424, roughness: 0.5, metalness: 0.0, sheen: 1.0, sheenRoughness: 0.35, sheenColor: new THREE.Color(0xff6a78), clearcoat: 0.25, clearcoatRoughness: 0.45, emissive: 0x4a0610, emissiveIntensity: 0.55, side: THREE.DoubleSide }));
    const velvetHi = keep(new THREE.MeshPhysicalMaterial({ color: 0xd91e32, roughness: 0.42, sheen: 1.0, sheenRoughness: 0.3, sheenColor: new THREE.Color(0xff8a90), emissive: 0x5a0812, emissiveIntensity: 0.6, side: THREE.DoubleSide }));
    const goldTrim = keep(new THREE.MeshStandardMaterial({ color: 0xf5d07a, metalness: 0.85, roughness: 0.26, emissive: 0x6a4808, emissiveIntensity: 0.7 }));
    const pine = keep(new THREE.MeshStandardMaterial({ color: 0x1f4f2e, roughness: 0.85, metalness: 0.0, emissive: 0x0a1a0e, emissiveIntensity: 0.5 }));
    const BOW = new THREE.Vector3(0, 3.95, 3.98);
    const bow = new THREE.Group(); bow.name = 'xmasGiantBow'; bow.position.copy(BOW); bow.scale.setScalar(phone ? 1.3 : 1.25); facadeDecor.add(bow);
    // 兩個蓬鬆蝴蝶耳：扁圓環＋內外金邊滾條
    const loopGeo = keep(new THREE.TorusGeometry(0.72, 0.27, 14, 40));
    const pipeOut = keep(new THREE.TorusGeometry(0.72 + 0.255, 0.035, 6, 48));
    const pipeIn = keep(new THREE.TorusGeometry(0.72 - 0.255, 0.03, 6, 40));
    [-1, 1].forEach((s) => {
      const lg = new THREE.Group(); lg.position.set(s * 0.98, 0.12, 0); lg.rotation.set(0, s * -0.35, s * 0.22); lg.scale.set(1.38, 0.86, 0.5); bow.add(lg);
      lg.add(new THREE.Mesh(loopGeo, s < 0 ? velvet : velvetHi));
      const po = new THREE.Mesh(pipeOut, goldTrim); po.position.z = 0.12; lg.add(po);
      const pi = new THREE.Mesh(pipeIn, goldTrim); pi.position.z = 0.12; lg.add(pi);
      // 內摺陰影：小一點的深紅環往後
      const fold = new THREE.Mesh(keep(new THREE.TorusGeometry(0.3, 0.3, 10, 28)), velvet); fold.scale.z = 0.6; fold.position.set(-s * 0.08, -0.02, -0.1); lg.add(fold);
    });
    // 中央結＋金色束帶＋小金鈴
    const knot = new THREE.Mesh(keep(new THREE.SphereGeometry(0.4, 24, 18)), velvetHi); knot.scale.set(0.95, 1.0, 0.72); knot.position.z = 0.08; bow.add(knot);
    const band = new THREE.Mesh(keep(new THREE.TorusGeometry(0.36, 0.05, 8, 32)), goldTrim); band.rotation.y = Math.PI / 2; band.scale.set(1, 1.05, 0.9); band.position.z = 0.1; bow.add(band);
    const bellGeo = keep(new THREE.SphereGeometry(0.11, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62));
    [-0.16, 0.16].forEach((bx) => { const b = new THREE.Mesh(bellGeo, goldTrim); b.position.set(bx, -0.5, 0.32); bow.add(b); });
    // 兩條垂墜緞帶尾巴：彎曲 S 形，尾端 V 字剪口，兩側金邊
    const tailCurve = (s, v) => new THREE.Vector3(s * (0.22 + v * 0.95 + Math.sin(v * 3.4) * 0.16), -0.25 - v * 2.05, 0.05 + Math.sin(v * 4.2 + 0.6) * 0.14);
    [-1, 1].forEach((s) => {
      const segs = 28, wid = 0.5;
      const pos = [], idx = [];
      for (let i = 0; i <= segs; i++) {
        const v = i / segs, c = tailCurve(s, v);
        const tw = Math.sin(v * 3.0 + (s > 0 ? 0.8 : 0)) * 0.5; // 緞帶扭轉
        const hw = wid / 2 * (1 - v * 0.12);
        const dx = Math.cos(tw) * hw, dz = Math.sin(tw) * hw;
        const notch = i === segs ? 0.22 : 0;
        pos.push(c.x - dx, c.y, c.z - dz,  c.x, c.y + notch, c.z,  c.x + dx, c.y, c.z + dz);
        if (i < segs) { const a = i * 3; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); }
      }
      const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setIndex(idx); tg.computeVertexNormals();
      bow.add(new THREE.Mesh(keep(tg), s < 0 ? velvet : velvetHi));
      [0, 2].forEach((e) => {
        const ep = []; for (let i = 0; i <= segs; i++) { const k = (i * 3 + e) * 3; ep.push(new THREE.Vector3(pos[k], pos[k + 1], pos[k + 2] + 0.01)); }
        bow.add(new THREE.Mesh(keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ep), 40, 0.026, 5, false)), goldTrim));
      });
    });
    // 暖光襯底（取代實體燈，避免全場重編譯著色器）
    const haloMat = keep(new THREE.SpriteMaterial({ map: disc, color: 0xffc77a, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    const halo = new THREE.Sprite(haloMat); halo.scale.set(6.2, 4.2, 1); halo.position.set(0, -0.2, -0.35); bow.add(halo);

    // 門口松枝燈串：柱頂 → 中央（蝴蝶結上方）兩段垂弧
    const swag = (a, b, sag) => { const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(new THREE.Vector3(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * sag, a.z + (b.z - a.z) * u + Math.sin(u * Math.PI) * 0.12)); } return pts; };
    const sw = [swag(new THREE.Vector3(-4.35, 5.55, 3.85), new THREE.Vector3(0, 5.55, 4.0), 0.42), swag(new THREE.Vector3(0, 5.55, 4.0), new THREE.Vector3(4.35, 5.55, 3.85), 0.42)];
    const tuftG = keep(new THREE.IcosahedronGeometry(0.15, 0));
    const tufts = [];
    sw.forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      facadeDecor.add(new THREE.Mesh(keep(new THREE.TubeGeometry(curve, 60, 0.11, 7, false)), pine));
      for (let i = 0; i <= 60; i++) { const p = curve.getPoint(i / 60); tufts.push(p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.14, (Math.random() - 0.5) * 0.12))); }
      for (let i = 0; i <= 34; i++) { const p = curve.getPoint(i / 34); addBulb(p.x, p.y - 0.06, p.z + 0.14); }
      for (let i = 1; i < 8; i++) { const p = curve.getPoint(i / 8); const ball = new THREE.Mesh(keep(new THREE.SphereGeometry(0.1, 10, 8)), goldTrim); ball.position.set(p.x, p.y - 0.2, p.z + 0.05); facadeDecor.add(ball); }
    });
    const tim = new THREE.InstancedMesh(tuftG, pine, tufts.length); const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    tufts.forEach((p, i) => { e.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); q.setFromEuler(e); mm.compose(p, q, new THREE.Vector3(1, 1, 1).multiplyScalar(0.8 + Math.random() * 0.5)); tim.setMatrixAt(i, mm); });
    tim.instanceMatrix.needsUpdate = true; tim.frustumCulled = false; facadeDecor.add(tim);

    // 金柱燈串螺旋（跟金緞帶反向）＋柱上花圈（松枝＋金珠＋小紅蝴蝶結＋金鈴）
    [-4.35, 4.35].forEach((x) => {
      const n = high ? 90 : 60;
      for (let i = 0; i < n; i++) { const u = i / n, a = -u * Math.PI * 2 * 4 * Math.sign(x) + 1.2; addBulb(x + Math.cos(a) * 0.4, 0.45 + u * 5.1, 3.45 + Math.sin(a) * 0.4); }
      const wr = new THREE.Group(); wr.name = 'xmasWreath'; wr.position.set(x, 3.05, 3.97); facadeDecor.add(wr);
      wr.add(new THREE.Mesh(keep(new THREE.TorusGeometry(0.52, 0.17, 10, 30)), pine));
      const wt = []; for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2; wt.push(new THREE.Vector3(Math.cos(a) * (0.52 + (Math.random() - 0.5) * 0.18), Math.sin(a) * (0.52 + (Math.random() - 0.5) * 0.18), 0.08 + Math.random() * 0.06)); }
      const wim = new THREE.InstancedMesh(tuftG, pine, wt.length);
      wt.forEach((p, i) => { e.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); q.setFromEuler(e); mm.compose(p, q, new THREE.Vector3(1, 1, 1)); wim.setMatrixAt(i, mm); });
      wim.instanceMatrix.needsUpdate = true; wim.frustumCulled = false; wr.add(wim);
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.3; const b = new THREE.Mesh(keep(new THREE.SphereGeometry(0.07, 8, 6)), goldTrim); b.position.set(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.22); wr.add(b); }
      const wb = new THREE.Group(); wb.position.set(0, -0.55, 0.22); wr.add(wb);
      [-1, 1].forEach((s) => { const l = new THREE.Mesh(keep(new THREE.TorusGeometry(0.15, 0.06, 8, 18)), velvetHi); l.scale.set(1.3, 0.8, 0.6); l.position.x = s * 0.17; wb.add(l); });
      wb.add(new THREE.Mesh(keep(new THREE.SphereGeometry(0.075, 10, 8)), velvet));
      const bl = new THREE.Mesh(bellGeo, goldTrim); bl.position.set(0, -0.15, 0.02); wb.add(bl);
      // 柱頭積雪
      const cap = new THREE.Mesh(keep(new THREE.SphereGeometry(0.42, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2)), keep(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, emissive: 0xdde6f0, emissiveIntensity: 0.35 })));
      cap.scale.set(1, 0.35, 1); cap.position.set(x, 5.62, 3.45); facadeDecor.add(cap);
    });
  }

  /* 4c) 落地窗耶誕佈置（v8）：1 樓正面落地玻璃（z≈0，x∈[-9,-1.6]∪[1.6,9]，高 0~6.6；門上方中段 y 3.4~6.6）。
        屬於建築玻璃本身，從廣場和大廳裡面都看得到（不跟雪／耶誕老人一起在室內隱藏）。只用暖金／奶油／白，不用紅綠。 */
  const winDecor = new THREE.Group(); winDecor.name = 'xmasWindowDecor'; root.add(winDecor);
  const winSway = [];
  {
    const GH = 6.6, TOPY = GH - 0.06;
    const BAYS = [[-9, -8], [-8, -5.4], [-5.4, -2.8], [-2.8, -1.6], [1.6, 2.4], [2.4, 5], [5, 7.6], [7.6, 9]];
    // 垂墜暖光燈串（點光）：每個窗格每 0.42 一條，長短錯落；頂端一條橫串
    const wp = [], wc = [], wph = [];
    const addW = (x, y, z) => { const c = WARM[(wp.length / 3) % 3 | 0]; wp.push(x, y, z); wc.push(c.r, c.g, c.b); wph.push(Math.random()); };
    const threads = [];
    const strandsOf = (x0, x1, yTop) => {
      const n = Math.max(2, Math.round((x1 - x0) / 0.62));
      for (let i = 0; i <= n; i++) {
        const x = x0 + (x1 - x0) * (i + 0.5) / (n + 1) + 0.0;
        const len = 1.0 + (0.5 + 0.5 * Math.sin(i * 2.3 + x * 1.7)) * 1.5 + (i % 3 === 0 ? 0.5 : 0);
        const m = Math.floor(len / 0.26);
        threads.push(x, yTop, 0.0, x, yTop - len, 0.0);
        for (let k = 1; k <= m; k++) addW(x, yTop - k * 0.26, 0.0);
      }
    };
    BAYS.forEach(([a, b]) => { strandsOf(a + 0.05, b - 0.05, TOPY); for (let x = a; x <= b; x += 0.24) addW(x, TOPY - 0.02 - Math.sin((x - a) / (b - a) * Math.PI) * 0.08, 0.0); });
    strandsOf(-1.5, 1.5, GH - 0.06 > 0 ? TOPY : TOPY); // 門上方中段（頂端同高，長度被 3.4 以下的門框限制：只垂到約 4 以上）
    // 吊飾：雪花／星星掛在細線上，高低錯落
    const flakeTex = (hex) => keep(cv(128, 128, (g, w, h) => {
      g.translate(w / 2, h / 2); g.strokeStyle = hex; g.fillStyle = hex; g.lineCap = 'round'; g.shadowColor = hex; g.shadowBlur = 8;
      for (let i = 0; i < 6; i++) {
        g.save(); g.rotate(i * Math.PI / 3); g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -54); g.stroke();
        g.lineWidth = 4; [[-26, 15], [-40, 11]].forEach(([y, l]) => { g.beginPath(); g.moveTo(0, y); g.lineTo(-l, y - l * 0.8); g.moveTo(0, y); g.lineTo(l, y - l * 0.8); g.stroke(); });
        g.restore();
      }
      g.beginPath(); g.arc(0, 0, 8, 0, 6.283); g.fill();
    }));
    const flakeMats = [0xf5d07a, 0xfff1cf, 0xffffff].map((c) => { const t = flakeTex('#' + c.toString(16).padStart(6, '0')); return keep(new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false })); });
    const flakeGeo = keep(new THREE.PlaneGeometry(1, 1));
    const starMat = [treeGold, treeCream];
    let oi = 0;
    BAYS.forEach(([a, b], bi) => {
      const n = Math.max(1, Math.round((b - a) / 1.1));
      for (let i = 0; i < n; i++) {
        const x = a + (b - a) * (i + 0.5) / n + (((bi * 7 + i * 3) % 5) - 2) * 0.06;
        const drop = 0.6 + ((bi * 5 + i * 11) % 7) * 0.32; // 0.6 ~ 2.5
        const kind = (oi++) % 3; // 0 雪花、1 星星、2 雪花
        const sz = kind === 1 ? 0.3 : 0.42 + ((oi * 3) % 4) * 0.08;
        const y = TOPY - drop;
        const g = new THREE.Group(); g.position.set(x + 0.14, y, 0.0); winDecor.add(g);
        threads.push(x + 0.14, TOPY, 0.0, x + 0.14, y + sz * 0.5, 0.0);
        if (kind === 1) { const s = new THREE.Mesh(starGeo, starMat[oi % 2]); s.scale.setScalar(sz / 0.38 * 0.5 + 0.0); s.position.y = -0.1; g.add(s); const h = new THREE.Sprite(starHaloMat); h.scale.set(sz * 2.2, sz * 2.2, 1); g.add(h); }
        else { const f = new THREE.Mesh(flakeGeo, flakeMats[oi % 3]); f.scale.set(sz, sz, 1); f.position.y = -sz * 0.5; g.add(f); }
        winSway.push({ g, ph: Math.random() * 6.28, amp: 0.25 + Math.random() * 0.2 });
      }
    });
    // 線（金色細線）
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(threads, 3));
    const lines = new THREE.LineSegments(keep(tg), keep(new THREE.LineBasicMaterial({ color: 0xf1d48c, transparent: true, opacity: 0.55, fog: false }))); lines.frustumCulled = false; lines.renderOrder = 5; winDecor.add(lines);
    // 點光
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute('aColor', new THREE.Float32BufferAttribute(wc, 3)); wg.setAttribute('aPhase', new THREE.Float32BufferAttribute(wph, 1));
    var winMat = keep(pointsMat({ map: disc, size: 0.15, tw: 0.8, opacity: 1, gain: 1.6 }));
    const wpts = new THREE.Points(keep(wg), winMat); wpts.frustumCulled = false; wpts.renderOrder = 6; wpts.name = 'xmasWindowLights'; winDecor.add(wpts);
    // 窗角霜花貼花：半透明白色冰霜＋雪花，貼在玻璃四角（兩面都看得到），不遮中間視線
    const frostTex = keep(cv(256, 256, (g, w, h) => {
      g.translate(0, h); g.scale(1, -1); // 讓圖案的原點落在貼花平面的左下角（貼到玻璃角落）
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.95);
      gr.addColorStop(0, 'rgba(255,255,255,0.78)'); gr.addColorStop(0.35, 'rgba(235,246,255,0.36)'); gr.addColorStop(0.7, 'rgba(235,246,255,0.1)'); gr.addColorStop(1, 'rgba(235,246,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineCap = 'round';
      for (let i = 0; i < 26; i++) { const a = Math.random() * Math.PI / 2, l = 40 + Math.random() * 150; g.lineWidth = 0.8 + Math.random() * 1.4; g.beginPath(); g.moveTo(Math.cos(a) * 8, Math.sin(a) * 8); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.stroke();
        const bx = Math.cos(a) * l * 0.55, by = Math.sin(a) * l * 0.55; [-0.6, 0.6].forEach((d) => { g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(a + d) * 22, by + Math.sin(a + d) * 22); g.stroke(); }); }
      g.save(); g.translate(78, 78); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 3;
      for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -34); g.moveTo(0, -20); g.lineTo(-9, -29); g.moveTo(0, -20); g.lineTo(9, -29); g.stroke(); g.restore(); }
      g.restore();
    }));
    const frostMat = keep(new THREE.MeshBasicMaterial({ map: frostTex, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false }));
    const frostGeo = keep(new THREE.PlaneGeometry(1, 1)); frostGeo.translate(0.5, 0.5, 0); // 原點在左下角
    const corner = (x, y, sx, sy, size) => { const m = new THREE.Mesh(frostGeo, frostMat); m.scale.set(sx * size, sy * size, 1); m.position.set(x, y, 0.0); m.renderOrder = 4; winDecor.add(m); };
    const S = phone ? 2.2 : 2.5;
    [[-9, -1.6], [1.6, 9]].forEach(([a, b]) => { corner(a, 0, 1, 1, S); corner(b, 0, -1, 1, S); corner(a, GH, 1, -1, S); corner(b, GH, -1, -1, S); });
    corner(-1.6, GH, 1, -1, 1.6); corner(1.6, GH, -1, -1, 1.6);
  }

  const bulbGeo = new THREE.BufferGeometry();
  const nB = bulbs.length / 3;
  const bCol = new Float32Array(nB * 3), bPh = new Float32Array(nB);
  for (let i = 0; i < nB; i++) { const c = WARM[i % 3]; bCol.set([c.r, c.g, c.b], i * 3); bPh[i] = Math.random(); }
  bulbGeo.setAttribute('position', new THREE.Float32BufferAttribute(bulbs, 3));
  bulbGeo.setAttribute('aColor', new THREE.BufferAttribute(bCol, 3));
  bulbGeo.setAttribute('aPhase', new THREE.BufferAttribute(bPh, 1));
  const bulbMat = keep(pointsMat({ map: disc, size: 0.42, tw: 0.8, opacity: 1, gain: 2.6 }));
  const bulbPts = new THREE.Points(keep(bulbGeo), bulbMat); bulbPts.frustumCulled = false; bulbPts.renderOrder = 6; bulbPts.name = 'xmasLights'; root.add(bulbPts);
  {
    const nF = fBulbs.length / 3, fc = new Float32Array(nF * 3), fp = new Float32Array(nF);
    for (let i = 0; i < nF; i++) { const c = WARM[i % 3]; fc.set([c.r, c.g, c.b], i * 3); fp[i] = Math.random(); }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(fBulbs, 3)); fg.setAttribute('aColor', new THREE.BufferAttribute(fc, 3)); fg.setAttribute('aPhase', new THREE.BufferAttribute(fp, 1));
    const fpts = new THREE.Points(keep(fg), bulbMat); fpts.frustumCulled = false; fpts.renderOrder = 6; fpts.name = 'xmasFacadeLights'; facadeDecor.add(fpts);
  }

  /* 5) 大雪紛飛（v7）：三層——遠中景密雪＋近鏡頭大雪片（柔光、隨風打旋、少量閃光）；低動態不顯示 */
  const snowLayers = [];
  function makeSnow(n, x0, x1, y0, y1, z0, z1, size, opacity, name, tw) {
    const p = new Float32Array(n * 3), c = new Float32Array(n * 3), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { p.set([x0 + Math.random() * (x1 - x0), y0 + Math.random() * (y1 - y0), z0 + Math.random() * (z1 - z0)], i * 3); const w = 0.92 + Math.random() * 0.08; c.set([w, w, 1], i * 3); ph[i] = Math.random(); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aColor', new THREE.BufferAttribute(c, 3)); g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
    const m = keep(pointsMat({ map: disc, size, fall: 1.15, tw, opacity, additive: false, gain: 1.15 }));
    m.uniforms.uBox.value.set(x1 - x0, y1 - y0, z1 - z0); m.uniforms.uOrigin.value.set(x0, y0, z0);
    const s = new THREE.Points(keep(g), m); s.frustumCulled = false; s.renderOrder = 7; s.name = name; root.add(s); snowLayers.push(s);
    return s;
  }
  const nS = high ? 4200 : mid ? 2400 : 700;
  makeSnow(Math.round(nS * 0.55), -40, 40, 0, 34, -30, 12, phone ? 0.17 : 0.15, 0.95, 'xmasSnowFar', 0.25);
  makeSnow(Math.round(nS * 0.32), -22, 22, 0, 22, 6, 30, phone ? 0.19 : 0.17, 1.0, 'xmasSnow', 0.2);
  makeSnow(Math.round(nS * 0.13), -9, 9, 0, 16, 26, 44, phone ? 0.26 : 0.24, 0.9, 'xmasSnowNear', 0.1);
  const setSnowVis = (v) => snowLayers.forEach((s) => { s.visible = v; });

  /* 6) 地面薄霜：極淡、步道壓在霜之上；中間留空讓彩虹路清楚 */
  {
    const tex = keep(cv(512, 512, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { const x = Math.random() * w, y = Math.random() * h, r = 1 + Math.random() * 7; g.fillStyle = `rgba(255,255,255,${0.05 + Math.random() * 0.18})`; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); }
    }));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(10, 8);
    const mask = keep(cv(256, 256, (g, w, h) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
      const gr = g.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0.40, 'rgba(0,0,0,0)'); gr.addColorStop(0.455, '#000'); gr.addColorStop(0.545, '#000'); gr.addColorStop(0.60, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }));
    mask.colorSpace = THREE.NoColorSpace;
    const fm = keep(new THREE.MeshBasicMaterial({ map: tex, alphaMap: mask, color: 0xf4f1ea, transparent: true, opacity: phone ? 0.12 : 0.2, depthWrite: false, fog: true,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    const frost = new THREE.Mesh(keep(new THREE.PlaneGeometry(90, 70)), fm);
    frost.rotation.x = -Math.PI / 2; frost.position.set(0, 0.035, 14); frost.renderOrder = 1; frost.name = 'xmasFrost'; root.add(frost);
  }

  /* 7) 暖金黃昏：樓後體積光＋薄霧 */
  const glowTex = keep(cv(128, 512, (g, w, h) => {
    const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(255,255,255,0)'); gx.addColorStop(0.5, 'rgba(255,255,255,1)'); gx.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gx; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-in';
    const gy = g.createLinearGradient(0, 0, 0, h); gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(0.3, 'rgba(0,0,0,0.9)'); gy.addColorStop(0.75, 'rgba(0,0,0,0.35)'); gy.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gy; g.fillRect(0, 0, w, h);
  }));
  const beams = [];
  {
    const bm = keep(new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffc070, transparent: true, opacity: phone ? 0.10 : 0.16, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }));
    [[-14, 7, -0.25], [-5, 9, -0.08], [4, 8, 0.1], [13, 6.5, 0.26]].forEach(([x, w, tilt]) => {
      const b = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, 95)), bm);
      b.position.set(x * 1.3, 78, -40); b.rotation.z = tilt; b.renderOrder = -2; b.name = 'xmasBeam'; root.add(b); beams.push(b);
    });
    const sun = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: disc, color: 0xffb860, transparent: true, opacity: phone ? 0.22 : 0.3, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
    sun.scale.set(56, 56, 1); sun.position.set(0, 96, -46); sun.renderOrder = -3; root.add(sun);
  }
  {
    const fogTex = keep(cv(256, 128, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.save(); g.scale(1, h / w); g.fillRect(0, 0, w, w); g.restore();
    }));
    const fm = keep(new THREE.SpriteMaterial({ map: fogTex, color: 0xffe6c2, transparent: true, opacity: phone ? 0.10 : 0.13, depthWrite: false, fog: false }));
    [[-18, 6], [18, 6], [-24, 20], [24, 20], [-30, 34], [30, 34], [-26, -34], [26, -34]].forEach(([x, z]) => {
      const s = new THREE.Sprite(fm); s.scale.set(22, 4.2, 1); s.position.set(x, 1.4, z); s.renderOrder = 2; root.add(s);
    });
  }

  /* 8) 耶誕老人騎麋鹿雪橇：天上循環飛過；點擊掉禮物 */
  const sleigh = new THREE.Group(); sleigh.name = 'xmasSanta'; root.add(sleigh);
  let motion = true;
  let t = 0;
  const creamM = keep(new THREE.MeshStandardMaterial({ color: 0xfff1cf, metalness: 0.25, roughness: 0.4, emissive: 0xffe2a0, emissiveIntensity: 0.55 }));
  const goldM = keep(new THREE.MeshStandardMaterial({ color: 0xd9ae55, metalness: 0.7, roughness: 0.35, emissive: 0x3a2508, emissiveIntensity: 0.45 }));
  const brownM = keep(new THREE.MeshStandardMaterial({ color: 0x6b3f1c, roughness: 0.7, metalness: 0.1 }));
  const softM = keep(new THREE.MeshStandardMaterial({ color: 0xf7f3ea, roughness: 0.85, metalness: 0.05 }));
  const skinM = keep(new THREE.MeshStandardMaterial({ color: 0xe9c49a, roughness: 0.65 }));
  const deerM = keep(new THREE.MeshStandardMaterial({ color: 0x9a6634, roughness: 0.65, metalness: 0.05, emissive: 0x3a2008, emissiveIntensity: 0.25 }));
  const deerDarkM = keep(new THREE.MeshStandardMaterial({ color: 0x5a3616, roughness: 0.7, metalness: 0.05 }));
  const muzzleM = keep(new THREE.MeshStandardMaterial({ color: 0xf3dcb4, roughness: 0.7, metalness: 0.02 }));
  const reinM = keep(new THREE.MeshStandardMaterial({ color: 0xffe2a0, roughness: 0.4, metalness: 0.5, emissive: 0x6a4a10, emissiveIntensity: 0.5 }));
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const tube = (pts, r, mat, seg = 24, parent = sleigh) => {
    const m = new THREE.Mesh(keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 6, false)), mat);
    parent.add(m); return m;
  };
  const sph = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1, parent = sleigh) => {
    const m = new THREE.Mesh(keep(new THREE.SphereGeometry(r, 14, 10)), mat);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m;
  };
  {
    // 模型前方 = 本地 -x（麋鹿在前、雪橇在後）
    /* 雪橇：兩條弧形滑板，前端往上彎、捲回 */
    [-0.52, 0.52].forEach((z) => {
      tube([V3(1.35, 0.07, z), V3(0.4, 0.04, z), V3(-0.7, 0.05, z), V3(-1.3, 0.18, z), V3(-1.62, 0.52, z), V3(-1.5, 0.86, z), V3(-1.22, 0.8, z)], 0.055, goldM, 48);
      // 滑板支柱
      [[0.85], [-0.55]].forEach(([x]) => {
        const p = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 6)), goldM); p.position.set(x, 0.27, z); sleigh.add(p);
      });
    });
    /* 雪橇車身：側面輪廓（前高後低的弧形擋板＋座位）沿 z 擠出 */
    const prof = new THREE.Shape();
    prof.moveTo(1.15, 0.42);
    prof.lineTo(-0.85, 0.42);
    prof.quadraticCurveTo(-1.35, 0.46, -1.42, 0.95);
    prof.quadraticCurveTo(-1.46, 1.28, -1.12, 1.22);
    prof.quadraticCurveTo(-0.8, 0.9, -0.2, 0.82);
    prof.lineTo(0.75, 0.8);
    prof.lineTo(0.82, 1.35);   // 後靠背
    prof.lineTo(1.12, 1.35);
    prof.lineTo(1.15, 0.42);
    const bodyGeo = keep(new THREE.ExtrudeGeometry(prof, { depth: 0.92, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 14 }));
    const body = new THREE.Mesh(bodyGeo, goldM); body.position.z = -0.46; sleigh.add(body);
    // 車身上緣奶油色飾條（兩側）
    [-0.49, 0.49].forEach((z) => {
      tube([V3(1.14, 1.37, z), V3(0.82, 1.37, z)], 0.035, creamM, 4);
      tube([V3(-1.12, 1.25, z), V3(-1.38, 1.12, z), V3(-1.42, 0.8, z), V3(-1.2, 0.5, z), V3(-0.6, 0.44, z)], 0.03, creamM, 24);
    });
    /* 耶誕老人：圓肚子、白色大鬍子、斜戴尖帽＋絨球 */
    const santa = new THREE.Group(); santa.name = 'xmasSantaBody'; santa.position.set(0.35, 0.8, 0); sleigh.add(santa);
    sph(0.46, goldM, 0.0, 0.42, 0, 1.0, 0.95, 0.92, santa);            // 圓肚子
    const belt = new THREE.Mesh(keep(new THREE.TorusGeometry(0.44, 0.05, 6, 20)), creamM); belt.rotation.x = Math.PI / 2; belt.position.set(0, 0.22, 0); belt.scale.set(1.0, 0.92, 1); santa.add(belt);
    sph(0.24, goldM, 0.0, 0.86, 0, 1, 0.8, 0.95, santa);                // 胸口／肩
    // 手臂往前握韁繩
    [-0.26, 0.26].forEach((z) => {
      const arm = new THREE.Mesh(keep(new THREE.CapsuleGeometry(0.1, 0.42, 4, 8)), goldM);
      arm.position.set(-0.3, 0.78, z); arm.rotation.z = Math.PI / 2 - 0.35; santa.add(arm);
      sph(0.1, creamM, -0.56, 0.66, z, 1, 1, 1, santa);                 // 手套
    });
    sph(0.24, skinM, -0.08, 1.2, 0, 1, 1, 0.95, santa);                 // 頭（直接坐在肚子上）
    // 大白鬍子：蓋住下巴、往前下垂到肚子
    sph(0.25, softM, -0.24, 1.06, 0, 0.95, 1.0, 1.0, santa);
    sph(0.19, softM, -0.3, 0.82, 0, 0.85, 1.15, 0.85, santa);
    sph(0.12, softM, -0.28, 0.62, 0, 0.8, 1.2, 0.75, santa);
    [-0.13, 0.13].forEach((z) => sph(0.12, softM, -0.2, 1.2, z, 1.1, 0.55, 0.7, santa)); // 白色八字鬍
    sph(0.075, skinM, -0.33, 1.22, 0, 1, 0.9, 1, santa);                // 鼻子
    [-0.1, 0.1].forEach((z) => sph(0.035, deerDarkM, -0.29, 1.31, z, 1, 1, 1, santa)); // 眼睛
    // 帽：白絨邊＋往後斜的金色尖帽＋絨球
    const brim = new THREE.Mesh(keep(new THREE.TorusGeometry(0.24, 0.065, 8, 20)), softM); brim.rotation.x = Math.PI / 2; brim.position.set(-0.06, 1.4, 0); santa.add(brim);
    const hatG = new THREE.Group(); hatG.name = 'xmasSantaHat'; hatG.position.set(-0.06, 1.4, 0); hatG.rotation.z = -0.6; santa.add(hatG);
    const hat = new THREE.Mesh(keep(new THREE.ConeGeometry(0.24, 0.7, 14)), goldM); hat.position.set(0, 0.35, 0); hatG.add(hat);
    sph(0.1, softM, 0, 0.72, 0, 1, 1, 1, hatG);                         // 絨球（跟著帽尖）
    /* 麋鹿 ×2 */
    const deerHeads = [];
    [-0.5, 0.5].forEach((z, di) => {
      const deer = new THREE.Group(); deer.name = di === 0 ? 'xmasDeerA' : 'xmasDeerB'; deer.position.set(-2.95, 0.0, z); sleigh.add(deer);
      sph(0.42, deerM, 0, 0.72, 0, 1.45, 0.85, 0.72, deer);            // 身體
      sph(0.2, muzzleM, 0.5, 0.66, 0, 0.8, 0.8, 0.62, deer);           // 尾部淺色
      // 脖子：往前上
      const neck = new THREE.Mesh(keep(new THREE.CapsuleGeometry(0.14, 0.5, 4, 8)), deerM);
      neck.position.set(-0.62, 1.08, 0); neck.rotation.z = -0.75; deer.add(neck);
      sph(0.2, deerM, -0.92, 1.42, 0, 1.15, 0.9, 0.85, deer);          // 頭
      const snout = new THREE.Mesh(keep(new THREE.CapsuleGeometry(0.1, 0.22, 4, 8)), muzzleM);
      snout.position.set(-1.2, 1.34, 0); snout.rotation.z = Math.PI / 2 - 0.2; deer.add(snout);
      sph(0.06, deerDarkM, -1.36, 1.33, 0, 1, 0.8, 1.2, deer);         // 鼻頭
      [-0.1, 0.1].forEach((ez) => sph(0.035, deerDarkM, -1.0, 1.5, ez, 1, 1, 1, deer));
      // 耳朵
      [-1, 1].forEach((sd) => {
        const ear = sph(0.09, deerM, -0.8, 1.56, sd * 0.2, 0.6, 0.35, 1.4, deer); ear.rotation.x = sd * 0.5;
      });
      // 分叉鹿角：主幹往上後彎，兩根分叉
      [-1, 1].forEach((sd) => {
        const zz = sd * 0.1;
        tube([V3(-0.86, 1.58, zz), V3(-0.78, 1.95, sd * 0.2), V3(-0.55, 2.3, sd * 0.32), V3(-0.25, 2.5, sd * 0.4)], 0.035, goldM, 16, deer);
        tube([V3(-0.78, 1.95, sd * 0.2), V3(-1.0, 2.2, sd * 0.26), V3(-1.12, 2.42, sd * 0.3)], 0.026, goldM, 10, deer);
        tube([V3(-0.55, 2.3, sd * 0.32), V3(-0.62, 2.62, sd * 0.38)], 0.024, goldM, 8, deer);
        tube([V3(-0.82, 1.78, sd * 0.15), V3(-1.08, 1.86, sd * 0.2)], 0.024, goldM, 6, deer);
      });
      // 四條腿：奔跑姿勢（前腿前伸、後腿後蹬）
      const legGeo = keep(new THREE.CapsuleGeometry(0.055, 0.62, 3, 6));
      // 每條腿＋蹄合成一組，樞軸在髖部（膠囊上端），繞 z 擺動＝奔跑
      const LEG_HALF = 0.31 + 0.055;
      [[-0.38, -0.15, -0.55, 0], [-0.38, 0.15, -0.25, 0.9], [0.4, -0.15, 0.6, Math.PI], [0.4, 0.15, 0.35, Math.PI + 0.9]].forEach(([lx, lz, tilt, ph], li) => {
        const pivot = new THREE.Group(); pivot.name = 'xmasDeerLeg' + li;
        const lcx = lx + Math.sin(tilt) * 0.3, lcy = 0.36;
        pivot.position.set(lcx - Math.sin(tilt) * LEG_HALF, lcy + Math.cos(tilt) * LEG_HALF, lz);
        deer.add(pivot);
        const leg = new THREE.Mesh(legGeo, deerM); leg.position.set(Math.sin(tilt) * LEG_HALF, -Math.cos(tilt) * LEG_HALF, 0); leg.rotation.z = tilt; pivot.add(leg);
        const hoof = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.065, 0.075, 0.09, 6)), deerDarkM);
        const hx = lx + Math.sin(tilt) * 0.62 - pivot.position.x, hy = 0.36 - Math.cos(tilt) * 0.33 - pivot.position.y;
        hoof.position.set(hx, hy, 0); hoof.rotation.z = tilt; pivot.add(hoof);
      });
      deerHeads.push(V3(-2.95 - 1.0, 1.42, z));
    });
    // 韁繩：從兩隻麋鹿頭部連回雪橇前擋板／老人手
    deerHeads.forEach((h) => {
      tube([h.clone(), V3(-2.4, 1.2, h.z * 0.8), V3(-1.6, 1.1, h.z * 0.6), V3(-0.9, 1.25, h.z * 0.5), V3(-0.22, 1.46, h.z * 0.5)], 0.028, reinM, 28);
    });
    // 整體放大：天空中看得清楚
    sleigh.scale.setScalar(1.45);
    // 隱形大判定盒（跟著放大；手機好點）
    const hit = new THREE.Mesh(keep(new THREE.BoxGeometry(7.2, 3.6, 3.0)), keep(new THREE.MeshBasicMaterial({ visible: false })));
    hit.name = 'xmasSantaHit'; hit.position.set(-1.4, 1.2, 0); hit.userData.xmasSanta = true; sleigh.add(hit);
  }
  const santaHit = sleigh.getObjectByName('xmasSantaHit');
  const santaBody = sleigh.getObjectByName('xmasSantaBody');
  const santaHatG = sleigh.getObjectByName('xmasSantaHat');
  const deerRigList = [sleigh.getObjectByName('xmasDeerA'), sleigh.getObjectByName('xmasDeerB')].map((deer, di) => ({
    deer, baseY: deer.position.y, phase: di * Math.PI,
    legs: deer.children.filter((c) => /^xmasDeerLeg/.test(c.name)).map((pivot, li) => ({ pivot, phase: [0, 0.9, Math.PI, Math.PI + 0.9][li] })),
  }));
  let santaPhase = 0.5; // 與下方 placeSanta(0.5) 一致，避免第一幀跳到左邊
  // v6：飛行路徑改到「預設廣場視角」（電腦 holdCam 廣場／手機廣場）看得到的大樓玻璃帷幕前上方天空。
  // 由左往右直線飛過（模型前方＝本地 -x，固定朝右），飛出畫面後從左邊再進來；高度在行情列／樓名上方，不壓到耶誕樹。
  // 跟著鏡頭：放在鏡頭前方偏上，開場遠景與廣場跟隨鏡頭都看得到整組耶誕老人＋麋鹿。
  // 由左往右飛過畫面（模型前方＝本地 -x）。
  const SANTA_CAM = { dist: 18, up: 0.20, side: 0.62, bob: 0.012 };
  const _santaFwd = new THREE.Vector3();
  const _santaRight = new THREE.Vector3();
  const _santaUp = new THREE.Vector3();
  function placeSanta(u) {
    if (!camera) {
      sleigh.position.set(-20 + 40 * u, 4, 6);
      return;
    }
    camera.updateMatrixWorld(true);
    camera.getWorldDirection(_santaFwd);
    _santaRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    _santaUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
    const portrait = camera.aspect < 0.8;
    sleigh.scale.setScalar(portrait ? 1.15 : 1.45);
    const dist = portrait ? 12 : SANTA_CAM.dist;
    const sideBias = portrait ? 0.02 : 0;
    const upBias = portrait ? 0.34 : SANTA_CAM.up;
    const span = portrait ? 0.22 : SANTA_CAM.side;
    const side = (-span + 2 * span * u + sideBias) * dist;
    const up = (upBias + Math.sin(u * Math.PI * 4) * SANTA_CAM.bob) * dist;
    // 活人感：蝴蝶式飄動（鏡頭座標），用 tick 的時間 t；上下漂＋左右小幅擺＋前後俯仰搖擺
    const fl = santaFloat(portrait);
    sleigh.position.copy(camera.position)
      .addScaledVector(_santaFwd, dist)
      .addScaledVector(_santaRight, side + fl.side * dist)
      .addScaledVector(_santaUp, up + fl.up * dist);
    sleigh.quaternion.copy(camera.quaternion);
    sleigh.rotateY(Math.PI); // 本地 -x（麋鹿）對準畫面右側
    // 本地 z 經 rotateY(π) 後指向鏡頭：rotateZ＝畫面內前後俯仰（前高後低／前低後高）
    sleigh.rotateZ(Math.cos(u * Math.PI * 4) * 0.04 + fl.pitch);
    sleigh.rotateX(fl.roll); // 繞飛行方向左右側傾
  }
  // 飄動（相對鏡頭距離的比例）：蝴蝶式曲線漫遊——與 beauty-fx 蝴蝶同一組不成比例頻率
  //   左右 = sin(a) + 0.35·sin(2.3a+1.3)，上下 = sin(1.6a+0.7) + 0.3·sin(3.7a+0.4)，a = t·w
  // 左右明顯、上下保留；upBias 把停留高度往下移一點，避免往上漂時鹿角／帽子出上緣。
  // 手機直式右側麋鹿已被裁一點：左右漫遊整段往左偏（sideBias），不比原本更往右。
  // 側傾（roll）跟著左右速度、俯仰（pitch）跟著上下速度 → 轉彎時往彎內傾、上升時前端抬高。
  const SANTA_FLOAT = {
    land: { w: 0.62, side: 0.050, sideBias: -0.004, up: 0.030, upBias: -0.020, bank: 2.4, bankMax: 0.11, pitchK: 1.9, pitchMax: 0.10 },
    port: { w: 0.62, side: 0.034, sideBias: -0.136, up: 0.027, upBias: 0.036, bank: 2.4, bankMax: 0.10, pitchK: 1.9, pitchMax: 0.09 },
  };
  function santaFloat(portrait) {
    if (!motion) return { up: 0, side: 0, pitch: 0, roll: 0 };
    const k = portrait ? SANTA_FLOAT.port : SANTA_FLOAT.land;
    const a = t * k.w;
    const fs = Math.sin(a) + 0.35 * Math.sin(a * 2.3 + 1.3);
    const fu = Math.sin(a * 1.6 + 0.7) + 0.3 * Math.sin(a * 3.7 + 0.4);
    const side = k.sideBias + fs * k.side;
    const up = k.upBias + fu * k.up;
    // 對時間的速度（da/dt = w）
    const vs = (Math.cos(a) + 0.35 * 2.3 * Math.cos(a * 2.3 + 1.3)) * k.w * k.side;
    const vu = (1.6 * Math.cos(a * 1.6 + 0.7) + 0.3 * 3.7 * Math.cos(a * 3.7 + 0.4)) * k.w * k.up;
    const cl = (v, m) => Math.max(-m, Math.min(m, v));
    const roll = cl(vs * k.bank, k.bankMax);
    const pitch = cl(vu * k.pitchK, k.pitchMax);
    return { up, side, pitch, roll };
  }
  // 麋鹿奔跑（腿繞髖擺動、身體上下起伏，兩隻錯開半週期）＋耶誕老人在雪橇裡輕彈、帽子輕晃
  const GALLOP_W = 8.4; // rad/s ≈ 1.34 步/秒
  function animateSantaAlive() {
    const on = motion;
    deerRigList.forEach((d) => {
      if (!d.deer) return;
      const ph = t * GALLOP_W + d.phase;
      d.deer.position.y = d.baseY + (on ? Math.sin(ph * 2) * 0.05 + Math.sin(ph) * 0.025 : 0);
      d.deer.rotation.z = on ? Math.sin(ph + 0.8) * 0.07 : 0;
      d.legs.forEach((lg) => { lg.pivot.rotation.z = on ? Math.sin(ph + lg.phase) * 0.5 : 0; });
    });
    if (santaBody) {
      santaBody.position.y = 0.8 + (on ? Math.sin(t * 3.8 + 0.4) * 0.055 : 0);
      santaBody.rotation.z = on ? Math.sin(t * 1.9 + 0.9) * 0.05 : 0;
      santaBody.rotation.x = on ? Math.sin(t * 1.35 + 2.0) * 0.04 : 0;
    }
    if (santaHatG) santaHatG.rotation.z = -0.6 + (on ? Math.sin(t * 4.6 + 1.3) * 0.16 : 0);
  }
  placeSanta(0.5);

  /* 掉落禮物 */
  const gifts = [];
  const giftGold = keep(new THREE.MeshStandardMaterial({ color: 0xd9ae55, metalness: 0.65, roughness: 0.35, emissive: 0x3a2508, emissiveIntensity: 0.4 }));
  const giftCream = keep(new THREE.MeshStandardMaterial({ color: 0xfff1cf, metalness: 0.2, roughness: 0.45, emissive: 0xffe2a0, emissiveIntensity: 0.5 }));
  function makeGift() {
    const g = new THREE.Group(); g.name = 'xmasGift';
    const box = new THREE.Mesh(keep(new THREE.BoxGeometry(0.28, 0.22, 0.28)), giftCream); g.add(box);
    const ribbonV = new THREE.Mesh(keep(new THREE.BoxGeometry(0.06, 0.24, 0.3)), giftGold); g.add(ribbonV);
    const ribbonH = new THREE.Mesh(keep(new THREE.BoxGeometry(0.3, 0.24, 0.06)), giftGold); g.add(ribbonH);
    const bow = new THREE.Mesh(keep(new THREE.SphereGeometry(0.07, 8, 6)), giftGold); bow.position.y = 0.14; g.add(bow);
    return g;
  }
  function spawnGifts(fromPos, n = 1) {
    for (let i = 0; i < n; i++) {
      const g = makeGift();
      // v6：從耶誕老人雪橇下方落下（root 本地座標），左右錯開，慢慢飄落，落地停留 3 秒
      const lp = root.worldToLocal(fromPos.clone());
      g.position.set(
        lp.x + (i - (n - 1) / 2) * 1.4 + (Math.random() - 0.5) * 0.6,
        lp.y - 0.8,
        Math.max(6, Math.min(12, lp.z + 2))
      );
      g.scale.setScalar(2.2);
      root.add(g);
      gifts.push({ mesh: g, vy: -0.6, life: 0, done: false, spin: (Math.random() - 0.5) * 3 });
    }
  }
  function notifyGift(n) {
    try {
      if (window.__niuma && typeof window.__niuma.addXmasGift === 'function') {
        return window.__niuma.addXmasGift(n);
      }
    } catch (e) { /* ignore */ }
    return { ok: false, why: 'no-handler' };
  }

  // 天幕與光色改暖金黃昏
  const sky = scene.getObjectByName('beautySkyDome');
  const skyCol0 = sky && sky.material && sky.material.color ? sky.material.color.clone() : null;
  if (sky && sky.material && sky.material.color) sky.material.color.multiply(new THREE.Color(1.0, 0.70, 0.50));
  const moonCol0 = moon ? moon.color.clone() : null;
  if (moon) moon.color.setRGB(1.0, 0.78, 0.52);
  const warm0 = grade && grade.uniforms && grade.uniforms.uWarm ? grade.uniforms.uWarm.value : null;
  if (warm0 != null) grade.uniforms.uWarm.value = 0.15;

  try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) motion = false; } catch (e) { /* ignore */ }
  try { if (document.body.classList.contains('uk-lowmotion')) motion = false; } catch (e) { /* ignore */ }
  function setMotion(on) {
    motion = !!on;
    bulbMat.uniforms.uTw.value = motion ? 0.8 : 0; winMat.uniforms.uTw.value = motion ? 0.8 : 0;
    setSnowVis(motion);
  }
  setMotion(motion);

  let lastDropAt = -99;
  let santaHidden = false;
  function tick(dt, state) {
    if (motion) t += dt;
    bulbMat.uniforms.uTime.value = t; winMat.uniforms.uTime.value = t;
    winSway.forEach((w) => { w.g.rotation.z = motion ? Math.sin(t * 0.9 + w.ph) * 0.08 : 0; w.g.rotation.y = motion ? Math.sin(t * 0.6 + w.ph) * w.amp : 0; });
    snowLayers.forEach((s) => { s.material.uniforms.uTime.value = t; });
    const pr = renderer ? renderer.getPixelRatio() : 1, hpx = (renderer && renderer.domElement && renderer.domElement.height) || 800;
    const scale = hpx * 0.5 / Math.tan(THREE.MathUtils.degToRad((camera && camera.fov) || 50) / 2) / Math.max(1, pr) * pr;
    bulbMat.uniforms.uScale.value = scale; winMat.uniforms.uScale.value = scale; snowLayers.forEach((s) => { s.material.uniforms.uScale.value = scale; });
    if (camera) beams.forEach((b) => { b.rotation.y = Math.atan2(camera.position.x - b.position.x, camera.position.z - b.position.z); });
    const m = state && state.mode;
    const outside = !!(state && state.outdoor) || m === 'intro' || m === 'circle' || m === 'orbit' || m === 'ride';
    if (renderer && dressing.visible && outside) renderer.toneMappingExposure *= 0.92;
    if (warm0 != null) grade.uniforms.uWarm.value = outside ? 0.15 : warm0;
    beams.forEach((b) => { b.visible = !camera || camera.position.z > -10; });
    if (atmos && atmos.uniforms) {
      const u = atmos.uniforms;
      if (u.uSunCol) u.uSunCol.value.set(1.0, 0.72, 0.42);
      if (u.uFogCol) u.uFogCol.value.set(0.90, 0.72, 0.56);
    }
    // 耶誕老人飛行／靜止
    // 進到大樓（大廳室內／其他樓層）就隱藏耶誕老人＋麋鹿；回到戶外廣場才再出現。
    // 開場／落地頁（intro／orbit／circle／ride）照舊顯示；跟隨鏡頭走到戶外廣場（follow／hold／zone…）也顯示。
    const cine = m === 'intro' || m === 'orbit' || m === 'circle' || m === 'ride';
    const outdoorNow = !!(state && state.outdoor);
    const wasHidden = santaHidden;
    santaHidden = !(cine || outdoorNow);
    sleigh.visible = !santaHidden;
    // 大雪與大門佈置只在戶外（落地頁＋廣場）；進大樓（大廳／任何樓層）完全不下雪
    setSnowVis(motion && !santaHidden);
    facadeDecor.visible = !santaHidden;
    if (santaHidden && !wasHidden) {
      // 剛進大樓：清掉還在飄的小禮物
      for (let i = gifts.length - 1; i >= 0; i--) { try { gifts[i].mesh.removeFromParent(); } catch (e) {} gifts.splice(i, 1); }
    }
    if (motion) santaPhase = (santaPhase + dt * 0.03) % 1;
    // 每幀重新貼到鏡頭座標（低動態時也跟隨鏡頭，但不加飄動）
    placeSanta(santaPhase);
    animateSantaAlive();
    // 禮物落下
    for (let i = gifts.length - 1; i >= 0; i--) {
      const g = gifts[i];
      if (g.done) continue;
      g.life += dt;
      g.vy -= 1.1 * dt;
      g.vy = Math.max(g.vy, -3.2);   // 終端速度：慢慢飄
      g.mesh.position.y += g.vy * dt;
      g.mesh.position.x += Math.sin(g.life * 2.2 + g.spin) * 0.35 * dt;
      g.mesh.rotation.y += g.spin * dt;
      g.mesh.rotation.x += dt * 0.8;
      if (g.mesh.position.y <= 0.2) {
        g.mesh.position.y = 0.2;
        g.done = true;
        setTimeout(() => { try { g.mesh.removeFromParent(); } catch (e) {} }, 3000);
        gifts.splice(i, 1);
      }
    }
  }
  function pick(raycaster) {
    if (!santaHit || !sleigh.visible) return null;
    const hits = raycaster.intersectObject(santaHit, false);
    if (!hits.length) return null;
    // 冷卻，避免連點刷（用真實時間，避免開場 t 尚小被誤判）
    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() / 1000 : t;
    if (now - lastDropAt < 0.8) return { kind: 'santa', cooled: true };
    lastDropAt = now;
    // 先問包包還能不能收（每日上限）
    let can = 2;
    try {
      const bag = window.__niuma && window.__niuma.S && window.__niuma.S.xmasBag;
      if (bag) {
        const day = (typeof window.__niuma.today === 'function') ? null : null;
      }
      // 用 addXmasGift(0) 不存在；改讀狀態
      const st = window.__niuma && window.__niuma.S && window.__niuma.S.xmasBag;
      if (st) {
        const key = (() => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); } catch (e) { return ''; } })();
        const used = st.day === key ? (st.dayCount | 0) : 0;
        can = Math.max(0, XMAS_GIFT_DAILY_CAP - used);
      }
    } catch (e) { /* ignore */ }
    if (can <= 0) {
      try { window.__niuma && window.__niuma.toast && window.__niuma.toast('今天的耶誕小禮物已達上限（' + XMAS_GIFT_DAILY_CAP + ' 個）'); } catch (e) {}
      return { kind: 'santa', capped: true };
    }
    const n = Math.min(can, 1 + ((Math.random() * 2) | 0)); // 1–2 個，不超過剩餘額度
    const credited = notifyGift(n);
    const got = (credited && credited.ok) ? (credited.got || n) : 0;
    if (!got) {
      try { window.__niuma && window.__niuma.toast && window.__niuma.toast((credited && credited.why === 'cap') ? ('今天的耶誕小禮物已達上限（' + XMAS_GIFT_DAILY_CAP + ' 個）') : '沒有收到禮物'); } catch (e) {}
      return { kind: 'santa', capped: true, credited };
    }
    const from = new THREE.Vector3();
    sleigh.getWorldPosition(from);
    from.y -= 0.5;
    spawnGifts(from, got);
    try { window.__niuma && window.__niuma.toast && window.__niuma.toast('耶誕小禮物 +' + got + '（包包共 ' + ((credited && credited.gifts) || got) + '）'); } catch (e) {}
    return { kind: 'santa', n: got, credited };
  }
  function info() {
    return {
      active: true, bulbs: nB, snow: nS, snowVisible: snowLayers.some((s) => s.visible), decorVisible: facadeDecor.visible, winVisible: winDecor.visible, motion,
      tree: TREE.toArray(), treeScale: TREE_SCALE, santa: sleigh.position.toArray(), gifts: gifts.length,
      santaBox: (() => { root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(sleigh); return { min: b.min.toArray(), max: b.max.toArray(), center: b.getCenter(new THREE.Vector3()).toArray() }; })(),
      cam: camera ? { pos: camera.position.toArray(), fov: camera.fov, aspect: camera.aspect } : null,
      sideTrees: sideTrees.map((g) => g.position.toArray().concat([g.scale.x])),
      sakuraHidden: sakuraHidden.map((o) => o.name + ':' + o.visible),
      giftDailyCap: XMAS_GIFT_DAILY_CAP,
      // v5 除錯：每棵耶誕樹的世界旋轉（檢查斜樹）
      dbgCam: (() => { try { return { pos: camera.position.toArray().map(v=>+v.toFixed(2)), q: camera.quaternion.toArray().map(v=>+v.toFixed(3)), fov: camera.fov, aspect: camera.aspect, size: renderer ? [renderer.domElement.width, renderer.domElement.height, renderer.domElement.clientWidth, renderer.domElement.clientHeight] : null }; } catch (e) { return String(e); } })(),
      dbgTrees: (() => { const out = []; scene.updateMatrixWorld(true); scene.traverse((o) => { if (o.name === 'xmasTree' || /^xmasSideTree\d+$/.test(o.name)) { const q = o.getWorldQuaternion(new THREE.Quaternion()); const e = new THREE.Euler().setFromQuaternion(q); const wp = o.getWorldPosition(new THREE.Vector3()); const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q); const proj = (v) => { if (!camera) return null; camera.updateMatrixWorld(true); if (camera.parent) camera.parent.updateMatrixWorld(true); const c = v.clone().project(camera); const el = renderer && renderer.domElement; const W = el ? el.clientWidth : 1, H = el ? el.clientHeight : 1; return [Math.round((c.x + 1) / 2 * W), Math.round((1 - c.y) / 2 * H)]; };
    const basePx = proj(wp.clone()); const topPx = proj(wp.clone().add(new THREE.Vector3(0, 4.25 * o.scale.y, 0)));
    const chain = []; let a = o; while (a) { chain.push((a.name || a.type) + ':r[' + [a.rotation.x, a.rotation.y, a.rotation.z].map((v) => v.toFixed(3)).join(',') + ']'); a = a.parent; } out.push({ name: o.name, basePx, topPx, scale: +o.scale.x.toFixed(2), pos: wp.toArray().map((v) => +v.toFixed(2)), euler: [e.x, e.y, e.z].map((v) => +v.toFixed(3)), up: up.toArray().map((v) => +v.toFixed(3)), chain }); } }); return out; })(),
    };
  }
  function dispose() {
    root.removeFromParent();
    sakuraHidden.forEach((o) => { o.visible = true; });
    if (sky && skyCol0) sky.material.color.copy(skyCol0);
    if (moon && moonCol0) moon.color.copy(moonCol0);
    if (warm0 != null) grade.uniforms.uWarm.value = warm0;
  }
  // v5 除錯：列出場景物件（找斜樹來源）
  const dbgScreen = (pts) => { camera.updateMatrixWorld(true); const el = renderer.domElement; const W = el.clientWidth, H = el.clientHeight; return pts.map((p) => { const c = new THREE.Vector3(p[0], p[1], p[2]).project(camera); return [Math.round((c.x + 1) / 2 * W), Math.round((1 - c.y) / 2 * H), +c.z.toFixed(3)]; }); };
  const dbgRay = (pts) => { camera.updateMatrixWorld(true); const rc = new THREE.Raycaster(); const el = renderer.domElement; const W = el.clientWidth, H = el.clientHeight; return pts.map((p) => { const v = new THREE.Vector3(p[0], p[1], p[2]); const c = v.clone().project(camera); const dir = v.clone().sub(camera.position); const dist = dir.length(); rc.set(camera.position, dir.normalize()); rc.far = dist - 0.5; const hits = rc.intersectObjects(scene.children, true).filter((h) => { let o = h.object, vis = true; while (o) { if (!o.visible) vis = false; o = o.parent; } const m = h.object.material; const transp = m && (m.transparent && m.opacity < 0.6 || m.visible === false); return vis && !transp && h.object.type !== 'Sprite' && h.object.type !== 'Points'; }); return { p, px: [Math.round((c.x + 1) / 2 * W), Math.round((1 - c.y) / 2 * H)], blocked: hits.length ? (hits[0].object.name || hits[0].object.parent && hits[0].object.parent.name || hits[0].object.type) : null }; }); };
  const dbgMark = (pts, size = 0.6) => { const g = new THREE.Group(); g.name = 'dbgMarks'; const cols = [0xff2020, 0x20ff20, 0x2060ff, 0xff20ff, 0x20ffff, 0xffff20]; pts.forEach((p, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(size, 10, 8), new THREE.MeshBasicMaterial({ color: cols[i % cols.length], depthTest: true })); m.renderOrder = 999; m.position.set(p[0], p[1], p[2]); g.add(m); }); scene.add(g); return pts.length; };
  const dbgCanopy = () => { const pts = ctx.canopy || []; const trees = (ctx.trees || []); const res = trees.map((t) => ({ t: [t.x, t.z, t.s], n: 0, minx: 1e9, maxx: -1e9, miny: 1e9, maxy: -1e9, minz: 1e9, maxz: -1e9, sx: 0, sz: 0 })); pts.forEach((p) => { let bi = -1, bd = 1e9; trees.forEach((t, i) => { const d = Math.hypot(p.x - t.x, p.z - t.z); if (d < bd) { bd = d; bi = i; } }); if (bi < 0 || bd > 9 * (Number(trees[bi].s) || 2)) return; const r = res[bi]; r.n++; r.minx = Math.min(r.minx, p.x); r.maxx = Math.max(r.maxx, p.x); r.miny = Math.min(r.miny, p.y); r.maxy = Math.max(r.maxy, p.y); r.minz = Math.min(r.minz, p.z); r.maxz = Math.max(r.maxz, p.z); r.sx += p.x; r.sz += p.z; }); return res.map((r) => ({ t: r.t, n: r.n, cx: +(r.sx / Math.max(1, r.n)).toFixed(1), cz: +(r.sz / Math.max(1, r.n)).toFixed(1), w: +(r.maxx - r.minx).toFixed(1), d: +(r.maxz - r.minz).toFixed(1), ymin: +r.miny.toFixed(1), ymax: +r.maxy.toFixed(1) })); };
  const dbgCanopyQ = () => { const pts = ctx.canopy || []; const trees = (ctx.trees || []); const groups = trees.map(() => []); pts.forEach((p) => { let bi = -1, bd = 1e9; trees.forEach((t, i) => { const d = Math.hypot(p.x - t.x, p.z - t.z) / (Number(t.s) || 2); if (d < bd) { bd = d; bi = i; } }); if (bi >= 0) groups[bi].push(p); }); const q = (arr, f) => { const a = arr.slice().sort((x, y) => x - y); return a.length ? +a[Math.min(a.length - 1, Math.floor(f * a.length))].toFixed(1) : null; }; return trees.map((t, i) => { const g = groups[i]; const cx = g.reduce((s, p) => s + p.x, 0) / Math.max(1, g.length), cz = g.reduce((s, p) => s + p.z, 0) / Math.max(1, g.length); const rr = g.map((p) => Math.hypot(p.x - cx, p.z - cz)); const ys = g.map((p) => p.y); return { t: [t.x, t.z, t.s], n: g.length, c: [+cx.toFixed(1), +cz.toFixed(1)], r50: q(rr, 0.5), r80: q(rr, 0.8), r90: q(rr, 0.9), y10: q(ys, 0.1), y50: q(ys, 0.5), y90: q(ys, 0.9) }; }); };
  const dbgKids = () => { const out = []; scene.updateMatrixWorld(true); scene.traverse((g) => { if (!(g.name === 'xmasTree' || /^xmasSideTree\d+$/.test(g.name))) return; g.children.forEach((o) => { const q = o.getWorldQuaternion(new THREE.Quaternion()); const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q); const m = o.matrixWorld.elements; out.push([g.name, o.name || o.geometry.type, o.position.toArray().map((v) => +v.toFixed(2)), [o.rotation.x, o.rotation.y, o.rotation.z].map((v) => +v.toFixed(3)), up.toArray().map((v) => +v.toFixed(3)), 'matY=' + [m[4], m[5], m[6]].map((v) => +v.toFixed(3)).join(','), o.visible]); }); }); return out; };
  const dbgRib = () => { const out = []; ribbonsDbg.forEach((r, i) => { const q = r.getWorldQuaternion(new THREE.Quaternion()); r.geometry.computeBoundingBox(); const bb = r.geometry.boundingBox; out.push({ i, rot: [r.rotation.x, r.rotation.y, r.rotation.z].map((v) => +v.toFixed(3)), pos: r.position.toArray().map((v) => +v.toFixed(2)), localBB: [bb.min.toArray(), bb.max.toArray()].map((a) => a.map((v) => +v.toFixed(1))), col: '#' + r.material.color.getHexString(), vis: r.visible }); }); return out; };
  const ribbonsDbg = [];
  scene.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.type === 'BufferGeometry' && o.material && o.material.color && [0xff7a5a, 0x5cc9e0, 0xffe2c0, 0xff9fbf, 0xffc46a, 0xff6f8a].includes(o.material.color.getHex()) && o.parent && o.parent.name === 'beautyDressing') ribbonsDbg.push(o); });
  const dbgHide = (px, py, r = 25, par = '') => { const hid = []; scene.updateMatrixWorld(true); scene.traverse((o) => { if (!(o.isMesh || o.isSprite || o.isPoints)) return; const b = new THREE.Box3().setFromObject(o); if (b.isEmpty()) return; const c = b.getCenter(new THREE.Vector3()).project(camera); const x = (c.x + 1) / 2 * 1440, y = (1 - c.y) / 2 * 900; if (Math.hypot(x - px, y - py) < r && (!par || (o.parent && o.parent.name === par))) { o.visible = false; hid.push([o.name || o.type, o.parent ? o.parent.name : '', Math.round(x), Math.round(y), o.material && o.material.color ? '#' + o.material.color.getHexString() : '']); } }); return hid; };
  const dbgList = () => { const out = []; scene.updateMatrixWorld(true); scene.traverse((o) => { if (!(o.isMesh || o.isInstancedMesh || o.isPoints || o.isSprite)) return; const wp = o.getWorldPosition(new THREE.Vector3()); const q = o.getWorldQuaternion(new THREE.Quaternion()); const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q); const b = new THREE.Box3().setFromObject(o); const pr = (v) => { const c = v.clone().project(camera); return [Math.round((c.x + 1) / 2 * 1440), Math.round((1 - c.y) / 2 * 900)]; }; let vis = o.visible; let a = o.parent; while (a && vis) { vis = a.visible; a = a.parent; } if (!vis) return; if (b.isEmpty()) return; const c = b.getCenter(new THREE.Vector3()); const px = pr(c); if (px[0] < -200 || px[0] > 1700 || px[1] < -200 || px[1] > 1100) return; out.push({ n: o.name || o.type, par: o.parent ? (o.parent.name || o.parent.type) : '', c: c.toArray().map((v) => +v.toFixed(1)), size: b.getSize(new THREE.Vector3()).toArray().map((v) => +v.toFixed(1)), up: up.toArray().map((v) => +v.toFixed(2)), px, col: o.material && o.material.color ? '#' + o.material.color.getHexString() : '' }); }); return out; };
  const setSantaU = (u) => { santaPhase = ((u % 1) + 1) % 1; placeSanta(santaPhase); };
  const api = { tick, setMotion, info, dispose, pick, active: true, setSantaU, dbgList, dbgHide, dbgKids, dbgRib, dbgScreen, dbgRay, dbgMark, dbgCanopy, dbgCanopyQ };
  window.__niumaXmas = api;
  return api;
}

/** 在角色頭上疊加暖金／奶油聖誕帽（取代既有帽子顯示；不改擁有資料）。
 *  wearHead 原點＝頭中心；頭盒 y∈[-0.31,0.31]、z∈[-0.33,0.33]（臉朝 +z）。
 *  帽戴在頭頂、略往前，帽身斜向角色右側垂下，白色絨邊與絨球，避開兩側牛角。 */
export function applyXmasHat(wearHead, helpers) {
  if (!xmasActive() || !wearHead) return false;
  const { keep, std } = helpers;
  while (wearHead.children.length) wearHead.remove(wearHead.children[0]);
  const gold = std(0xe2b95e, { roughness: 0.4, metalness: 0.35, emissive: 0x6a4a12, emissiveIntensity: 0.45 });
  const soft = std(0xfbf7ee, { roughness: 0.9, metalness: 0.02, emissive: 0xfff6e0, emissiveIntensity: 0.18 });
  const hat = new THREE.Group(); hat.name = 'xmasHat';
  hat.position.set(0, 0.3, 0.05);
  wearHead.add(hat);
  // 白色絨邊：粗絨圈，坐在頭頂
  const brim = new THREE.Mesh(keep(new THREE.TorusGeometry(0.33, 0.085, 10, 28)), soft);
  brim.rotation.x = Math.PI / 2; brim.position.set(0, 0.05, 0); brim.scale.set(1, 1, 0.95); hat.add(brim);
  // 帽身：尖錐，底部坐在絨邊裡，往角色右側傾斜、略往前
  const body = new THREE.Group(); body.position.set(0, 0.04, 0.02); body.rotation.z = 0.5; body.rotation.x = -0.12; hat.add(body);
  const cone = new THREE.Mesh(keep(new THREE.ConeGeometry(0.3, 0.66, 18)), gold);
  cone.position.y = 0.33; body.add(cone);
  // 絨球在帽尖（往帽尖內側壓一點，確保貼著帽尖）
  const pom = new THREE.Mesh(keep(new THREE.SphereGeometry(0.1, 12, 10)), soft);
  pom.position.set(0, 0.64, 0); body.add(pom);
  return true;
}
