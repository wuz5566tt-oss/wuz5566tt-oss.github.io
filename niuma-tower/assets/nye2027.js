/* 牛馬交易上班日｜2027 跨年・新年新希望＋限定養成寵物系統（純免費資源・零每幀分配物件池） */
import * as THREE from "three";
import { installPet2027_3D, createPet2027Controller, petLevelFromXp, petStageFromLv } from "./pet2027.js?v=20261228c";

const NYE_STORAGE_KEY = "niuma-nye-2027-v1";
const PET_STORAGE_KEY = "niuma-pet-2027-v1";
const LINE_URL_DEFAULT = "https://line.me/ti/p/CBQvM2N2qf";
const LINE_ID_DEFAULT = "wuzakakak";

const WISH_PRESETS = [
  "2027 先學會在市場活下來",
  "穩住布局節奏、不追高不躁進",
  "累積現金流、安穩過好每一天",
  "守紀律、先停損再談目標",
];

const LEO_BLESSINGS = [
  "十三年全職交易走過三次牛熊，最深的體悟只有一句：先學會在市場活下來，比什麼都重要。2027 一起穩健布局、走得長久。",
  "市場永遠不缺機會，缺的是守得住紀律的自己。新的一年，少看情緒、多看結構，把節奏握在自己手裡。",
  "真正讓人安心的不是一時大漲，而是看得懂風險、留得住本金。祝你 2027 心態更穩、每一步都踏實。",
  "把每天的觀察當成基本功，不追高、不硬扛。2027 願你在交易與生活之間，找到屬於自己的從容節奏。",
];

function escHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function tpeDateKey(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const g = t => (parts.find(p => p.type === t) || {}).value || "00";
  return g("year") + "-" + g("month") + "-" + g("day");
}

function getCountdown2027() {
  const target = Date.parse("2027-01-01T00:00:00+08:00");
  const diff = target - Date.now();
  if (diff <= 0) return { past: true, d: 0, h: 0, m: 0, s: 0 };
  const tot = Math.floor(diff / 1000);
  return {
    past: false,
    d: Math.floor(tot / 86400),
    h: Math.floor((tot % 86400) / 3600),
    m: Math.floor((tot % 3600) / 60),
    s: tot % 60,
  };
}

const fwSoundState = { played: 0, lastAt: 0, lastBlocked: null, unlocked: false };
function createNyeAudio() {
  let ctx = null;
  const SFX_URLS = {
    launch: "./assets/sfx/launch.mp3?v=20261228e",
    boom1: "./assets/sfx/boom1.mp3?v=20261228e",
    boom2: "./assets/sfx/boom2.mp3?v=20261228e",
    crackle: "./assets/sfx/crackle.mp3?v=20261228e",
  };
  const rawBufs = {};
  const audioBufs = {};
  let decodingStarted = false;

  // 立即預抓真實煙火音檔原始 bytes，解鎖 AudioContext 後秒速解碼
  Object.entries(SFX_URLS).forEach(([key, url]) => {
    fetch(url).then((r) => {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.arrayBuffer();
    }).then((ab) => {
      rawBufs[key] = ab;
      fwSoundState.loadedFiles = Object.keys(rawBufs).length;
      if (ctx) decodeKey(ctx, key, ab);
    }).catch(() => {});
  });

  function decodeKey(c, key, ab) {
    if (!c || !ab || audioBufs[key]) return;
    try {
      c.decodeAudioData(ab.slice(0)).then((decoded) => {
        audioBufs[key] = decoded;
        fwSoundState.decodedFiles = Object.keys(audioBufs).length;
        fwSoundState.sfxReady = fwSoundState.decodedFiles >= 2;
      }).catch(() => {});
    } catch {}
  }

  function decodeAll(c) {
    if (!c || decodingStarted) {
      if (c) Object.entries(rawBufs).forEach(([k, ab]) => { if (!audioBufs[k]) decodeKey(c, k, ab); });
      return;
    }
    decodingStarted = true;
    Object.entries(rawBufs).forEach(([k, ab]) => decodeKey(c, k, ab));
  }

  function ensure() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) {
        ctx = new AC();
        decodeAll(ctx);
      } else {
        decodeAll(ctx);
      }
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return ctx;
    } catch { return null; }
  }

  let master = null;
  function out(c) {
    if (!master || master.context !== c) {
      master = c.createGain();
      master.gain.value = 0.92;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -8;
      comp.knee.value = 12;
      comp.ratio.value = 4;
      master.connect(comp).connect(c.destination);
    }
    return master;
  }

  function playSample(c, key, delaySec, gainVal, rateMin, rateMax) {
    const buf = audioBufs[key];
    if (!buf) return false;
    const src = c.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rateMin + Math.random() * (rateMax - rateMin);
    const g = c.createGain();
    g.gain.value = gainVal;
    src.connect(g).connect(out(c));
    src.start(c.currentTime + Math.max(0, delaySec));
    return true;
  }

  function musicOff() {
    const lab = document.getElementById("musicLabel");
    if (lab && lab.textContent && lab.textContent.indexOf("音樂開") < 0) return true;
    return false;
  }

  function playFirework(grand = false, opts = {}) {
    if (musicOff()) return false;
    const c = ensure();
    if (!c) return false;
    if (c.state !== "running") {
      fwSoundState.lastBlocked = c.state;
      const asked = performance.now();
      try {
        c.resume().then(() => {
          decodeAll(c);
          if (c.state === "running" && performance.now() - asked < 600) playFirework(grand, opts);
        }).catch(() => {});
      } catch {}
      return false;
    }
    decodeAll(c);
    const vol = (grand ? 1.0 : 0.82) * (opts.gain == null ? 1 : opts.gain);

    if (opts.phase === "rise") {
      const ok = playSample(c, "launch", 0, 0.34 * vol, 0.94, 1.08);
      if (ok) {
        fwSoundState.played++;
        fwSoundState.lastAt = Date.now();
      }
      return ok;
    }

    const boomKey = grand ? "boom2" : (Math.random() < 0.5 ? "boom1" : "boom2");
    const playedMain = playSample(c, boomKey, 0, 0.88 * vol, 0.92, 1.08);
    if (grand) {
      playSample(c, boomKey === "boom2" ? "boom1" : "boom2", 0.14 + Math.random() * 0.10, 0.72 * vol, 0.88, 1.04);
      playSample(c, "crackle", 0.22 + Math.random() * 0.12, 0.58 * vol, 0.94, 1.08);
    } else if (Math.random() < 0.65) {
      playSample(c, "crackle", 0.18 + Math.random() * 0.14, 0.45 * vol, 0.95, 1.08);
    }

    if (playedMain) {
      fwSoundState.played++;
      fwSoundState.lastAt = Date.now();
      return true;
    }
    return false;
  }

  function playLantern() {
    const c = ensure(); if (!c) return;
    const now = c.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(f, now + idx * 0.09);
      g.gain.setValueAtTime(0.001, now + idx * 0.09);
      g.gain.linearRampToValueAtTime(0.06, now + idx * 0.09 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.45);
      o.connect(g).connect(c.destination);
      o.start(now + idx * 0.09); o.stop(now + idx * 0.09 + 0.48);
    });
  }
  function playPetChime(evolved = false) {
    const c = ensure(); if (!c) return;
    const now = c.currentTime;
    const notes = evolved ? [587.33, 739.99, 880, 1174.66, 1479.98] : [659.25, 880, 1174.66];
    notes.forEach((f, idx) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(f, now + idx * 0.07);
      g.gain.setValueAtTime(0.001, now + idx * 0.07);
      g.gain.linearRampToValueAtTime(0.075, now + idx * 0.07 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.34);
      o.connect(g).connect(c.destination);
      o.start(now + idx * 0.07); o.stop(now + idx * 0.07 + 0.36);
    });
  }
  const unlock = () => {
    const c = ensure();
    if (!c) return;
    if (c.state === "suspended") c.resume().then(() => { decodeAll(c); fwSoundState.unlocked = c.state === "running"; }).catch(() => {});
    else { decodeAll(c); fwSoundState.unlocked = c.state === "running"; }
  };
  ["pointerdown", "touchend", "mousedown", "keydown", "click"].forEach((ev) => window.addEventListener(ev, unlock, { capture: true, passive: true }));
  fwSoundState.loadedFiles = 0;
  fwSoundState.decodedFiles = 0;
  fwSoundState.sfxReady = false;
  window.__nyeFwSound = fwSoundState;
  fwSoundState.ctxState = () => (ctx ? ctx.state : "none");
  return { playFirework, playLantern, playPetChime };
}

function makeGlowSpriteTex(inner = "#fffaf0", mid = "#ffd97a", outer = "rgba(255,190,72,0)") {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 64;
  const g = c.getContext("2d");
  const gr = g.createRadialGradient(32, 32, 1, 32, 32, 30);
  gr.addColorStop(0, inner);
  gr.addColorStop(0.32, mid);
  gr.addColorStop(1, outer);
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeNyeSkyTex() {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 512;
  const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0.00, "#040714");
  gr.addColorStop(0.42, "#070d24");
  gr.addColorStop(0.72, "#0c1535");
  gr.addColorStop(1.00, "#081028");
  g.fillStyle = gr;
  g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 420; i++) {
    const x = (i * 137.7 + 19) % 1024;
    const y = ((i * 71.3 + 11) % 430) + 6;
    const r = (i % 11 === 0) ? 2.1 : (i % 4 === 0 ? 1.35 : 0.75);
    g.fillStyle = i % 6 === 0 ? "rgba(255,244,214,0.95)" : "rgba(214,230,255,0.88)";
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function drawFacade2027Canvas(c, cd) {
  const w = c.width, h = c.height;
  const g = c.getContext("2d");
  g.clearRect(0, 0, w, h);

  // 深黑金緞面底板
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#070b18");
  bg.addColorStop(0.5, "#0f172e");
  bg.addColorStop(1, "#0b0e18");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 細緻雙層香檳金外框
  g.strokeStyle = "#f4ce74";
  g.lineWidth = 10;
  g.strokeRect(14, 14, w - 28, h - 28);
  g.strokeStyle = "rgba(255, 232, 168, 0.42)";
  g.lineWidth = 3;
  g.strokeRect(32, 32, w - 64, h - 64);

  // 左側超大清晰 2027 金字
  const tg = g.createLinearGradient(0, 80, 0, h - 80);
  tg.addColorStop(0, "#fffdf0");
  tg.addColorStop(0.45, "#ffe08a");
  tg.addColorStop(1, "#d89b32");
  g.fillStyle = tg;
  g.font = '900 248px Georgia, "Noto Sans TC", serif';
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("2027", 410, h * 0.53);

  // 中間細金垂直分隔線
  const divG = g.createLinearGradient(0, 72, 0, h - 72);
  divG.addColorStop(0, "rgba(244,206,116,0.08)");
  divG.addColorStop(0.5, "rgba(244,206,116,0.92)");
  divG.addColorStop(1, "rgba(244,206,116,0.08)");
  g.fillStyle = divG;
  g.fillRect(790, 72, 4, h - 144);

  // 右側主標與倒數：字體超大、高對比、不塞雜字
  g.textAlign = "left";
  g.fillStyle = "#fff8e8";
  g.font = '900 94px "Noto Sans TC", "PingFang TC", sans-serif';
  g.fillText("S.T.A.R 史塔跨年盛典", 848, h * 0.33);

  g.fillStyle = "#ffd97d";
  g.font = '800 72px "Noto Sans TC", "PingFang TC", sans-serif';
  const sub = cd.past
    ? "2027 新年快樂・董事長 LEO易凡"
    : "倒數 " + cd.d + "天 " + String(cd.h).padStart(2, "0") + ":" + String(cd.m).padStart(2, "0") + ":" + String(cd.s).padStart(2, "0");
  g.fillText(sub, 848, h * 0.69);
}

function makeLightboxTex(kicker, title, lines, accent = "#ffd97e") {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 680;
  const g = c.getContext("2d");
  const bg = g.createLinearGradient(0, 0, 0, 680);
  bg.addColorStop(0, "#0b1430");
  bg.addColorStop(0.6, "#101836");
  bg.addColorStop(1, "#1d1710");
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 680);
  g.strokeStyle = accent;
  g.lineWidth = 10;
  g.strokeRect(14, 14, 484, 652);
  g.strokeStyle = "rgba(255,235,180,0.32)";
  g.lineWidth = 2;
  g.strokeRect(28, 28, 456, 624);
  g.fillStyle = accent;
  g.font = "700 24px \"Noto Sans TC\", sans-serif";
  g.textAlign = "center";
  g.fillText(kicker, 256, 92);
  g.fillStyle = "#fff6dc";
  g.font = "900 44px \"Noto Sans TC\", sans-serif";
  g.fillText(title, 256, 162);
  g.fillStyle = accent;
  g.fillRect(156, 188, 200, 4);
  g.fillStyle = "#e2ecff";
  g.font = "600 28px \"Noto Sans TC\", sans-serif";
  lines.forEach((ln, idx) => { g.fillText(ln, 256, 256 + idx * 54); });
  g.fillStyle = "rgba(255,214,122,0.18)";
  g.fillRect(76, 510, 360, 66);
  g.strokeStyle = accent;
  g.lineWidth = 2;
  g.strokeRect(76, 510, 360, 66);
  g.fillStyle = "#ffe9b2";
  g.font = "800 26px \"Noto Sans TC\", sans-serif";
  g.fillText("點擊查看詳情", 256, 553);
  g.fillStyle = "rgba(180,196,230,0.72)";
  g.font = "500 18px \"Noto Sans TC\", sans-serif";
  g.fillText("不帶單・不喊單・內容非投資建議", 256, 626);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function installNye2027_3D(ctx) {
  const { THREE: T = THREE, scene, streetClassic, tower, avatar, camera, renderer, isOutdoor, getFloor, isLowMotion } = ctx;
  const outdoorRoot = new T.Group();
  outdoorRoot.name = "nye2027OutdoorRoot";
  streetClassic.add(outdoorRoot);

  const pickMeshes = [];
  function registerHit(id, x, y, z, w, h, d, parent = outdoorRoot) {
    const m = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    m.position.set(x, y, z);
    m.userData.nyeId = id;
    parent.add(m);
    pickMeshes.push(m);
    return m;
  }

  const glowTex = makeGlowSpriteTex("#fffdf4", "#ffd878", "rgba(255,184,64,0)");
  const goldMat = new T.MeshStandardMaterial({ color: 0xe6bc62, metalness: 0.78, roughness: 0.24, emissive: 0x3b2606, emissiveIntensity: 0.35 });
  const navyMat = new T.MeshStandardMaterial({ color: 0x101936, metalness: 0.52, roughness: 0.38 });
  const warmGlowMat = new T.MeshBasicMaterial({ color: 0xffe49e, transparent: true, opacity: 0.9 });

  /* 1) 深藍香檳金跨年夜空天幕 */
  const skyDome = new T.Mesh(
    new T.SphereGeometry(735, 32, 20),
    new T.MeshBasicMaterial({ map: makeNyeSkyTex(), side: T.BackSide, fog: false, depthWrite: false })
  );
  skyDome.name = "nye2027SkyDome";
  skyDome.renderOrder = -1;
  scene.add(skyDome);

  const nyeFogColor = new T.Color(0x070d20);
  const origFogColor = scene.fog ? scene.fog.color.clone() : null;

  /* 2) 大樓入口雨遮前緣「2027」高清黑金跨年牌樓（絕不重疊上方「史塔金融大樓」招牌） */
  const facadeCanvas = document.createElement("canvas");
  facadeCanvas.width = 2048; facadeCanvas.height = 512;
  drawFacade2027Canvas(facadeCanvas, getCountdown2027());
  const facadeTex = new T.CanvasTexture(facadeCanvas);
  facadeTex.colorSpace = T.SRGBColorSpace;
  facadeTex.generateMipmaps = true;
  facadeTex.minFilter = T.LinearMipmapLinearFilter;
  facadeTex.magFilter = T.LinearFilter;
  facadeTex.anisotropy = renderer && renderer.capabilities ? renderer.capabilities.getMaxAnisotropy() : 8;

  const facadeGroup = new T.Group();
  facadeGroup.position.set(0, 4.95, 3.55);
  facadeGroup.add(new T.Mesh(new T.BoxGeometry(8.35, 1.72, 0.22), navyMat));
  const facadeFace = new T.Mesh(
    new T.PlaneGeometry(8.05, 1.56),
    new T.MeshBasicMaterial({ map: facadeTex, toneMapped: false })
  );
  facadeFace.position.z = 0.13;
  facadeGroup.add(facadeFace);
  const topBar = new T.Mesh(new T.BoxGeometry(8.55, 0.10, 0.28), warmGlowMat);
  topBar.position.y = 0.89; facadeGroup.add(topBar);
  const botBar = new T.Mesh(new T.BoxGeometry(8.55, 0.10, 0.28), warmGlowMat);
  botBar.position.y = -0.89; facadeGroup.add(botBar);
  (tower || outdoorRoot).add(facadeGroup);
  registerHit("fireworks", 0, 4.95, 3.65, 8.6, 2.0, 1.2, tower || outdoorRoot);

    /* 3) 水池金色煙火倒影 */
  const pondShimmerMat = new T.MeshBasicMaterial({
    map: glowTex, color: 0xffd97d, transparent: true, opacity: 0.22,
    blending: T.AdditiveBlending, depthWrite: false,
  });
  const pondShimmer = new T.Mesh(new T.CircleGeometry(1.68, 24), pondShimmerMat);
  pondShimmer.rotation.x = -Math.PI / 2;
  pondShimmer.position.set(-24.0, 0.34, 20.0);
  outdoorRoot.add(pondShimmer);

  /* 4) 水池畔「2027 祈福天燈台」 */
  const altar = new T.Group();
  altar.position.set(-5.4, 0, 10.6);
  altar.rotation.y = 0.42;
  const altarBase = new T.Mesh(new T.CylinderGeometry(0.95, 1.15, 0.28, 16), navyMat);
  altarBase.position.y = 0.14; altar.add(altarBase);
  const altarRing = new T.Mesh(new T.TorusGeometry(0.96, 0.05, 8, 24), goldMat);
  altarRing.rotation.x = Math.PI / 2; altarRing.position.y = 0.28; altar.add(altarRing);
  const altarPillar = new T.Mesh(new T.CylinderGeometry(0.22, 0.34, 1.15, 12), goldMat);
  altarPillar.position.y = 0.85; altar.add(altarPillar);
  const altarTop = new T.Mesh(new T.CylinderGeometry(0.68, 0.45, 0.16, 12), navyMat);
  altarTop.position.y = 1.48; altar.add(altarTop);
  const demoLantern = new T.Group();
  demoLantern.position.y = 2.15;
  const lanternBodyMat = new T.MeshStandardMaterial({
    color: 0xffd27a, emissive: 0xff9f2e, emissiveIntensity: 1.8, roughness: 0.45, metalness: 0.1,
  });
  demoLantern.add(new T.Mesh(new T.CylinderGeometry(0.26, 0.18, 0.46, 10), lanternBodyMat));
  const dlHalo = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffcf70, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false }));
  dlHalo.scale.set(1.6, 1.6, 1);
  demoLantern.add(dlHalo);
  altar.add(demoLantern);
  outdoorRoot.add(altar);
  registerHit("lantern", -5.4, 1.35, 10.6, 2.4, 3.0, 2.4);

  /* 5) 預分配天燈物件池（12 盞） */
  const LANTERN_POOL_SIZE = 12;
  const lanternPool = [];
  const lanternGeo = new T.CylinderGeometry(0.24, 0.16, 0.44, 8);
  const lanternRimGeo = new T.TorusGeometry(0.16, 0.02, 6, 12);
  for (let i = 0; i < LANTERN_POOL_SIZE; i++) {
    const g = new T.Group();
    const m = new T.Mesh(lanternGeo, lanternBodyMat);
    const rim = new T.Mesh(lanternRimGeo, goldMat);
    rim.rotation.x = Math.PI / 2; rim.position.y = -0.21;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffcf75, transparent: true, opacity: 0.78, blending: T.AdditiveBlending, depthWrite: false }));
    sp.scale.set(1.35, 1.35, 1);
    g.add(m, rim, sp);
    g.visible = false;
    outdoorRoot.add(g);
    lanternPool.push({ mesh: g, active: false, life: 0, maxLife: 18, vx: 0, vy: 1.2, vz: 0, phase: i * 1.1 });
  }
  function spawnSkyLantern(fromAltar = true) {
    const slot = lanternPool.find(l => !l.active) || lanternPool[0];
    slot.active = true;
    slot.life = 0;
    slot.maxLife = 15 + Math.random() * 6;
    slot.vx = (Math.random() - 0.5) * 0.35;
    slot.vy = 1.05 + Math.random() * 0.45;
    slot.vz = -0.15 + (Math.random() - 0.5) * 0.28;
    const bx = fromAltar ? -5.4 + (Math.random() - 0.5) * 1.4 : (Math.random() - 0.5) * 14;
    const bz = fromAltar ? 10.6 + (Math.random() - 0.5) * 1.4 : 8 + Math.random() * 10;
    slot.mesh.position.set(bx, 2.2, bz);
    slot.mesh.scale.setScalar(1.55);
    slot.mesh.visible = true;
  }
  for (let i = 0; i < 4; i++) {
    spawnSkyLantern(false);
    lanternPool[i].mesh.position.y = 5 + i * 3.8;
    lanternPool[i].life = 3 + i * 2;
  }

  /* 6) 廣場「董事長 LEO易凡 × S.T.A.R 史塔學院」實績燈箱（3 座） */
  const lbDefs = [
    { x: -33.0, z: 12.0, ry: 0.55, kicker: "CHAIRMAN LEO 易凡", title: "13 年全職交易", lines: ["經歷三次牛熊轉換", "先學會在市場活下來", "重視結構・風控・紀律"] },
    { x: 33.0, z: 12.0, ry: -0.55, kicker: "S.T.A.R 史塔學院", title: "實戰陪跑理念", lines: ["系統化布局邏輯訓練", "公開透明・不喊單", "耶誕禮物永久實體培訓受訓折抵"] },
    { x: 8.6, z: 7.6, ry: -0.45, kicker: "2027 跨年限定福利", title: "免費領交易觀察模型", lines: ["加入官方 LINE 好友", "私訊關鍵字「成長」", "了解學院與拜師之路"] },
  ];
  lbDefs.forEach((d) => {
    const g = new T.Group();
    g.position.set(d.x, 0, d.z);
    g.rotation.y = d.ry;
    const ped = new T.Mesh(new T.BoxGeometry(1.75, 0.24, 0.48), navyMat);
    ped.position.y = 0.12; g.add(ped);
    const frame = new T.Mesh(new T.BoxGeometry(1.72, 2.28, 0.16), goldMat);
    frame.position.y = 1.42; g.add(frame);
    const tex = makeLightboxTex(d.kicker, d.title, d.lines);
    const face = new T.Mesh(new T.PlaneGeometry(1.56, 2.12), new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
    face.position.set(0, 1.42, 0.09); g.add(face);
    const backFace = new T.Mesh(new T.PlaneGeometry(1.56, 2.12), new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
    backFace.position.set(0, 1.42, -0.09); backFace.rotation.y = Math.PI; g.add(backFace);
    const cap = new T.Mesh(new T.BoxGeometry(1.82, 0.09, 0.22), warmGlowMat);
    cap.position.y = 2.58; g.add(cap);
    outdoorRoot.add(g);
    registerHit("academy", d.x, 1.4, d.z, 2.1, 2.8, 1.2);
  });

  /* 7) 零每幀分配 3D 跨年煙火粒子池（含高潮「2027」與金環造型） */
  const isNarrow = typeof innerWidth !== "undefined" && innerWidth < 900;
  const MAX_SPARKS = isNarrow ? 240 : 420;
  const fwPos = new Float32Array(MAX_SPARKS * 3);
  const fwCol = new Float32Array(MAX_SPARKS * 3);
  const fwVel = new Float32Array(MAX_SPARKS * 3);
  const fwOrg = new Float32Array(MAX_SPARKS * 3);
  const fwLife = new Float32Array(MAX_SPARKS);
  const fwMax = new Float32Array(MAX_SPARKS);
  for (let i = 0; i < MAX_SPARKS; i++) {
    fwPos[i * 3 + 1] = -999;
    fwLife[i] = 999;
    fwMax[i] = 1;
  }
  const fwGeo = new T.BufferGeometry();
  fwGeo.setAttribute("position", new T.BufferAttribute(fwPos, 3));
  fwGeo.setAttribute("color", new T.BufferAttribute(fwCol, 3));
  const fwMat = new T.PointsMaterial({
    size: isNarrow ? 0.8 : 0.95,
    map: glowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.96,
    blending: T.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const fwPoints = new T.Points(fwGeo, fwMat);
  fwPoints.frustumCulled = false;
  fwPoints.visible = false;
  outdoorRoot.add(fwPoints);
  const fwLinePos = new Float32Array(MAX_SPARKS * 6);
  const fwLineCol = new Float32Array(MAX_SPARKS * 6);
  const fwLineGeo = new T.BufferGeometry();
  fwLineGeo.setAttribute('position', new T.BufferAttribute(fwLinePos, 3));
  fwLineGeo.setAttribute('color', new T.BufferAttribute(fwLineCol, 3));
  const fwLines = new T.LineSegments(fwLineGeo, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false }));
  fwLines.frustumCulled = false;
  fwLines.name = 'nyeFireworkRays';
  fwLines.visible = false;
  outdoorRoot.add(fwLines);

  const SHAPE_2027 = (() => {
    const c = document.createElement("canvas");
    c.width = 220; c.height = 80;
    const g = c.getContext("2d");
    g.fillStyle = "#000"; g.fillRect(0, 0, 220, 80);
    g.fillStyle = "#fff"; g.font = "900 62px Arial, sans-serif"; g.textAlign = "center";
    g.fillText("2027", 110, 62);
    const data = g.getImageData(0, 0, 220, 80).data;
    const pts = [];
    for (let y = 0; y < 80; y += 5) {
      for (let x = 0; x < 220; x += 5) {
        if (data[(y * 220 + x) * 4] > 140) {
          pts.push([(x - 110) * 0.135, (40 - y) * 0.135]);
        }
      }
    }
    return pts;
  })();

  const FW_PALETTES = [
    [1.0, 0.86, 0.48],
    [0.45, 0.78, 1.0],
    [1.0, 0.55, 0.72],
    [0.78, 0.62, 1.0],
    [1.0, 0.58, 0.28],
    [0.72, 0.92, 1.0],
  ];
  let fwCursor = 0;
  let pondFlash = 0;
  let goldFoilMode = false;


  /* 高清低耗 2D 垂柳煙火＋三幕夜空文字秀（史塔 LEO易凡 → 新年快樂・平安順心 → 2027） */
  const fw2d = (() => {
    const cv = document.createElement("canvas");
    cv.id = "nyeFw2d";
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:6;display:none;";
    document.body.appendChild(cv);
    const g = cv.getContext("2d");
    const rockets = [];
    const sparks = [];
    const textPts = [];
    let W = 0, H = 0, dpr = 1;
    let shown = false;

    const PALS = [
      { c: "#ffd24a", hi: "#fff8d6" },
      { c: "#ff4fc3", hi: "#ffd9f2" },
      { c: "#a56cff", hi: "#ece0ff" },
      { c: "#66dcff", hi: "#e8f9ff" },
      { c: "#48ffa0", hi: "#dcffec" },
      { c: "#ffae42", hi: "#fff2d0" },
    ];

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth; H = window.innerHeight;
      const bw = Math.round(W * dpr), bh = Math.round(H * dpr);
      if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    function maxSparks() { return W < 900 ? 280 : 440; }

    function radiusFor() {
      if (W < 900) return W * (0.19 + Math.random() * 0.08);
      return H * (0.13 + Math.random() * 0.07);
    }

    function spawnBurst(x, y, pal, radius, count) {
      const cap = maxSparks();
      if (sparks.length + count > cap) {
        const drop = Math.min(sparks.length, sparks.length + count - cap);
        if (drop > 0) sparks.splice(0, drop);
      }
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
        const spd = radius * 1.95 * (0.72 + Math.random() * 0.36);
        const p = {
          x, y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd * (0.82 + Math.random() * 0.22) - radius * 0.35,
          hx: new Float32Array(7),
          hy: new Float32Array(7),
          hn: 1,
          life: 0,
          max: 1.55 + Math.random() * 0.45,
          pal,
          w: 1.25 + Math.random() * 0.35,
          crack: Math.random() < 0.45,
        };
        p.hx[0] = x; p.hy[0] = y;
        sparks.push(p);
      }
    }

    /* 三幕夜空煙火文字秀狀態機 */
    const SHOW_ACTS = [
      { lines: ["史塔  LEO易凡"], color: "#ffe394", hi: "#fffdf2", hold: 2.55, scale: 1.0, flank: [PALS[0], PALS[3]] },
      { lines: ["新年快樂", "平安順心"], color: "#ffd2b8", hi: "#fff7ef", hold: 2.55, scale: 1.0, flank: [PALS[1], PALS[2]] },
      { lines: ["2027"], color: "#ffd866", hi: "#fffdf0", hold: 2.90, scale: 1.48, flank: [PALS[0], PALS[1], PALS[3], PALS[4]] },
    ];
    let showActive = false;
    let showActIdx = -1;
    let showActAge = 0;
    let showPendingDelay = 0;
    let activeBanner = null; // { lines, cx, cy, fontSize, color, hi, age, dur }

    function sampleTextPoints(lines, cx, cy, fontSize, color, hi, dur) {
      textPts.length = 0;
      const narrow = W < 900;
      const cw = Math.min(640, Math.max(320, Math.round(W * 0.92)));
      const lineH = Math.round(fontSize * 1.24);
      const ch = Math.max(110, Math.round(lineH * lines.length + fontSize * 0.7));
      const oc = document.createElement("canvas");
      oc.width = cw; oc.height = ch;
      const og = oc.getContext("2d");
      og.clearRect(0, 0, cw, ch);
      og.fillStyle = "#ffffff";
      og.textAlign = "center";
      og.textBaseline = "middle";
      og.font = '900 ' + fontSize + 'px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
      lines.forEach((ln, idx) => {
        const ly = ch / 2 + (idx - (lines.length - 1) / 2) * lineH;
        og.fillText(ln, cw / 2, ly);
      });
      const img = og.getImageData(0, 0, cw, ch).data;
      const step = narrow ? (lines[0] === "2027" ? 4 : 3) : 4;
      const maxPts = narrow ? 230 : 340;
      const raw = [];
      for (let y = 0; y < ch; y += step) {
        for (let x = 0; x < cw; x += step) {
          if (img[(y * cw + x) * 4 + 3] > 120) {
            raw.push([cx - cw / 2 + x, cy - ch / 2 + y]);
          }
        }
      }
      const stride = Math.max(1, Math.ceil(raw.length / maxPts));
      for (let i = 0; i < raw.length; i += stride) {
        const tx = raw[i][0], ty = raw[i][1];
        const ang = Math.atan2(ty - cy, tx - cx);
        const dist = 10 + Math.random() * 24;
        textPts.push({
          sx: cx + (tx - cx) * 0.25,
          sy: cy + (ty - cy) * 0.25,
          tx, ty,
          x: tx, y: ty,
          vx: Math.cos(ang) * dist * 0.45 + (Math.random() - 0.5) * 14,
          vy: 14 + Math.random() * 26,
          age: 0,
          dur,
          color: Math.random() < 0.35 ? hi : color,
          phase: Math.random() * 6.28,
          r: (narrow ? 1.5 : 1.8) + Math.random() * 0.9,
        });
      }
      activeBanner = { lines, cx, cy, fontSize, lineH, color, hi, age: 0, dur };
    }


    /* 台北 101 塔身 3D→2D 投影層層放射煙火（金白／桃紅／冰藍／翠綠） */
    let t101Nodes = []; // [{ x, y, spire?: boolean }]
    const T101_PALS = [
      { c: "#ffd866", hi: "#fffdf0" },
      { c: "#ff4fc3", hi: "#ffdcf4" },
      { c: "#5ee2ff", hi: "#ebfbff" },
      { c: "#48ffa0", hi: "#dcffec" },
    ];
    let t101PalIdx = 0;

    function setT101Nodes(nodes) {
      t101Nodes = nodes || [];
    }

    function spawnT101Show(grand = false) {
      if (!t101Nodes.length || !shown) return;
      const narrow = W < 900;
      const cap = maxSparks();
      const basePal = T101_PALS[t101PalIdx % T101_PALS.length];
      const altPal = T101_PALS[(t101PalIdx + 1) % T101_PALS.length];
      t101PalIdx++;

      for (let ni = 0; ni < t101Nodes.length; ni++) {
        const nd = t101Nodes[ni];
        if (nd.x < -30 || nd.x > W + 30 || nd.y < 10 || nd.y > H * 0.62) continue;
        const pal = ni % 2 === 0 ? basePal : altPal;
        if (nd.spire) {
          // 塔尖大綻放（向上與四周扇形放射）
          const cnt = grand ? (narrow ? 28 : 40) : (narrow ? 18 : 26);
          if (sparks.length + cnt > cap) sparks.splice(0, Math.min(sparks.length, sparks.length + cnt - cap));
          const rad = (narrow ? W * 0.13 : H * 0.11) * (grand ? 1.25 : 1.0);
          for (let i = 0; i < cnt; i++) {
            const a = -Math.PI * 0.92 + (i / Math.max(1, cnt - 1)) * Math.PI * 0.84 + (Math.random() - 0.5) * 0.14;
            const spd = rad * (1.7 + Math.random() * 0.8);
            const p = {
              x: nd.x, y: nd.y,
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd - rad * 0.25,
              hx: new Float32Array(7), hy: new Float32Array(7), hn: 1,
              life: 0, max: 1.25 + Math.random() * 0.4,
              pal: i % 3 === 0 ? T101_PALS[0] : pal,
              w: 1.3 + Math.random() * 0.35, crack: Math.random() < 0.5,
            };
            p.hx[0] = nd.x; p.hy[0] = nd.y;
            sparks.push(p);
          }
        } else {
          // 各竹節層向左＋向右對稱扇形噴射（經典台北 101 跨年煙火）
          const perSide = grand ? (narrow ? 7 : 10) : (narrow ? 5 : 7);
          const total = perSide * 2;
          if (sparks.length + total > cap) sparks.splice(0, Math.min(sparks.length, sparks.length + total - cap));
          const rad = (narrow ? W * 0.115 : H * 0.095) * (grand ? 1.2 : 1.0);
          for (const dir of [-1, 1]) {
            for (let k = 0; k < perSide; k++) {
              const spread = (k / Math.max(1, perSide - 1) - 0.5) * 0.72; // ±20° 扇形
              const ang = (dir > 0 ? -0.18 : Math.PI + 0.18) + spread + (Math.random() - 0.5) * 0.08;
              const spd = rad * (1.55 + Math.random() * 0.75);
              const p = {
                x: nd.x + dir * 3, y: nd.y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                hx: new Float32Array(7), hy: new Float32Array(7), hn: 1,
                life: 0, max: 1.05 + Math.random() * 0.38,
                pal, w: 1.2 + Math.random() * 0.3, crack: Math.random() < 0.4,
              };
              p.hx[0] = p.x; p.hy[0] = p.y;
              sparks.push(p);
            }
          }
        }
      }
    }

    function triggerAct(idx) {
      if (idx < 0 || idx >= SHOW_ACTS.length) return;
      const act = SHOW_ACTS[idx];
      showActIdx = idx;
      showActAge = 0;
      const narrow = W < 900;
      const baseFs = narrow ? Math.round(Math.min(46, Math.max(32, W * 0.105))) : Math.round(Math.min(72, W * 0.052));
      const fontSize = Math.round(baseFs * act.scale);
      const cx = W * 0.50;
      const cy = H * (narrow ? 0.205 : 0.20);
      sampleTextPoints(act.lines, cx, cy, fontSize, act.color, act.hi, act.hold + 0.85);

      // 兩側襯托垂柳煙火
      const flankSlots = idx === 2
        ? [[0.16, 0.16], [0.84, 0.16], [0.24, 0.27], [0.76, 0.27]]
        : [[0.17, 0.19], [0.83, 0.19]];
      flankSlots.forEach((sl, k) => {
        const pal = act.flank[k % act.flank.length];
        const tx = W * sl[0], ty = H * sl[1];
        spawnBurst(tx, ty, pal, radiusFor() * (idx === 2 ? 1.05 : 0.88), narrow ? 48 : 66);
      });
      spawnT101Show(idx === 2);
      if (window.__nyeBoom) window.__nyeBoom(idx === 2);
    }

    function startSkyShow() {
      showActive = true;
      showActIdx = -1;
      showActAge = 0;
      showPendingDelay = 0.35;
      textPts.length = 0;
      activeBanner = null;
    }

    function launch(kind) {
      const narrow = W < 900;
      const low = document.body.classList.contains("uk-lowmotion");
      const grand = kind === "grand";
      const n = grand ? (low ? 2 : 3) : 1;
      const slots = narrow
        ? [[0.20, 0.15], [0.50, 0.12], [0.80, 0.17], [0.34, 0.24], [0.66, 0.22]]
        : [[0.20, 0.16], [0.48, 0.13], [0.76, 0.17], [0.33, 0.25], [0.64, 0.23]];
      const base = Math.floor(Math.random() * slots.length);
      for (let i = 0; i < n; i++) {
        const slot = slots[(base + i) % slots.length];
        const tx = W * (slot[0] + (Math.random() - 0.5) * 0.05);
        const ty = H * (slot[1] + (Math.random() - 0.5) * 0.03);
        const sy = H * (narrow ? 0.45 : 0.48);
        rockets.push({
          x: tx, y: sy,
          sx: tx + (Math.random() - 0.5) * W * 0.025,
          sy,
          tx, ty,
          t: -i * 0.08,
          dur: 0.48 + Math.random() * 0.10,
          pal: PALS[(base + i) % PALS.length],
          radius: radiusFor() * (grand ? 1.04 : 0.95),
          grand,
          hx: [], hy: [],
        });
      }
      if (grand && !showActive) {
        triggerAct(2);
      }
    }

    function pushHist(p, cap) {
      const n = Math.min(cap, p.hn + 1);
      for (let i = n - 1; i > 0; i--) { p.hx[i] = p.hx[i - 1]; p.hy[i] = p.hy[i - 1]; }
      p.hx[0] = p.x; p.hy[0] = p.y;
      p.hn = n;
    }

    function stepSparks(list, dt, grav) {
      const drag = Math.pow(0.955, dt * 60);
      const yCutoff = H * 0.54;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.life += dt;
        if (p.life >= p.max || p.y > yCutoff) { list.splice(i, 1); continue; }
        p.vx *= drag;
        p.vy = p.vy * drag + grav * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        pushHist(p, 7);
      }
    }

    function drawTrailFast(p) {
      const n = p.hn;
      if (n < 2) return;
      const lifeFade = Math.max(0, 1 - p.life / p.max);
      const yFade = p.y < H * 0.44 ? 1 : Math.max(0, 1 - (p.y - H * 0.44) / (H * 0.10));
      const fade = lifeFade * yFade;
      if (fade < 0.02) return;

      // 1) 主光絲：單筆折線繪製（大幅省下 8x Canvas stroke 次數）
      g.beginPath();
      g.moveTo(p.hx[n - 1], p.hy[n - 1]);
      for (let i = n - 2; i >= 0; i--) g.lineTo(p.hx[i], p.hy[i]);
      g.strokeStyle = p.pal.c;
      g.globalAlpha = fade * 0.82;
      g.lineWidth = p.w;
      g.stroke();

      // 2) 高亮火頭
      g.beginPath();
      g.moveTo(p.hx[1], p.hy[1]);
      g.lineTo(p.hx[0], p.hy[0]);
      g.strokeStyle = p.pal.hi;
      g.globalAlpha = fade;
      g.lineWidth = Math.max(0.9, p.w * 0.65);
      g.stroke();

      if (p.crack && p.life > 0.3 && Math.sin(p.life * 34 + p.x) > 0.35) {
        g.globalAlpha = fade * 0.9;
        g.fillStyle = "#fff8e0";
        g.fillRect(p.x - 0.8, p.y - 0.8, 1.8, 1.8);
      }
    }

    function tick(dt, outdoor) {
      if (!outdoor) {
        if (shown) {
          rockets.length = 0; sparks.length = 0; textPts.length = 0;
          activeBanner = null; showActive = false; showActIdx = -1;
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.clearRect(0, 0, cv.width, cv.height);
          cv.style.display = "none";
          shown = false;
        }
        return;
      }
      if (!shown) {
        cv.style.display = "block";
        shown = true;
        resize();
        startSkyShow();
      }

      // 單步固定上限，絕不跑多重子步死循環
      const stepDt = Math.min(0.05, dt > 0 ? dt : 0.016);

      // 三幕文字秀排程
      if (showActive) {
        if (showActIdx < 0) {
          showPendingDelay -= stepDt;
          if (showPendingDelay <= 0) triggerAct(0);
        } else {
          showActAge += stepDt;
          const actDur = SHOW_ACTS[showActIdx].hold + 0.95;
          if (showActAge >= actDur) {
            if (showActIdx + 1 < SHOW_ACTS.length) {
              triggerAct(showActIdx + 1);
            } else {
              showActive = false;
              showActIdx = -1;
            }
          }
        }
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.t += stepDt;
        if (r.t < 0) continue;
        const u = Math.min(1, r.t / r.dur);
        const e = 1 - Math.pow(1 - u, 1.55);
        r.x = r.sx + (r.tx - r.sx) * e;
        r.y = r.sy + (r.ty - r.sy) * e;
        r.hx.push(r.x); r.hy.push(r.y);
        if (r.hx.length > 7) { r.hx.shift(); r.hy.shift(); }
        if (u >= 1) {
          const low = document.body.classList.contains("uk-lowmotion");
          const narrow = W < 900;
          const cnt = low ? 28 : (narrow ? (r.grand ? 58 : 44) : (r.grand ? 82 : 62));
          spawnBurst(r.tx, r.ty, r.pal, r.radius, cnt);
          if (window.__nyeBoom) window.__nyeBoom(r.grand);
          rockets.splice(i, 1);
        }
      }

      stepSparks(sparks, stepDt, 135);

      if (activeBanner) {
        activeBanner.age += stepDt;
        if (activeBanner.age >= activeBanner.dur) activeBanner = null;
      }
      for (let i = textPts.length - 1; i >= 0; i--) {
        const tp = textPts[i];
        tp.age += stepDt;
        if (tp.age >= tp.dur) { textPts.splice(i, 1); continue; }
        const formDur = 0.34;
        const scatterAt = tp.dur - 0.72;
        if (tp.age < formDur) {
          const u = tp.age / formDur;
          const ease = 1 - Math.pow(1 - u, 3);
          tp.x = tp.sx + (tp.tx - tp.sx) * ease;
          tp.y = tp.sy + (tp.ty - tp.sy) * ease;
        } else if (tp.age < scatterAt) {
          tp.x = tp.tx + Math.sin(tp.age * 7 + tp.phase) * 0.7;
          tp.y = tp.ty + Math.cos(tp.age * 6 + tp.phase) * 0.7;
        } else {
          tp.vy += 68 * stepDt;
          tp.x += tp.vx * stepDt;
          tp.y += tp.vy * stepDt;
        }
      }

      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      g.lineCap = "round";
      g.lineJoin = "round";
      g.globalCompositeOperation = "lighter";

      // 1) 升空尾跡
      for (let i = 0; i < rockets.length; i++) {
        const r = rockets[i];
        if (r.t < 0 || r.hx.length < 2) continue;
        g.beginPath();
        g.moveTo(r.hx[0], r.hy[0]);
        for (let k = 1; k < r.hx.length; k++) g.lineTo(r.hx[k], r.hy[k]);
        g.strokeStyle = "#ffb84d";
        g.globalAlpha = 0.88;
        g.lineWidth = 1.6;
        g.stroke();
        g.fillStyle = "#fff8dc";
        g.globalAlpha = 1;
        g.fillRect(r.x - 1.5, r.y - 1.5, 3, 3);
      }

      // 2) 垂柳煙火光絲
      for (let i = 0; i < sparks.length; i++) drawTrailFast(sparks[i]);

      // 3) 夜空文字秀（無 shadowBlur：柔和發光底襯＋閃耀煙火粒子點陣，手機小螢幕一眼清晰）
      if (activeBanner) {
        const b = activeBanner;
        const fadeIn = Math.min(1, b.age / 0.35);
        const fadeOut = b.age > b.dur - 0.75 ? Math.max(0, (b.dur - b.age) / 0.75) : 1;
        const alpha = fadeIn * fadeOut;
        if (alpha > 0.02) {
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.font = '900 ' + b.fontSize + 'px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
          b.lines.forEach((ln, idx) => {
            const ly = b.cy + (idx - (b.lines.length - 1) / 2) * b.lineH;
            // 外層柔和金暈（用粗描邊取代耗能的 shadowBlur）
            g.strokeStyle = b.color;
            g.lineWidth = Math.max(4, b.fontSize * 0.14);
            g.globalAlpha = alpha * 0.24;
            g.strokeText(ln, b.cx, ly);
            // 中層清晰金字
            g.fillStyle = b.color;
            g.globalAlpha = alpha * 0.52;
            g.fillText(ln, b.cx, ly);
            // 內核亮白字心
            g.fillStyle = b.hi;
            g.globalAlpha = alpha * 0.72;
            g.fillText(ln, b.cx, ly);
          });
        }
      }

      for (let i = 0; i < textPts.length; i++) {
        const tp = textPts[i];
        const fadeIn = Math.min(1, tp.age / 0.25);
        const fadeOut = tp.age > tp.dur - 0.72 ? Math.max(0, (tp.dur - tp.age) / 0.72) : 1;
        const twinkle = 0.65 + 0.35 * Math.sin(tp.age * 16 + tp.phase);
        const a = fadeIn * fadeOut * twinkle;
        if (a < 0.03 || tp.y > H * 0.52) continue;
        g.globalAlpha = a;
        g.fillStyle = tp.color;
        const s = tp.r * 2;
        g.fillRect(tp.x - tp.r, tp.y - tp.r, s, s);
      }

      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
    }

    window.__nyeFw2d = {
      sparks: () => sparks.length,
      rockets: () => rockets.length,
      glyphs: () => textPts.length,
      actIndex: () => showActIdx,
      bannerText: () => (activeBanner ? activeBanner.lines.join(" ") : ""),
      startShow: () => { if (shown) startSkyShow(); },
      t101Nodes: () => t101Nodes.length,
      fire101: (grand) => spawnT101Show(!!grand),
      jumpShow: (idx) => {
        if (!shown) { cv.style.display = "block"; shown = true; resize(); }
        showActive = true;
        triggerAct(idx);
      },
    };
    return { launch, tick, startSkyShow, setT101Nodes, spawnT101Show };
  })();

  let lastFwSoundAt = -10;
  function launchFireworkBurst(kind = "normal") {
    if (isLowMotion && isLowMotion()) return;
    if (isOutdoor && !isOutdoor()) return;
    fw2d.launch(kind);
    const tNow = performance.now() / 1000;
    if (tNow - lastFwSoundAt > 0.28 && (!isOutdoor || isOutdoor())) {
      lastFwSoundAt = tNow;
      audio3d.playFirework(kind === "grand", { rise: 0.62, phase: "rise" });
    }
    return;
    const origins = [
      [-8.2, 16.2 + Math.random() * 1.2, 6.2],
      [7.6, 16.6 + Math.random() * 1.1, 6.0],
      [-5.4, 17.6 + Math.random() * 0.8, 7.2],
      [5.2, 17.4 + Math.random() * 0.8, 7.0],
      [-9.4, 15.4, 5.4],
    ];
    const narrowOrigins = [
      [-5.4, 12.6 + Math.random() * 0.4, 6.4],
      [-2.6, 12.8 + Math.random() * 0.4, 6.2],
      [-6.4, 13.0 + Math.random() * 0.4, 7.0],
      [-3.8, 12.9 + Math.random() * 0.4, 6.8],
    ];
    const org = kind === "grand"
      ? (isNarrow ? [-4.8, 12.8, 6.6] : [-6.8, 17.2, 6.6])
      : (isNarrow ? narrowOrigins : origins)[Math.floor(Math.random() * (isNarrow ? narrowOrigins.length : origins.length))];
    const pal = FW_PALETTES[Math.floor(Math.random() * FW_PALETTES.length)];
    pondFlash = Math.min(1.0, pondFlash + (kind === "grand" ? 0.85 : 0.45));

    if (kind === "grand") {
      const ringN = isNarrow ? 46 : 72;
      for (let r = 0; r < ringN; r++) {
        const idx = fwCursor; fwCursor = (fwCursor + 1) % MAX_SPARKS;
        const a = (r / ringN) * Math.PI * 2;
        const elev = ((r % 5) - 2) * 0.28;
        const spd = (8.6 + (r % 3) * 1.3) * 1.7;
        fwPos[idx * 3] = org[0];
        fwPos[idx * 3 + 1] = org[1];
        fwPos[idx * 3 + 2] = org[2];
        fwVel[idx * 3] = Math.cos(a) * spd;
        fwVel[idx * 3 + 1] = Math.sin(a) * spd * 0.92 + elev;
        fwVel[idx * 3 + 2] = Math.sin(a * 2.0) * 1.1;
        const palg = FW_PALETTES[r % FW_PALETTES.length];
        fwCol[idx * 3] = palg[0]; fwCol[idx * 3 + 1] = palg[1]; fwCol[idx * 3 + 2] = palg[2];
        fwLife[idx] = 0; fwOrg[idx * 3] = org[0]; fwOrg[idx * 3 + 1] = org[1]; fwOrg[idx * 3 + 2] = org[2]; fwMax[idx] = 2.3 + (r % 4) * 0.12;
        fwOrg[idx * 3] = org[0]; fwOrg[idx * 3 + 1] = org[1]; fwOrg[idx * 3 + 2] = org[2];
      }
      return;
    }

    const count = isNarrow ? (goldFoilMode ? 78 : 64) : (goldFoilMode ? 110 : 92);
    for (let i = 0; i < count; i++) {
      const idx = fwCursor; fwCursor = (fwCursor + 1) % MAX_SPARKS;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const spd = ((goldFoilMode ? 7.4 : 6.4) + Math.random() * 5.2) * 1.75;
      fwPos[idx * 3] = org[0];
      fwPos[idx * 3 + 1] = org[1];
      fwPos[idx * 3 + 2] = org[2];
      fwVel[idx * 3] = Math.sin(ph) * Math.cos(th) * spd;
      fwVel[idx * 3 + 1] = Math.cos(ph) * spd + 1.6;
      fwVel[idx * 3 + 2] = Math.sin(ph) * Math.sin(th) * spd * 0.7;
      const mix = Math.random() * 0.25;
      fwCol[idx * 3] = Math.min(1, pal[0] + mix);
      fwCol[idx * 3 + 1] = Math.min(1, pal[1] + mix * 0.6);
      fwCol[idx * 3 + 2] = Math.min(1, pal[2] + mix * 0.4);
      fwLife[idx] = 0; fwOrg[idx * 3] = org[0]; fwOrg[idx * 3 + 1] = org[1]; fwOrg[idx * 3 + 2] = org[2];
      fwMax[idx] = 1.7 + Math.random() * 0.8;
    }
  }

  /* 8) 3D 2027 限定養成寵物「星光小牛馬」 */
  const audio3d = createNyeAudio();
  window.__nyeBoom = (grand) => {
    if (isOutdoor && !isOutdoor()) return;
    audio3d.playFirework(!!grand, { rise: 0 });
  };
  const pet3d = installPet2027_3D({ THREE: T, scene, avatar, camera, renderer, pickMeshes, glowTex });
  // 戶外深夜會壓暗全場燈光並拿掉環境光，角色會變成黑影。補一盞跟著角色的暖光，讓戶外仍看得到臉和衣服。
  const playerFill = new T.PointLight(0xffe4c4, 5.2, 6.2, 1.15);
  playerFill.name = "nyePlayerFill";
  playerFill.position.set(0.35, 2.15, 1.35);
  avatar.add(playerFill);
  const playerRim = new T.PointLight(0xcfe0ff, 1.6, 4.2, 1.4);
  playerRim.name = "nyePlayerFill";
  playerRim.position.set(-0.7, 1.8, -0.9);
  avatar.add(playerRim);
  const syncPetVisual = pet3d.syncPetVisual;
  const celebratePet = () => pet3d.triggerAction("tap");

  let autoFwTimer = 0.35;
  let welcomeLeft = 3;
  let facadeTimer = 0;
  let lastHourBurst = -1;


  /* 2027 跨年深夜：壓掉白天 HDRI 夕陽、太陽、神光與金色水面，室內還原 */
  const nightSaved = { lights: [], waters: [], env: undefined, captured: false, suns: [], shafts: [], clouds: [] };
  const nightWaterColor = new T.Color(0x06101f);
  function captureNightRefs() {
    if (nightSaved.captured) return;
    nightSaved.captured = true;
    nightSaved.env = scene.environment || null;
    scene.traverse((o) => {
      if (o.isLight) nightSaved.lights.push({ L: o, i: o.intensity, c: o.color.clone() });
      if (o.name === "beautySkyDome" || o.name === "beautyDressing") { /* keep ref via later checks */ }
      if (o.isMesh && o.geometry && o.geometry.type === "SphereGeometry") {
        const r = o.geometry.parameters && o.geometry.parameters.radius;
        if ((r === 2.8 || r === 7.5) && o.material && o.material.isMeshBasicMaterial) nightSaved.suns.push(o);
      }
      if (o.name === "beautyWater" || o.name === "v2Lake") nightSaved.waters.push(o);
      if (o.isSprite && o.parent && o.parent.name === "beautyDressing" && o.scale.x > 20) nightSaved.clouds.push(o);
      if (o.isMesh && o.parent && o.parent.name === "beautyDressing" && o.geometry && o.geometry.type === "PlaneGeometry" && o.position.y > 8) nightSaved.clouds.push(o);
      if (o.isLight) {
        let par = o.parent, petLight = o.name === "nyePetFill" || o.name === "nyePlayerFill";
        while (par && !petLight) { if (par.name === "nye2027PetGroup") petLight = true; par = par.parent; }
        if (petLight) nightSaved.lights[nightSaved.lights.length - 1].pet = true;
      }
    });
    const dressing = scene.getObjectByName("beautyDressing");
    if (dressing) {
      dressing.children.forEach((ch) => {
        if (ch.isGroup && ch.children && ch.children.length && ch.children.every((c) => c.isMesh && c.material && c.material.isShaderMaterial)) {
          nightSaved.shafts.push(ch);
        }
      });
    }
  }
  function applyNyeNight(on) {
    captureNightRefs();
    const sky = scene.getObjectByName("beautySkyDome");
    if (sky) sky.visible = !on;
    nightSaved.suns.forEach((s) => { s.visible = !on; });
    nightSaved.shafts.forEach((s) => { s.visible = !on; });
    nightSaved.clouds.forEach((s) => { s.visible = !on; });
    const stars = scene.getObjectByName && null;
    if (on) {
      if (scene.environment) scene.environment = null;
      nightSaved.lights.forEach((s) => {
        if (s.pet) { s.L.intensity = s.L.name === "nyePlayerFill" ? Math.max(s.i, 4.2) : Math.max(s.i, 2.4); return; }
        s.L.intensity = s.i * 0.46;
        if (s.L.color) s.L.color.setHex(0x7f98cc);
      });
      nightSaved.waters.forEach((w) => {
        const uni = w.material && w.material.uniforms && w.material.uniforms.color;
        if (uni && uni.value && uni.value.isColor) {
          if (!w.userData.nyeUni0) w.userData.nyeUni0 = uni.value.clone();
          uni.value.setHex(0x071525);
        }
        if (!w.material || !w.material.color) return;
        if (!w.userData.nyeCol0) w.userData.nyeCol0 = w.material.color.clone();
        w.material.color.copy(nightWaterColor);
        if (w.material.envMapIntensity != null) {
          if (w.userData.nyeEnvI == null) w.userData.nyeEnvI = w.material.envMapIntensity;
          w.material.envMapIntensity = 0.18;
        }
        if (w.material.emissive) {
          if (!w.userData.nyeEm0) w.userData.nyeEm0 = w.material.emissive.clone();
          w.material.emissive.setHex(0x02060e);
        }
      });
      renderer.toneMappingExposure = 0.86;
      const b = window.__niumaBeauty;
      if (b) {
        if (b.bloom) { b.bloom.enabled = false; b.bloom.strength = 0.16; b.bloom.threshold = 1.4; }
        if (b.atmos && b.atmos.uniforms) {
          if (b.atmos.uniforms.uRayStrength) b.atmos.uniforms.uRayStrength.value = 0;
          if (b.atmos.uniforms.uFogAmt) b.atmos.uniforms.uFogAmt.value = 0.08;
          if (b.atmos.uniforms.uFogCol) b.atmos.uniforms.uFogCol.value.set(0.03, 0.05, 0.12);
          if (b.atmos.uniforms.uSunCol) b.atmos.uniforms.uSunCol.value.set(0.08, 0.10, 0.18);
        }
        if (b.grade && b.grade.uniforms) {
          if (b.grade.uniforms.uWarm) b.grade.uniforms.uWarm.value = -0.04;
          if (b.grade.uniforms.uSat) b.grade.uniforms.uSat.value = 1.02;
        }
      }
    } else {
      if (nightSaved.env !== undefined) scene.environment = nightSaved.env;
      nightSaved.lights.forEach((s) => {
        s.L.intensity = s.i;
        if (s.L.color) s.L.color.copy(s.c);
      });
      nightSaved.waters.forEach((w) => {
        const uni = w.material && w.material.uniforms && w.material.uniforms.color;
        if (uni && w.userData.nyeUni0) uni.value.copy(w.userData.nyeUni0);
        if (w.userData.nyeEnvI != null && w.material) w.material.envMapIntensity = w.userData.nyeEnvI;
        if (w.userData.nyeCol0 && w.material && w.material.color) w.material.color.copy(w.userData.nyeCol0);
        if (w.userData.nyeEm0 && w.material && w.material.emissive) w.material.emissive.copy(w.userData.nyeEm0);
      });
      const b = window.__niumaBeauty;
      if (b && b.bloom) { b.bloom.enabled = true; }
    }
  }

  /* 廣場兩側暖光跨年小燈串 */
  const stringRoot = new T.Group();
  stringRoot.name = "nye2027StringLights";
  outdoorRoot.add(stringRoot);
  const bulbGeo = new T.SphereGeometry(0.07, 8, 6);
  const bulbMats = [0xffd27a, 0xffb15a, 0xffe6b0, 0xffc978].map((c) => new T.MeshBasicMaterial({ color: c, toneMapped: false }));
  function addString(x0, z0, x1, z1, y, n) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      const sag = Math.sin(t * Math.PI) * 0.55;
      pts.push(new T.Vector3(x, y - sag, z));
      if (i > 0 && i < n) {
        const bulb = new T.Mesh(bulbGeo, bulbMats[i % bulbMats.length]);
        bulb.position.set(x, y - sag - 0.08, z);
        stringRoot.add(bulb);
      }
    }
    const line = new T.Line(
      new T.BufferGeometry().setFromPoints(pts),
      new T.LineBasicMaterial({ color: 0x3a2a18, transparent: true, opacity: 0.7 })
    );
    stringRoot.add(line);
  }
  addString(-11.5, 8.5, -11.2, 20.5, 4.6, 16);
  addString(11.6, 8.2, 11.3, 20.2, 4.6, 16);
  addString(-8.2, 6.4, 8.2, 6.4, 5.4, 18);


  /* 遠景台北 101：側後方天際線，8 節倒梯形竹節 + 尖塔 */
  const t101 = new T.Group();
  t101.name = 'nyeTaipei101';
  t101.position.set(20, 0, -8);
  t101.scale.set(0.78, 1.12, 0.78);
  outdoorRoot.add(t101);
  function make101FacadeTex() {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#070d18';
    g.fillRect(0, 0, 128, 256);
    for (let y = 8; y < 248; y += 14) {
      for (let x = 8; x < 120; x += 12) {
        const warm = (x + y) % 36 === 0;
        g.fillStyle = warm ? '#f3ddb0' : '#c9a56a';
        g.globalAlpha = warm ? 0.95 : 0.72;
        g.fillRect(x, y, 6, 8);
      }
    }
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(240, 214, 160, 0.95)';
    g.lineWidth = 3;
    g.strokeRect(2, 2, 124, 252);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }
  const t101FacadeTex = make101FacadeTex();
  const t101FaceTexMat = new T.MeshBasicMaterial({ map: t101FacadeTex, side: T.DoubleSide, toneMapped: false });
  const t101Body = new T.MeshBasicMaterial({ color: 0x2c4068, side: T.DoubleSide, toneMapped: false });
  const t101Face = new T.MeshBasicMaterial({ color: 0x314872, side: T.DoubleSide, toneMapped: false });
  const t101WinA = new T.MeshBasicMaterial({ color: 0xf8e6b8, toneMapped: false, side: T.DoubleSide });
  const t101WinB = new T.MeshBasicMaterial({ color: 0xd9b878, toneMapped: false, side: T.DoubleSide });
  const t101Edge = new T.MeshBasicMaterial({ color: 0xf0d7a2, toneMapped: false });
  const podiumLow = new T.Mesh(new T.CylinderGeometry(3.3, 4.6, 1.6, 4, 1, true), t101Body);
  podiumLow.rotation.y = Math.PI / 4;
  podiumLow.position.y = 0.8;
  t101.add(podiumLow);
  const podiumUp = new T.Mesh(new T.CylinderGeometry(2.15, 3.2, 1.5, 4, 1, true), t101Body);
  podiumUp.rotation.y = Math.PI / 4;
  podiumUp.position.y = 2.25;
  t101.add(podiumUp);
  addFacePlanes(0.8, 1.6, 3.9);
  addFacePlanes(2.25, 1.5, 2.65);
  function i0(y) { return Math.round(y * 10); }
  function addFacePlanes(y, h, radius) {
    for (let w = 0; w < 4; w++) {
      const ang = w * Math.PI / 2;
      const face = new T.Mesh(new T.PlaneGeometry(radius * 1.22, h * 0.82), t101FaceTexMat);
      const dist = radius * 0.72;
      face.position.set(Math.sin(ang) * dist, y, Math.cos(ang) * dist);
      face.rotation.y = ang;
      t101.add(face);
    }
  }
  const tierYs = [];
  let yCursor = 3.15;
  for (let i = 0; i < 8; i++) {
    const h = 2.35;
    const bot = 1.72 + i * 0.05;
    const top = bot + 0.62;
    const seg = new T.Mesh(new T.CylinderGeometry(top, bot, h, 4, 1, true), t101Body);
    seg.rotation.y = Math.PI / 4;
    seg.position.y = yCursor + h / 2;
    t101.add(seg);
    addFacePlanes(yCursor + h / 2, h, (top + bot) * 0.5);
    const rim = new T.Mesh(new T.CylinderGeometry(top + 0.04, top + 0.02, 0.045, 4, 1, true), t101Edge);
    rim.rotation.y = Math.PI / 4;
    rim.position.y = yCursor + h - 0.02;
    t101.add(rim);
    tierYs.push(yCursor + h * 0.55);
    yCursor += h + 0.06;
  }
  const topTierR = 1.72 + 7 * 0.05 + 0.62;
  const tierCap = new T.Mesh(new T.CircleGeometry(topTierR + 0.02, 4), t101Body);
  tierCap.rotation.x = -Math.PI / 2; tierCap.rotation.z = Math.PI / 4;
  tierCap.position.y = yCursor - 0.06;
  t101.add(tierCap);
  const t101CrownMat = new T.MeshBasicMaterial({ color: 0x2a3d64, side: T.DoubleSide, toneMapped: false });
  const crown = new T.Mesh(new T.CylinderGeometry(1.15, 1.85, 1.3, 4, 1, true), t101CrownMat);
  crown.rotation.y = Math.PI / 4;
  crown.position.y = yCursor + 0.65;
  t101.add(crown);
  addFacePlanes(crown.position.y, 1.3, 1.5);
  const crownCap = new T.Mesh(new T.CircleGeometry(1.15, 4), t101CrownMat);
  crownCap.rotation.x = -Math.PI / 2; crownCap.rotation.z = Math.PI / 4;
  crownCap.position.y = yCursor + 1.3;
  t101.add(crownCap);
  const crownRoof = new T.Mesh(new T.CylinderGeometry(0.45, 1.15, 0.9, 4), t101CrownMat);
  crownRoof.rotation.y = Math.PI / 4;
  crownRoof.position.y = yCursor + 1.75;
  t101.add(crownRoof);
  const spire = new T.Mesh(new T.CylinderGeometry(0.07, 0.30, 8.6, 8), t101Edge);
  spire.position.y = yCursor + 5.6;
  t101.add(spire);
  const spireRing = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.18, 8), t101Edge);
  spireRing.position.y = yCursor + 2.2;
  t101.add(spireRing);
  const beacon = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), new T.MeshBasicMaterial({ color: 0xff3b3b, toneMapped: false }));
  beacon.position.y = yCursor + 9.7;
  t101.add(beacon);
  const beaconGlow = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xff5544, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false }));
  beaconGlow.position.copy(beacon.position);
  beaconGlow.scale.set(0.9, 0.9, 1);
  t101.add(beaconGlow);
  t101.traverse((o) => {
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        // 畫在前景樹之上，但寫入深度，避免景深把深色樓身糊成背景
        m.depthTest = true;
        m.depthWrite = !m.transparent;
      });
    }
    o.renderOrder = 0;
  });
  const T101_SPARKS = 220;
  const tPos = new Float32Array(T101_SPARKS * 3);
  const tCol = new Float32Array(T101_SPARKS * 3);
  const tVel = new Float32Array(T101_SPARKS * 3);
  const tOrg = new Float32Array(T101_SPARKS * 3);
  const tLife = new Float32Array(T101_SPARKS);
  const tMax = new Float32Array(T101_SPARKS);
  for (let i = 0; i < T101_SPARKS; i++) { tPos[i * 3 + 1] = -999; tLife[i] = 99; tMax[i] = 1; }
  const tGeo = new T.BufferGeometry();
  tGeo.setAttribute("position", new T.BufferAttribute(tPos, 3));
  tGeo.setAttribute("color", new T.BufferAttribute(tCol, 3));
  const tPts = new T.Points(tGeo, new T.PointsMaterial({
    size: isNarrow ? 0.28 : 0.24, map: glowTex, vertexColors: true, transparent: true, opacity: 0.75, depthTest: false,
    blending: T.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
  }));
  tPts.frustumCulled = false;
  outdoorRoot.add(tPts);
  const tLinePos = new Float32Array(T101_SPARKS * 6);
  const tLineCol = new Float32Array(T101_SPARKS * 6);
  const tLineGeo = new T.BufferGeometry();
  tLineGeo.setAttribute('position', new T.BufferAttribute(tLinePos, 3));
  tLineGeo.setAttribute('color', new T.BufferAttribute(tLineCol, 3));
  const tLines = new T.LineSegments(tLineGeo, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.92, blending: T.AdditiveBlending, depthWrite: false, depthTest: false }));
  tLines.frustumCulled = false;
  tLines.name = 'nye101Rays';
  outdoorRoot.add(tLines);
  const T101_PAL = [
    [1.0, 0.86, 0.48], [1.0, 0.68, 0.28], [0.45, 0.82, 1.0], [0.76, 0.58, 1.0], [1.0, 0.58, 0.72],
  ];
  let tCursor = 0;
  function emit101(x, y, z, vx, vy, vz, pal, life) {
    const idx = tCursor; tCursor = (tCursor + 1) % T101_SPARKS;
    tPos[idx * 3] = x; tPos[idx * 3 + 1] = y; tPos[idx * 3 + 2] = z;
    tVel[idx * 3] = vx; tVel[idx * 3 + 1] = vy; tVel[idx * 3 + 2] = vz;
    tCol[idx * 3] = pal[0]; tCol[idx * 3 + 1] = pal[1]; tCol[idx * 3 + 2] = pal[2];
    tOrg[idx * 3] = x; tOrg[idx * 3 + 1] = y; tOrg[idx * 3 + 2] = z;
    tLife[idx] = 0; tMax[idx] = life;
  }
  function launchTaipei101Show() {
    const base = t101.position;
    const sc = t101.scale.x || 1;
    const sy = t101.scale.y || 1;
    for (let s = 1; s < tierYs.length; s++) {
      const y = base.y + tierYs[s] * sy;
      const pal = T101_PAL[s % T101_PAL.length];
      const sideR = 4.4 * sc;
      for (const side of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const lift = 0.35 + k * 0.28;
          emit101(
            base.x + side * sideR,
            y + (k - 1) * 0.18,
            base.z + 0.4 * sc,
            side * (1.6 + k * 0.35),
            lift,
            0.15,
            pal,
            0.42 + Math.random() * 0.12
          );
        }
      }
    }
    const topY = t101.position.y + beacon.position.y * sy + 0.6;
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      const pal = T101_PAL[k % T101_PAL.length];
      emit101(base.x + Math.cos(a) * 0.4, topY, base.z + Math.sin(a) * 0.4, Math.cos(a) * 2.4, 2.2 + (k % 3) * 0.4, Math.sin(a) * 1.6, pal, 0.55 + Math.random() * 0.15);
    }
  }
  let t101Timer = 0.15;


  const waterVeil = new T.Mesh(
    new T.PlaneGeometry(120, 90),
    new T.MeshBasicMaterial({ color: 0x030814, transparent: true, opacity: 0.5, depthWrite: false })
  );
  waterVeil.name = "nyeNightWaterVeil";
  waterVeil.rotation.x = -Math.PI / 2;
  waterVeil.position.set(0, 0.08, 18);
  waterVeil.visible = false;
  outdoorRoot.add(waterVeil);

  const _t101Proj = new T.Vector3();
  let nightWasOn = false;
  function tick(dt, tAll) {
    const out = !!(isOutdoor && isOutdoor());
    const low = !!(isLowMotion && isLowMotion());
    const inLobby = !getFloor || getFloor() === "lobby";

    // 跨年夜景只套用在戶外廣場；室內（一樓交易大廳等）維持原本燈光與曝光
    const night = out;
    skyDome.visible = night;
    stringRoot.visible = night;
    waterVeil.visible = out;
    t101.visible = night;
    if (night) {
      if (innerWidth < 900) { t101.position.x = 15.8; t101.position.z = -22; t101.scale.set(1.42, 1.48, 1.42); }
      else { t101.position.x = 21; t101.position.z = -22; t101.scale.set(1.48, 1.52, 1.48); }
    }
    // 改由 2D 投影層層放射煙火負責 101 煙火，關閉舊 3D 暗淡點線以提升效能
    tPts.visible = false;
    tLines.visible = false;
    if (night) applyNyeNight(true);
    else if (nightWasOn) applyNyeNight(false);
    if (night && !nightWasOn) {
      const w = window.__niuma && window.__niuma.world;
      if (w && w.setOrbit) w.setOrbit({ pitch: 0.18, yaw: 0 });
    }
    nightWasOn = night;
    window.__nyeCam = camera;
    if (night) {
      skyDome.position.copy(camera.position);
      if (out) {
        // 不再強制看向大樓中心：保留玩家自由 360 度環繞視角（否則左右外圍區域會被擠出畫面、滑動像卡住）
        camera.fov = innerWidth < 900 ? 86 : 72;
        camera.updateProjectionMatrix();
        if (t101.visible) {
          t101.updateMatrixWorld();
          const projNodes = [];
          const localYs = [tierYs[1], tierYs[3], tierYs[5], tierYs[7], yCursor + 1.5, beacon.position.y];
          for (let ni = 0; ni < localYs.length; ni++) {
            _t101Proj.set(0, localYs[ni], 0).applyMatrix4(t101.matrixWorld).project(camera);
            if (_t101Proj.z < 1) {
              projNodes.push({
                x: (_t101Proj.x * 0.5 + 0.5) * window.innerWidth,
                y: (-_t101Proj.y * 0.5 + 0.5) * window.innerHeight,
                spire: ni === localYs.length - 1,
              });
            }
          }
          fw2d.setT101Nodes(projNodes);
        }
      }
      if (scene.fog) scene.fog.color.copy(nyeFogColor);
    } else if (origFogColor && scene.fog) {
      scene.fog.color.lerp(origFogColor, Math.min(1, dt * 3));
    }

    if (out) {
      facadeTimer += dt;
      if (facadeTimer >= 1.0) {
        facadeTimer = 0;
        drawFacade2027Canvas(facadeCanvas, getCountdown2027());
        facadeTex.needsUpdate = true;
      }
      demoLantern.position.y = 2.15 + Math.sin(tAll * 2.1) * 0.12;
      demoLantern.rotation.y = tAll * 0.5;

      const nowH = new Date().getHours();
      const nowM = new Date().getMinutes();
      if (nowM === 0 && lastHourBurst !== nowH) {
        lastHourBurst = nowH;
        launchFireworkBurst("grand");
      }
      if (!low) {
        autoFwTimer -= dt;
        if (autoFwTimer <= 0) {
          if (welcomeLeft > 0) {
            welcomeLeft -= 1;
            autoFwTimer = 0.38;
            launchFireworkBurst(welcomeLeft === 1 ? "grand" : "normal");
          } else {
            autoFwTimer = isNarrow ? 2.4 : 1.8;
            launchFireworkBurst(Math.random() < 0.35 ? "grand" : "normal");
          }
        }
      }
    }

    let fwDirty = false;
    for (let i = 0; i < MAX_SPARKS; i++) {
      if (fwLife[i] < fwMax[i]) {
        fwLife[i] += dt;
        const k = i * 3;
        if (fwLife[i] >= fwMax[i]) {
          fwPos[k + 1] = -999;
        } else {
          fwVel[k] *= (1 - dt * 0.85);
          fwVel[k + 1] = fwVel[k + 1] * (1 - dt * 0.55) - 3.6 * dt;
          fwVel[k + 2] *= (1 - dt * 0.85);
          fwPos[k] += fwVel[k] * dt;
          fwPos[k + 1] += fwVel[k + 1] * dt;
          fwPos[k + 2] += fwVel[k + 2] * dt;
        }
        const lk = i * 6;
        if (fwLife[i] >= fwMax[i] || fwPos[k + 1] < -100) {
          fwLinePos[lk + 1] = -999; fwLinePos[lk + 4] = -999;
        } else {
          fwLinePos[lk] = fwOrg[k];
          fwLinePos[lk + 1] = fwOrg[k + 1];
          fwLinePos[lk + 2] = fwOrg[k + 2];
          fwLinePos[lk + 3] = fwPos[k];
          fwLinePos[lk + 4] = fwPos[k + 1];
          fwLinePos[lk + 5] = fwPos[k + 2];
          fwLineCol[lk] = fwCol[k] * 0.55; fwLineCol[lk + 1] = fwCol[k + 1] * 0.55; fwLineCol[lk + 2] = fwCol[k + 2] * 0.55;
          fwLineCol[lk + 3] = fwCol[k]; fwLineCol[lk + 4] = fwCol[k + 1]; fwLineCol[lk + 5] = fwCol[k + 2];
        }
        fwDirty = true;
      }
    }
    if (fwDirty) {
      fwGeo.attributes.position.needsUpdate = true;
      fwGeo.attributes.color.needsUpdate = true;
      fwLineGeo.attributes.position.needsUpdate = true;
      fwLineGeo.attributes.color.needsUpdate = true;
    }

    if (out && !(isLowMotion && isLowMotion())) {
      t101Timer -= dt;
      if (t101Timer <= 0) {
        t101Timer = 2.1;
        fw2d.spawnT101Show(Math.random() < 0.35);
      }
    }
    beacon.material.opacity = 1;
    let tDirty = false;
    for (let i = 0; i < T101_SPARKS; i++) {
      if (tLife[i] < tMax[i]) {
        tLife[i] += dt;
        const k = i * 3;
        if (tLife[i] >= tMax[i]) tPos[k + 1] = -999;
        else {
          tVel[k] *= (1 - dt * 0.7);
          tVel[k + 1] = tVel[k + 1] * (1 - dt * 0.45) - 2.4 * dt;
          tVel[k + 2] *= (1 - dt * 0.7);
          tPos[k] += tVel[k] * dt;
          tPos[k + 1] += tVel[k + 1] * dt;
          tPos[k + 2] += tVel[k + 2] * dt;
        }
        tDirty = true;
      }
    }
    for (let i = 0; i < T101_SPARKS; i++) {
      const k = i * 3;
      const lk = i * 6;
      if (tLife[i] >= tMax[i] || tPos[k + 1] < -100) {
        tLinePos[lk + 1] = -999; tLinePos[lk + 4] = -999;
      } else {
        const dx = tPos[k] - tOrg[k], dy = tPos[k + 1] - tOrg[k + 1], dz = tPos[k + 2] - tOrg[k + 2];
        const len = Math.hypot(dx, dy, dz) || 1;
        const trail = Math.min(len, 0.85);
        tLinePos[lk] = tPos[k] - dx / len * trail; tLinePos[lk + 1] = tPos[k + 1] - dy / len * trail; tLinePos[lk + 2] = tPos[k + 2] - dz / len * trail;
        tLinePos[lk + 3] = tPos[k]; tLinePos[lk + 4] = tPos[k + 1]; tLinePos[lk + 5] = tPos[k + 2];
        tLineCol[lk] = tCol[k] * 0.35; tLineCol[lk + 1] = tCol[k + 1] * 0.35; tLineCol[lk + 2] = tCol[k + 2] * 0.35;
        tLineCol[lk + 3] = tCol[k]; tLineCol[lk + 4] = tCol[k + 1]; tLineCol[lk + 5] = tCol[k + 2];
      }
    }
    tLineGeo.attributes.position.needsUpdate = true;
    tLineGeo.attributes.color.needsUpdate = true;
    if (tDirty) {
      tGeo.attributes.position.needsUpdate = true;
      tGeo.attributes.color.needsUpdate = true;
    }

    pondFlash = Math.max(0, pondFlash - dt * 0.55);
    pondShimmerMat.opacity = out ? (0.18 + pondFlash * 0.55 + Math.sin(tAll * 2.4) * 0.05) : 0;

    if (out) {
      let aliveL = 0;
      for (let i = 0; i < LANTERN_POOL_SIZE; i++) if (lanternPool[i].active) aliveL++;
      if (aliveL < 5) {
        spawnSkyLantern(false);
        const last = lanternPool.find(l => l.active && l.life < 0.05) || lanternPool[0];
        if (last) last.mesh.position.y = 4.2 + Math.random() * 5.5;
      }
    }

    for (let i = 0; i < LANTERN_POOL_SIZE; i++) {
      const l = lanternPool[i];
      if (!l.active) continue;
      l.life += dt;
      if (l.life >= l.maxLife) {
        l.active = false;
        l.mesh.visible = false;
      } else {
        l.mesh.position.x += (l.vx + Math.sin(tAll * 0.9 + l.phase) * 0.18) * dt;
        l.mesh.position.y += l.vy * dt;
        l.mesh.position.z += l.vz * dt;
        l.mesh.rotation.y += dt * 0.35;
        const fade = l.life > l.maxLife - 2.5 ? Math.max(0.05, (l.maxLife - l.life) / 2.5) : 1;
        l.mesh.scale.setScalar(0.85 * fade);
      }
    }

    pet3d.tick(dt, tAll, inLobby);
    fw2d.tick(dt, out);
    if (!out) {
      const bIn = window.__niumaBeauty;
      if (bIn && bIn.bloom) {
        bIn.bloom.strength = Math.min(bIn.bloom.strength, 0.14);
        bIn.bloom.threshold = Math.max(bIn.bloom.threshold, 1.9);
      }
    }
  }

  const raycaster = new T.Raycaster();
  const ndc = new T.Vector2();
  function hitTest(clientX, clientY) {
    if (!isOutdoor || !isOutdoor()) return null;
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(pickMeshes, false);
    if (!hits.length) return null;
    return hits[0].object.userData.nyeId || null;
  }

  const api3d = {
    tick, hitTest, launchFireworkBurst, startSkyShow: fw2d.startSkyShow, spawnSkyLantern, syncPetVisual, celebratePet, pet: pet3d,
    setGoldFoil(on) { goldFoilMode = !!on; },
  };
  window.__niumaNye3D = api3d;
  return api3d;
}

export function renderXmasVoucherBag(el, opts = {}) {
  const { S, isGM, openAcademyLightbox } = opts;
  const bag = (S && S.xmasBag) || { gifts: 0 };
  const realGifts = Math.max(0, bag.gifts | 0);
  const gmPreview = !!(isGM && isGM());
  const qty = gmPreview && realGifts === 0 ? 3 : realGifts;
  const hasGift = qty > 0;

  el.innerHTML =
    '<div class="nye-voucher-card">' +
    '<div class="nye-voucher-head"><span class="nye-seal">🔒 永久憑證・不可刪除</span><span class="nye-voucher-qty">' + qty + ' <small style="font-size:.78rem;font-weight:600;color:#e7d5a8">份</small></span></div>' +
    '<h3 style="margin:0 0 6px;font-size:1.02rem;color:#fff4d2">🎁 耶誕紀念禮・實體培訓受訓折抵憑證</h3>' +
    '<p style="margin:0;font-size:.82rem;line-height:1.6;color:#e6ecff">' +
    (hasGift
      ? "您於耶誕檔期收集的耶誕禮物已升級為<strong>永久有效金框憑證</strong>，系統已永久鎖定保護、絕不清除。未來報名 <strong>S.T.A.R 史塔實體培訓課</strong> 時，可憑此紀錄用作實體培訓受訓折抵。"
      : "目前背包尚無耶誕禮物紀錄（若先前有在耶誕檔期領取，會自動保留並永久鎖定於此）。") +
    '</p>' +
    (gmPreview ? '<p style="margin:6px 0 0;font-size:.74rem;color:#ffd982">GM 預覽模式：示範已持有憑證之金框狀態（不寫入正式存檔）。</p>' : "") +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button type="button" class="nye-btn-act primary" id="nyeBagAcademyBtn">🏛️ 了解 S.T.A.R 史塔學院</button></div>' +
    '<p style="margin:10px 0 0;font-size:.72rem;color:#a7b4d4">不帶單、不喊單、不承諾獲利，內容非投資建議。</p></div>';
  const btn = el.querySelector("#nyeBagAcademyBtn");
  if (btn && openAcademyLightbox) btn.onclick = () => openAcademyLightbox();
}

export function installNye2027(ctx) {
  const {
    isGM, getS, getCoins, addCoins, toast, closePanel, openPanel, today,
    LINE_ADD = LINE_URL_DEFAULT, LINE_ID = LINE_ID_DEFAULT, unlockDeskItem,
  } = ctx;
  const audio = createNyeAudio();

  const defaultNye = () => ({
    wish: "", badge2027: false, fireworkCount: 0, lanternCount: 0,
    streakDays: [], day3Claimed: false, day7Claimed: false, dailyAct: {},
  });
  const defaultPet = () => ({
    claimed: false, name: "星光小牛馬", xp: 0, hunger: 80, mood: 85, intimacy: 15, follow: true, lastPetRewardDay: null,
  });

  let gmNye = Object.assign(defaultNye(), {
    wish: "2027 先學會在市場活下來", badge2027: true, fireworkCount: 3, lanternCount: 1,
    streakDays: [tpeDateKey()], day3Claimed: true,
  });
  let gmPet = Object.assign(defaultPet(), {
    claimed: true, name: "星光小牛馬", xp: 65, hunger: 88, mood: 92, intimacy: 38, follow: true,
  });

  function loadNye() {
    if (isGM()) return gmNye;
    try {
      const raw = localStorage.getItem(NYE_STORAGE_KEY);
      return raw ? Object.assign(defaultNye(), JSON.parse(raw)) : defaultNye();
    } catch { return defaultNye(); }
  }
  function saveNye(d) {
    if (isGM()) { gmNye = d; return; }
    try { localStorage.setItem(NYE_STORAGE_KEY, JSON.stringify(d)); } catch {}
  }
  let petCtrl = null;
  function loadPet() { return petCtrl ? petCtrl.loadPet() : { claimed: false, species: "starlight", xp: 0, follow: true }; }
  function sync3DState() {
    const n3 = window.__niumaNye3D;
    if (!n3) return;
    const n = loadNye();
    n3.setGoldFoil(!!n.day3Claimed);
    if (petCtrl) n3.syncPetVisual(petCtrl.getSyncPayload());
  }

  function markDailyAct(key) {
    const n = loadNye();
    const td = (today && today()) || tpeDateKey();
    n.dailyAct = n.dailyAct || {};
    n.dailyAct[td] = Object.assign({ fw: false, pet: false }, n.dailyAct[td] || {});
    n.dailyAct[td][key] = true;
    saveNye(n);
  }

  function hasParticipated(n) {
    return !!(n.badge2027 || (n.fireworkCount | 0) > 0 || (n.lanternCount | 0) > 0);
  }

  function ensurePetAutoUnlock(silent = false) {
    const p = loadPet();
    if (!p.claimed && !silent) {
      toast("🎉 已解鎖 2027 限定小牛馬二選一資格！點【🐾 限定寵物】挑選你的專屬夥伴！");
    }
    return false;
  }

  const overlay = document.createElement("div");
  overlay.id = "nye2027Overlay";
  overlay.className = "nye-overlay";
  overlay.hidden = true;
  overlay.innerHTML =
    '<div class="nye-modal" role="dialog" aria-labelledby="nyeModalTitle">' +
    '<div class="nye-head"><div class="nye-head-title"><span class="nye-head-kicker">S.T.A.R 2027 NEW YEAR CELEBRATION</span><h2 id="nyeModalTitle">🎆 2027 跨年盛典・新年新希望</h2></div>' +
    '<div class="nye-head-right"><span class="nye-coin-pill">🪙 <b id="nyeCoinVal">0</b></span><button type="button" class="nye-close" id="nyeCloseBtn" aria-label="關閉">✕</button></div></div>' +
    '<div class="nye-tabs" role="tablist">' +
    '<button type="button" class="nye-tab on" data-tab="fireworks">🎆 煙火秀</button>' +
    '<button type="button" class="nye-tab" data-tab="lantern">🏮 祈福天燈</button>' +
    '<button type="button" class="nye-tab" data-tab="pet">🐾 限定寵物</button>' +
    '<button type="button" class="nye-tab" data-tab="checkin">📅 7日連簽</button>' +
    '<button type="button" class="nye-tab" data-tab="academy">🏛️ 史塔學院</button>' +
    '</div><div class="nye-body" id="nyeBody"></div></div>';
  document.body.appendChild(overlay);

  const bodyEl = overlay.querySelector("#nyeBody");
  const coinEl = overlay.querySelector("#nyeCoinVal");
  let activeTab = "fireworks";
  let cdInterval = null;
  let lastLeoCard = null;

  function updateCoinBadge() {
    if (coinEl) coinEl.textContent = isGM() ? "∞" : String((getCoins && getCoins()) | 0);
  }

  function openHub(tab = "fireworks") {
    if (closePanel) closePanel();
    activeTab = tab;
    overlay.hidden = false;
    sync3DState();
    renderTab();
    if (cdInterval) clearInterval(cdInterval);
    cdInterval = setInterval(() => {
      if (!overlay.hidden && activeTab === "fireworks") updateCountdownDom();
    }, 1000);
  }

  function closeHub() {
    overlay.hidden = true;
    if (cdInterval) { clearInterval(cdInterval); cdInterval = null; }
  }

  petCtrl = createPet2027Controller({
    isGM, getS, getCoins, addCoins, toast, today, openHub, closeHub, openPanel,
    markDailyAct, sync3DState, updateCoinBadge, LINE_ADD, LINE_ID,
  });

  overlay.querySelector("#nyeCloseBtn").onclick = closeHub;
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closeHub(); });
  overlay.querySelectorAll(".nye-tab").forEach(btn => {
    btn.onclick = () => { activeTab = btn.dataset.tab; renderTab(); };
  });

  function updateCountdownDom() {
    const cd = getCountdown2027();
    const set = (id, v) => { const el = bodyEl.querySelector("#" + id); if (el) el.textContent = String(v).padStart(2, "0"); };
    set("nyeCdD", cd.d); set("nyeCdH", cd.h); set("nyeCdM", cd.m); set("nyeCdS", cd.s);
  }

  function renderTab() {
    updateCoinBadge();
    overlay.querySelectorAll(".nye-tab").forEach(b => b.classList.toggle("on", b.dataset.tab === activeTab));
    if (activeTab === "fireworks") renderFireworksTab();
    else if (activeTab === "lantern") renderLanternTab();
    else if (activeTab === "pet") renderPetTab();
    else if (activeTab === "checkin") renderCheckinTab();
    else if (activeTab === "academy") renderAcademyTab();
  }

  function renderFireworksTab() {
    const n = loadNye();
    const cd = getCountdown2027();
    bodyEl.innerHTML =
      '<div class="nye-card gold"><h3>✨ 史塔大樓・2027 跨年光雕倒數</h3><p>' +
      (cd.past ? "🎉 2027 新年快樂！史塔大樓整點與互動煙火全面盛開中。" : "廣場已換上深藍香檳金跨年夜空，每逢整點自動施放高潮「2027」金環煙火，平時也能隨時手動施放！") +
      '</p><div class="nye-countdown">' +
      '<div class="nye-cd-box"><b id="nyeCdD">' + String(cd.d).padStart(2, "0") + '</b><small>天</small></div>' +
      '<div class="nye-cd-box"><b id="nyeCdH">' + String(cd.h).padStart(2, "0") + '</b><small>時</small></div>' +
      '<div class="nye-cd-box"><b id="nyeCdM">' + String(cd.m).padStart(2, "0") + '</b><small>分</small></div>' +
      '<div class="nye-cd-box"><b id="nyeCdS">' + String(cd.s).padStart(2, "0") + '</b><small>秒</small></div>' +
      '</div></div>' +
      '<div class="nye-card"><h3>🎆 互動施放香檳金煙火</h3><p>點下方按鈕會立刻在史塔大樓與水池夜空綻放煙火（含合成音效與水池金色倒影），並解鎖 <strong>2027 跨年限定養成寵物</strong>！</p>' +
      '<div class="nye-row" style="margin-top:10px"><button type="button" class="nye-btn-act primary" id="nyeFireNormal">🎆 放香檳金煙火</button><button type="button" class="nye-btn-act cyan" id="nyeFireGrand">✨ 2027 金環高潮秀</button></div>' +
      '<p class="nye-muted" style="margin-top:8px">累計施放：' + (n.fireworkCount | 0) + ' 次' + (n.day3Claimed ? "｜已啟用「2027 金箔煙火」加成特效" : "") + '</p></div>' +
      '<div class="nye-card"><h3>📸 搭配拍貼機留下 2027 新年宣言</h3><p>開啟「☕ 休閒 → 📸 拍貼機」，已新增「2027 新年宣言」浮水印模式，會把你的新年希望與史塔金印一起存成紀念圖！</p></div>';

    const fire = (grand) => {
      const cur = loadNye();
      cur.fireworkCount = (cur.fireworkCount | 0) + 1;
      saveNye(cur);
      markDailyAct("fw");
      // 砲聲改由 launchFireworkBurst 與綻放同步播放
      const n3 = window.__niumaNye3D;
      if (n3) {
        if (grand && n3.startSkyShow) n3.startSkyShow();
        n3.launchFireworkBurst(grand ? "grand" : "normal");
        if (grand) setTimeout(() => n3.launchFireworkBurst("normal"), 450);
      }
      const unlocked = ensurePetAutoUnlock(true);
      toast(unlocked
        ? "🎆 2027 煙火綻放！同時解鎖 2027 絕版寵物「星光小牛馬」🐾"
        : (grand ? "✨ 2027 金環高潮煙火已在夜空綻放！" : "🎆 香檳金煙火升空綻放！"));
      renderTab();
    };
    bodyEl.querySelector("#nyeFireNormal").onclick = () => fire(false);
    bodyEl.querySelector("#nyeFireGrand").onclick = () => fire(true);
  }

  function renderLanternTab() {
    const n = loadNye();
    const curWish = n.wish || WISH_PRESETS[0];
    const chipsHtml = WISH_PRESETS.map(w => '<button type="button" class="nye-chip' + (curWish === w ? " on" : "") + '" data-wish="' + escHtml(w) + '">' + escHtml(w) + "</button>").join("");
    const leoHtml = lastLeoCard
      ? '<div class="nye-leo-card"><div class="nye-row" style="margin-bottom:8px"><span class="nye-seal">董事長 LEO易凡・2027 新年贈言卡</span><span class="nye-muted">13 年全職交易｜三次牛熊</span></div>' +
        '<p style="font-size:.86rem;line-height:1.65;color:#fff4d4;margin:0 0 8px">「' + escHtml(lastLeoCard.quote) + '」</p>' +
        '<p class="nye-muted" style="margin:0 0 10px">你的 2027 願望：<strong>' + escHtml(lastLeoCard.wish) + '</strong></p>' +
        '<div class="nye-row"><a class="nye-btn-act primary" href="' + escHtml(LINE_ADD) + '" target="_blank" rel="noopener">🎁 LINE 私訊「成長」免費領交易觀察模型</a></div>' +
        '<p class="nye-muted" style="margin-top:8px">LINE ID：' + escHtml(LINE_ID) + '｜不帶單、不喊單、不承諾獲利，內容非投資建議。</p></div>'
      : '<div class="nye-card"><h3>💌 董事長 LEO易凡・2027 新年贈言</h3><p>施放天燈後，會立即為你點亮一張專屬 2027 新年贈言卡，並提供免費領取「交易觀察模型」的官方 LINE 入口。</p></div>';

    bodyEl.innerHTML =
      '<div class="nye-card gold"><h3>🏮 水池畔・2027 祈福天燈台</h3>' +
      '<p>寫下你的 2027 交易與生活新希望，放飛金色天燈升上星海，即可獲得 <strong>「2027 跨年徽章」</strong>、解鎖 <strong>2027 絕版限定寵物</strong>，並開啟董事長 LEO易凡 的 2027 新年贈言卡！</p>' +
      '<div class="nye-chips">' + chipsHtml + '</div>' +
      '<input type="text" class="nye-input" id="nyeWishInput" maxlength="40" placeholder="輸入一句 2027 新年新希望（最多 40 字）" value="' + escHtml(curWish) + '">' +
      '<div class="nye-row" style="margin-top:10px"><button type="button" class="nye-btn-act primary" id="nyeReleaseLantern">🏮 施放 2027 祈福天燈</button>' +
      (n.badge2027 ? '<span class="nye-seal">🏅 已獲 2027 跨年徽章</span>' : "") + '</div></div>' + leoHtml;

    const inp = bodyEl.querySelector("#nyeWishInput");
    bodyEl.querySelectorAll("[data-wish]").forEach(ch => {
      ch.onclick = () => {
        inp.value = ch.dataset.wish;
        bodyEl.querySelectorAll("[data-wish]").forEach(x => x.classList.toggle("on", x === ch));
      };
    });
    bodyEl.querySelector("#nyeReleaseLantern").onclick = () => {
      const wish = (inp.value || "").trim() || WISH_PRESETS[0];
      const cur = loadNye();
      cur.wish = wish;
      cur.badge2027 = true;
      cur.lanternCount = (cur.lanternCount | 0) + 1;
      saveNye(cur);
      markDailyAct("fw");
      audio.playLantern();
      const n3 = window.__niumaNye3D;
      if (n3) { n3.spawnSkyLantern(true); n3.launchFireworkBurst("normal"); }
      const unlocked = ensurePetAutoUnlock(true);
      lastLeoCard = { wish, quote: LEO_BLESSINGS[cur.lanternCount % LEO_BLESSINGS.length] };
      toast(unlocked
        ? "🏮 天燈升空！獲得 2027 跨年徽章並解鎖絕版寵物「星光小牛馬」🐾"
        : "🏮 祈福天燈已緩緩升空，願你的 2027 穩健踏實！");
      renderTab();
    };
  }

  function renderPetTab() {
    petCtrl.renderPetTab(bodyEl, hasParticipated(loadNye()));
  }

  function renderCheckinTab() {
    const n = loadNye();
    const td = (today && today()) || tpeDateKey();
    const S = (getS && getS()) || {};
    const act = (n.dailyAct && n.dailyAct[td]) || {};
    const hasFw = !!act.fw;
    const hasGuess = !!(S.guesses && S.guesses[td] && Object.keys(S.guesses[td]).length > 0);
    const hasPet = !!act.pet;
    const checkedToday = (n.streakDays || []).includes(td);
    const count = (n.streakDays || []).length;
    const canCheckIn = !checkedToday && (hasFw || hasGuess || hasPet);

    const daysHtml = [1, 2, 3, 4, 5, 6, 7].map(d =>
      '<div class="nye-day' + (count >= d ? " done" : "") + (d === 3 || d === 7 ? " milestone" : "") + '"><b>D' + d + "</b><span>" +
      (d === 3 ? "🎆金箔" : (d === 7 ? "🐴擺飾" : (count >= d ? "✓" : "+20"))) + "</span></div>"
    ).join("");

    bodyEl.innerHTML =
      '<div class="nye-card gold"><div class="nye-row"><h3>📅 跨年 7 日連簽進度（' + Math.min(7, count) + ' / 7 天）</h3><span class="nye-seal">接軌牛馬排行榜</span></div>' +
      '<p>不另開新榜，維持現有「牛馬排行榜」。每日完成下方任一跨年互動即可簽到累積，滿 3 天解鎖金箔煙火，滿 7 天送限定工位擺飾！</p>' +
      '<div class="nye-days">' + daysHtml + '</div></div>' +
      '<div class="nye-card"><h3>🎯 今日跨年任務（' + td + '）</h3>' +
      '<div class="nye-quest-item' + (hasFw ? " done" : "") + '"><span>' + (hasFw ? "✅" : "⬜") + ' 跨年煙火或祈福天燈</span><button type="button" class="nye-btn-act ghost" style="padding:4px 10px;font-size:.73rem" id="nyeQGoFw">前往</button></div>' +
      '<div class="nye-quest-item' + (hasGuess ? " done" : "") + '"><span>' + (hasGuess ? "✅" : "⬜") + ' 參與當日猜盤互動</span><button type="button" class="nye-btn-act ghost" style="padding:4px 10px;font-size:.73rem" id="nyeQGoGuess">去猜盤</button></div>' +
      '<div class="nye-quest-item' + (hasPet ? " done" : "") + '"><span>' + (hasPet ? "✅" : "⬜") + ' 寵物或休閒互動</span><button type="button" class="nye-btn-act ghost" style="padding:4px 10px;font-size:.73rem" id="nyeQGoPet">找寵物</button></div>' +
      '<div class="nye-row" style="margin-top:12px"><button type="button" class="nye-btn-act primary" id="nyeDoCheckinBtn"' + (checkedToday ? " disabled" : "") + '>' +
      (checkedToday ? "✅ 今日已完成跨年簽到" : (canCheckIn ? "🎁 領取今日跨年簽到（+20 薪水）" : "完成任一任務即可簽到")) + '</button></div></div>' +
      '<div class="nye-card"><h3>🏆 連簽里程碑獎勵</h3>' +
      '<p>• <strong>第 3 天</strong>：解鎖限定「2027 金箔煙火」加成特效＋80 薪水 ' + (n.day3Claimed ? "（✅ 已解鎖）" : "") + '</p>' +
      '<p style="margin-top:4px">• <strong>第 7 天</strong>：解鎖限定「2027 鎏金小馬擺飾」個人工位飾品＋200 薪水 ' + (n.day7Claimed ? "（✅ 已解鎖）" : "") + '</p></div>';

    bodyEl.querySelector("#nyeQGoFw").onclick = () => { activeTab = "fireworks"; renderTab(); };
    bodyEl.querySelector("#nyeQGoPet").onclick = () => { activeTab = "pet"; renderTab(); };
    bodyEl.querySelector("#nyeQGoGuess").onclick = () => { closeHub(); if (openPanel) openPanel("obscreen"); };
    bodyEl.querySelector("#nyeDoCheckinBtn").onclick = () => {
      if (checkedToday) return;
      if (!canCheckIn && !isGM()) {
        toast("先放一朵煙火、猜盤或摸摸寵物，就能領取今日跨年簽到喔！");
        return;
      }
      const cur = loadNye();
      cur.streakDays = Array.isArray(cur.streakDays) ? cur.streakDays : [];
      if (!cur.streakDays.includes(td)) cur.streakDays.push(td);
      let bonus = 20;
      let extraMsg = "";
      if (cur.streakDays.length >= 3 && !cur.day3Claimed) {
        cur.day3Claimed = true; bonus += 80; extraMsg = "＋解鎖「2027 金箔煙火」特效！";
      }
      if (cur.streakDays.length >= 7 && !cur.day7Claimed) {
        cur.day7Claimed = true; bonus += 200;
        if (unlockDeskItem) unlockDeskItem("goldpony2027");
        extraMsg = "＋解鎖「2027 鎏金小馬擺飾」工位飾品！";
      }
      saveNye(cur);
      if (!isGM() && addCoins) addCoins(bonus);
      sync3DState();
      audio.playPetChime(true);
      toast("🎉 跨年連簽第 " + cur.streakDays.length + " 天完成（+" + bonus + " 薪水）" + extraMsg);
      renderTab();
    };
  }

  function renderAcademyTab() {
    const S = (getS && getS()) || {};
    const gifts = (S.xmasBag && (S.xmasBag.gifts | 0)) || 0;
    const showVoucherBanner = gifts > 0 || isGM();
    const bannerHtml = showVoucherBanner
      ? '<div class="nye-vip-banner">✨ 您已持有耶誕禮物・實體培訓受訓折抵憑證（永久有效' + (gifts > 0 ? "・共 " + gifts + " 份" : "・GM 預覽") + "）</div>"
      : "";

    bodyEl.innerHTML =
      bannerHtml +
      '<div class="nye-card gold"><div class="nye-row" style="margin-bottom:6px"><span class="nye-seal">董事長 LEO易凡</span><span class="nye-muted">13 年全職交易觀察家</span></div>' +
      '<h3>經歷與核心交易理念</h3>' +
      '<p>• <strong>13 年全職交易歷程</strong>：親身走過三次完整牛熊轉換，重視市場結構、資金管理與風險控制。</p>' +
      '<p style="margin-top:5px">• <strong>先學會在市場活下來</strong>：對外堅持不帶單、不喊單、不承諾報酬，只分享可反覆驗證的觀察邏輯。</p></div>' +
      '<div class="nye-card"><h3>🏛️ S.T.A.R 史塔財商培訓・學院特色</h3>' +
      '<p>面向台灣交易者的系統化培訓與徒弟陪伴，從基礎盤面結構、布局紀律到實盤心態校正，協助建立屬於自己的交易節奏。</p>' +
      '<p style="margin-top:6px">玩家在遊戲中累積的每日打卡、猜盤與耶誕紀念禮永久憑證，都能直接銜接後續領模型與實體課程了解。</p></div>' +
      '<div class="nye-leo-card"><h3 style="margin:0 0 6px;font-size:.96rem;color:#ffebc0">🎁 免費領取「交易觀察模型」→ 拜師之路</h3>' +
      '<p style="margin:0 0 10px;font-size:.82rem;line-height:1.58;color:#e4ecff">點擊下方按鈕加入官方 LINE（ID：<strong>' + escHtml(LINE_ID) + '</strong>），私訊關鍵字 <strong>「成長」</strong> 即可免費領取交易觀察模型，並可進一步詢問 S.T.A.R 史塔學院課程與拜師門檻。</p>' +
      '<div class="nye-row"><a class="nye-btn-act primary" href="' + escHtml(LINE_ADD) + '" target="_blank" rel="noopener">💬 加入 LINE 私訊「成長」領模型</a><button type="button" class="nye-btn-act ghost" id="nyeOpenXbagBtn">🎁 查看耶誕憑證</button></div>' +
      '<p class="nye-muted" style="margin-top:8px">不帶單、不喊單、不承諾獲利，內容非投資建議。</p></div>';

    const bagBtn = bodyEl.querySelector("#nyeOpenXbagBtn");
    if (bagBtn) bagBtn.onclick = () => { closeHub(); if (openPanel) openPanel("xbag"); };
  }

  const hudBtn = document.getElementById("btnNye2027");
  if (hudBtn) hudBtn.onclick = () => openHub("fireworks");

  let pickBound = false;
  function bind3DPick() {
    sync3DState();
    if (pickBound) return;
    const gl = document.getElementById("gl");
    if (!gl) return;
    pickBound = true;
    let downX = 0, downY = 0;
    gl.addEventListener("pointerdown", (e) => { downX = e.clientX; downY = e.clientY; });
    gl.addEventListener("pointerup", (e) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 10) return;
      const n3 = window.__niumaNye3D;
      if (!n3 || !n3.hitTest) return;
      const hit = n3.hitTest(e.clientX, e.clientY);
      if (hit === "lantern") openHub("lantern");
      else if (hit === "academy") openHub("academy");
      else if (hit === "fireworks") openHub("fireworks");
      else if (hit === "pet") petCtrl.onPet3DTap();
    });
  }

  const api = {
    openTab: openHub, close: closeHub, bind3DPick, sync3DState,
    getWish: () => { const n = loadNye(); return (n && n.wish) || WISH_PRESETS[0]; },
    getPet: () => loadPet(),
    onGuessPlace: () => petCtrl.onGuessPlace(),
    onGuessSettle: (info) => petCtrl.onGuessSettle(info),
    getNye: () => loadNye(),
  };
  window.__niumaNye = api;
  return api;
}

export function getNyeWish() {
  return (window.__niumaNye && window.__niumaNye.getWish && window.__niumaNye.getWish()) || WISH_PRESETS[0];
}
