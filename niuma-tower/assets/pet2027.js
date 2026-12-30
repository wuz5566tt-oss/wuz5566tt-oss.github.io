/* 牛馬交易上班日｜2027 跨年兩款限定養成小牛馬（鎏金星光 × 赤焰福運）
 * 純 Three.js 程序建模＋固定物件池（零每幀分配），手機 390x844 流暢運行
 * 僅使用對外身分「董事長 LEO易凡」，不帶單、不喊單、不承諾獲利，內容非投資建議
 */
import * as THREE from "three";

export const PET_STORAGE_KEY = "niuma-pet-2027-v1";
const LINE_URL_DEFAULT = "https://line.me/ti/p/CBQvM2N2qf";
const LINE_ID_DEFAULT = "wuzakakak";

export const PET_SPECIES = {
  starlight: {
    id: "starlight",
    name: "鎏金星光小牛馬",
    shortName: "鎏金星光",
    badge: "🌟 香檳金 × 深夜藍",
    tagline: "穩健節奏・星軌守護",
    desc: "深夜藍星光毛色綴上香檳金鬃毛與星冠，擅長用冷靜節奏陪你看懂結構。",
    trickName: "星軌繞身懸浮",
    trickDesc: "展開雙星環懸浮旋轉，灑下香檳金星塵",
    streakGear: "星光雙金角＋香檳金榮譽光環",
    cssClass: "starlight",
    colors: {
      coat: 0x1a2856,
      snout: 0xffe4be,
      accent: 0xffd274,
      gold: 0xffdf88,
      hoof: 0x24345c,
      glow: 0xffe69c,
      p1: 0xffe49c,
      p2: 0x76e0ff,
      ring: 0xffe49e,
      cape: 0x233874,
    },
    stages: [
      { stage: 1, minLv: 1, careDays: 0, name: "幼年星光", desc: "星光幼馬與迷你浮光星", badge: "🌟" },
      { stage: 2, minLv: 4, careDays: 3, name: "成長星耀", desc: "金色胸章與星耀環繞光環", badge: "✨" },
      { stage: 3, minLv: 7, careDays: 7, name: "鎏金星冠", desc: "鎏金星冠與背後星環", badge: "💫" },
      { stage: 4, minLv: 10, careDays: 14, name: "星軌御駿", desc: "體型成長・深夜藍金邊披風與雙層星軌光環", badge: "🌠" },
      { stage: 5, minLv: 13, careDays: 21, name: "滿級星輝神駿", desc: "星輝御冠・流光雙翼・發光鬃毛與腳下金色坐騎光圈", badge: "👑" },
    ],
    quotes: [
      "鎏金星光蹭蹭你：今天也先看結構再布局，活下來比什麼都重要！",
      "小牛馬撒下星塵：不追高、不硬扛，把節奏握在自己手裡最踏實。",
      "鎏金星光眨眨眼：每天回廣場走走，心態穩了判斷自然更清楚。",
      "小牛馬輕點星環：先守住本金與紀律，時間會站在冷靜的人這邊。",
      "鎏金星光開心轉圈：2027 絕版限定，只陪你一步步穩健成長！",
    ],
    bubbles: ["✨ 先看結構再布局", "🌟 今天想看跨年煙火", "🍬 嘴饞想吃星光方糖", "💛 穩住節奏最帥！", "⭐ 陪你一起活下來"],
    cheerGuess: "🌟 鎏金星光揮動星光為你應援：冷靜觀察、守住紀律！",
  },
  crimson: {
    id: "crimson",
    name: "赤焰福運小牛馬",
    shortName: "赤焰福運",
    badge: "🧧 朱紅鎏金 × 暖玉白",
    tagline: "新年破關・赤金福運",
    desc: "暖玉白毛色披上朱紅鎏金福結與祥雲金環，元氣滿滿陪你迎戰 2027 新關卡。",
    trickName: "火環跳躍福運火花",
    trickDesc: "躍過赤金火環空中轉體，綻放暖金火花與福運金光",
    streakGear: "紅金小披風＋赤金榮譽光環",
    cssClass: "crimson",
    colors: {
      coat: 0xf7eee3,
      snout: 0xffe2cc,
      accent: 0xd9382e,
      gold: 0xffcc5c,
      hoof: 0x6b221e,
      glow: 0xffb35c,
      p1: 0xffc857,
      p2: 0xff5a45,
      ring: 0xff9852,
      cape: 0xc92a24,
    },
    stages: [
      { stage: 1, minLv: 1, careDays: 0, name: "幼年福運", desc: "紅金福結與暖金火花", badge: "🧧" },
      { stage: 2, minLv: 4, careDays: 3, name: "成長祥雲", desc: "祥雲金環與赤金福墜", badge: "🔥" },
      { stage: 3, minLv: 7, careDays: 7, name: "緋金御冠", desc: "緋金御冠與赤金祥雲環", badge: "🏮" },
      { stage: 4, minLv: 10, careDays: 14, name: "赤焰御駿", desc: "體型成長・朱紅鎏金披風與雙層赤焰光環", badge: "🎇" },
      { stage: 5, minLv: 13, careDays: 21, name: "滿級赤焰神駿", desc: "赤金帝冠・烈焰金翼・發光金鬃與腳下金色坐騎光圈", badge: "👑" },
    ],
    quotes: [
      "赤焰福運抖抖披風：2027 新關卡一起破關，紀律到位就有底氣！",
      "小牛馬蹦蹦跳跳：別怕短線震盪，按計畫布局才走得長遠！",
      "赤焰福運冒出暖金火花：每天打卡練盤感，基本功永遠不會背叛你。",
      "小牛馬拍拍蹄子：不聽明牌、不盲目跟風，用自己的眼睛看懂市場！",
      "赤焰福運元氣滿滿：祝你 2027 交易順心、生活安穩又踏實！",
    ],
    bubbles: ["🔥 新年破關衝一波！", "🧧 陪你把紀律練滿", "🍎 想吃黃金蘋果～", "🎆 跨年煙火太美啦！", "💪 活下來就能贏在長跑"],
    cheerGuess: "🔥 赤焰福運舞動紅金彩帶應援：看懂方向、不躁進！",
  },
};

export const PET_SNACKS = [
  { id: "sugar", name: "星光方糖", ico: "🍬", price: 15, hunger: 22, intimacy: 10, xp: 22 },
  { id: "coffee_cookie", name: "手沖咖啡豆餅", ico: "🍪", price: 30, hunger: 38, intimacy: 18, xp: 45 },
  { id: "gold_apple", name: "黃金蘋果", ico: "🍎", price: 50, hunger: 60, intimacy: 30, xp: 85 },
];

const SURPRISE_EVENTS = [
  { id: "orb", title: "追金光球", desc: "小牛馬在廣場發現一顆閃亮金光球，開心地追著轉了三圈！", act: "zoomies", intimacy: 14, xp: 28, coins: 12 },
  { id: "mini_fw", title: "迷你跨年煙火", desc: "小牛馬對夜空施放專屬迷你跨年煙火，仰頭歡呼！", act: "trick", intimacy: 16, xp: 32, coins: 15 },
  { id: "wake", title: "打盹叫醒撒嬌", desc: "你輕輕拍醒正在廣場打盹的小牛馬，牠害羞地蹭了蹭你的手！", act: "pet", intimacy: 12, xp: 25, coins: 10 },
];

export function petLevelFromXp(xp) {
  const n = Math.max(0, xp | 0);
  let lv = 1, rem = n, need = 50;
  while (rem >= need && lv < 20) {
    rem -= need;
    lv += 1;
    need = 50 + (lv - 1) * 20;
  }
  return { lv, curXp: rem, needXp: need };
}

export function petStageFromLv(lv) {
  if (lv >= 7) return 3;
  if (lv >= 4) return 2;
  return 1;
}

/* ---------- 每日照顧養成・五階進化（2026-12-30） ----------
 * 每天（Asia/Taipei）完成 3 次不同種類的照顧＝達成 1 個照顧天；同一種照顧每天只算 1 次，每天上限 3 次。
 * 累積照顧滿 3 天 → 第 2 階；7 天 → 第 3 階；14 天 → 第 4 階；21 天 → 第 5 階並解鎖騎乘。
 * 舊玩家相容：保留原本的 stageFloor（2 或 3 階不倒退），且原本已達第 3 階者標記 legacyRide=true 保留騎乘資格。 */
export const PET_MAX_STAGE = 5;
export const PET_CARE_DAILY_GOAL = 3;
export const PET_CARE_DAYS_STAGE2 = 3;
export const PET_CARE_DAYS_STAGE3 = 7;
export const PET_CARE_DAYS_STAGE4 = 14;
export const PET_CARE_DAYS_STAGE5 = 21;
export const PET_STAGE_DAYS = { 1: 0, 2: PET_CARE_DAYS_STAGE2, 3: PET_CARE_DAYS_STAGE3, 4: PET_CARE_DAYS_STAGE4, 5: PET_CARE_DAYS_STAGE5 };
export const PET_CARE_KINDS = {
  pet: "撫摸", feed: "餵食", toy: "丟玩具", trick: "特技", surprise: "每日驚喜", tap: "廣場點擊",
};

export function petCareStageFromDays(days) {
  const d = Math.max(0, days | 0);
  if (d >= PET_CARE_DAYS_STAGE5) return 5;
  if (d >= PET_CARE_DAYS_STAGE4) return 4;
  if (d >= PET_CARE_DAYS_STAGE3) return 3;
  if (d >= PET_CARE_DAYS_STAGE2) return 2;
  return 1;
}

/** 寵物目前階段（1..5）：保留舊階段（stageFloor）與照顧天數階段取較高者；GM 預覽可手動切換 1..5 階 */
export function petEffectiveStage(p, gm = false) {
  if (!p) return 1;
  const xpStage = petStageFromLv(petLevelFromXp(p.xp).lv);
  if (gm && p.gmStagePick) return Math.max(1, Math.min(PET_MAX_STAGE, p.gmStagePick | 0));
  const floor = p.stageFloor == null ? xpStage : Math.max(1, Math.min(PET_MAX_STAGE, p.stageFloor | 0));
  let st = Math.max(floor, petCareStageFromDays(p.careDays));
  if (gm) st = Math.max(st, xpStage);
  return Math.max(1, Math.min(PET_MAX_STAGE, st));
}

/** 是否具備騎乘資格：第 5 階解鎖騎乘；舊版已達第 3 階玩家（legacyRide）保留騎乘資格 */
export function petCanRide(p, gm = false) {
  if (!p || !p.claimed) return false;
  const st = petEffectiveStage(p, gm);
  if (st >= PET_MAX_STAGE) return true;
  if (!gm && p.legacyRide && st >= 3) return true;
  return false;
}

export function getSpecies(id) {
  return PET_SPECIES[id] || PET_SPECIES.starlight;
}

function escHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function tpeDateKey(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const g = (t) => (parts.find((p) => p.type === t) || {}).value || "";
  return g("year") + "-" + g("month") + "-" + g("day");
}

/* 輕量 Web Audio 合成音效（零外部檔案） */
let audioCtx = null;
function playPetSfx(kind) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const t0 = audioCtx.currentTime;
    const tone = (freq, start, dur, type = "sine", vol = 0.06) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0 + start);
      g.gain.setValueAtTime(0.0001, t0 + start);
      g.gain.exponentialRampToValueAtTime(vol, t0 + start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t0 + start); o.stop(t0 + start + dur + 0.02);
    };
    if (kind === "pet") { tone(587, 0, 0.14); tone(880, 0.08, 0.18); }
    else if (kind === "feed") { tone(440, 0, 0.1, "triangle"); tone(554, 0.09, 0.1, "triangle"); tone(659, 0.18, 0.16, "triangle"); }
    else if (kind === "toy") { tone(523, 0, 0.12); tone(784, 0.1, 0.16); tone(1046, 0.2, 0.2); }
    else if (kind === "trick") { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.07, 0.22, "sine", 0.055)); }
    else if (kind === "evolve") { [440, 554, 659, 880, 1108, 1318].forEach((f, i) => tone(f, i * 0.09, 0.35, "triangle", 0.07)); }
    else if (kind === "tap") { tone(660, 0, 0.11); tone(990, 0.06, 0.14); }
  } catch {}
}

function makeSpriteTex(kind) {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 64;
  const g = c.getContext("2d");
  if (kind === "heart") {
    g.fillStyle = "#ff85b3";
    g.shadowColor = "#ffd2e6";
    g.shadowBlur = 10;
    g.beginPath();
    g.moveTo(32, 52);
    g.bezierCurveTo(10, 36, 8, 18, 20, 14);
    g.bezierCurveTo(27, 12, 32, 18, 32, 23);
    g.bezierCurveTo(32, 18, 37, 12, 44, 14);
    g.bezierCurveTo(56, 18, 54, 36, 32, 52);
    g.fill();
  } else if (kind === "ingot") {
    const grd = g.createLinearGradient(12, 16, 52, 48);
    grd.addColorStop(0, "#fff4b8");
    grd.addColorStop(0.5, "#ffd059");
    grd.addColorStop(1, "#c78618");
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(10, 34);
    g.quadraticCurveTo(32, 56, 54, 34);
    g.lineTo(48, 26);
    g.quadraticCurveTo(32, 34, 16, 26);
    g.closePath();
    g.fill();
    g.beginPath();
    g.ellipse(32, 26, 11, 8, 0, 0, Math.PI * 2);
    g.fill();
  } else {
    const grd = g.createRadialGradient(32, 32, 2, 32, 32, 28);
    grd.addColorStop(0, "#ffffff");
    grd.addColorStop(0.4, "#ffe49c");
    grd.addColorStop(1, "rgba(255,214,116,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ============================================================================
 * 1) 3D 雙款小牛馬模型＋高質感動畫狀態機＋零每幀分配粒子池
 * ============================================================================ */
export function installPet2027_3D(ctx) {
  const { THREE: T = THREE, scene, avatar, camera, renderer, pickMeshes, glowTex } = ctx;

  const petGroup = new T.Group();
  petGroup.name = "nye2027PetGroup";
  petGroup.visible = false;
  scene.add(petGroup);

  const petBodyGroup = new T.Group();
  petGroup.add(petBodyGroup);
  const petFill = new T.PointLight(0xffe2b0, 3.2, 6.5, 1.2);
  petFill.name = "nyePetFill";
  petFill.position.set(0.15, 1.15, 0.55);
  petGroup.add(petFill);
  const petRim = new T.PointLight(0x9ec8ff, 0.55, 3.6, 1.8);
  petRim.position.set(-0.4, 0.9, -0.5);
  petGroup.add(petRim);

  /* 可動態切換配色的共用材質 */
  const coatMat = new T.MeshStandardMaterial({ color: 0x1a2856, roughness: 0.42, metalness: 0.16, emissive: 0x2a3d78, emissiveIntensity: 0.55 });
  const snoutMat = new T.MeshStandardMaterial({ color: 0xffe4be, roughness: 0.45, metalness: 0.05 });
  const accentMat = new T.MeshStandardMaterial({ color: 0xffd274, roughness: 0.24, metalness: 0.78, emissive: 0x452d05, emissiveIntensity: 0.42 });
  const goldMat = new T.MeshStandardMaterial({ color: 0xffdf88, roughness: 0.22, metalness: 0.82, emissive: 0x4a3106, emissiveIntensity: 0.4 });
  const hoofMat = new T.MeshStandardMaterial({ color: 0x24345c, roughness: 0.5, metalness: 0.25 });
  const eyeMat = new T.MeshBasicMaterial({ color: 0x101828 });
  const catchMat = new T.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = new T.MeshBasicMaterial({ color: 0xff98b0, transparent: true, opacity: 0.65 });
  const ringMat = new T.MeshBasicMaterial({ color: 0xffe49e, transparent: true, opacity: 0.88 });
  const haloMat = new T.MeshBasicMaterial({ color: 0xffdf80, transparent: true, opacity: 0.78, side: T.DoubleSide });
  const capeMat = new T.MeshStandardMaterial({ color: 0xc92a24, roughness: 0.4, metalness: 0.25, side: T.DoubleSide });

  /* 身體 */
  const torso = new T.Mesh(new T.SphereGeometry(0.35, 18, 14), coatMat);
  torso.scale.set(0.95, 0.86, 1.24);
  torso.position.set(0, 0.48, 0);
  petBodyGroup.add(torso);

  const saddle = new T.Mesh(new T.TorusGeometry(0.30, 0.046, 8, 20), accentMat);
  saddle.position.set(0, 0.50, -0.02);
  saddle.scale.set(0.96, 0.9, 1);
  petBodyGroup.add(saddle);

  /* 頭部 */
  const headGrp = new T.Group();
  headGrp.position.set(0, 0.82, 0.28);
  petBodyGroup.add(headGrp);

  const headMesh = new T.Mesh(new T.SphereGeometry(0.28, 18, 14), coatMat);
  headMesh.scale.set(1.02, 0.95, 1.06);
  headGrp.add(headMesh);

  const snout = new T.Mesh(new T.SphereGeometry(0.14, 14, 10), snoutMat);
  snout.scale.set(1.15, 0.78, 0.85);
  snout.position.set(0, -0.06, 0.24);
  headGrp.add(snout);

  const baseHorns = [];
  [-1, 1].forEach((s) => {
    const eye = new T.Mesh(new T.SphereGeometry(0.052, 10, 8), eyeMat);
    eye.position.set(s * 0.13, 0.04, 0.23);
    headGrp.add(eye);
    const gl = new T.Mesh(new T.SphereGeometry(0.018, 6, 6), catchMat);
    gl.position.set(s * 0.145, 0.062, 0.272);
    headGrp.add(gl);
    const blush = new T.Mesh(new T.CircleGeometry(0.046, 12), blushMat);
    blush.position.set(s * 0.18, -0.04, 0.235);
    blush.rotation.y = s * 0.35;
    headGrp.add(blush);
    const ear = new T.Mesh(new T.ConeGeometry(0.065, 0.16, 8), coatMat);
    ear.position.set(s * 0.18, 0.22, -0.02);
    ear.rotation.z = -s * 0.42;
    headGrp.add(ear);
    const horn = new T.Mesh(new T.ConeGeometry(0.036, 0.14, 8), goldMat);
    horn.position.set(s * 0.11, 0.25, 0.06);
    horn.rotation.z = -s * 0.22;
    horn.rotation.x = 0.18;
    headGrp.add(horn);
    baseHorns.push(horn);
  });

  const mane = new T.Mesh(new T.SphereGeometry(0.11, 10, 8), accentMat);
  mane.scale.set(0.75, 0.85, 1.3);
  mane.position.set(0, 0.24, 0.02);
  headGrp.add(mane);

  /* 四腿 */
  const legPos = [[-0.15, 0.18, 0.20], [0.15, 0.18, 0.20], [-0.15, 0.18, -0.20], [0.15, 0.18, -0.20]];
  const petLegs = legPos.map(([lx, ly, lz]) => {
    const lg = new T.Group();
    lg.position.set(lx, ly + 0.08, lz);
    const legMesh = new T.Mesh(new T.CylinderGeometry(0.055, 0.048, 0.22, 8), coatMat);
    legMesh.position.y = -0.08;
    const hoof = new T.Mesh(new T.CylinderGeometry(0.052, 0.056, 0.06, 8), hoofMat);
    hoof.position.y = -0.19;
    lg.add(legMesh, hoof);
    petBodyGroup.add(lg);
    return lg;
  });

  /* 尾巴 */
  const tailGrp = new T.Group();
  tailGrp.position.set(0, 0.52, -0.40);
  const tailMesh = new T.Mesh(new T.SphereGeometry(0.10, 10, 8), accentMat);
  tailMesh.scale.set(0.8, 1.1, 1.4);
  tailMesh.position.set(0, 0.02, -0.08);
  tailGrp.add(tailMesh);
  petBodyGroup.add(tailGrp);

  /* 頭頂浮光星 */
  const floatStarMat = new T.SpriteMaterial({ map: glowTex, color: 0xffe69c, transparent: true, opacity: 0.92, blending: T.AdditiveBlending, depthWrite: false });
  const floatStar = new T.Sprite(floatStarMat);
  floatStar.position.set(0, 1.38, 0.1);
  floatStar.scale.set(0.68, 0.68, 1);
  petBodyGroup.add(floatStar);

  /* 二階配件：星耀環／祥雲金環＋胸章 */
  const stage2Group = new T.Group();
  const s2Ring = new T.Mesh(new T.TorusGeometry(0.47, 0.022, 8, 28), ringMat);
  s2Ring.rotation.x = Math.PI / 2.2;
  s2Ring.position.set(0, 0.58, 0);
  stage2Group.add(s2Ring);
  const s2Gem = new T.Mesh(new T.OctahedronGeometry(0.095, 0), goldMat);
  s2Gem.position.set(0, 0.50, 0.43);
  stage2Group.add(s2Gem);
  stage2Group.visible = false;
  petBodyGroup.add(stage2Group);

  /* 三階配件：星冠／緋金御冠＋背後雙環 */
  const stage3Group = new T.Group();
  const crownBase = new T.Mesh(new T.TorusGeometry(0.125, 0.026, 8, 16), goldMat);
  crownBase.rotation.x = Math.PI / 2;
  crownBase.position.set(0, 0.30, 0.02);
  stage3Group.add(crownBase);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const tip = new T.Mesh(new T.ConeGeometry(0.032, 0.115, 6), accentMat);
    tip.position.set(Math.cos(a) * 0.10, 0.37, 0.02 + Math.sin(a) * 0.10);
    stage3Group.add(tip);
  }
  stage3Group.visible = false;
  headGrp.add(stage3Group);

  const stage3Halo = new T.Mesh(new T.TorusGeometry(0.60, 0.024, 8, 32), haloMat);
  stage3Halo.position.set(0, 0.66, -0.05);
  stage3Halo.visible = false;
  petBodyGroup.add(stage3Halo);

  /* 四階配件：華麗御駿披風＋肩鎧金飾＋雙層外環光輪（含 6 顆星芒寶石） */
  const stage4Group = new T.Group();
  const s4CapeMat = new T.MeshStandardMaterial({ color: 0x1e3270, roughness: 0.34, metalness: 0.32, emissive: 0x13204a, emissiveIntensity: 0.38, side: T.DoubleSide });
  const s4Cape = new T.Mesh(new T.ConeGeometry(0.42, 0.64, 14, 1, true, -Math.PI * 0.56, Math.PI * 1.12), s4CapeMat);
  s4Cape.position.set(0, 0.54, -0.26);
  s4Cape.rotation.x = 0.88;
  stage4Group.add(s4Cape);
  const s4CapeTrim = new T.Mesh(new T.TorusGeometry(0.35, 0.024, 8, 22, Math.PI * 1.12), goldMat);
  s4CapeTrim.position.set(0, 0.64, -0.08);
  s4CapeTrim.rotation.set(Math.PI / 2 + 0.35, 0, Math.PI * 0.44);
  stage4Group.add(s4CapeTrim);
  [-1, 1].forEach((s) => {
    const pauldron = new T.Mesh(new T.SphereGeometry(0.115, 10, 8), goldMat);
    pauldron.scale.set(1.0, 0.68, 1.25);
    pauldron.position.set(s * 0.31, 0.58, 0.16);
    stage4Group.add(pauldron);
  });
  const s4ChestGem = new T.Mesh(new T.OctahedronGeometry(0.11, 0), accentMat);
  s4ChestGem.position.set(0, 0.52, 0.45);
  stage4Group.add(s4ChestGem);
  stage4Group.visible = false;
  petBodyGroup.add(stage4Group);

  const stage4Halo = new T.Group();
  stage4Halo.position.set(0, 0.68, -0.06);
  const s4OuterRing = new T.Mesh(new T.TorusGeometry(0.76, 0.026, 8, 36), ringMat);
  stage4Halo.add(s4OuterRing);
  const s4OrbMat = new T.MeshBasicMaterial({ color: 0xffe9a6, transparent: true, opacity: 0.95 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const orb = new T.Mesh(new T.OctahedronGeometry(0.055, 0), s4OrbMat);
    orb.position.set(Math.cos(a) * 0.76, Math.sin(a) * 0.76, 0);
    stage4Halo.add(orb);
  }
  stage4Halo.visible = false;
  petBodyGroup.add(stage4Halo);

  /* 五階配件（坐騎神駿形態）：帝王雙層皇冠＋發光流光鬃毛＋展翼光羽＋腳下金色坐騎光圈 */
  const s5GlowMat = new T.MeshStandardMaterial({ color: 0xffe494, roughness: 0.18, metalness: 0.72, emissive: 0xffc857, emissiveIntensity: 0.95 });
  const s5WingMat = new T.MeshStandardMaterial({ color: 0x9be6ff, roughness: 0.22, metalness: 0.45, emissive: 0x62d2ff, emissiveIntensity: 0.85, transparent: true, opacity: 0.92, side: T.DoubleSide });

  // 五階頭頂帝王皇冠＋額前發光鬃毛
  const stage5HeadGroup = new T.Group();
  const s5CrownRing = new T.Mesh(new T.TorusGeometry(0.165, 0.030, 8, 20), goldMat);
  s5CrownRing.rotation.x = Math.PI / 2;
  s5CrownRing.position.set(0, 0.31, 0.02);
  stage5HeadGroup.add(s5CrownRing);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const tall = i % 2 === 0 ? 0.19 : 0.13;
    const spire = new T.Mesh(new T.ConeGeometry(0.034, tall, 6), i % 2 === 0 ? s5GlowMat : goldMat);
    spire.position.set(Math.cos(a) * 0.145, 0.32 + tall * 0.5, 0.02 + Math.sin(a) * 0.145);
    stage5HeadGroup.add(spire);
  }
  const s5CrownGem = new T.Mesh(new T.OctahedronGeometry(0.072, 0), s5WingMat);
  s5CrownGem.position.set(0, 0.49, 0.04);
  stage5HeadGroup.add(s5CrownGem);
  // 額頂至後腦發光鬃毛
  for (let i = 0; i < 4; i++) {
    const tuft = new T.Mesh(new T.ConeGeometry(0.055 - i * 0.006, 0.18, 6), s5GlowMat);
    tuft.position.set(0, 0.24 - i * 0.055, -0.14 - i * 0.065);
    tuft.rotation.x = -0.95 - i * 0.12;
    stage5HeadGroup.add(tuft);
  }
  stage5HeadGroup.visible = false;
  headGrp.add(stage5HeadGroup);

  // 五階背脊發光鬃毛＋華麗光羽尾＋流光雙翼
  const stage5BodyGroup = new T.Group();
  for (let i = 0; i < 4; i++) {
    const crest = new T.Mesh(new T.ConeGeometry(0.052, 0.17, 6), s5GlowMat);
    crest.position.set(0, 0.78 - i * 0.035, 0.10 - i * 0.11);
    crest.rotation.x = -0.78;
    stage5BodyGroup.add(crest);
  }
  // 發光長尾羽（加在 tailGrp）
  const stage5TailPlume = new T.Mesh(new T.ConeGeometry(0.11, 0.38, 8), s5GlowMat);
  stage5TailPlume.position.set(0, 0.04, -0.22);
  stage5TailPlume.rotation.x = -1.35;
  stage5TailPlume.visible = false;
  tailGrp.add(stage5TailPlume);

  // 左右展翼（3 層流光羽翼）
  function buildWing(side) {
    const wg = new T.Group();
    wg.position.set(side * 0.26, 0.66, -0.02);
    const specs = [
      { len: 0.72, w: 0.15, y: 0.18, z: -0.06, rz: -side * 0.55, ry: -side * 0.28, mat: s5WingMat },
      { len: 0.58, w: 0.13, y: 0.05, z: -0.14, rz: -side * 0.92, ry: -side * 0.38, mat: s5GlowMat },
      { len: 0.44, w: 0.11, y: -0.06, z: -0.20, rz: -side * 1.25, ry: -side * 0.46, mat: s5WingMat },
    ];
    specs.forEach((sp) => {
      const feather = new T.Mesh(new T.ConeGeometry(sp.w, sp.len, 6), sp.mat);
      feather.scale.set(1.0, 1.0, 0.28);
      feather.position.set(side * (sp.len * 0.42), sp.y, sp.z);
      feather.rotation.set(0.18, sp.ry, sp.rz);
      wg.add(feather);
    });
    const wingJoint = new T.Mesh(new T.SphereGeometry(0.085, 8, 8), goldMat);
    wg.add(wingJoint);
    return wg;
  }
  const stage5WingL = buildWing(-1);
  const stage5WingR = buildWing(1);
  stage5BodyGroup.add(stage5WingL, stage5WingR);
  stage5BodyGroup.visible = false;
  petBodyGroup.add(stage5BodyGroup);

  // 五階腳下金色坐騎光圈（雙層發光法陣＋8 顆旋轉金星）
  const stage5GroundGroup = new T.Group();
  stage5GroundGroup.position.y = 0.036;
  const s5GroundMat = new T.MeshBasicMaterial({ color: 0xffdc78, transparent: true, opacity: 0.86, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false });
  const s5GroundOuter = new T.Mesh(new T.RingGeometry(0.74, 0.90, 40), s5GroundMat);
  s5GroundOuter.rotation.x = -Math.PI / 2;
  const s5GroundInner = new T.Mesh(new T.RingGeometry(0.48, 0.56, 36), s5GroundMat);
  s5GroundInner.rotation.x = -Math.PI / 2;
  stage5GroundGroup.add(s5GroundOuter, s5GroundInner);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rune = new T.Mesh(new T.OctahedronGeometry(0.048, 0), s5GroundMat);
    rune.position.set(Math.cos(a) * 0.82, 0.03, Math.sin(a) * 0.82);
    stage5GroundGroup.add(rune);
  }
  stage5GroundGroup.visible = false;
  petGroup.add(stage5GroundGroup);

  /* 猜盤連勝 >= 3 榮譽氣場：腳下光環＋赤焰紅金披風／鎏金星角強化 */
  const streakHalo = new T.Mesh(
    new T.RingGeometry(0.42, 0.58, 32),
    new T.MeshBasicMaterial({ color: 0xffd878, transparent: true, opacity: 0.72, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false })
  );
  streakHalo.rotation.x = -Math.PI / 2;
  streakHalo.position.y = 0.03;
  streakHalo.visible = false;
  petGroup.add(streakHalo);

  const crimsonCape = new T.Mesh(new T.ConeGeometry(0.32, 0.44, 10, 1, true, -Math.PI * 0.45, Math.PI * 0.9), capeMat);
  crimsonCape.position.set(0, 0.56, -0.22);
  crimsonCape.rotation.x = 0.72;
  crimsonCape.visible = false;
  petBodyGroup.add(crimsonCape);

  /* 赤焰特技火環 */
  const fireRing = new T.Mesh(
    new T.TorusGeometry(0.72, 0.042, 8, 32),
    new T.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false })
  );
  fireRing.position.set(0, 0.92, 0);
  fireRing.visible = false;
  petGroup.add(fireRing);

  /* 進化變身光柱 */
  /* 進化光幕：只在輪廓邊緣發亮（菲涅耳），中間透明，不會蓋住寵物 */
  const evolvePillar = new T.Mesh(
    new T.CylinderGeometry(1.02, 1.18, 3.4, 28, 1, true),
    new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
      uniforms: {
        uColor: { value: new T.Color(0xffe08a) },
        uColor2: { value: new T.Color(0x76e0ff) },
        uOpacity: { value: 0 },
        uTime: { value: 0 },
      },
      vertexShader: "varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }",
      fragmentShader: "uniform vec3 uColor; uniform vec3 uColor2; uniform float uOpacity; uniform float uTime; varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main(){ float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.2); float streak = 0.62 + 0.38 * sin(vUv.x * 56.0 + uTime * 3.0); float rise = 0.7 + 0.3 * sin(vUv.y * 18.0 - uTime * 5.0); float fadeY = smoothstep(0.0, 0.10, vUv.y) * (1.0 - smoothstep(0.62, 1.0, vUv.y)); vec3 col = mix(uColor, uColor2, smoothstep(0.25, 0.95, vUv.y) * 0.55); gl_FragColor = vec4(col, fres * streak * rise * fadeY * uOpacity); }",
    })
  );
  evolvePillar.position.set(0, 1.7, 0);
  evolvePillar.visible = false;
  petGroup.add(evolvePillar);


  /* 3D 直接點擊碰撞盒 */
  const petHitMesh = new T.Mesh(
    new T.BoxGeometry(1.15, 1.55, 1.25),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  petHitMesh.position.set(0, 0.78, 0);
  petHitMesh.userData.nyeId = "pet";
  petGroup.add(petHitMesh);
  if (Array.isArray(pickMeshes)) pickMeshes.push(petHitMesh);

  /* 丟玩具 3D 物件（金幣／小紅包） */
  const toyMesh = new T.Mesh(
    new T.CylinderGeometry(0.16, 0.16, 0.05, 16),
    new T.MeshStandardMaterial({ color: 0xffd564, metalness: 0.82, roughness: 0.2, emissive: 0x5c3b00, emissiveIntensity: 0.45 })
  );
  toyMesh.visible = false;
  scene.add(toyMesh);

  /* 零分配粒子池（星塵／愛心／火花／小元寶） */
  const starTex = makeSpriteTex("star");

  /* 進化華麗特效（全部預建，逐幀不配置新物件） */
  const evoFx = new T.Group();
  evoFx.visible = false;
  petGroup.add(evoFx);
  const EVO_ORBIT = 26;
  const evoOrbit = [];
  for (let i = 0; i < EVO_ORBIT; i++) {
    const sp = new T.Sprite(new T.SpriteMaterial({ map: starTex, color: 0xffe49c, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
    sp.visible = false;
    evoFx.add(sp);
    const lane = i % 3;
    evoOrbit.push({ sp, phase: (i / EVO_ORBIT) * Math.PI * 2 * 3 + lane * 0.7, rad: 0.92 + lane * 0.16, y0: 0.18 + lane * 0.42, speed: (lane === 1 ? -1 : 1) * (2.2 + lane * 0.5), sc: 0.2 + (i % 4) * 0.04, lane });
  }
  function makeEvoRing(inner, outer, seg) {
    const m = new T.Mesh(
      new T.RingGeometry(inner, outer, seg),
      new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    evoFx.add(m);
    return m;
  }
  const evoGroundA = makeEvoRing(0.86, 1.0, 48);
  evoGroundA.position.y = 0.04;
  const evoGroundB = makeEvoRing(0.94, 1.0, 48);
  evoGroundB.position.y = 0.045;
  const evoGroundC = makeEvoRing(0.7, 0.78, 40);
  evoGroundC.position.y = 0.05;
  // 腰間旋轉光環（傾斜，繞在寵物外側）
  const evoWaist = new T.Mesh(
    new T.TorusGeometry(1.08, 0.022, 6, 56),
    new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })
  );
  evoWaist.rotation.x = Math.PI / 2 + 0.32;
  evoWaist.visible = false;
  evoFx.add(evoWaist);
  const evoWaist2 = new T.Mesh(
    new T.TorusGeometry(1.2, 0.018, 6, 56),
    new T.MeshBasicMaterial({ color: 0x76e0ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })
  );
  evoWaist2.rotation.x = Math.PI / 2 - 0.38;
  evoWaist2.visible = false;
  evoFx.add(evoWaist2);
  // 進化瞬間閃光：環形星芒，中心透明
  const evoFlashTex = (() => {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const g = c.getContext("2d");
    g.strokeStyle = "rgba(255,255,255,0.95)";
    g.lineWidth = 5;
    g.shadowColor = "#ffffff";
    g.shadowBlur = 12;
    g.beginPath(); g.arc(64, 64, 40, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r0 = 44, r1 = i % 2 ? 54 : 62;
      g.beginPath(); g.moveTo(64 + Math.cos(a) * r0, 64 + Math.sin(a) * r0); g.lineTo(64 + Math.cos(a) * r1, 64 + Math.sin(a) * r1); g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  })();
  const evoFlash = new T.Sprite(new T.SpriteMaterial({ map: evoFlashTex, color: 0xfff4cc, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
  evoFlash.position.set(0, 0.85, 0);
  evoFlash.visible = false;
  evoFx.add(evoFlash);
  let evoGrand = false;
  function setEvolvePalette() {
    const cr = petSpecies === "crimson";
    const c1 = cr ? 0xffc857 : 0xffe49c;
    const c2 = cr ? 0xff5a45 : 0x76e0ff;
    evolvePillar.material.uniforms.uColor.value.setHex(c1);
    evolvePillar.material.uniforms.uColor2.value.setHex(c2);
    evoGroundA.material.color.setHex(c1);
    evoGroundB.material.color.setHex(c2);
    evoGroundC.material.color.setHex(cr ? 0xffe0a0 : 0xffffff);
    evoWaist.material.color.setHex(c1);
    evoWaist2.material.color.setHex(c2);
    evoFlash.material.color.setHex(cr ? 0xffe2a8 : 0xfff6dc);
    for (let i = 0; i < EVO_ORBIT; i++) evoOrbit[i].sp.material.color.setHex(i % 3 === 2 ? c2 : c1);
  }
  function hideEvolveFx() {
    evoFx.visible = false;
  }
  const heartTex = makeSpriteTex("heart");
  const ingotTex = makeSpriteTex("ingot");
  const PART_COUNT = 44;
  const parts = [];
  for (let i = 0; i < PART_COUNT; i++) {
    const sp = new T.Sprite(new T.SpriteMaterial({
      map: starTex, color: 0xffe49c, transparent: true, opacity: 0,
      blending: T.AdditiveBlending, depthWrite: false,
    }));
    sp.visible = false;
    scene.add(sp);
    parts.push({ sp, active: false, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0, sc: 0.25 });
  }

  function spawnPetParticles(count, kind = "species") {
    const spCfg = getSpecies(petSpecies);
    const originX = petGroup.position.x;
    const originY = petGroup.position.y + 0.78;
    const originZ = petGroup.position.z;
    let spawned = 0;
    for (let i = 0; i < PART_COUNT && spawned < count; i++) {
      const p = parts[i];
      if (p.active) continue;
      p.active = true;
      p.life = 0;
      p.maxLife = 0.7 + Math.random() * 0.55;
      const a = Math.random() * Math.PI * 2;
      const spd = 0.7 + Math.random() * 1.6;
      p.vx = Math.cos(a) * spd;
      p.vy = 1.2 + Math.random() * 1.9;
      p.vz = Math.sin(a) * spd;
      p.sp.position.set(originX + (Math.random() - 0.5) * 0.3, originY + (Math.random() - 0.5) * 0.2, originZ + (Math.random() - 0.5) * 0.3);
      if (kind === "heart") {
        p.sp.material.map = heartTex;
        p.sp.material.color.setHex(0xff94bc);
        p.sc = 0.34;
      } else if (kind === "ingot" || (kind === "species" && petSpecies === "crimson" && Math.random() < 0.35)) {
        p.sp.material.map = ingotTex;
        p.sp.material.color.setHex(0xffdf7a);
        p.sc = 0.30;
      } else {
        p.sp.material.map = starTex;
        p.sp.material.color.setHex(Math.random() < 0.6 ? spCfg.colors.p1 : spCfg.colors.p2);
        p.sc = 0.28 + Math.random() * 0.16;
      }
      p.sp.material.opacity = 1;
      p.sp.scale.set(p.sc, p.sc, 1);
      p.sp.visible = true;
      spawned++;
    }
  }

  /* 情緒氣泡 DOM */
  let bubbleEl = document.getElementById("nyePetBubble");
  if (!bubbleEl) {
    bubbleEl = document.createElement("div");
    bubbleEl.id = "nyePetBubble";
    bubbleEl.className = "nye-pet-bubble";
    bubbleEl.hidden = true;
    document.body.appendChild(bubbleEl);
  }
  let bubbleTimer = 0;
  function showBubble(text, dur = 3.2) {
    if (!bubbleEl) return;
    bubbleEl.textContent = text;
    bubbleEl.className = "nye-pet-bubble " + (petSpecies === "crimson" ? "crimson" : "starlight");
    bubbleEl.hidden = false;
    bubbleEl.style.opacity = "1";
    bubbleTimer = dur;
  }

  /* 狀態變數 */
  let petEnabled = false;
  let petFollow = true;
  let petSpecies = "starlight";
  let petStage = 1;
  let petCanRideFlag = false;
  let petStreak = 0;
  let petInited = false;

  // 動畫狀態機
  let action = "idle"; // idle | tap | pet | feed | toy | trick | cheer | evolve | zoomies | photo
  let actionT = 0;
  let actionDur = 0;
  let toyPhase = 0; // 0=flyout, 1=fetch, 2=return
  let toyStart = new T.Vector3();
  let toyTarget = new T.Vector3();
  let toyDoneCb = null;
  let idleSub = "none"; // none | nap | paw | peek
  let idleSubT = 0;
  let nextIdleAt = 4.5;
  let trailAcc = 0;

  const targetPos = new T.Vector3();
  const projVec = new T.Vector3();

  function applySpeciesLook() {
    const sp = getSpecies(petSpecies);
    coatMat.color.setHex(sp.colors.coat);
    snoutMat.color.setHex(sp.colors.snout);
    accentMat.color.setHex(sp.colors.accent);
    goldMat.color.setHex(sp.colors.gold);
    hoofMat.color.setHex(sp.colors.hoof);
    floatStarMat.color.setHex(sp.colors.glow);
    ringMat.color.setHex(sp.colors.ring);
    haloMat.color.setHex(sp.colors.gold);
    capeMat.color.setHex(sp.colors.cape);

    stage2Group.visible = petStage >= 2;
    stage3Group.visible = petStage === 3 || petStage === 4;
    stage3Halo.visible = petStage >= 3;
    stage4Group.visible = petStage >= 4;
    stage4Halo.visible = petStage >= 4;
    stage5HeadGroup.visible = petStage >= 5;
    stage5BodyGroup.visible = petStage >= 5;
    stage5TailPlume.visible = petStage >= 5;
    stage5GroundGroup.visible = petStage >= 5;

    s4CapeMat.color.setHex(sp.colors.cape);
    s4CapeMat.emissive.setHex(petSpecies === "crimson" ? 0x5c100d : 0x13204a);
    s4OrbMat.color.setHex(sp.colors.p1);
    s5GlowMat.color.setHex(petSpecies === "crimson" ? 0xffd268 : 0xffe9a6);
    s5GlowMat.emissive.setHex(petSpecies === "crimson" ? 0xff7a2f : 0xffcc55);
    s5WingMat.color.setHex(petSpecies === "crimson" ? 0xff6b45 : 0x8be4ff);
    s5WingMat.emissive.setHex(petSpecies === "crimson" ? 0xff4526 : 0x4cc8ff);
    s5GroundMat.color.setHex(petSpecies === "crimson" ? 0xffb84d : 0xffe285);

    const hasStreak = petStreak >= 3;
    streakHalo.visible = hasStreak && petStage < 5;
    streakHalo.material.color.setHex(petSpecies === "crimson" ? 0xff7b42 : 0xffe084);
    crimsonCape.visible = petSpecies === "crimson" && petStage < 4 && (hasStreak || petStage >= 2);
    const stageHorn = petStage >= 5 ? 1.42 : (petStage === 4 ? 1.24 : 1.0);
    const hornScale = Math.max(stageHorn, (petSpecies === "starlight" && hasStreak) ? 1.48 : 1.0);
    baseHorns.forEach((h) => h.scale.set(hornScale, hornScale * 1.15, hornScale));

    const scMap = [0.96, 1.06, 1.14, 1.26, 1.38];
    const sc = scMap[Math.max(0, Math.min(4, petStage - 1))];
    petBodyGroup.scale.setScalar(sc);
  }

  function syncPetVisual(opts = {}) {
    petEnabled = !!opts.claimed;
    petFollow = opts.follow !== false;
    if (opts.species && PET_SPECIES[opts.species]) petSpecies = opts.species;
    petStage = Math.max(1, Math.min(PET_MAX_STAGE, opts.stage || 1));
    petCanRideFlag = opts.canRide != null ? !!opts.canRide : (petStage >= PET_MAX_STAGE);
    petStreak = Math.max(0, opts.streak | 0);
    applySpeciesLook();
    if (petEnabled && !petInited && avatar) {
      petGroup.position.set(avatar.position.x + 1.35, 0, avatar.position.z - 0.85);
      petInited = true;
    }
  }

  function triggerAction(kind, opts = {}) {
    if (!petEnabled) return;
    action = kind;
    actionT = 0;
    if (kind === "tap") {
      actionDur = 1.15;
      spawnPetParticles(12, "species");
      playPetSfx("tap");
      if (opts.bubble) showBubble(opts.bubble, 2.8);
    } else if (kind === "pet") {
      actionDur = 1.6;
      spawnPetParticles(16, "heart");
      playPetSfx("pet");
      showBubble(opts.bubble || "💕 好舒服～蹭蹭你！", 3.0);
    } else if (kind === "feed") {
      actionDur = 1.8;
      spawnPetParticles(14, "species");
      playPetSfx("feed");
      showBubble(opts.bubble || "😋 嚼嚼嚼～超好吃！", 3.0);
    } else if (kind === "trick") {
      actionDur = 2.8;
      spawnPetParticles(22, petSpecies === "crimson" ? "ingot" : "species");
      playPetSfx("trick");
      const sp = getSpecies(petSpecies);
      showBubble(opts.bubble || ("✨ 施展特技「" + sp.trickName + "」！"), 3.2);
    } else if (kind === "cheer") {
      if (action === "evolve" || action === "toy" || action === "photo") return;
      actionDur = 2.6;
      spawnPetParticles(14, "species");
      showBubble(opts.bubble || "🎆 跨年煙火好漂亮！", 3.0);
    } else if (kind === "evolve") {
      actionDur = 3.0;
      evoGrand = petStage >= 4;
      setEvolvePalette();
      spawnPetParticles(12, "species");
      playPetSfx("evolve");
      showBubble(opts.bubble || "👑 進階變身！收到董事長 LEO易凡的信！", 4.0);
    } else if (kind === "zoomies") {
      actionDur = 2.6;
      spawnPetParticles(20, "species");
      playPetSfx("toy");
      showBubble(opts.bubble || "😆 哈哈好癢～繞著你跑一圈！", 3.2);
    } else if (kind === "toy") {
      actionDur = 3.8;
      toyPhase = 0;
      toyDoneCb = opts.onDone || null;
      const ry = avatar ? (avatar.rotation.y || 0) : 0;
      toyStart.set(avatar ? avatar.position.x : petGroup.position.x, 0.9, avatar ? avatar.position.z : petGroup.position.z);
      const dist = 3.2 + Math.random() * 1.4;
      toyTarget.set(
        toyStart.x + Math.sin(ry) * dist + (Math.random() - 0.5) * 1.2,
        0.16,
        toyStart.z + Math.cos(ry) * dist + (Math.random() - 0.5) * 1.2
      );
      toyMesh.material.color.setHex(petSpecies === "crimson" ? 0xe03a2e : 0xffd564);
      toyMesh.position.copy(toyStart);
      toyMesh.visible = true;
      playPetSfx("toy");
      showBubble(petSpecies === "crimson" ? "🧧 接住小紅包！我去叼回來！" : "🪙 亮晶晶金幣！我去叼回來！", 3.4);
    } else if (kind === "photo") {
      actionDur = 12;
      if (avatar) {
        const ry = avatar.rotation.y || 0;
        petGroup.position.set(
          avatar.position.x + Math.cos(ry) * 0.92 + Math.sin(ry) * 0.35,
          0,
          avatar.position.z - Math.sin(ry) * 0.92 + Math.cos(ry) * 0.35
        );
        petGroup.rotation.y = ry;
      }
      spawnPetParticles(16, "species");
    }
  }

  function exitPhotoPose() {
    if (action === "photo") { action = "idle"; actionT = 0; }
  }

  function tick(dt, tAll, inLobby) {
    /* 粒子更新 */
    for (let i = 0; i < PART_COUNT; i++) {
      const p = parts[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.sp.visible = false;
      } else {
        p.vy -= 2.4 * dt;
        p.sp.position.x += p.vx * dt;
        p.sp.position.y += p.vy * dt;
        p.sp.position.z += p.vz * dt;
        const r = 1 - p.life / p.maxLife;
        p.sp.material.opacity = r;
        const s = p.sc * (0.5 + r * 0.7);
        p.sp.scale.set(s, s, 1);
      }
    }

    // 騎乘：第 5 階（或舊版已達第 3 階保留資格）且已領取時有效；角色坐在寵物背上，寵物在角色正下方跟著移動
    let riding = !!window.__nyePetRide && petEnabled && petCanRideFlag && inLobby && !!avatar;
    if (window.__nyePetRide && petEnabled && !petCanRideFlag) { window.__nyePetRide = false; riding = false; }
    const showPet = petEnabled && (petFollow || riding) && inLobby && avatar;
    petGroup.visible = showPet;
    if (avatar) {
      if (riding) {
        const sc = petBodyGroup.scale.x || 1;
        avatar.position.y = 0.50 * sc;
        window.__nyePetRideLifted = true;
      } else if (window.__nyePetRideLifted) {
        avatar.position.y = 0;
        window.__nyePetRideLifted = false;
      }
    }
    if (!showPet) {
      if (bubbleEl) bubbleEl.hidden = true;
      toyMesh.visible = false;
      return;
    }

    const ry = avatar.rotation.y || 0;
    let moving = false;

    if (riding) {
      const px0 = petGroup.position.x, pz0 = petGroup.position.z;
      petGroup.position.x = avatar.position.x;
      petGroup.position.z = avatar.position.z;
      petGroup.rotation.y = ry;
      moving = Math.hypot(petGroup.position.x - px0, petGroup.position.z - pz0) > 0.002;
      petBodyGroup.position.y = moving ? Math.abs(Math.sin(tAll * 11)) * 0.06 : Math.sin(tAll * 3.2) * 0.02;
      return;
    }

    /* 位置移動邏輯 */
    if (action === "zoomies") {
      actionT += dt;
      const prog = Math.min(1, actionT / actionDur);
      const ang = prog * Math.PI * 2.2;
      const rad = 1.65;
      petGroup.position.x = avatar.position.x + Math.cos(ang) * rad;
      petGroup.position.z = avatar.position.z + Math.sin(ang) * rad;
      petGroup.rotation.y = -ang;
      moving = true;
      if (prog >= 1) action = "idle";
    } else if (action === "toy") {
      actionT += dt;
      if (toyPhase === 0) {
        const p = Math.min(1, actionT / 0.55);
        toyMesh.position.lerpVectors(toyStart, toyTarget, p);
        toyMesh.position.y = toyStart.y * (1 - p) + toyTarget.y * p + Math.sin(p * Math.PI) * 1.6;
        toyMesh.rotation.z += dt * 10;
        if (p >= 1) toyPhase = 1;
      } else if (toyPhase === 1) {
        const dx = toyTarget.x - petGroup.position.x;
        const dz = toyTarget.z - petGroup.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.35) {
          const step = Math.min(dist, dt * 6.4);
          petGroup.position.x += (dx / dist) * step;
          petGroup.position.z += (dz / dist) * step;
          petGroup.rotation.y = Math.atan2(dx, dz);
          moving = true;
        } else {
          toyPhase = 2;
          spawnPetParticles(12, petSpecies === "crimson" ? "ingot" : "species");
        }
      } else {
        const backX = avatar.position.x + Math.cos(ry) * 1.05;
        const backZ = avatar.position.z - Math.sin(ry) * 1.05;
        const dx = backX - petGroup.position.x;
        const dz = backZ - petGroup.position.z;
        const dist = Math.hypot(dx, dz);
        toyMesh.position.set(petGroup.position.x, petGroup.position.y + 0.72, petGroup.position.z);
        toyMesh.rotation.y += dt * 6;
        if (dist > 0.35 && actionT < actionDur) {
          const step = Math.min(dist, dt * 5.8);
          petGroup.position.x += (dx / dist) * step;
          petGroup.position.z += (dz / dist) * step;
          petGroup.rotation.y = Math.atan2(dx, dz);
          moving = true;
        } else {
          toyMesh.visible = false;
          action = "tap";
          actionT = 0;
          actionDur = 0.9;
          spawnPetParticles(16, "species");
          showBubble("🎉 叼回來囉！親密度＋金幣入袋！", 2.8);
          if (toyDoneCb) { const cb = toyDoneCb; toyDoneCb = null; cb(); }
        }
      }
    } else if (action === "photo") {
      actionT += dt;
      if (actionT >= actionDur) action = "idle";
    } else {
      const offX = Math.cos(ry) * 1.15 - Math.sin(ry) * 1.05;
      const offZ = -Math.sin(ry) * 1.15 - Math.cos(ry) * 1.05;
      targetPos.set(avatar.position.x + offX, 0, avatar.position.z + offZ);
      const dx = targetPos.x - petGroup.position.x;
      const dz = targetPos.z - petGroup.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 8.5) {
        petGroup.position.copy(targetPos);
      } else if (dist > 0.16) {
        const moveStep = Math.min(dist, dt * (dist > 2.4 ? 5.6 : 3.4));
        petGroup.position.x += (dx / dist) * moveStep;
        petGroup.position.z += (dz / dist) * moveStep;
        const targetAng = Math.atan2(dx, dz);
        let diff = targetAng - petGroup.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        petGroup.rotation.y += diff * Math.min(1, dt * 8);
        moving = dist > 0.22;
      } else {
        let diff = ry - petGroup.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        petGroup.rotation.y += diff * Math.min(1, dt * 3);
      }
      if (action !== "idle") {
        actionT += dt;
        if (actionT >= actionDur) action = "idle";
      }
    }

    /* 身體與表情細緻動畫 */
    let bodyY = moving ? Math.abs(Math.sin(tAll * 11)) * 0.16 : Math.sin(tAll * 3.2) * 0.03;
    let bodyRotY = 0;
    let bodyRotZ = 0;
    let headPitch = 0;
    let headYaw = 0;
    let sx = 1, sy = 1;

    fireRing.visible = false;
    evolvePillar.visible = false;
    hideEvolveFx();
    let evoScale = 1;

    if (action === "tap") {
      const p = Math.min(1, actionT / actionDur);
      bodyY += Math.abs(Math.sin(p * Math.PI * 2)) * 0.42;
      bodyRotY = p * Math.PI * 2;
      const sq = Math.sin(p * Math.PI * 4) * 0.08;
      sx = 1 + sq; sy = 1 - sq;
    } else if (action === "pet") {
      const p = Math.min(1, actionT / actionDur);
      bodyY += Math.abs(Math.sin(p * Math.PI * 3)) * 0.22;
      bodyRotZ = Math.sin(p * Math.PI * 6) * 0.16;
      headPitch = -0.18 + Math.sin(p * Math.PI * 6) * 0.12;
    } else if (action === "feed") {
      const p = Math.min(1, actionT / actionDur);
      headPitch = 0.28 + Math.sin(p * Math.PI * 10) * 0.18;
      bodyY += Math.abs(Math.sin(p * Math.PI * 4)) * 0.12;
    } else if (action === "cheer") {
      const p = Math.min(1, actionT / actionDur);
      headPitch = -0.45;
      bodyY += Math.abs(Math.sin(p * Math.PI * 5)) * 0.34;
    } else if (action === "trick") {
      const p = Math.min(1, actionT / actionDur);
      if (petSpecies === "starlight") {
        bodyY = 0.45 + Math.sin(p * Math.PI) * 0.55;
        bodyRotY = p * Math.PI * 4;
        stage2Group.rotation.y = tAll * 6;
      } else {
        fireRing.visible = true;
        fireRing.rotation.z = tAll * 4;
        bodyY = Math.sin(p * Math.PI) * 0.95;
        bodyRotZ = p * Math.PI * 2;
      }
    } else if (action === "evolve") {
      const p = Math.min(1, actionT / actionDur);
      const env = Math.sin(p * Math.PI);
      const grand = evoGrand;
      // 邊緣光幕：淡、細，寵物輪廓外圍發亮
      evolvePillar.visible = true;
      evolvePillar.material.uniforms.uOpacity.value = env * (grand ? 0.5 : 0.38);
      evolvePillar.material.uniforms.uTime.value = tAll;
      evolvePillar.rotation.y = tAll * 0.9;
      evoFx.visible = true;
      // 環繞星光：螺旋上升
      const orbitN = grand ? EVO_ORBIT : 15;
      const swirl = Math.min(1, p / 0.12) * Math.min(1, (1 - p) / 0.18);
      for (let i = 0; i < EVO_ORBIT; i++) {
        const o = evoOrbit[i];
        if (i >= orbitN) { o.sp.visible = false; continue; }
        const a = o.phase + tAll * o.speed * (grand ? 1.25 : 1);
        const rad = o.rad * (0.82 + 0.18 * env) * (grand ? 1.08 : 1);
        const yy = o.y0 + ((p * 1.6 + i * 0.137) % 1) * (grand ? 1.9 : 1.5);
        o.sp.position.set(Math.cos(a) * rad, yy, Math.sin(a) * rad);
        const tw = 0.7 + 0.3 * Math.sin(tAll * 9 + i * 1.7);
        const sc = o.sc * (grand ? 1.2 : 1) * tw;
        o.sp.scale.set(sc, sc, 1);
        o.sp.material.opacity = swirl * (0.95 - (yy - o.y0) * 0.25);
        o.sp.visible = true;
      }
      // 地面擴散光圈
      const ringFx = (m, delay, reach, peak) => {
        const q = (p - delay) / (0.9 - delay);
        if (q <= 0 || q >= 1) { m.visible = false; return; }
        const k = 0.35 + q * reach;
        m.scale.set(k, k, 1);
        m.material.opacity = Math.sin(q * Math.PI) * peak;
        m.visible = true;
      };
      ringFx(evoGroundA, 0.0, grand ? 2.0 : 1.6, grand ? 0.5 : 0.4);
      ringFx(evoGroundB, 0.18, grand ? 2.4 : 1.9, grand ? 0.38 : 0.28);
      if (grand) ringFx(evoGroundC, 0.4, 2.6, 0.4); else evoGroundC.visible = false;
      // 腰間光環
      evoWaist.visible = true;
      evoWaist.position.y = 0.55 + Math.sin(p * Math.PI) * 0.35;
      evoWaist.rotation.z = tAll * 2.4;
      evoWaist.material.opacity = env * (grand ? 0.85 : 0.62);
      evoWaist2.visible = grand;
      if (grand) {
        evoWaist2.position.y = 0.95 - Math.sin(p * Math.PI) * 0.25;
        evoWaist2.rotation.z = -tAll * 1.9;
        evoWaist2.material.opacity = env * 0.75;
      }
      // 進化瞬間閃光（環形星芒，中心透明）
      const flashAt = 0.5, flashW = 0.13;
      const fp = 1 - Math.min(1, Math.abs(p - flashAt) / flashW);
      if (fp > 0) {
        const fk = (grand ? 2.3 : 1.9) + (1 - fp) * 1.1;
        evoFlash.scale.set(fk, fk, 1);
        evoFlash.material.opacity = fp * (grand ? 0.95 : 0.78);
        evoFlash.material.rotation = (p - flashAt) * 2.0;
        evoFlash.visible = true;
      } else evoFlash.visible = false;
      // 由小變大再回穩
      if (p < 0.3) evoScale = 1 - 0.2 * Math.sin((p / 0.3) * Math.PI * 0.5);
      else if (p < 0.56) { const q = (p - 0.3) / 0.26; evoScale = 0.8 + (grand ? 0.42 : 0.34) * (1 - Math.pow(1 - q, 3)); }
      else { const q = (p - 0.56) / 0.44; const over = grand ? 1.22 : 1.14; evoScale = over + (1 - over) * (q * q * (3 - 2 * q)) + Math.sin(q * Math.PI * 2) * 0.03 * (1 - q); }
      bodyY = Math.sin(p * Math.PI) * 0.72;
      bodyRotY = p * Math.PI * 6;
    } else if (action === "zoomies") {
      bodyRotZ = Math.sin(tAll * 16) * 0.24;
      bodyY += Math.abs(Math.sin(tAll * 15)) * 0.22;
    } else if (action === "photo") {
      headPitch = -0.15;
      headYaw = 0.22;
      bodyY = Math.abs(Math.sin(tAll * 4.5)) * 0.08;
    } else if (!moving) {
      /* 待機小動作：打盹／練揮蹄／偷看玩家 */
      nextIdleAt -= dt;
      if (nextIdleAt <= 0) {
        const pool = ["nap", "paw", "peek"];
        idleSub = pool[(Math.random() * pool.length) | 0];
        idleSubT = 2.4;
        nextIdleAt = 6 + Math.random() * 6;
      }
      if (idleSubT > 0) {
        idleSubT -= dt;
        if (idleSub === "nap") { headPitch = 0.26 + Math.sin(tAll * 2.4) * 0.08; }
        else if (idleSub === "peek") { headYaw = Math.sin(tAll * 3) * 0.45; }
        if (idleSubT <= 0) idleSub = "none";
      }
    }

    const baseSc = petStage === 3 ? 1.14 : (petStage === 2 ? 1.06 : 0.96);
    petBodyGroup.position.y = bodyY;
    petBodyGroup.rotation.y = bodyRotY;
    petBodyGroup.rotation.z = bodyRotZ;
    petBodyGroup.scale.set(baseSc * sx * evoScale, baseSc * sy * evoScale, baseSc * sx * evoScale);
    headGrp.rotation.x = headPitch;
    headGrp.rotation.y = headYaw;

    const legSwing = moving ? Math.sin(tAll * 12) * 0.58 : 0;
    petLegs[0].rotation.x = (!moving && idleSub === "paw" && idleSubT > 0) ? (-0.75 + Math.sin(tAll * 12) * 0.35) : legSwing;
    petLegs[1].rotation.x = -legSwing;
    petLegs[2].rotation.x = -legSwing;
    petLegs[3].rotation.x = legSwing;
    tailGrp.rotation.y = Math.sin(tAll * (action !== "idle" ? 18 : 6.5)) * 0.44;
    const starBaseY = petStage >= 5 ? 1.62 : (petStage === 4 ? 1.46 : 1.36);
    floatStar.position.y = starBaseY + Math.sin(tAll * 3.6) * 0.09;

    if (stage2Group.visible) stage2Group.rotation.y += dt * (action === "trick" ? 5.5 : 1.4);
    if (stage3Halo.visible) stage3Halo.rotation.z -= dt * (action === "trick" ? 4.5 : 1.2);
    if (stage4Halo.visible) {
      stage4Halo.rotation.z += dt * (action === "trick" ? 3.8 : 0.95);
      stage4Halo.rotation.y = Math.sin(tAll * 1.1) * 0.28;
    }
    if (stage5BodyGroup.visible) {
      const flapFreq = (moving || riding || action === "trick" || action === "evolve") ? 8.5 : 3.2;
      const flapAmp = (moving || riding || action === "trick" || action === "evolve") ? 0.36 : 0.16;
      const flap = Math.sin(tAll * flapFreq) * flapAmp;
      stage5WingL.rotation.z = flap;
      stage5WingL.rotation.y = -0.15 + flap * 0.35;
      stage5WingR.rotation.z = -flap;
      stage5WingR.rotation.y = 0.15 - flap * 0.35;
      s5CrownGem.rotation.y += dt * 2.2;
    }
    if (stage5GroundGroup.visible) {
      stage5GroundGroup.rotation.y += dt * (riding || moving ? 1.8 : 0.75);
      const pulse = 1 + Math.sin(tAll * 3.2) * 0.04;
      stage5GroundGroup.scale.set(pulse, 1, pulse);
    }
    if (streakHalo.visible) streakHalo.rotation.z += dt * 0.9;

    /* 連勝 3 天走路短星尾 */
    if (moving && petStreak >= 3) {
      trailAcc += dt;
      if (trailAcc > 0.16) {
        trailAcc = 0;
        spawnPetParticles(2, "species");
      }
    }

    /* 3D 情緒氣泡投影到螢幕座標 */
    if (bubbleTimer > 0 && bubbleEl && !bubbleEl.hidden) {
      bubbleTimer -= dt;
      if (bubbleTimer <= 0) {
        bubbleEl.hidden = true;
      } else if (camera && renderer) {
        projVec.set(petGroup.position.x, petGroup.position.y + 1.85, petGroup.position.z);
        projVec.project(camera);
        if (projVec.z < 1) {
          const rect = renderer.domElement.getBoundingClientRect();
          const px = Math.max(96, Math.min(window.innerWidth - 96, rect.left + (projVec.x * 0.5 + 0.5) * rect.width));
          const py = Math.max(88, Math.min(window.innerHeight - 120, rect.top + (-projVec.y * 0.5 + 0.5) * rect.height));
          bubbleEl.style.left = px.toFixed(1) + "px";
          bubbleEl.style.top = py.toFixed(1) + "px";
          bubbleEl.style.opacity = bubbleTimer < 0.4 ? String(Math.max(0, bubbleTimer / 0.4)) : "1";
        } else {
          bubbleEl.style.opacity = "0";
        }
      }
    }
  }

  return {
    tick,
    syncPetVisual,
    triggerAction,
    showBubble,
    exitPhotoPose,
    getGroup: () => petGroup,
  };
}

/* ============================================================================
 * 2) 兩款限定寵物養成 UI、二選一領取、快捷互動、合照、每日驚喜與進階信
 * ============================================================================ */
export function createPet2027Controller(ctx) {
  const {
    isGM, getS, getCoins, addCoins, toast, today, openHub, closeHub, openPanel,
    markDailyAct, sync3DState, updateCoinBadge, LINE_ADD, LINE_ID,
  } = ctx;

  const lineUrl = LINE_ADD || LINE_URL_DEFAULT;
  const lineId = LINE_ID || LINE_ID_DEFAULT;

  let gmPet = null;
  let gmStreakPreview = false;
  let lastTapTimes = [];
  let lastPhotoUrl = null;
  let pendingLetter = null; // null | 2 | 3

  function defaultPet() {
    return {
      claimed: false,
      species: null, // 'starlight' | 'crimson'
      name: "",
      xp: 0,
      hunger: 85,
      intimacy: 20,
      follow: true,
      lastPetDate: "",
      lastSurpriseDate: "",
      lastToyDate: "",
      lettersSeen: { s2: false, s3: false, s4: false, s5: false },
    };
  }

  function withLegacyFloor(p) {
    if (p.stageFloor == null) p.stageFloor = p.claimed ? petStageFromLv(petLevelFromXp(p.xp).lv) : 1;
    p.careDays = Math.max(0, p.careDays | 0);
    if (p.legacyRide == null) {
      // 舊版（3階制）已達第 3 階的玩家保留騎乘資格；新領取或未滿 3 階玩家則於第 5 階解鎖
      p.legacyRide = !isGM() && !!p.claimed && ((p.stageFloor | 0) >= 3 || petCareStageFromDays(p.careDays) >= 3);
    }
    return p;
  }

  function loadPet() {
    if (isGM()) {
      if (!gmPet) {
        gmPet = Object.assign(defaultPet(), {
          claimed: true, species: "starlight", name: "鎏金星光小牛馬", xp: 165, hunger: 92, intimacy: 65,
        });
      }
      return withLegacyFloor(gmPet);
    }
    try {
      const raw = localStorage.getItem(PET_STORAGE_KEY);
      if (raw) {
        const parsed = Object.assign(defaultPet(), JSON.parse(raw));
        if (parsed.claimed && !parsed.species) parsed.species = "starlight";
        if (parsed.claimed && !parsed.name) parsed.name = getSpecies(parsed.species).name;
        return withLegacyFloor(parsed);
      }
    } catch {}
    return withLegacyFloor(defaultPet());
  }

  function savePet(p) {
    if (isGM()) { gmPet = p; return; }
    try { localStorage.setItem(PET_STORAGE_KEY, JSON.stringify(p)); } catch {}
  }

  function getEffectiveStreak() {
    if (isGM() && gmStreakPreview) return 5;
    const S = (getS && getS()) || {};
    return ((S.office && S.office.guessStat && S.office.guessStat.streak) | 0);
  }

  function getPet3D() {
    return window.__niumaNye3D && window.__niumaNye3D.pet;
  }

  function stageOf(p) { return petEffectiveStage(p, isGM()); }
  function canRideOf(p) { return petCanRide(p, isGM()); }

  function addPetGrowth(p, dXp, dIntimacy, dHunger = 0) {
    const prevStage = stageOf(p);
    p.xp = Math.max(0, (p.xp | 0) + (dXp | 0));
    p.intimacy = Math.max(0, (p.intimacy | 0) + (dIntimacy | 0));
    p.hunger = Math.max(0, Math.min(100, (p.hunger | 0) + (dHunger | 0)));
    const nextStage = stageOf(p);
    savePet(p);
    sync3DState();
    if (nextStage > prevStage) {
      const p3 = getPet3D();
      if (p3) p3.triggerAction("evolve");
      pendingLetter = nextStage;
      toast("👑 小牛馬進階至第 " + nextStage + " 階！牠叼來一封董事長 LEO易凡的信！");
    }
    return nextStage > prevStage;
  }

  /* ---------- 每日照顧養成 ---------- */
  function careToday() { return tpeDateKey(); }

  /** 跨日（Asia/Taipei）重置今日照顧；回傳是否換日 */
  function syncCareDay(p) {
    const td = careToday();
    if (p.careDate !== td) {
      p.careDate = td;
      p.careToday = 0;
      p.careKinds = [];
      return true;
    }
    if (!Array.isArray(p.careKinds)) p.careKinds = [];
    p.careToday = Math.max(0, Math.min(PET_CARE_DAILY_GOAL, p.careToday | 0));
    return false;
  }

  function careInfo(p) {
    syncCareDay(p);
    const stage = stageOf(p);
    const days = p.careDays | 0;
    let nextText = "";
    if (stage >= PET_MAX_STAGE) nextText = "已達最高第 5 階，可以騎乘 🐎";
    else if (stage === 4) nextText = "距離第 5 階（可騎乘）還差 " + Math.max(0, PET_CARE_DAYS_STAGE5 - days) + " 個照顧天";
    else if (stage === 3) nextText = "距離第 4 階還差 " + Math.max(0, PET_CARE_DAYS_STAGE4 - days) + " 個照顧天";
    else if (stage === 2) nextText = "距離第 3 階還差 " + Math.max(0, PET_CARE_DAYS_STAGE3 - days) + " 個照顧天";
    else nextText = "距離第 2 階還差 " + Math.max(0, PET_CARE_DAYS_STAGE2 - days) + " 個照顧天";
    return { today: Math.min(PET_CARE_DAILY_GOAL, p.careToday | 0), goal: PET_CARE_DAILY_GOAL, days, stage, nextText, kinds: p.careKinds.slice(), doneToday: p.careDoneDate === p.careDate };
  }

  function ensureCareStyle() {
    if (document.getElementById("nyePetCareStyle")) return;
    const st = document.createElement("style");
    st.id = "nyePetCareStyle";
    st.textContent =
      ".nye-care{position:relative;flex-shrink:0;overflow:hidden;border:1px solid rgba(255,214,122,.45);background:linear-gradient(145deg,rgba(38,30,70,.92),rgba(16,22,52,.92))}" +
      ".nye-care-hearts{display:flex;gap:8px;margin:8px 0 6px}" +
      ".nye-care-heart{flex:1;height:34px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:1.15rem;background:rgba(255,255,255,.07);border:1px dashed rgba(255,255,255,.22);filter:grayscale(.8);opacity:.7;transition:all .35s ease}" +
      ".nye-care-heart.on{filter:none;opacity:1;border-style:solid;border-color:#ffd27a;background:radial-gradient(circle at 50% 30%,rgba(255,214,122,.45),rgba(255,120,150,.22));box-shadow:0 0 14px rgba(255,196,90,.45)}" +
      ".nye-care-heart.pop{animation:nyeCarePop .6s ease}" +
      "@keyframes nyeCarePop{0%{transform:scale(.6)}55%{transform:scale(1.28)}100%{transform:scale(1)}}" +
      ".nye-care-kinds{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}" +
      ".nye-care-kind{font-size:.68rem;padding:2px 7px;border-radius:999px;border:1px solid rgba(255,255,255,.16);color:#b9c4e6}" +
      ".nye-care-kind.on{color:#2a1c05;background:linear-gradient(90deg,#ffe29a,#ffbf5a);border-color:#ffd27a;font-weight:700}" +
      ".nye-care-track{display:flex;align-items:center;gap:3px;margin-top:9px;font-size:.63rem;white-space:nowrap}" +
      ".nye-care-track .st{display:inline-flex;flex-direction:column;align-items:center;line-height:1.15;color:#e9efff}" +
      ".nye-care-track .st small{font-size:.56rem;color:#b7c5eb}" +
      ".nye-care-track .st.on{color:#ffdf8c;font-weight:700}" +
      ".nye-care-track .seg{flex:1;min-width:12px;height:6px;border-radius:999px;background:rgba(255,255,255,.12);overflow:hidden}" +
      ".nye-care-track .seg i{display:block;height:100%;background:linear-gradient(90deg,#ffd878,#ff8fb0)}" +
      ".nye-care-burst{position:fixed;inset:0;pointer-events:none;z-index:99999;display:flex;align-items:center;justify-content:center}" +
      ".nye-care-burst .msg{padding:14px 20px;border-radius:18px;text-align:center;color:#fff6dc;font-weight:800;font-size:1rem;line-height:1.5;background:linear-gradient(145deg,rgba(60,38,90,.96),rgba(20,24,60,.96));border:1px solid #ffd27a;box-shadow:0 0 30px rgba(255,200,100,.55);animation:nyeCareMsg 2.6s ease forwards}" +
      ".nye-care-burst .msg small{display:block;font-weight:500;font-size:.78rem;color:#ffe6b0}" +
      "@keyframes nyeCareMsg{0%{opacity:0;transform:scale(.6) translateY(20px)}12%{opacity:1;transform:scale(1.06) translateY(0)}20%{transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:translateY(-30px)}}" +
      ".nye-care-burst i{position:absolute;left:50%;top:50%;font-style:normal;font-size:1.3rem;animation:nyeCareFly 1.6s ease-out forwards}" +
      "@keyframes nyeCareFly{0%{opacity:1;transform:translate(-50%,-50%) scale(.4)}100%{opacity:0;transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(1.2) rotate(var(--rot))}}";
    document.head.appendChild(st);
  }

  function careBurst(title, sub, evo) {
    ensureCareStyle();
    const box = document.createElement("div");
    box.className = "nye-care-burst";
    box.id = "nyeCareBurst";
    box.innerHTML = '<div class="msg">' + title + (sub ? "<small>" + sub + "</small>" : "") + "</div>";
    const icons = evo ? ["👑", "✨", "🌟", "💫", "🎉"] : ["💛", "💖", "✨", "🐾", "⭐"];
    for (let i = 0; i < 18; i++) {
      const e = document.createElement("i");
      const a = (Math.PI * 2 * i) / 18 + Math.random() * 0.3;
      const r = 110 + Math.random() * 90;
      e.textContent = icons[i % icons.length];
      e.style.setProperty("--dx", Math.cos(a) * r + "px");
      e.style.setProperty("--dy", Math.sin(a) * r + "px");
      e.style.setProperty("--rot", (Math.random() * 360 - 180) + "deg");
      box.appendChild(e);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 2700);
    try { playPetSfx(evo ? "evolve" : "happy"); } catch {}
  }

  let carePopPending = false;
  /** 記錄一次照顧；同一種每天只算一次，每天最多 3 次；滿 3 次＝完成今日照顧，照顧天 +1 */
  function recordCare(kind) {
    const p = loadPet();
    if (!p.claimed) return null;
    syncCareDay(p);
    const res = { counted: false, completedNow: false, evolved: 0, info: null };
    if (p.careKinds.includes(kind) || (p.careToday | 0) >= PET_CARE_DAILY_GOAL) {
      savePet(p); // 只為保存跨日重置（GM 只存記憶體）
      res.info = careInfo(p);
      return res;
    }
    const prevStage = stageOf(p);
    p.careKinds.push(kind);
    p.careToday = (p.careToday | 0) + 1;
    res.counted = true;
    carePopPending = true;
    if (p.careToday >= PET_CARE_DAILY_GOAL && p.careDoneDate !== p.careDate) {
      p.careDoneDate = p.careDate;
      p.careDays = (p.careDays | 0) + 1;
      res.completedNow = true;
    }
    const nextStage = stageOf(p);
    savePet(p);
    sync3DState();
    res.info = careInfo(p);
    const label = PET_CARE_KINDS[kind] || "照顧";
    if (nextStage > prevStage) {
      res.evolved = nextStage;
      const p3 = getPet3D();
      if (p3) p3.triggerAction("evolve");
      pendingLetter = nextStage;
      careBurst("👑 小牛馬進階至第 " + nextStage + " 階！", nextStage >= PET_MAX_STAGE ? "累積照顧 " + p.careDays + " 天・騎乘已解鎖 🐎" : "累積照顧 " + p.careDays + " 天", true);
      toast("👑 小牛馬進階至第 " + nextStage + " 階！牠叼來一封董事長 LEO易凡的信！");
    } else if (res.completedNow) {
      careBurst("🎉 今日照顧完成！", "照顧天數累積 " + p.careDays + " 天・" + res.info.nextText, false);
      toast("🎉 今日照顧完成（" + PET_CARE_DAILY_GOAL + "/" + PET_CARE_DAILY_GOAL + "）！照顧天數累積 " + p.careDays + " 天");
    } else {
      toast("🐾 今日照顧 +1（" + label + "）：" + p.careToday + "/" + PET_CARE_DAILY_GOAL);
    }
    return res;
  }

  function careCardHtml(p) {
    ensureCareStyle();
    const c = careInfo(p);
    const pop = carePopPending; carePopPending = false;
    let hearts = "";
    for (let i = 0; i < c.goal; i++) {
      const on = i < c.today;
      hearts += '<span class="nye-care-heart' + (on ? " on" : "") + (on && pop && i === c.today - 1 ? " pop" : "") + '">' + (on ? "💖" : "🤍") + "</span>";
    }
    const kinds = Object.keys(PET_CARE_KINDS).map((k) =>
      '<span class="nye-care-kind' + (c.kinds.includes(k) ? " on" : "") + '">' + (c.kinds.includes(k) ? "✓ " : "") + PET_CARE_KINDS[k] + "</span>").join("");
    const d = c.days;
    const segPct = (a, b) => Math.min(100, Math.max(0, Math.round(((d - a) / (b - a)) * 100)));
    const seg1 = segPct(0, PET_CARE_DAYS_STAGE2);
    const seg2 = segPct(PET_CARE_DAYS_STAGE2, PET_CARE_DAYS_STAGE3);
    const seg3 = segPct(PET_CARE_DAYS_STAGE3, PET_CARE_DAYS_STAGE4);
    const seg4 = segPct(PET_CARE_DAYS_STAGE4, PET_CARE_DAYS_STAGE5);
    const stTag = (n, sub) => '<span class="st' + (c.stage >= n ? " on" : "") + '">' + n + "階" + (n === 5 ? "🐎" : "") + (sub ? "<small>" + sub + "</small>" : "") + "</span>";
    const floorNote = (p.stageFloor | 0) >= 2 && petCareStageFromDays(d) < (p.stageFloor | 0)
      ? '<p class="nye-muted" style="margin:6px 0 0;font-size:.7rem">🛡️ 已保留你原本的第 ' + (p.stageFloor | 0) + ' 階，不會倒退。' + (p.legacyRide && c.stage < 5 ? ' 並保留原本第 3 階的騎乘資格。' : '') + '</p>'
      : (p.legacyRide && c.stage < 5 ? '<p class="nye-muted" style="margin:6px 0 0;font-size:.7rem">🛡️ 已保留你原本第 3 階的騎乘資格，繼續照顧可解鎖第 4、5 階更華麗外型。</p>' : "");
    return (
      '<div class="nye-card nye-care" id="nyePetCare" data-today="' + c.today + '" data-days="' + d + '" data-stage="' + c.stage + '">' +
      '<div class="nye-row"><h3 style="margin:0">🐾 每日照顧養成（五階進化）</h3><strong id="nyeCareToday" style="color:#ffdf8c">今日照顧 ' + c.today + "/" + c.goal + "</strong></div>" +
      '<div class="nye-care-hearts">' + hearts + "</div>" +
      '<p style="margin:0;font-size:.76rem">' + (c.doneToday ? "✅ 今日照顧已完成，明天（台北時間 0 點）再來！" : "每天完成 " + c.goal + " 種不同的照顧，就算達成 1 個照顧天。同一種每天只算 1 次。") + "</p>" +
      '<div class="nye-care-kinds">' + kinds + "</div>" +
      '<div class="nye-row" style="margin-top:9px"><span style="font-size:.78rem">累積照顧天數 <b id="nyeCareDays" style="color:#ffdf8c">' + d + '</b> 天</span><span style="font-size:.74rem;color:#ffe6b0">目前第 <b id="nyeCareStage">' + c.stage + "</b> / 5 階</span></div>" +
      '<div class="nye-care-track">' +
        stTag(1, "領養") + '<span class="seg"><i style="width:' + seg1 + '%"></i></span>' +
        stTag(2, PET_CARE_DAYS_STAGE2 + "天") + '<span class="seg"><i style="width:' + seg2 + '%"></i></span>' +
        stTag(3, PET_CARE_DAYS_STAGE3 + "天") + '<span class="seg"><i style="width:' + seg3 + '%"></i></span>' +
        stTag(4, PET_CARE_DAYS_STAGE4 + "天") + '<span class="seg"><i style="width:' + seg4 + '%"></i></span>' +
        stTag(5, PET_CARE_DAYS_STAGE5 + "天") +
      "</div>" +
      '<p id="nyeCareNext" style="margin:7px 0 0;font-size:.8rem;color:#fff1c9;font-weight:700">' + c.nextText + "</p>" +
      '<p class="nye-muted" style="margin:4px 0 0;font-size:.7rem">第 5 階解鎖騎乘。照顧方式：撫摸、餵食、丟玩具、特技、每日驚喜、在廣場點擊小牛馬。</p>' +
      floorNote +
      (isGM() ? '<p class="nye-muted" style="margin:4px 0 0;font-size:.7rem">GM 預覽：照顧進度只存在記憶體，不寫入存檔。</p>' : "") +
      "</div>"
    );
  }

  /* 3D 廣場直接點擊小牛馬 */
  function onPet3DTap() {
    const p = loadPet();
    if (!p.claimed) { openHub("pet"); return; }
    const now = Date.now();
    lastTapTimes = lastTapTimes.filter((t) => now - t < 3000);
    lastTapTimes.push(now);
    const sp = getSpecies(p.species);
    const p3 = getPet3D();
    if (lastTapTimes.length >= 3) {
      lastTapTimes = [];
      if (p3) p3.triggerAction("zoomies");
      addPetGrowth(p, 8, 5, 0);
      markDailyAct("pet");
      recordCare("tap");
      toast("✨ " + (p.name || sp.name) + " 開心地害羞翻滾並繞著你跑了一圈！（親密度 +5）");
    } else {
      const bub = sp.bubbles[(Math.random() * sp.bubbles.length) | 0];
      if (p3) p3.triggerAction("tap", { bubble: bub });
      addPetGrowth(p, 3, 2, 0);
    }
  }

  /* 2 樓猜盤聯動 */
  function onGuessPlace() {
    const p = loadPet();
    if (!p.claimed) return;
    const sp = getSpecies(p.species);
    const p3 = getPet3D();
    if (p3) p3.showBubble(sp.cheerGuess, 3.2);
    toast(sp.cheerGuess);
  }

  function onGuessSettle({ wins = 0, streak = 0 } = {}) {
    const p = loadPet();
    if (!p.claimed) return;
    const p3 = getPet3D();
    if (wins > 0) {
      addPetGrowth(p, 35, 12, 0);
      if (p3) p3.triggerAction("trick", { bubble: "🎉 猜中啦！加倍經驗球 +35 XP！" });
      toast("🐾 " + (p.name || getSpecies(p.species).name) + " 跳躍慶祝！送上加倍經驗球 +35 XP" + (streak >= 3 ? "（連勝氣場已啟動！）" : ""));
    } else {
      if (p3) p3.triggerAction("pet", { bubble: "💛 蹭蹭安慰：先學會在市場活下來！" });
      toast("🐾 小牛馬蹭蹭你的腳安慰你：「先學會在市場活下來，留住本金就有下一次機會！」（非投資建議）");
    }
  }

  /* 一鍵人寵跨年打卡合照 */
  function takePetPhoto(rerender) {
    const p = loadPet();
    const sp = getSpecies(p.species);
    const lvInfo = petLevelFromXp(p.xp);
    const stageInfo = sp.stages[stageOf(p) - 1] || sp.stages[0];
    const l3 = window.__niumaLeisure;
    const n3 = window.__niumaNye3D;
    const p3 = getPet3D();
    if (!l3 || !l3.captureFrame) {
      toast("請先進入 3D 廣場再使用合照功能");
      return;
    }
    closeHub();
    toast("📸 正在對焦人寵黃金近景與 2027 煙火大樓...");
    if (p3) p3.triggerAction("photo");
    if (n3 && n3.launchFireworkBurst) n3.launchFireworkBurst();
    if (l3.setPhotoPose) l3.setPhotoPose("thumbs");

    const avPos = p3 && p3.getGroup ? p3.getGroup().position : { x: 0, z: 14 };
    if (l3.setCamOverride) {
      l3.setCamOverride({
        pos: [avPos.x - 0.5, 1.55, avPos.z + 3.4],
        look: [avPos.x - 0.25, 1.05, avPos.z - 0.3],
      });
    }

    setTimeout(() => {
      const rawUrl = l3.captureFrame();
      if (l3.setCamOverride) l3.setCamOverride(null);
      if (l3.setPhotoPose) l3.setPhotoPose(null);
      if (p3) p3.exitPhotoPose();
      if (!rawUrl) { toast("擷取畫面失敗，請再試一次"); openHub("pet"); return; }

      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = 1080; c.height = 1350;
        const g = c.getContext("2d");
        g.fillStyle = "#080f24";
        g.fillRect(0, 0, c.width, c.height);

        const ratio = Math.max(c.width / img.width, (c.height - 230) / img.height);
        const dw = img.width * ratio, dh = img.height * ratio;
        g.drawImage(img, (c.width - dw) / 2, (c.height - 230 - dh) / 2, dw, dh);

        /* 香檳金畫框與底部資訊條 */
        g.strokeStyle = "#ffd980";
        g.lineWidth = 10;
        g.strokeRect(22, 22, c.width - 44, c.height - 44);

        const grd = g.createLinearGradient(0, c.height - 260, 0, c.height);
        grd.addColorStop(0, "rgba(8,14,34,0.88)");
        grd.addColorStop(1, "#09122b");
        g.fillStyle = grd;
        g.fillRect(27, c.height - 250, c.width - 54, 223);

        g.fillStyle = "#ffe6a6";
        g.font = "800 42px sans-serif";
        g.fillText("🎆 2027 跨年人寵打卡紀念", 64, c.height - 178);

        g.fillStyle = "#ffffff";
        g.font = "700 32px sans-serif";
        g.fillText((p.name || sp.name) + " · " + stageInfo.badge + " " + stageInfo.name + "（Lv." + lvInfo.lv + "）", 64, c.height - 122);

        g.fillStyle = "#b8cbe8";
        g.font = "600 24px sans-serif";
        g.fillText("親密度 " + p.intimacy + " ｜ S.T.A.R 史塔廣場 2027 絕版限定", 64, c.height - 72);

        /* 史塔金印 */
        g.save();
        g.translate(c.width - 148, c.height - 135);
        g.rotate(-0.14);
        g.strokeStyle = "#ffd472";
        g.lineWidth = 5;
        g.beginPath(); g.arc(0, 0, 68, 0, Math.PI * 2); g.stroke();
        g.fillStyle = "#ffe296";
        g.font = "900 24px sans-serif";
        g.textAlign = "center";
        g.fillText("S.T.A.R", 0, -6);
        g.font = "700 18px sans-serif";
        g.fillText("2027金印", 0, 22);
        g.restore();

        g.fillStyle = "rgba(220,232,255,0.6)";
        g.font = "500 18px sans-serif";
        g.fillText("不帶單、不喊單、不承諾獲利，內容非投資建議", 64, c.height - 38);

        lastPhotoUrl = c.toDataURL("image/png");
        openHub("pet");
        if (rerender) rerender();
        toast("📸 2027 人寵跨年合照完成！可立即下載保存");
      };
      img.src = rawUrl;
    }, 360);
  }

  /* 進階信 HTML */
  function renderLetterHtml(stageNum) {
    const S = (getS && getS()) || {};
    const gifts = (S.xmasBag && (S.xmasBag.gifts | 0)) || 0;
    const hasVoucher = gifts > 0 || isGM();
    if (stageNum === 2) {
      return (
        '<div class="nye-letter-box" style="margin-bottom:12px">' +
        '<div class="nye-row" style="margin-bottom:6px"><span class="nye-seal">✉️ 董事長 LEO易凡的進階信</span><button type="button" class="nye-btn-act ghost" id="nyeCloseLetter" style="padding:4px 9px;font-size:.72rem">收起</button></div>' +
        '<h3 style="margin:0 0 6px;font-size:.98rem;color:#ffebc0">恭喜小牛馬進階第 2 階！</h3>' +
        '<p style="margin:0;font-size:.82rem;line-height:1.6;color:#e8effc">看到你每天穩定回來打卡陪伴，這份紀律正是市場裡最難得的基本功。十三年的交易路上，我把看懂結構的工具整理成免費的「交易觀察模型」，歡迎到 1 樓接引櫃台或直接加 LINE（ID：<strong>' + escHtml(lineId) + '</strong>）私訊關鍵字 <strong>「成長」</strong> 領取。</p>' +
        '<div class="nye-row" style="margin-top:10px"><a class="nye-btn-act primary" href="' + escHtml(lineUrl) + '" target="_blank" rel="noopener">💬 加 LINE 私訊「成長」領模型</a></div>' +
        '<p class="nye-muted" style="margin-top:6px">不帶單、不喊單、不承諾獲利，內容非投資建議。</p></div>'
      );
    }
    if (stageNum === 3) {
      return (
        '<div class="nye-letter-box" style="margin-bottom:12px">' +
        '<div class="nye-row" style="margin-bottom:6px"><span class="nye-seal">✉️ 董事長 LEO易凡的進階信</span><button type="button" class="nye-btn-act ghost" id="nyeCloseLetter" style="padding:4px 9px;font-size:.72rem">收起</button></div>' +
        '<h3 style="margin:0 0 6px;font-size:.98rem;color:#ffebc0">恭喜小牛馬進階第 3 階！</h3>' +
        '<p style="margin:0;font-size:.82rem;line-height:1.6;color:#e8effc">能持續穩定照顧到第 3 階，代表你已經把「每天觀察與記錄」養成習慣。市場裡真正拉開差距的不是運氣，而是看懂結構的紀律。還沒領取免費「交易觀察模型」的話，歡迎加 LINE（ID：<strong>' + escHtml(lineId) + '</strong>）私訊關鍵字 <strong>「成長」</strong> 領取。</p>' +
        '<div class="nye-row" style="margin-top:10px"><a class="nye-btn-act primary" href="' + escHtml(lineUrl) + '" target="_blank" rel="noopener">💬 加 LINE 私訊「成長」領模型</a></div>' +
        '<p class="nye-muted" style="margin-top:6px">不帶單、不喊單、不承諾獲利，內容非投資建議。</p></div>'
      );
    }
    if (stageNum === 4) {
      return (
        '<div class="nye-letter-box" style="margin-bottom:12px">' +
        '<div class="nye-row" style="margin-bottom:6px"><span class="nye-seal">🌠 董事長 LEO易凡的進階信</span><button type="button" class="nye-btn-act ghost" id="nyeCloseLetter" style="padding:4px 9px;font-size:.72rem">收起</button></div>' +
        '<h3 style="margin:0 0 6px;font-size:.98rem;color:#ffebc0">恭喜小牛馬進階第 4 階御駿形態！</h3>' +
        '<p style="margin:0;font-size:.82rem;line-height:1.6;color:#e8effc">走到第 4 階只差最後一步就能解鎖五階神駿坐騎。交易也是一樣，先學會在市場活下來、守住自己的節奏，才談得上走得長遠。歡迎隨時加 LINE（ID：<strong>' + escHtml(lineId) + '</strong>）私訊 <strong>「成長」</strong> 領取免費「交易觀察模型」，也歡迎先逛逛 <strong>S.T.A.R 史塔學院</strong>。</p>' +
        '<div class="nye-row" style="margin-top:10px"><a class="nye-btn-act primary" href="' + escHtml(lineUrl) + '" target="_blank" rel="noopener">💬 加 LINE 私訊「成長」領模型</a><button type="button" class="nye-btn-act ghost" id="nyeLetterAcademy">🏛️ 查看 S.T.A.R 史塔學院</button></div>' +
        '<p class="nye-muted" style="margin-top:6px">不帶單、不喊單、不承諾獲利，內容非投資建議。</p></div>'
      );
    }
    return (
      '<div class="nye-letter-box" style="margin-bottom:12px">' +
      '<div class="nye-row" style="margin-bottom:6px"><span class="nye-seal">👑 董事長 LEO易凡的滿級進階信</span><button type="button" class="nye-btn-act ghost" id="nyeCloseLetter" style="padding:4px 9px;font-size:.72rem">收起</button></div>' +
      '<h3 style="margin:0 0 6px;font-size:.98rem;color:#ffebc0">恭喜養成滿級五階限定小牛馬！</h3>' +
      '<p style="margin:0;font-size:.82rem;line-height:1.6;color:#e8effc">能把一件事堅持做到滿級五階並解鎖坐騎，代表你具備走長路的耐心。若你想把觀察邏輯系統化、建立自己的交易節奏，歡迎了解 <strong>S.T.A.R 史塔學院</strong> 與拜師之路，也可加 LINE（ID：<strong>' + escHtml(lineId) + '</strong>）私訊 <strong>「成長」</strong> 領取免費「交易觀察模型」。</p>' +
      (hasVoucher ? '<div class="nye-vip-banner" style="margin-top:8px">🎁 小牛馬提醒：您背包已持有永久「耶誕禮物・實體培訓受訓折抵憑證」' + (gifts > 0 ? "（" + gifts + " 份）" : "（GM 預覽）") + '！</div>' : "") +
      '<div class="nye-row" style="margin-top:10px"><button type="button" class="nye-btn-act primary" id="nyeLetterAcademy">🏛️ 查看 S.T.A.R 史塔學院</button><a class="nye-btn-act ghost" href="' + escHtml(lineUrl) + '" target="_blank" rel="noopener">💬 加 LINE 詢問</a></div>' +
      '<p class="nye-muted" style="margin-top:6px">不帶單、不喊單、不承諾獲利，內容非投資建議。</p></div>'
    );
  }

  /* 渲染寵物分頁 */
  const PET_CLAIM_DAYS = 3;
  function petCheckinDays() {
    try { const f = window.__niuma && window.__niuma.realDays; return typeof f === "function" ? (f() | 0) : 0; } catch { return 0; }
  }
  function petGateHtml() {
    const d = petCheckinDays();
    if (isGM()) return '<p class="nye-muted" id="nyePetGate" style="margin:6px 0 0">🔒 領取條件：曾經簽到 3 天（累積打卡滿 3 天）。GM 預覽不寫入存檔；一般玩家目前累積簽到 ' + d + ' 天。</p>';
    if (d >= PET_CLAIM_DAYS) return '<p id="nyePetGate" style="margin:6px 0 0;color:#b9f6c8">✅ 領取條件：曾經簽到 3 天。你已累積簽到 ' + d + ' 天，可以領取！</p>';
    return '<p id="nyePetGate" style="margin:6px 0 0;color:#ffd0d0">🔒 領取條件：曾經簽到 3 天。你目前累積簽到 ' + d + ' 天，還差 ' + (PET_CLAIM_DAYS - d) + ' 天。</p>';
  }

  function renderPetTab(bodyEl, hasParticipated) {
    const p = loadPet();
    const td = (today && today()) || tpeDateKey();

    /* A) 尚未領取 → 兩款 2027 限定小牛馬二選一畫面 */
    if (!p.claimed) {
      const cardHtml = (id) => {
        const sp = PET_SPECIES[id];
        return (
          '<div class="nye-choice-card ' + sp.cssClass + '">' +
          '<div style="font-size:2rem;line-height:1.1">' + (id === "starlight" ? "🌟🐴" : "🧧🐴") + '</div>' +
          '<span class="nye-seal" style="align-self:center">' + escHtml(sp.badge) + '</span>' +
          '<h3 style="margin:2px 0 0;font-size:.98rem;color:#fff4d4">' + escHtml(sp.name) + '</h3>' +
          '<p style="margin:0;font-size:.76rem;line-height:1.5;color:#dbe6ff">' + escHtml(sp.desc) + '</p>' +
          '<div style="font-size:.72rem;color:#ffd982;line-height:1.45;text-align:left;padding:6px 8px;border-radius:10px;background:rgba(0,0,0,.22)">' +
          '<div>✨ 特技：' + escHtml(sp.trickName) + '</div>' +
          '<div>🏆 連勝氣場：' + escHtml(sp.streakGear) + '</div></div>' +
          '<button type="button" class="nye-btn-act primary" data-pick-pet="' + id + '" style="width:100%;margin-top:auto">選擇「' + escHtml(sp.shortName) + '」領取</button>' +
          '</div>'
        );
      };

      bodyEl.innerHTML =
        '<div class="nye-card gold">' +
        '<div class="nye-row"><span class="nye-seal">2027 跨年限定・二選一永久領取</span><span class="nye-muted">領取後永久鎖定款式</span></div>' +
        '<h3 style="margin-top:8px">🐾 挑選你的 2027 限定小牛馬夥伴</h3>' +
        '<p>兩款皆擁有獨立 3D 外觀、五階進化變身秀、滿級坐騎騎乘、專屬特技與廣場即時點擊互動。' +
        (hasParticipated ? "您已達成領取資格，請立即挑選一款帶回 3D 廣場！" : "免費挑選一款立即開始在 3D 廣場陪伴你！（活動結束後絕版）") + '</p>' +
        petGateHtml() +
        '<div class="nye-choice-grid">' + cardHtml("starlight") + cardHtml("crimson") + '</div>' +
        '</div>';

      bodyEl.querySelectorAll("[data-pick-pet]").forEach((btn) => {
        btn.onclick = () => {
          const spId = btn.dataset.pickPet;
          const sp = getSpecies(spId);
          const cur = loadPet();
          if (!cur.claimed && !isGM() && petCheckinDays() < PET_CLAIM_DAYS) {
            toast("🔒 限定寵物要曾經簽到 3 天才能領。你目前累積簽到 " + petCheckinDays() + " 天。");
            renderPetTab(bodyEl, hasParticipated);
            return;
          }
          cur.claimed = true;
          cur.species = sp.id;
          cur.name = sp.name;
          savePet(cur);
          sync3DState();
          const p3 = getPet3D();
          if (p3) p3.triggerAction("evolve", { bubble: "🎉 你好！我是你的 " + sp.shortName + "！" });
          toast("🎉 成功領取 2027 限定「" + sp.name + "」！已開始在 3D 廣場跟隨你！");
          renderPetTab(bodyEl, true);
        };
      });
      return;
    }

    /* B) 已領取 → 完整養成面板 */
    const sp = getSpecies(p.species);
    const lvInfo = petLevelFromXp(p.xp);
    const stage = stageOf(p);
    const stageInfo = sp.stages[stage - 1] || sp.stages[0];
    const pctXp = Math.min(100, Math.round((lvInfo.curXp / lvInfo.needXp) * 100));
    const quote = sp.quotes[(p.intimacy + lvInfo.lv) % sp.quotes.length];
    const streak = getEffectiveStreak();
    const surpriseReady = p.lastSurpriseDate !== td || isGM();

    const canRide = canRideOf(p);
    const stagesHtml = sp.stages.map((st) =>
      '<div class="nye-card" style="padding:8px 10px;margin-bottom:6px;opacity:' + (stage >= st.stage ? "1" : ".52") + '">' +
      '<div class="nye-row"><strong>' + st.badge + " 第 " + st.stage + " 階・" + escHtml(st.name) + '</strong><span class="nye-muted">' + (stage >= st.stage ? "✅ 已解鎖" : "🔒 累積照顧 " + (PET_STAGE_DAYS[st.stage] || 0) + " 天解鎖") + "</span></div>" +
      '<p style="margin-top:3px;font-size:.76rem">' + escHtml(st.desc.replace(/Lv\.[0-9]+(–[0-9]+|\+)｜/, "")) + (st.stage === PET_MAX_STAGE ? "｜可騎乘 🐎" : "") + "</p></div>"
    ).join("");

    const snacksHtml = PET_SNACKS.map((sn) =>
      '<button type="button" class="nye-snack" data-snack="' + sn.id + '">' +
      '<span>' + sn.ico + '</span><strong>' + escHtml(sn.name) + '</strong>' +
      '<small>' + (isGM() ? "GM免費" : sn.price + " 薪水") + " · +" + sn.xp + "XP</small></button>"
    ).join("");

    const gmBarHtml = isGM()
      ? '<div class="nye-card" style="border:1px dashed rgba(255,214,122,.55);padding:9px 11px">' +
        '<div class="nye-row" style="margin-bottom:6px"><strong style="font-size:.78rem;color:#ffd982">👑 GM 預覽控制（零寫入 Supabase）</strong><span class="nye-muted">目前：' + escHtml(sp.shortName) + '・第 ' + stage + ' 階</span></div>' +
        '<div class="nye-row" style="gap:6px;flex-wrap:wrap">' +
        '<button type="button" class="nye-btn-act ' + (p.species === "starlight" ? "primary" : "ghost") + '" data-gm-sp="starlight" style="padding:5px 9px;font-size:.73rem">🌟 鎏金星光</button>' +
        '<button type="button" class="nye-btn-act ' + (p.species === "crimson" ? "primary" : "ghost") + '" data-gm-sp="crimson" style="padding:5px 9px;font-size:.73rem">🧧 赤焰福運</button>' +
        [1, 2, 3, 4, 5].map((n) => '<button type="button" class="nye-btn-act ' + (stage === n ? "primary" : "ghost") + '" data-gm-st="' + n + '" style="padding:5px 8px;font-size:.73rem">' + n + '階' + (n === 5 ? '🐎' : '') + '</button>').join("") +
        '<button type="button" class="nye-btn-act ghost" id="nyeGmStreak" style="padding:5px 8px;font-size:.73rem">' + (gmStreakPreview ? "🔥 連勝氣場:開" : "🔥 連勝氣場:關") + '</button>' +
        '<button type="button" class="nye-btn-act ghost" id="nyeGmLetter" style="padding:5px 8px;font-size:.73rem">✉️ 進階信</button>' +
        '</div></div>'
      : "";

    const photoHtml = lastPhotoUrl
      ? '<div class="nye-card gold"><div class="nye-row"><h3>📸 最新 2027 人寵跨年合照</h3><a class="nye-btn-act primary" href="' + lastPhotoUrl + '" download="star-2027-pet-photo.png" style="padding:5px 10px;font-size:.75rem">⬇️ 下載 PNG</a></div>' +
        '<img src="' + lastPhotoUrl + '" alt="2027人寵合照" style="width:100%;max-height:260px;object-fit:contain;border-radius:12px;margin-top:8px"></div>'
      : "";

    bodyEl.innerHTML =
      (pendingLetter ? renderLetterHtml(pendingLetter) : "") +
      gmBarHtml +
      (isGM() ? '<div class="nye-card">' + petGateHtml() + '</div>' : '') +
      careCardHtml(p) +
      '<div class="nye-card gold">' +
      '<div class="nye-row"><span class="nye-seal">' + stageInfo.badge + " " + escHtml(stageInfo.name) + ' · ' + escHtml(sp.badge) + '</span><strong style="color:#ffdf8c;font-size:.92rem">Lv.' + lvInfo.lv + '</strong></div>' +
      '<h3 style="margin-top:7px">' + escHtml(p.name || sp.name) + '</h3>' +
      '<p style="color:#ffefc6;margin-bottom:8px">「' + escHtml(quote) + '」</p>' +
      '<div class="nye-stat-row"><span>經驗值 ' + lvInfo.curXp + "/" + lvInfo.needXp + '</span><span>飽食 ' + p.hunger + '% · 親密 ' + p.intimacy + '</span></div>' +
      '<div class="nye-bar"><i style="width:' + pctXp + '%"></i></div>' +
      '<div class="nye-pet-actions">' +
      '<button type="button" class="nye-act-tile" id="nyeActPet"><span>💛</span><b>撫摸</b></button>' +
      '<button type="button" class="nye-act-tile" id="nyeActFeed"><span>🍬</span><b>餵食</b></button>' +
      '<button type="button" class="nye-act-tile" id="nyeActToy"><span>' + (p.species === "crimson" ? "🧧" : "🪙") + '</span><b>丟玩具</b></button>' +
      '<button type="button" class="nye-act-tile" id="nyeActTrick"><span>✨</span><b>特技</b></button>' +
      '<button type="button" class="nye-act-tile" id="nyeActPhoto"><span>📸</span><b>跟牠合照</b></button>' +
      '</div>' +
      '<div class="nye-row" style="margin-top:10px">' +
      '<button type="button" class="nye-btn-act ghost" id="nyePetFollowBtn">' + (p.follow ? "🐾 廣場跟隨：開啟" : "🐾 廣場跟隨：關閉") + '</button>' +
      (canRide
        ? '<button type="button" class="nye-btn-act ' + (window.__nyePetRide ? "primary" : "ghost") + '" id="nyePetRideBtn">' + (window.__nyePetRide ? "🐎 下騎" : "🐎 騎乘") + '</button>'
        : '<button type="button" class="nye-btn-act ghost" id="nyePetRideBtn" disabled>🔒 騎乘尚未解鎖（第 5 階）</button>') +
      '<span class="nye-muted" style="font-size:.73rem">' + (streak >= 3 ? "🏆 猜盤連勝 " + streak + " 天・榮譽氣場啟動！" : "💡 猜盤連勝 3 天解鎖" + escHtml(sp.streakGear)) + '</span>' +
      '</div></div>' +
      '<div class="nye-surprise-bar" style="margin-bottom:10px">' +
      '<span>🎁 每日驚喜冒泡：' + (surpriseReady ? "廣場小牛馬發現新奇事物！" : "今日驚喜已完成，明天再來！") + '</span>' +
      '<button type="button" class="nye-btn-act primary" id="nyeSurpriseBtn" style="padding:5px 10px;font-size:.74rem"' + (surpriseReady ? "" : " disabled") + '>點我觸發</button>' +
      '</div>' +
      photoHtml +
      '<div class="nye-card"><h3>🍽️ 餵食零食（每天算 1 次照顧）</h3><div class="nye-snacks">' + snacksHtml + '</div></div>' +
      '<div class="nye-card"><h3>✨ 五階進化路線（' + escHtml(sp.shortName) + '）</h3>' + stagesHtml + '</div>' +
      '<div class="nye-card"><h3>✏️ 自訂寵物暱稱</h3><div class="nye-row"><input id="nyePetNameInp" class="nye-input" style="flex:1" maxlength="12" value="' + escHtml(p.name || sp.name) + '"><button type="button" class="nye-btn-act ghost" id="nyePetNameSave">儲存</button></div>' +
      '<p class="nye-muted" style="margin-top:6px">提示：在 3D 廣場直接點擊小牛馬會彈跳轉圈，3 秒內連點 3 下會害羞翻滾繞跑喔！</p></div>';

    /* 事件綁定 */
    const closeLet = bodyEl.querySelector("#nyeCloseLetter");
    if (closeLet) closeLet.onclick = () => { pendingLetter = null; renderPetTab(bodyEl, true); };
    const letAc = bodyEl.querySelector("#nyeLetterAcademy");
    if (letAc) letAc.onclick = () => { pendingLetter = null; openHub("academy"); };

    bodyEl.querySelector("#nyeActPet").onclick = () => {
      const cur = loadPet();
      const firstToday = cur.lastPetDate !== td;
      cur.lastPetDate = td;
      markDailyAct("pet");
      addPetGrowth(cur, firstToday ? 22 : 6, firstToday ? 14 : 4, 0);
      const p3 = getPet3D();
      if (p3) p3.triggerAction("pet");
      toast(firstToday ? "💛 撫摸成功！親密度 +14、經驗 +22" : "💛 小牛馬開心蹭蹭你！親密度 +4");
      recordCare("pet");
      renderPetTab(bodyEl, true);
    };

    bodyEl.querySelector("#nyeActFeed").onclick = () => {
      const firstSnack = bodyEl.querySelector("[data-snack]");
      if (firstSnack) firstSnack.click();
    };

    bodyEl.querySelector("#nyeActToy").onclick = () => {
      const cur = loadPet();
      const firstToday = cur.lastToyDate !== td;
      cur.lastToyDate = td;
      savePet(cur);
      markDailyAct("pet");
      closeHub();
      const p3 = getPet3D();
      if (p3) {
        p3.triggerAction("toy", {
          onDone: () => {
            const latest = loadPet();
            addPetGrowth(latest, firstToday ? 24 : 8, firstToday ? 12 : 4, 0);
            if (!isGM() && firstToday && addCoins) addCoins(10);
            recordCare("toy");
          },
        });
      }
      toast("🎯 已拋出玩具！快看 3D 廣場小牛馬飛奔叼回來！");
    };

    bodyEl.querySelector("#nyeActTrick").onclick = () => {
      closeHub();
      const p3 = getPet3D();
      if (p3) p3.triggerAction("trick");
      const cur = loadPet();
      addPetGrowth(cur, 10, 6, 0);
      markDailyAct("pet");
      toast("✨ " + (cur.name || sp.name) + " 施展專屬特技「" + sp.trickName + "」！");
      recordCare("trick");
    };

    bodyEl.querySelector("#nyeActPhoto").onclick = () => takePetPhoto(() => renderPetTab(bodyEl, true));

    const rideBtn = bodyEl.querySelector("#nyePetRideBtn");
    if (rideBtn && !rideBtn.disabled) rideBtn.onclick = () => {
      if (window.__nyePetRide) { window.__nyePetRide = false; toast("已從寵物背上下來"); }
      else if (canRide) { window.__nyePetRide = true; toast("🐎 騎上小牛馬！牠會載著你一起移動"); closeHub && closeHub(); }
      renderPetTab(bodyEl, true);
    };

    bodyEl.querySelector("#nyePetFollowBtn").onclick = () => {
      const cur = loadPet();
      cur.follow = !cur.follow;
      savePet(cur);
      sync3DState();
      toast(cur.follow ? "🐾 小牛馬已開啟廣場跟隨" : "🐾 小牛馬暫時休息中");
      renderPetTab(bodyEl, true);
    };

    const surBtn = bodyEl.querySelector("#nyeSurpriseBtn");
    if (surBtn) {
      surBtn.onclick = () => {
        const cur = loadPet();
        if (cur.lastSurpriseDate === td && !isGM()) return;
        const ev = SURPRISE_EVENTS[(Math.random() * SURPRISE_EVENTS.length) | 0];
        cur.lastSurpriseDate = td;
        addPetGrowth(cur, ev.xp, ev.intimacy, 0);
        if (!isGM() && addCoins) addCoins(ev.coins);
        markDailyAct("pet");
        const p3 = getPet3D();
        if (p3) p3.triggerAction(ev.act, { bubble: "🎁 " + ev.title + "！+" + ev.xp + "XP" });
        toast("🎁 每日驚喜「" + ev.title + "」：" + ev.desc + "（親密度 +" + ev.intimacy + "）");
        recordCare("surprise");
        renderPetTab(bodyEl, true);
      };
    }

    bodyEl.querySelectorAll("[data-snack]").forEach((btn) => {
      btn.onclick = () => {
        const sn = PET_SNACKS.find((x) => x.id === btn.dataset.snack);
        if (!sn) return;
        if (!isGM() && ((getCoins && getCoins()) | 0) < sn.price) {
          toast("薪水不足（需要 " + sn.price + " 薪水）");
          return;
        }
        if (!isGM() && addCoins) addCoins(-sn.price);
        const cur = loadPet();
        markDailyAct("pet");
        addPetGrowth(cur, sn.xp, sn.intimacy, sn.hunger);
        const p3 = getPet3D();
        if (p3) p3.triggerAction("feed");
        updateCoinBadge();
        toast(sn.ico + " 餵食「" + sn.name + "」成功！經驗 +" + sn.xp + "、親密 +" + sn.intimacy);
        recordCare("feed");
        renderPetTab(bodyEl, true);
      };
    });

    bodyEl.querySelector("#nyePetNameSave").onclick = () => {
      const v = (bodyEl.querySelector("#nyePetNameInp").value || "").trim();
      if (!v) { toast("請輸入寵物暱稱"); return; }
      const cur = loadPet();
      cur.name = v.slice(0, 12);
      savePet(cur);
      toast("✨ 已將寵物改名為「" + cur.name + "」");
      renderPetTab(bodyEl, true);
    };

    /* GM 預覽按鈕 */
    if (isGM()) {
      bodyEl.querySelectorAll("[data-gm-sp]").forEach((b) => {
        b.onclick = () => {
          const cur = loadPet();
          cur.species = b.dataset.gmSp;
          cur.name = getSpecies(cur.species).name;
          savePet(cur);
          sync3DState();
          const p3 = getPet3D();
          if (p3) p3.triggerAction("tap", { bubble: "✨ 已切換為 " + cur.name });
          renderPetTab(bodyEl, true);
        };
      });
      bodyEl.querySelectorAll("[data-gm-st]").forEach((b) => {
        b.onclick = () => {
          const st = Math.max(1, Math.min(PET_MAX_STAGE, Number(b.dataset.gmSt) || 1));
          const cur = loadPet();
          const xpMap = { 1: 15, 2: 210, 3: 620, 4: 1150, 5: 1850 };
          cur.xp = xpMap[st] || 15;
          cur.gmStagePick = st;
          savePet(cur);
          if (!canRideOf(cur) && window.__nyePetRide) window.__nyePetRide = false;
          sync3DState();
          const p3 = getPet3D();
          if (p3) p3.triggerAction(st >= 4 ? "evolve" : "trick");
          renderPetTab(bodyEl, true);
        };
      });
      const stBtn = bodyEl.querySelector("#nyeGmStreak");
      if (stBtn) stBtn.onclick = () => { gmStreakPreview = !gmStreakPreview; sync3DState(); renderPetTab(bodyEl, true); };
      const letBtn = bodyEl.querySelector("#nyeGmLetter");
      if (letBtn) letBtn.onclick = () => { pendingLetter = stage >= 2 ? stage : 2; renderPetTab(bodyEl, true); };
    }
  }

  return {
    loadPet,
    savePet,
    getEffectiveStreak,
    renderPetTab,
    onPet3DTap,
    onGuessPlace,
    onGuessSettle,
    getSyncPayload() {
      const p = loadPet();
      const lvInfo = petLevelFromXp(p.xp);
      return {
        claimed: !!p.claimed,
        follow: !!p.follow,
        species: p.species || "starlight",
        stage: stageOf(p),
        canRide: canRideOf(p),
        streak: getEffectiveStreak(),
      };
    },
  };
}
