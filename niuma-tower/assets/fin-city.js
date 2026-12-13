/* 金融城街景（本機預覽）：濕亮花崗岩大道、多層次金融天際線＋發光招牌、立體高架橋、上班族 NPC 與車流。
   全部掛在 beauty 的 dressing（戶外才顯示，進大樓自動隱藏）。招牌只寫名稱，不放任何股價／漲跌／代號。 */
import * as THREE from 'three';

export function installFinCity({ dressing, high, mid, fxU, streetClassic }) {
  const root = new THREE.Group(); root.name = 'finCity';
  dressing.add(root);
  const ticks = [];
  let seed = 913;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const dm = new THREE.Object3D();
  const cv = (w, h, draw, srgb = true) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4; return t;
  };
  const glowMat = (hex, k = 1) => { const m = new THREE.MeshBasicMaterial({ color: hex, fog: true }); m.color.multiplyScalar(k); return m; };

  /* ---------- 1) 濕亮花崗岩：地磚貼圖＋水窪粗糙度＋夕陽／路燈閃光 ---------- */
  const tileTex = cv(512, 512, (g, w, h) => {
    g.fillStyle = '#6d6862'; g.fillRect(0, 0, w, h);
    const n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const l = 36 + rnd() * 14, hue = 28 + rnd() * 14;
      g.fillStyle = 'hsl(' + hue + ',8%,' + l + '%)'; g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
      for (let k = 0; k < 260; k++) { const a = rnd(); g.fillStyle = a > .5 ? 'rgba(255,240,220,' + (rnd() * .16) + ')' : 'rgba(20,16,14,' + (rnd() * .2) + ')'; g.fillRect(i * s + rnd() * s, j * s + rnd() * s, 1.6, 1.6); }
    }
    g.strokeStyle = 'rgba(18,14,12,.85)'; g.lineWidth = 3;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
  });
  tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping;
  const roadTex = cv(512, 512, (g, w, h) => {
    g.fillStyle = '#2b2a2e'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 4000; k++) { g.fillStyle = 'rgba(' + (rnd() > .5 ? '255,235,210' : '0,0,0') + ',' + (rnd() * .12) + ')'; g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); }
    g.fillStyle = 'rgba(240,214,150,.85)'; g.fillRect(0, h * .5 - 4, w, 8);   // 中央雙黃（香檳金）
    g.fillStyle = 'rgba(235,235,235,.75)';
    for (let x = 0; x < w; x += 128) { g.fillRect(x, h * .25 - 3, 64, 6); g.fillRect(x, h * .75 - 3, 64, 6); }
    g.fillRect(0, 6, w, 5); g.fillRect(0, h - 11, w, 5);
  });
  roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping;
  const wetTex = cv(256, 256, (g, w, h) => {
    g.fillStyle = 'rgb(150,150,150)'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 26; k++) {
      const x = rnd() * w, y = rnd() * h, r = 10 + rnd() * 34;
      for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        gr.addColorStop(0, 'rgb(78,78,78)'); gr.addColorStop(.7, 'rgb(100,100,100)'); gr.addColorStop(1, 'rgba(150,150,150,0)');
        g.fillStyle = gr; g.beginPath(); g.ellipse(x + ox, y + oy, r * 1.6, r, 0, 0, 6.283); g.fill();
      }
    }
  }, false);
  wetTex.wrapS = wetTex.wrapT = THREE.RepeatWrapping;
  const wetPatch = (m, key) => {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uSunV = fxU.uSunV; sh.uniforms.uGT = fxU.uTime;
      sh.fragmentShader = 'uniform vec3 uSunV; uniform float uGT;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', ' {\n' +
        ' vec3 Vv = normalize(vViewPosition); vec3 Hh = normalize(normalize(uSunV) + Vv);\n' +
        ' float nh = max(dot(normalize(normal), Hh), 0.0); float wet = 1.0 - clamp(roughnessFactor * 1.6, 0.0, 1.0);\n' +
        ' outgoingLight += vec3(1.0, 0.72, 0.42) * (pow(nh, 600.0) * 2.6 + pow(nh, 60.0) * 0.16) * (0.35 + wet);\n' +
        ' outgoingLight = mix(outgoingLight, outgoingLight * vec3(0.86, 0.84, 0.88), wet * 0.25);\n' +
        ' }\n #include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => key;
    return m;
  };
  const wetMat = (map, rx, ry, key) => {
    const mp = map.clone(); mp.needsUpdate = true; mp.repeat.set(rx, ry);
    const rm = wetTex.clone(); rm.needsUpdate = true; rm.repeat.set(rx / 2.3, ry / 2.3);
    return wetPatch(new THREE.MeshStandardMaterial({ map: mp, roughnessMap: rm, roughness: 0.55, metalness: 0.32, envMapIntensity: 1.6 }), key);
  };

  // 大道：x -78..78，z 50..64（人行道 50–53／61–64，車道 53–61）；彩帶與荷塘止於 z≈50
  const BZ = 57, BX = 78;
  const deckBase = new THREE.Mesh(new THREE.BoxGeometry(BX * 2, 0.5, 14.6), new THREE.MeshStandardMaterial({ color: 0x3a342f, roughness: .7, metalness: .1 }));
  deckBase.position.set(0, 0.0, BZ); root.add(deckBase);
  const walkMat = wetMat(tileTex, BX * 2 / 3, 1, 'fcWetTile');
  const roadSheen = cv(8, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgb(150,150,150)'); gr.addColorStop(.25, 'rgb(105,105,105)'); gr.addColorStop(.5, 'rgb(135,135,135)'); gr.addColorStop(.75, 'rgb(105,105,105)'); gr.addColorStop(1, 'rgb(150,150,150)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false);
  const roadMat = (() => { const mp = roadTex.clone(); mp.needsUpdate = true; mp.repeat.set(BX * 2 / 9, 1); return wetPatch(new THREE.MeshStandardMaterial({ map: mp, roughnessMap: roadSheen, roughness: 0.5, metalness: 0.2, envMapIntensity: 1.3 }), 'fcCleanRoad'); })();
  const pl = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = high; root.add(m); return m; };
  pl(BX * 2, 3.1, walkMat, 0, 0.26, 51.55);
  pl(BX * 2, 3.1, walkMat, 0, 0.26, 62.45);
  pl(BX * 2, 8, roadMat, 0, 0.255, BZ);
  // 路緣金邊
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xc9a25a, metalness: .9, roughness: .3 });
  [53.05, 60.95, 50.05, 63.95].forEach((z) => { const c = new THREE.Mesh(new THREE.BoxGeometry(BX * 2, 0.12, 0.14), curbMat); c.position.set(0, 0.3, z); root.add(c); });

  // 南側（水岸側）石材欄牆：欄牆本體＋金屬壓頂＋暖光帶＋壁柱
  {
    const stone = new THREE.MeshStandardMaterial({ color: 0x6d6459, roughness: .55, metalness: .25, envMapIntensity: 1.2 });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(BX * 2, 1.9, 0.5), stone); wall.position.set(0, 0.0, 64.1); root.add(wall);
    const capW = new THREE.Mesh(new THREE.BoxGeometry(BX * 2 + 0.2, 0.12, 0.78), curbMat); capW.position.set(0, 1.0, 64.1); root.add(capW);
    const lineW = new THREE.Mesh(new THREE.BoxGeometry(BX * 2, 0.06, 0.05), glowMat(0xffd28a, 1.8)); lineW.position.set(0, 0.62, 63.84); root.add(lineW);
    const np = Math.floor(BX * 2 / 7) + 1;
    const pil = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 1.55, 0.95), stone, np);
    const pcap = new THREE.InstancedMesh(new THREE.BoxGeometry(1.0, 0.1, 1.15), curbMat, np);
    for (let i = 0; i < np; i++) { const x = -BX + i * 7; dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.position.set(x, 0.3, 64.1); dm.updateMatrix(); pil.setMatrixAt(i, dm.matrix); dm.position.set(x, 1.12, 64.1); dm.updateMatrix(); pcap.setMatrixAt(i, dm.matrix); }
    root.add(pil, pcap);
  }
  // 繞樓步道也換成濕亮花崗岩
  if (streetClassic) streetClassic.traverse((o) => {
    if (o.isMesh && o.geometry && o.geometry.type === 'RingGeometry' && o.geometry.parameters && Math.abs(o.geometry.parameters.innerRadius - 13.2) < 0.01) {
      const m = wetMat(tileTex, 14, 14, 'fcWetRing'); o.material = m;
    }
  });

  // 路燈（instanced）：桿、燈籠、地面倒影光池
  const lampXs = []; for (let x = -70; x <= 70; x += 7) lampXs.push(x);
  const lampSpots = []; lampXs.forEach((x) => { lampSpots.push([x, 50.55]); lampSpots.push([x + 3.5, 63.45]); });
  {
    const n = lampSpots.length;
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.11, 4.6, 8), new THREE.MeshStandardMaterial({ color: 0x2a2622, metalness: .8, roughness: .35 }), n);
    const arm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), curbMat, n);
    const lan = new THREE.InstancedMesh(new THREE.SphereGeometry(0.26, 14, 10), glowMat(0xffd59a, 2.2), n);
    const pool = new THREE.InstancedMesh(new THREE.CircleGeometry(1.9, 24), new THREE.MeshBasicMaterial({
      map: cv(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,205,140,.9)'); gr.addColorStop(.4, 'rgba(255,170,90,.35)'); gr.addColorStop(1, 'rgba(255,150,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }),
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), n);
    lampSpots.forEach(([x, z], i) => {
      const s = z < BZ ? 1 : -1;
      dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1);
      dm.position.set(x, 2.55, z); dm.updateMatrix(); pole.setMatrixAt(i, dm.matrix);
      dm.position.set(x, 4.8, z + s * 0.4); dm.rotation.set(0, Math.PI / 2, 0); dm.updateMatrix(); arm.setMatrixAt(i, dm.matrix);
      dm.rotation.set(0, 0, 0); dm.position.set(x, 4.62, z + s * 0.8); dm.updateMatrix(); lan.setMatrixAt(i, dm.matrix);
      dm.rotation.set(-Math.PI / 2, 0, 0); dm.position.set(x, 0.28, z + s * 1.2); dm.updateMatrix(); pool.setMatrixAt(i, dm.matrix);
    });
    pool.renderOrder = 2;
    const reflTex = cv(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,190,110,0)'); gr.addColorStop(.5, 'rgba(255,205,140,.55)'); gr.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, w, h); });
    const refl = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.1, 6.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: reflTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), n);
    lampSpots.forEach(([x, z], i) => { dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.position.set(x + (z < BZ ? 0.4 : -0.4), 0.272, BZ + (z < BZ ? -0.2 : 0.2)); dm.updateMatrix(); refl.setMatrixAt(i, dm.matrix); });
    refl.renderOrder = 2; root.add(refl);
    [pole, arm, lan, pool].forEach((m) => root.add(m));
  }

  /* ---------- 2) 金融天際線：玻璃帷幕窗格（instanced＋依尺寸重複 UV）、樓冠燈、招牌 ---------- */
  const winTex = (pal) => cv(256, 256, (g, w, h) => {
    g.fillStyle = '#0d1420'; g.fillRect(0, 0, w, h);
    const n = 8, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const lit = rnd();
      const c = pal[(rnd() * pal.length) | 0];
      g.fillStyle = lit > .3 ? c : 'rgba(40,52,70,1)';
      g.globalAlpha = lit > .3 ? (.55 + rnd() * .45) : 1;
      g.fillRect(i * s + 3, j * s + 4, s - 6, s - 9);
      g.globalAlpha = 1;
    }
  });
  const pals = [
    ['#ffb45a', '#ffc978', '#ffa648'],          // 暖琥珀
    ['#f3d9a4', '#ffe7b8', '#e8c88a'],          // 香檳金
    ['#cfe8ff', '#e6f3ff', '#b6d8f5'],          // 暮色青白辦公室
  ];
  const towerBox = new THREE.BoxGeometry(1, 1, 1); towerBox.translate(0, 0.5, 0);
  const towerMats = pals.map((p, k) => {
    const m = new THREE.MeshStandardMaterial({ color: [0x3a3a48, 0x40404a, 0x2e3a4c][k], metalness: .75, roughness: .22, emissive: 0xffffff, emissiveMap: winTex(p), emissiveIntensity: high ? 1.2 : 1.05, envMapIntensity: 1.25 });
    m.emissiveMap.wrapS = m.emissiveMap.wrapT = THREE.RepeatWrapping;
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#if defined(USE_INSTANCING) && defined(USE_EMISSIVEMAP)\n' +
        ' vec3 fcS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));\n' +
        ' vec2 fcR = vec2((abs(normal.x) > 0.5 ? fcS.z : fcS.x) / 9.0, fcS.y / 12.0);\n' +
        ' if (abs(normal.y) > 0.5) fcR = vec2(0.0);\n vEmissiveMapUv *= fcR;\n#endif');
    };
    m.customProgramCacheKey = () => 'fcTower' + k;
    return m;
  });
  const towers = [[], [], []];   // [x,z,w,d,h,rotY]
  const crowns = [];
  const signSpots = [];
  const C0 = { x: 0, z: -8 };
  const sunAng = Math.atan2(-0.53, -0.85);
  const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  // 外圈三層環（避開正前方＝大道區、避開夕陽方位保留地平線）
  [[82, 24, 34, 60], [100, 30, 46, 80], [124, 40, 60, 105]].forEach(([r, hMin, hMax, gapDeg], ring) => {
    const n = ring === 0 ? 22 : ring === 1 ? 26 : 30;
    for (let i = 0; i < n; i++) {
      const a = (i + (ring % 2) * .5) / n * Math.PI * 2 + (rnd() - .5) * .08;
      if (angDiff(a, 0) < gapDeg * Math.PI / 180) continue;
      if (angDiff(a, sunAng) < (ring === 2 ? 0.30 : 0.24)) continue;
      const rr = r + (rnd() - .5) * 8;
      const x = C0.x + Math.sin(a) * rr, z = C0.z + Math.cos(a) * rr;
      const w = 7 + rnd() * 7, d = 7 + rnd() * 6, h = hMin + rnd() * (hMax - hMin);
      const k = (rnd() * 3) | 0;
      towers[k].push([x, z, w, d, h, a]);
      crowns.push([x, z, w, d, h, a, k]);
      if (ring < 2) signSpots.push([x, z, w, d, h, a]);
    }
  });
  // 大道後方第一排中高層商辦（面向廣場）
  for (let x = -66; x <= 66; x += 12) {
    if (Math.abs(x) < 24 || (x > 20 && x < 46)) continue;   // 中段留空：大道正對大樓的視線廊道
    const w = 9 + rnd() * 2, d = 10 + rnd() * 4, h = 14 + rnd() * 20, z = 72 + rnd() * 3;
    const k = (rnd() * 3) | 0; towers[k].push([x, z, w, d, h, 0]); crowns.push([x, z, w, d, h, 0, k]);
  }
  // 高架橋路線（左側塔群 → 掠過中景水面上空 → 右轉橫跨金融大道 → 沒入右側門戶塔）
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-108, 15, 8), new THREE.Vector3(-80, 15.5, 22), new THREE.Vector3(-52, 17, 32), new THREE.Vector3(-24, 19, 38),
    new THREE.Vector3(0, 19.5, 40), new THREE.Vector3(14, 19, 41.5), new THREE.Vector3(26, 18, 46), new THREE.Vector3(32, 16.5, 56),
    new THREE.Vector3(31, 15.4, 66), new THREE.Vector3(28, 14.8, 73)], false, 'centripetal');
  const viaSamples = []; for (let i = 0; i <= 80; i++) viaSamples.push(curve.getPointAt(i / 80));
  const nearVia = (x, z) => viaSamples.some((q) => Math.hypot(q.x - x, q.z - z) < 14);
  for (let k = 0; k < 3; k++) towers[k] = towers[k].filter((t) => !nearVia(t[0], t[1]));
  for (let i = crowns.length - 1; i >= 0; i--) if (nearVia(crowns[i][0], crowns[i][1])) crowns.splice(i, 1);
  for (let i = signSpots.length - 1; i >= 0; i--) if (nearVia(signSpots[i][0], signSpots[i][1])) signSpots.splice(i, 1);
  [[-112, 8, 16, 16, 50], [27, 82, 15, 16, 42]].forEach(([x, z, w, d, h]) => { towers[1].push([x, z, w, d, h, 0]); crowns.push([x, z, w, d, h, 0, 1]); signSpots.unshift([x, z, w, d, h, 0]); });
  towers.forEach((list, k) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(towerBox, towerMats[k], list.length);
    list.forEach(([x, z, w, d, h, a], i) => { dm.position.set(x, -1.6, z); dm.rotation.set(0, a, 0); dm.scale.set(w, h + 1.6, d); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); });
    im.name = 'fcTowers' + k; root.add(im);
  });
  {
    const all = towers.flat(); const n = all.length;
    const plinth = new THREE.InstancedMesh(towerBox, new THREE.MeshStandardMaterial({ color: 0x4b453e, metalness: .35, roughness: .5, envMapIntensity: 1.1 }), n);
    const trim = new THREE.InstancedMesh(towerBox, glowMat(0xffd28a, 1.5), n);
    all.forEach(([x, z, w, d, h, a], i) => {
      dm.rotation.set(0, a, 0); dm.position.set(x, -0.9, z); dm.scale.set(w * 1.14, 2.1, d * 1.14); dm.updateMatrix(); plinth.setMatrixAt(i, dm.matrix);
      dm.position.set(x, 1.2, z); dm.scale.set(w * 1.17, 0.12, d * 1.17); dm.updateMatrix(); trim.setMatrixAt(i, dm.matrix);
    });
    root.add(plinth, trim);
  }
  // 樓冠燈帶＋退縮頂層＋尖塔
  {
    const n = crowns.length;
    const band = new THREE.InstancedMesh(towerBox, glowMat(0xffd28a, 1.6), n);
    const top = new THREE.InstancedMesh(towerBox, new THREE.MeshStandardMaterial({ color: 0x2c2a30, metalness: .85, roughness: .3, envMapIntensity: 1.2 }), n);
    const spire = new THREE.InstancedMesh(new THREE.ConeGeometry(0.35, 1, 6).translate(0, 0.5, 0), glowMat(0xfff0d0, 1.4), n);
    crowns.forEach(([x, z, w, d, h, a, k], i) => {
      dm.rotation.set(0, a, 0);
      dm.position.set(x, h, z); dm.scale.set(w * 1.02, 0.45, d * 1.02); dm.updateMatrix(); band.setMatrixAt(i, dm.matrix);
      dm.position.set(x, h + 0.45, z); dm.scale.set(w * .62, 2.4 + (i % 3), d * .62); dm.updateMatrix(); top.setMatrixAt(i, dm.matrix);
      const sh = i % 3 === 0 ? 7 + (i % 5) : 0.001;
      dm.position.set(x, h + 2.85 + (i % 3), z); dm.scale.set(1, sh, 1); dm.updateMatrix(); spire.setMatrixAt(i, dm.matrix);
    });
    [band, top, spire].forEach((m) => root.add(m));
  }
  // 發光招牌（CanvasTexture；只寫名稱）
  const SIGNS = ['牛馬金融中心', 'STAR 財商', 'BULL PLAZA', 'CAPITAL TOWER', 'WEALTH HUB', '牛馬金融中心', 'STAR 財商', 'BULL PLAZA'];
  const signTex = (txt, gold) => cv(1024, 256, (g, w, h) => {
    g.fillStyle = 'rgba(14,12,18,0.92)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = gold ? '#e8c27a' : '#bfe3ff'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
    g.font = '700 ' + (/[A-Z]/.test(txt[0]) ? 132 : 140) + 'px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = gold ? '#ffb85a' : '#9fd8ff'; g.shadowBlur = 26;
    g.fillStyle = gold ? '#ffe3a6' : '#eaf6ff'; g.fillText(txt, w / 2, h / 2 + 6);
    g.shadowBlur = 0; g.fillText(txt, w / 2, h / 2 + 6);
  });
  const signMats = SIGNS.slice(0, 5).map((s, i) => { const m = new THREE.MeshBasicMaterial({ map: signTex(s, i % 2 === 0), fog: true }); m.color.setScalar(1.35); return m; });
  const signGeo = new THREE.PlaneGeometry(1, 0.25);
  signSpots.slice(0, high ? 14 : 9).forEach(([x, z, w, d, h, a], i) => {
    const m = new THREE.Mesh(signGeo, signMats[i % 5]);
    const sw = Math.min(w, d) * 1.05;
    m.scale.set(sw, sw, 1);
    // 面向中心：放在樓頂朝內那面
    const dx = C0.x - x, dz = C0.z - z, L = Math.hypot(dx, dz);
    m.position.set(x + dx / L * (d / 2 + 0.25), h - sw * 0.18, z + dz / L * (d / 2 + 0.25));
    m.lookAt(C0.x, h - sw * 0.18, C0.z);
    root.add(m);
  });
  // 第一排商辦立面招牌（朝廣場）＋大道上方門楣
  towers.flat().filter((t) => t[2] > 0 && t[1] > 68 && t[1] < 80).forEach((t, i) => {
    const m = new THREE.Mesh(signGeo, signMats[(i + 2) % 5]);
    m.scale.set(t[2] * 0.9, t[2] * 0.9, 1);
    m.position.set(t[0], Math.min(t[4] - 2.2, 9 + (i % 3) * 2.5), t[1] - t[3] / 2 - 0.2);
    m.rotation.y = Math.PI; root.add(m);
  });

  /* ---------- 立體高架橋：多線道寬橋面、箱型鋼梁＋肋板、實心護欄＋暖金光帶、門架燈拱、雙柱橋墩 ---------- */
  const VN = high ? 320 : 220, VL = curve.getLength();
  const frames = [];
  for (let i = 0; i <= VN; i++) { const u = i / VN, p = curve.getPointAt(u), t = curve.getTangentAt(u), L = Math.hypot(t.x, t.z) || 1; frames.push({ p, sx: t.z / L, sz: -t.x / L, d: u * VL, yaw: Math.atan2(-t.z / L, t.x / L) }); }
  const sweep = (prof, closed = false, uvLen = 10, vSpan = 1) => {
    const pos = [], uv = [], idx = [], nseg = closed ? prof.length : prof.length - 1; let base = 0;
    for (let k = 0; k < nseg; k++) {
      const a2 = prof[k], b2 = prof[(k + 1) % prof.length];
      for (let i = 0; i <= VN; i++) {
        const f = frames[i];
        pos.push(f.p.x + f.sx * a2[0], f.p.y + a2[1], f.p.z + f.sz * a2[0], f.p.x + f.sx * b2[0], f.p.y + b2[1], f.p.z + f.sz * b2[0]);
        uv.push(f.d / uvLen, 0, f.d / uvLen, vSpan);
        if (i < VN) { const q = base + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      }
      base += (VN + 1) * 2;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const HW = 5.2;
  const girderM = new THREE.MeshStandardMaterial({ color: 0x6d717c, metalness: .85, roughness: .3, side: THREE.DoubleSide, envMapIntensity: 1.3 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x2c2f37, metalness: .8, roughness: .35, envMapIntensity: 1.1 });
  const wallM = new THREE.MeshStandardMaterial({ color: 0x8a857c, metalness: .5, roughness: .42, side: THREE.DoubleSide, envMapIntensity: 1.2 });
  const viaGlow = glowMat(0xffd48a, 2.4); viaGlow.side = THREE.DoubleSide;
  const deckTex = cv(512, 256, (g, w, h) => {
    g.fillStyle = '#2d2c31'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 5000; k++) { g.fillStyle = 'rgba(' + (rnd() > .5 ? '255,235,210' : '0,0,0') + ',' + (rnd() * .1) + ')'; g.fillRect(rnd() * w, rnd() * h, 1.4, 1.4); }
    g.fillStyle = 'rgba(240,214,150,.9)'; g.fillRect(0, h * .5 - 6, w, 3); g.fillRect(0, h * .5 + 3, w, 3);
    g.fillStyle = 'rgba(240,240,240,.8)'; g.fillRect(0, h * .06 - 3, w, 6); g.fillRect(0, h * .94 - 3, w, 6);
    for (const v of [.28, .72]) for (let x = 0; x < w; x += 256) g.fillRect(x, h * v - 3, 120, 6);
  });
  deckTex.wrapS = deckTex.wrapT = THREE.RepeatWrapping;
  const deckM = new THREE.MeshStandardMaterial({ map: deckTex, roughness: .5, metalness: .22, side: THREE.DoubleSide, envMapIntensity: 1.2 });
  const addSweep = (prof, mat, closed, uvLen, name) => { const m = new THREE.Mesh(sweep(prof, closed, uvLen), mat); m.name = name || 'fcVia'; m.frustumCulled = false; root.add(m); return m; };
  addSweep([[-HW, 0], [HW, 0]], deckM, false, 16, 'fcViaDeck');
  addSweep([[-5.7, -0.05], [5.7, -0.05], [4.6, -2.6], [-4.6, -2.6]], girderM, true, 10, 'fcViaGirder');
  for (const sg of [-1, 1]) {
    addSweep([[sg * 4.9, 0], [sg * 5.7, 0], [sg * 5.7, 0.9], [sg * 4.9, 0.9]], wallM, true, 10);
    addSweep([[sg * 4.95, 0.928], [sg * 5.65, 0.928]], viaGlow, false, 10);          // 護欄頂暖金光帶
    addSweep([[sg * 4.88, 0.28], [sg * 4.88, 0.52]], viaGlow, false, 10);            // 護欄內側底光
    addSweep([[sg * 5.24, -1.18], [sg * 5.18, -1.42]], viaGlow, false, 10);          // 梁側光帶
    addSweep([[sg * 4.7, -2.62], [sg * 4.0, -2.62]], viaGlow, false, 10);            // 梁底洗牆光
  }
  // 肋板
  {
    const ribIdx = []; for (let d = 3; d < VL - 3; d += 5) ribIdx.push(Math.round(d / VL * VN));
    const rib = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), darkSteel, ribIdx.length);
    ribIdx.forEach((fi, i) => { const f = frames[fi]; dm.position.set(f.p.x, f.p.y - 1.3, f.p.z); dm.rotation.set(0, f.yaw, 0); dm.scale.set(0.55, 2.5, 11.0); dm.updateMatrix(); rib.setMatrixAt(i, dm.matrix); });
    rib.frustumCulled = false; root.add(rib);
    // 門架燈拱
    const archIdx = []; for (let d = 14; d < VL - 12; d += 26) archIdx.push(Math.round(d / VL * VN));
    const n = archIdx.length;
    const post = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), girderM, n * 2);
    const beam = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), girderM, n);
    const lampB = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), glowMat(0xfff0d0, 2.6), n);
    archIdx.forEach((fi, i) => {
      const f = frames[fi]; dm.rotation.set(0, f.yaw, 0);
      for (const [j, sg] of [[0, -1], [1, 1]]) { dm.position.set(f.p.x + f.sx * sg * 5.3, f.p.y + 2.8, f.p.z + f.sz * sg * 5.3); dm.scale.set(0.5, 5.6, 0.5); dm.updateMatrix(); post.setMatrixAt(i * 2 + j, dm.matrix); }
      dm.position.set(f.p.x, f.p.y + 5.6, f.p.z); dm.scale.set(0.6, 0.55, 11.4); dm.updateMatrix(); beam.setMatrixAt(i, dm.matrix);
      dm.position.set(f.p.x, f.p.y + 5.25, f.p.z); dm.scale.set(0.22, 0.1, 9.4); dm.updateMatrix(); lampB.setMatrixAt(i, dm.matrix);
    });
    [post, beam, lampB].forEach((m) => { m.frustumCulled = false; root.add(m); });
    // 雙柱橋墩
    const piers = [];
    for (let d = 12; d < VL - 8; d += 15) {
      const f = frames[Math.round(d / VL * VN)];
      if (f.p.z > 47 && f.p.z < 67 && f.p.x > 8) continue;
      if (Math.abs(f.p.x) < 19 && f.p.z < 44) continue;
      piers.push(f);
    }
    const col = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.8, 1.0, 1, 14).translate(0, 0.5, 0), girderM, piers.length * 2);
    const cap = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), darkSteel, piers.length);
    const collar = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.1, 1.1, 0.14, 14), glowMat(0xffc874, 1.7), piers.length * 2);
    piers.forEach((f, i) => {
      dm.rotation.set(0, f.yaw, 0);
      for (const [j, sg] of [[0, -1], [1, 1]]) {
        const cx = f.p.x + f.sx * sg * 3.2, cz = f.p.z + f.sz * sg * 3.2, top = f.p.y - 3.7;
        dm.position.set(cx, -0.7, cz); dm.scale.set(1, top + 0.7, 1); dm.updateMatrix(); col.setMatrixAt(i * 2 + j, dm.matrix);
        dm.position.set(cx, 0.9, cz); dm.scale.set(1, 1, 1); dm.updateMatrix(); collar.setMatrixAt(i * 2 + j, dm.matrix);
      }
      dm.position.set(f.p.x, f.p.y - 3.15, f.p.z); dm.scale.set(2.0, 1.1, 11.2); dm.updateMatrix(); cap.setMatrixAt(i, dm.matrix);
    });
    [col, cap, collar].forEach((m) => { m.frustumCulled = false; root.add(m); });
  }
  // 流光：橋面兩車道與大道車道上的光軌
  const streakTex = cv(512, 32, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let k = 0; k < 7; k++) { const x = rnd() * w, L = 50 + rnd() * 150; const gr = g.createLinearGradient(x, 0, x + L, 0); gr.addColorStop(0, 'rgba(255,200,120,0)'); gr.addColorStop(.85, 'rgba(255,232,185,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, h * .3, L, h * .4); }
  });
  streakTex.wrapS = streakTex.wrapT = THREE.RepeatWrapping;
  const streakTex2 = streakTex.clone(); streakTex2.needsUpdate = true;
  const mkStreak = (tex) => new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const sm1 = addSweep([[1.3, 0.05], [3.9, 0.05]], mkStreak(streakTex), false, 40, 'fcViaStreak1');
  const sm2 = addSweep([[-3.9, 0.05], [-1.3, 0.05]], mkStreak(streakTex2), false, 40, 'fcViaStreak2');
  sm1.renderOrder = sm2.renderOrder = 4;
  const roadStreak = new THREE.MeshBasicMaterial({ map: streakTex.clone(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  roadStreak.map.needsUpdate = true; roadStreak.map.repeat.set(10, 1);
  const rs1 = pl(BX * 2, 0.5, roadStreak, 0, 0.27, 55.0); const rs2 = pl(BX * 2, 0.5, roadStreak, 0, 0.27, 59.0);
  rs1.renderOrder = rs2.renderOrder = 3;
  ticks.push((t) => { streakTex.offset.x = -t * 0.6; streakTex2.offset.x = t * 0.6; roadStreak.map.offset.x = -t * 0.12; });

  /* ---------- 3) 車流（instanced）：大道雙向＋高架橋兩線道各向 ---------- */
  const nB = high ? 8 : 5, nV = high ? 6 : 4;       // 大道車數；高架橋每向車數
  const cars = [], palC = [0x1c1e24, 0xe8e4dc, 0x6b1f2a, 0x22344f, 0xb79a6a, 0x3c3f45, 0xd8d2c4, 0x2a4a3e];
  for (let i = 0; i < nB; i++) cars.push({ onVia: false, dir: i % 2 ? -1 : 1, u: (i >> 1) / Math.ceil(nB / 2) + rnd() * 0.08, sp: 0.05 * (0.8 + rnd() * 0.4), col: palC[i % 8], sc: 1 });
  for (const dir of [1, -1]) for (let k = 0; k < nV; k++) cars.push({ onVia: true, dir, u: k / nV + rnd() * 0.06, sp: 0.045 * (0.85 + rnd() * 0.3), col: palC[(k * 3 + (dir > 0 ? 0 : 5)) % 8], sc: 2.0 });
  const carsN = cars.length;
  const carParts = [
    { geo: new THREE.BoxGeometry(3.7, 0.62, 1.7), mat: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .8, roughness: .25, envMapIntensity: 1.4 }), off: [0, 0.55, 0] },
    { geo: new THREE.BoxGeometry(2.0, 0.55, 1.5), mat: new THREE.MeshStandardMaterial({ color: 0x121821, metalness: .9, roughness: .1, envMapIntensity: 1.6 }), off: [-0.2, 1.1, 0] },
    { geo: new THREE.BoxGeometry(0.1, 0.2, 1.5), mat: glowMat(0xfff4dc, 3.2), off: [1.86, 0.62, 0] },
    { geo: new THREE.BoxGeometry(0.1, 0.18, 1.5), mat: glowMat(0xff2a4a, 2.4), off: [-1.86, 0.66, 0] },
    { geo: new THREE.CylinderGeometry(0.34, 0.34, 1.76, 12).rotateX(Math.PI / 2), mat: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: .6 }), off: [1.15, 0.3, 0] },
    { geo: new THREE.CylinderGeometry(0.34, 0.34, 1.76, 12).rotateX(Math.PI / 2), mat: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: .6 }), off: [-1.15, 0.3, 0] },
  ];
  const beamTex = cv(256, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,240,210,.8)'); gr.addColorStop(1, 'rgba(255,230,190,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, h * .38); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(0, h * .62); g.fill(); });
  carParts.push({ geo: new THREE.PlaneGeometry(6, 2.4).rotateX(-Math.PI / 2), mat: new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), off: [4.9, 0.05, 0] });
  const tailTex = cv(256, 32, (g, w, h) => { const gr = g.createLinearGradient(w, 0, 0, 0); gr.addColorStop(0, 'rgba(255,60,90,.9)'); gr.addColorStop(.4, 'rgba(255,120,90,.45)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(0, h * .3, w, h * .4); });
  carParts.push({ geo: new THREE.PlaneGeometry(8, 0.5).rotateX(-Math.PI / 2), mat: new THREE.MeshBasicMaterial({ map: tailTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), off: [-6.0, 0.12, 0] });
  const carIMs = carParts.map((p) => { const im = new THREE.InstancedMesh(p.geo, p.mat, carsN); im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(im); return im; });
  { const c = new THREE.Color(); cars.forEach((car, i) => { c.set(car.col); carIMs[0].setColorAt(i, c); }); carIMs[0].instanceColor.needsUpdate = true; }
  const mBase = new THREE.Matrix4(), mOff = new THREE.Matrix4(), mOut = new THREE.Matrix4();
  const vT = new THREE.Vector3();
  function carPose(car, out) {
    if (car.onVia) {
      const A = car.dir > 0 ? car.u : 1 - car.u;
      const p = curve.getPointAt(A); curve.getTangentAt(A, vT);
      const L = Math.hypot(vT.x, vT.z) || 1, sx = vT.z / L, sz = -vT.x / L, lane = car.dir > 0 ? 2.6 : -2.6;
      out.position.set(p.x + sx * lane, p.y + 0.04, p.z + sz * lane);
      out.rotation.set(0, Math.atan2(-vT.z * car.dir, vT.x * car.dir), 0);
    } else {
      const x = -BX + 4 + (BX * 2 - 8) * (car.dir > 0 ? car.u : 1 - car.u);
      out.position.set(x, 0.26, car.dir > 0 ? 55.0 : 59.0); out.rotation.set(0, car.dir > 0 ? 0 : Math.PI, 0);
    }
    out.scale.setScalar(car.sc); out.updateMatrix();
  }
  ticks.push((t, dt) => {
    cars.forEach((car, i) => {
      car.u = (car.u + dt * car.sp * (car.onVia ? 200 / VL : 1)) % 1;
      carPose(car, dm); mBase.copy(dm.matrix);
      carParts.forEach((p, k) => { mOff.makeTranslation(p.off[0], p.off[1], p.off[2]); mOut.multiplyMatrices(mBase, mOff); carIMs[k].setMatrixAt(i, mOut); });
    });
    carIMs.forEach((im) => { im.instanceMatrix.needsUpdate = true; });
  });

  /* ---------- 上班族 NPC：沿兩側人行道來回散步（遠離大門、出生點與互動物件） ---------- */
  const npcN = high ? 12 : 8;
  const skin = new THREE.MeshStandardMaterial({ color: 0xf0c9a4, roughness: .6 });
  const hairM = new THREE.MeshStandardMaterial({ color: 0x2a201c, roughness: .7 });
  const pantM = new THREE.MeshStandardMaterial({ color: 0x23252b, roughness: .7 });
  const shoeM = new THREE.MeshStandardMaterial({ color: 0x15130f, roughness: .5, metalness: .2 });
  const coats = [0x2f3a4f, 0x8a6b4a, 0x5a2a32, 0x3b3f44, 0xc2ad8c, 0x1f2a3a, 0x6e7468, 0x8c3b2e].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: .55 }));
  const scarfs = [0xd23a3a, 0xe8d6b0, 0x2f5f8a, 0xc9a25a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: .6 }));
  const caseM = new THREE.MeshStandardMaterial({ color: 0x4a3020, roughness: .45, metalness: .2 });
  const cupM = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: .5 });
  const G = {
    torso: new THREE.CylinderGeometry(0.27, 0.34, 0.95, 12).translate(0, -0.475, 0),
    head: new THREE.SphereGeometry(0.21, 16, 12),
    hair: new THREE.SphereGeometry(0.222, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    leg: new THREE.CylinderGeometry(0.085, 0.075, 0.82, 8).translate(0, -0.41, 0),
    shoe: new THREE.BoxGeometry(0.14, 0.09, 0.26),
    arm: new THREE.CylinderGeometry(0.07, 0.065, 0.7, 8).translate(0, -0.35, 0),
    scarf: new THREE.TorusGeometry(0.17, 0.06, 8, 16).rotateX(Math.PI / 2),
    bcase: new THREE.BoxGeometry(0.1, 0.3, 0.42),
    cup: new THREE.CylinderGeometry(0.055, 0.045, 0.16, 10),
  };
  const npcs = [];
  for (let i = 0; i < npcN; i++) {
    const g = new THREE.Group(); g.name = 'fcCommuter';
    const s = 1.1 + rnd() * 0.12;
    g.scale.setScalar(s);
    const hip = 0.86;
    const torso = new THREE.Mesh(G.torso, coats[i % coats.length]); torso.position.y = hip + 0.95; g.add(torso);
    const head = new THREE.Mesh(G.head, skin); head.position.y = hip + 1.17; g.add(head);
    const hair = new THREE.Mesh(G.hair, hairM); hair.position.y = hip + 1.19; hair.rotation.x = -0.25; g.add(hair);
    const sc = new THREE.Mesh(G.scarf, scarfs[i % scarfs.length]); sc.position.y = hip + 0.93; g.add(sc);
    const legs = [-1, 1].map((sd) => { const L = new THREE.Group(); L.position.set(0, hip, sd * 0.12); const m = new THREE.Mesh(G.leg, pantM); L.add(m); const sh = new THREE.Mesh(G.shoe, shoeM); sh.position.set(0.05, -0.83, 0); sh.rotation.y = Math.PI / 2; L.add(sh); g.add(L); return L; });
    const arms = [-1, 1].map((sd) => { const A = new THREE.Group(); A.position.set(0, hip + 0.88, sd * 0.33); A.add(new THREE.Mesh(G.arm, coats[i % coats.length])); g.add(A); return A; });
    if (i % 2 === 0) { const b = new THREE.Mesh(G.bcase, caseM); b.position.set(0, -0.78, 0); arms[1].add(b); }
    else { const c = new THREE.Mesh(G.cup, cupM); c.position.set(0.08, -0.72, 0); arms[0].add(c); arms[0].rotation.z = 0; }
    // 腿用 x 軸擺動 → 要讓角色前進方向為 +x，腿繞 z 軸擺
    const side = i % 2 === 0 ? 51.6 : 62.4;
    const lane = side + (rnd() - .5) * 1.2;
    const x0 = -60 + rnd() * 120;
    const d = { g, legs, arms, lane, x: x0, dir: rnd() > .5 ? 1 : -1, sp: 1.0 + rnd() * 0.5, ph: rnd() * 6.28, lo: -66, hi: 66 };
    g.position.set(d.x, 0.26, lane);
    root.add(g); npcs.push(d);
  }
  ticks.push((t, dt) => {
    npcs.forEach((d) => {
      d.x += d.dir * d.sp * dt;
      if (d.x > d.hi) { d.x = d.hi; d.dir = -1; } else if (d.x < d.lo) { d.x = d.lo; d.dir = 1; }
      d.ph += dt * d.sp * 5.2;
      const sw = Math.sin(d.ph);
      d.g.position.set(d.x, 0.26 + Math.abs(Math.cos(d.ph)) * 0.05, d.lane);
      d.g.rotation.y = d.dir > 0 ? 0 : Math.PI;
      d.legs[0].rotation.z = sw * 0.5; d.legs[1].rotation.z = -sw * 0.5;
      d.arms[0].rotation.z = -sw * 0.35; d.arms[1].rotation.z = sw * 0.3;
    });
  });

  let last = -1;
  function tick(tAll) {
    const dt = last < 0 ? 0.016 : Math.min(0.1, Math.max(0, tAll - last)); last = tAll;
    if (!root.visible || !dressing.visible) return;
    for (const f of ticks) f(tAll, dt);
  }
  tick(0); last = -1;
  return { group: root, tick, info: () => ({ viaLen: Math.round(VL), towers: towers.reduce((a, l) => a + l.length, 0), cars: cars.length, npcs: npcs.length, lamps: lampSpots.length }) };
}
