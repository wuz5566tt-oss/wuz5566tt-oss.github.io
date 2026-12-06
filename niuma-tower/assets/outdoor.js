/* 戶外小開放廣場（本機版）。不寫布局提示、不放 A 股、不自編心法。
   戰報入口只用同網域相對路徑。漲停資料沒接口時明確標「範例」或「資料更新中」。 */

export const OUT_VER = 2;

export const OUT_POS = {
  // 看板／週榜往兩側收，中間留給彩虹路與大門（對齊 18s 進場片空路）
  board: { x: -13.2, y: 1.6, z: 14.5 },
  screen: { x: 13.4, y: 3.6, z: 14.2 },
  fountain: { x: -9.2, y: 0, z: 13.0 },
  mail: { x: 9.4, y: 0, z: 11.2 },
  firework: { x: 0, y: 16, z: 18 },
  spawn: { x: 0, y: 0, z: 13.5 },
  exitStand: { x: 0, y: 0, z: 4.5 },
  doorOut: { x: 0, y: 0, z: 1.2 },
  doorIn: { x: 0, y: 0, z: -2.2 },
  lobbyStand: { x: 0, y: 0, z: -6.6 },
  tower: { x: 0, y: 0, z: -8.2 },
};

// 站位：面向物件（站在預設鏡頭能看到的位置）
export const OUT_SPOTS = {
  obboard: { spot: [-11.0, 14.5], f: [-1, 0], name: '每日戰報公告欄' },
  obscreen: { spot: [11.2, 14.2], f: [1, 0], name: '本週猜盤總榜' },
  ofountain: { spot: [-7.2, 13.2], f: [-1, 0], name: '噴泉心法' },
  omail: { spot: [9.4, 12.6], f: [0, -1], name: '戶外郵筒' },
  ogate: { spot: [0, 13.5], f: [0, -1], name: '戶外廣場' },
  ogate_in: { spot: [0, 4.5], f: [0, -1], name: '走進大樓' },
  ogate_out: { spot: [0, 4.5], f: [0, 1], name: '走回戶外' },
};

export const PATH_DOTS = [
  [0, 0.06, 22],
  [0, 0.06, 13.5],
  [0, 0.06, 4.0],
  [0, 0.06, 1.2],
  [5.5, 0, -3.2],
];

export const ORBIT_CENTER = { x: 0, z: -8.2 };
export const ORBIT_R = 32;
export const ORBIT_DUR = 24;
export const ORBIT_LOOK = { x: 0, y: 26, z: -8 };
export const ORBIT_KEYS = [
  { t: 0.0, x: 0.00, y: 22, z: 23.80 },
  { t: 2.4, x: 18.81, y: 23, z: 17.69 },
  { t: 4.8, x: 30.43, y: 24, z: 1.69 },
  { t: 7.2, x: 30.43, y: 25, z: -18.09 },
  { t: 9.6, x: 18.81, y: 24, z: -34.09 },
  { t: 12.0, x: 0.00, y: 24, z: -40.20 },
  { t: 14.4, x: -18.81, y: 24, z: -34.09 },
  { t: 16.8, x: -30.43, y: 25, z: -18.09 },
  { t: 19.2, x: -30.43, y: 24, z: 1.69 },
  { t: 21.6, x: -18.81, y: 23, z: 17.69 },
  { t: 24.0, x: 0.00, y: 22, z: 23.80 },
];

/** 進場：從大樓正面起鏡，繞大樓完整 360 度回到正面（緩入緩出），再滑降到廣場跟拍位置交給走進大樓。
 *  0–INTRO_A_END：360 度環繞；INTRO_A_END–INTRO_WALK_AT：滑降接角色背後；之後角色走進大廳、交給玩家。 */
export const INTRO_A_END = 10.0;
export const INTRO_B_END = 11.8;
export const INTRO_WALK_AT = 11.8;
export const INTRO_DUR = 11.8;
const IO_C = { x: 0, z: -8.2 };            // 環繞中心＝大樓中心
// 正面近（看得到樓名／跑馬燈／大門），側面與背面拉遠拉高，越過兩側櫻花樹冠；相機低於注視點＝略仰角
const IO_DESK = { rf: 36, yf: 12, lyf: 15, rs: 46, ys: 23, lys: 27 };
const IO_NARROW = { rf: 52, yf: 15, lyf: 19, rs: 58, ys: 28, lys: 31 };
// 交給走進大樓時的跟拍位置（與 playCam 在 spawn 的位置一致：桌機 dist 13／手機 14，pitch 0.45）
const IO_HAND_DESK = { p: [0, 6.8, 25.2], l: [0, 1.6, 13.5] };
const IO_HAND_NARROW = { p: [0, 7.3, 26.1], l: [0, 1.6, 13.5] };
const ioEase = k => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, k)))) / 2;

export function introOrbitDeg(t) { return 360 * ioEase(t / INTRO_A_END); }

export function introCamAt(t, narrow = (typeof innerWidth !== 'undefined' && innerWidth < 900)) {
  const O = narrow ? IO_NARROW : IO_DESK;
  const u = Math.max(0, Math.min(t, INTRO_WALK_AT));
  const orbitPose = (deg) => {
    const a = deg * Math.PI / 180;
    // 正面起：a=0 在 +z（大門前），經右側（+x）→背面→左側→回正面；離開正面後平順拉遠拉高
    const w = 1 - Math.pow((1 + Math.cos(a)) / 2, 3);
    const r = O.rf + (O.rs - O.rf) * w, y = O.yf + (O.ys - O.yf) * w, ly = O.lyf + (O.lys - O.lyf) * w;
    return { x: IO_C.x + r * Math.sin(a), y, z: IO_C.z + r * Math.cos(a), lx: IO_C.x, ly, lz: IO_C.z };
  };
  if (u <= INTRO_A_END) return orbitPose(introOrbitDeg(u));
  const H = narrow ? IO_HAND_NARROW : IO_HAND_DESK;
  const s = orbitPose(360);
  const e = ioEase((u - INTRO_A_END) / (INTRO_WALK_AT - INTRO_A_END));
  const L = (a, b) => a + (b - a) * e;
  return { x: L(s.x, H.p[0]), y: L(s.y, H.p[1]), z: L(s.z, H.p[2]), lx: L(s.lx, H.l[0]), ly: L(s.ly, H.l[1]), lz: L(s.lz, H.l[2]) };
}

export const REPORT_HREF = {
  tw: '/tw-daily-report/',
  us: '/nasdaq-daily-report/',
};

// 尚無真實漲停接口：本機預設為範例，畫面必須標示。不要當成即時資料。
export const LIMIT_UP_PLACEHOLDER = {
  mode: 'sample',
  sample: true,
  notice: '範例畫面，尚無即時漲停資料',
  statusText: '範例',
  items: [{ name: '台積電', code: '2330' }],
};

export function detectFxTier(prefLow) {
  if (prefLow) return 'low';
  try {
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return 'low';
  } catch { /* ignore */ }
  const conn = typeof navigator !== 'undefined' ? navigator.connection : null;
  if (conn && conn.saveData) return 'low';
  const mem = typeof navigator !== 'undefined' ? navigator.deviceMemory : null;
  const desk = typeof matchMedia === 'function' && matchMedia('(pointer:fine)').matches && (typeof innerWidth === 'undefined' || innerWidth >= 900);
  if ((mem && mem <= 2) || !desk && mem && mem <= 4) return 'low';
  if (!desk || (mem && mem <= 4)) return 'mid';
  return 'high';
}

export function fxCounts(tier) {
  const t = tier === 'low' ? 'low' : (tier === 'mid' ? 'mid' : 'high');
  return {
    firework: t === 'high' ? 48 : t === 'mid' ? 24 : 0,
    spray: t === 'high' ? 36 : t === 'mid' ? 16 : 0,
    snow: t === 'high' ? 40 : t === 'mid' ? 16 : 0,
    spark: t === 'high' ? 12 : t === 'mid' ? 6 : 0,
    stars: t === 'high' ? 700 : t === 'mid' ? 280 : 80,
  };
}

/** 只做氣氛，不寫點位。沒有恐慌資料時不假裝恐慌日。 */
export function skyMood(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Shanghai', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now);
  const get = t => (parts.find(p => p.type === t) || {}).value;
  const wd = get('weekday');
  const hm = Number(get('hour')) * 100 + Number(get('minute'));
  if (wd === 'Sat' || wd === 'Sun') return 'close';
  if (hm >= 2100 || hm < 530) return 'night';
  if (hm >= 1600) return 'dusk';
  return 'day';
}

export function orbitAt(t) {
  const dur = ORBIT_DUR;
  let u = t % dur;
  if (u < 0) u += dur;
  const keys = ORBIT_KEYS;
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1].t <= u) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  const span = Math.max(0.0001, b.t - a.t);
  const k = (u - a.t) / span;
  const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, z: a.z + (b.z - a.z) * e };
}

export function isOutdoorPos(p, floorNow) {
  if (floorNow && floorNow !== 'lobby') return false;
  return p.z > 0.8 || Math.abs(p.x) > 8.6 || p.z < -16.8;
}

export function isNearDoor(p) {
  return Math.abs(p.x) <= 2.2 && p.z < 6.5 && p.z > -3.2;
}

export function clampOutdoorAvatar(p) {
  // 外圍
  p.x = Math.max(-36, Math.min(36, p.x));
  p.z = Math.max(-36, Math.min(33, p.z));
  const door = Math.abs(p.x) <= 1.7 && p.z > -3.2 && p.z < 3.8;
  // 大樓第一層腳印（門廊除外）
  const inFoot = Math.abs(p.x) < 9.55 && p.z < 0.35 && p.z > -16.75;
  if (inFoot && !door) {
    if (p.z >= -0.6) {
      // 正門牆：從門廊左右推出，或退回廣場
      if (Math.abs(p.x) <= 1.7) p.z = 0.4;
      else if (p.x > 0) p.x = 9.6;
      else p.x = -9.6;
    } else if (p.z <= -16.2) {
      p.z = -16.8;
    } else if (Math.abs(p.x) > 8.3) {
      p.x = p.x > 0 ? 9.6 : -9.6;
    } else {
      // 已在廳內：沿用大廳邊界，門口可出去
      p.x = Math.max(-7.55, Math.min(7.55, p.x));
      p.z = Math.max(-14.55, Math.min(Math.abs(p.x) <= 1.7 ? 0.4 : -0.95, p.z));
    }
  } else if (!door && p.z <= -0.5 && Math.abs(p.x) <= 8.3 && p.z > -16.5) {
    p.x = Math.max(-7.55, Math.min(7.55, p.x));
    p.z = Math.max(-14.55, Math.min(Math.abs(p.x) <= 1.7 ? 0.4 : -0.95, p.z));
  }
  return p;
}

export function routeOutdoor(from, target, hub) {
  const pts = [];
  const srcOut = isOutdoorPos(from);
  const dstOut = isOutdoorPos(target);
  const doorOut = { x: 0, y: 0, z: 4.5 };
  const doorMid = { x: 0, y: 0, z: 1.2 };
  const doorIn = { x: 0, y: 0, z: -2.4 };
  const push = o => pts.push(o);
  if (srcOut && !dstOut) {
    if (from.z > 6 || Math.abs(from.x) > 3) push(doorOut);
    push(doorMid);
    push(doorIn);
    if (hub && Math.hypot(target.x - hub.x, target.z - hub.z) > 2) push({ x: hub.x, y: 0, z: hub.z });
  } else if (!srcOut && dstOut) {
    if (hub && Math.hypot(from.x - hub.x, from.z - hub.z) > 2) push({ x: hub.x, y: 0, z: hub.z });
    push(doorIn);
    push(doorMid);
    push(doorOut);
  } else if (!srcOut && !dstOut) {
    if (hub && Math.hypot(from.x - target.x, from.z - target.z) > 3.6 && Math.hypot(from.x - hub.x, from.z - hub.z) > 1) {
      push({ x: hub.x, y: 0, z: hub.z });
    }
  } else {
    // 戶外繞樓：直線會撞大樓時，改走正面或側邊
    if (crossesBuilding(from, target)) {
      if (from.z > 0 && target.z > 0) {
        /* 都在正面，直線通常沒問題 */
      } else {
        const side = (from.x + target.x) >= 0 ? 14 : -14;
        if (from.z < 2) push({ x: side, y: 0, z: Math.max(from.z, 2) });
        push({ x: side, y: 0, z: 6 });
        if (target.z < 2) push({ x: side, y: 0, z: 2 });
      }
    }
  }
  push({ x: target.x, y: 0, z: target.z });
  return pts;
}

function crossesBuilding(a, b) {
  // 粗判：線段是否穿過大樓腳印
  const steps = 8;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
    const door = Math.abs(x) <= 1.7 && z > -3.2 && z < 3.8;
    if (!door && Math.abs(x) < 9.55 && z < 0.35 && z > -16.75) return true;
  }
  return false;
}

/* ---------- 噴泉三張生存課卡（原文，卡3標題用「恐慌時再看有價資產」） ---------- */
export const FOUNTAIN_CARDS = [
  {
    id: 'sv1',
    title: '學交易是學生存',
    lead: '學交易首先是為了活下來、保住本金。再大的公司也可能倒；單押一檔，出事時風險要自己全部扛。有價資產指分散後還能留下來的一籃子，例如元大台灣50（0050）追蹤台灣市值前 50 大公司；指數會把出問題的公司換掉再走下去。',
    example: '真實例子：美國第四大投資銀行雷曼兄弟（Lehman Brothers）在 2008/9/15 申請破產，股票隨後幾乎歸零並下市。',
    quiz: [
      { q: '學交易首先要學會？', options: ['保住本金、活得久', '每天賺到錢', '押對一檔就翻倍'], a: 0, explain: '活得久才有後面的路。' },
      { q: '元大台灣50（0050）比較像？', options: ['單一公司股票', '一籃子大型公司的指數資產', '保證不跌的產品'], a: 1, explain: '一次持有多家公司，仍會跟著大盤跌，不是保本。' },
      { q: '雷曼兄弟破產，主要說明什麼？', options: ['大公司絕對不會倒', '銀行股都不能碰', '再大的公司也可能倒，單押可能歸零'], a: 2, explain: '公司出事時，單押一檔的風險要自己全部扛。' },
    ],
  },
  {
    id: 'sv2',
    title: '平時靠紀律',
    lead: '紀律是平時就把該做的事做完：每天來看戰報、不追單日暴漲、不因單日大跌就打亂計畫。它是重複的習慣，不是心情好或市場熱鬧才做。',
    example: '真實例子：2026/11/23 輝達（NVDA）單日大漲 31.48%，隔天 11/24 收跌 5.86%。',
    quiz: [
      { q: '「平時靠紀律」最接近？', options: ['每天按計畫做該做的事，不追高', '每天都要買賣', '看到大漲就追'], a: 0, explain: '紀律是固定流程，不是每天都要布局。' },
      { q: '輝達（NVDA）單日大漲之後，隔天可能怎樣？', options: ['一定繼續漲', '也可能快速回吐', '不會再跌'], a: 1, explain: '單日暴漲後波動常常很大，隔天回吐並不罕見，不保證獲利。' },
      { q: '單日大漲時，最不該做的是？', options: ['先看完當天發生什麼', '對照自己的計畫', '二話不說追進去'], a: 2, explain: '追高是情緒，不是紀律。' },
    ],
  },
  {
    id: 'sv3',
    title: '恐慌時再看有價資產',
    lead: '市場恐慌說明「今天壓力很大」，不是「明天一定反彈」，也不是「現在一定要布局」的訊號。VIX 恐慌指數（^VIX）和恐懼與貪婪指數是溫度計，不是布局指令。恐慌時「去認識」分散後的有價資產，不是叫你當下買進，也不保證那時買會賺。',
    example: '真實例子：2026/11/25 加權指數收 38,195.43，跌 1,926.92 點（-4.80%），上市上漲 39 家、下跌 1,033 家，46 家跌停。同日 VIX 收 28.29，盤中最高 34.95；CNN 恐懼與貪婪指數為 15，屬於極度恐懼。',
    quiz: [
      { q: '2026/11/25 加權指數跌了多少？', options: ['4.80%', '10%', '平盤'], a: 0, explain: '當天收 38,195.43，跌 4.80%。個股跌停是 10%，跟大盤不是同一回事。' },
      { q: '市場恐慌或恐懼與貪婪指數處在極度恐懼，應該怎樣理解？', options: ['明天一定大漲', '市場很緊張，不是反彈或布局的保證', '一定要立刻滿倉'], a: 1, explain: '恐慌是溫度，不是下一步的保證。' },
      { q: '「恐慌時再看有價資產」的意思是？', options: ['大跌日保證買了會賺', '現在就必須布局', '先認識分散後的資產，不把恐慌當成立刻買賣的指令'], a: 2, explain: '這是觀念，不是布局訊號，也不保證獲利。' },
    ],
  },
];

const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function boardPanelHTML() {
  const tw = REPORT_HREF.tw, us = REPORT_HREF.us;
  return `<section class="od-panel" aria-label="每日戰報公告欄">
    <p class="od-lead">廣場公告欄只放台股與美股每日戰報入口。數字由戰報頁帶入，這裡不編造點位。抓不到時顯示「資料更新中」。不放其他市場。非投資建議。</p>
    <div class="od-report">
      <div class="od-report__row">
        <b>台股加權指數</b>
        <span class="od-wait">資料更新中</span>
        <a class="btn primary" href="${tw}" target="_blank" rel="noopener">看台股戰報</a>
      </div>
      <div class="od-report__row">
        <b>那斯達克綜合指數（^IXIC）</b>
        <span class="od-wait">資料更新中</span>
        <a class="btn primary" href="${us}" target="_blank" rel="noopener">看美股戰報</a>
      </div>
    </div>
    <p class="note">休市時請在戰報頁查看「休市・上一個交易日」與日期。僅供學習，非投資建議。</p>
  </section>`;
}

export function fountainPanelHTML() {
  const cards = FOUNTAIN_CARDS.map((c, i) => {
    const qs = c.quiz.map((q, qi) => `<div class="od-q" data-card="${c.id}" data-q="${qi}">
      <p><b>Q${qi + 1}</b> ${esc(q.q)}</p>
      <div class="od-opts">${q.options.map((o, oi) => `<button type="button" class="btn ghost sm" data-opt="${oi}">${esc(o)}</button>`).join('')}</div>
      <p class="od-explain note" hidden></p>
    </div>`).join('');
    return `<article class="card od-card" data-cid="${c.id}">
      <header><small>生存課 ${i + 1}／3</small><h3>${esc(c.title)}</h3></header>
      <p class="od-ban">這不是布局指令</p>
      <p>${esc(c.lead)}</p>
      <p class="note">${esc(c.example)}</p>
      ${qs}
    </article>`;
  }).join('');
  return `<section class="od-panel" aria-label="噴泉心法">
    <p class="od-lead">噴泉心法已開啟。三張都是生存課原文，寫的是觀念，不保證獲利。僅供學習，非投資建議。</p>
    ${cards}
    <p class="note">第一張知識卡的領取與獎勵仍在接引櫃台，這裡只供閱讀，不會另發薪水。</p>
  </section>`;
}

export function bindFountainQuiz(el) {
  const map = Object.fromEntries(FOUNTAIN_CARDS.map(c => [c.id, c]));
  el.querySelectorAll('.od-q').forEach(row => {
    const card = map[row.dataset.card], q = card && card.quiz[+row.dataset.q];
    if (!q) return;
    const explain = row.querySelector('.od-explain');
    row.querySelectorAll('[data-opt]').forEach(btn => {
      btn.onclick = () => {
        if (row.dataset.done) return;
        row.dataset.done = '1';
        const pick = +btn.dataset.opt;
        row.querySelectorAll('[data-opt]').forEach(b => {
          b.disabled = true;
          if (+b.dataset.opt === q.a) b.classList.add('od-ok');
        });
        if (pick !== q.a) btn.classList.add('od-bad');
        explain.hidden = false;
        explain.textContent = (pick === q.a ? '答對。' : '再看一次。') + q.explain;
      };
    });
  });
}

export function fireworkCaptionHTML(state) {
  if (!state || state.mode === 'none' || state.mode === 'missing') {
    return `<div class="od-fw-cap"><b>資料更新中</b><small>非投資建議</small></div>`;
  }
  const items = (state.items || []).map(it => `${it.name}（${it.code}）`).join('、');
  const tag = state.sample ? '範例畫面，尚無即時漲停資料' : (state.statusText || '');
  return `<div class="od-fw-cap od-fw-cap--on">
    <b>${state.sample ? '範例・台股漲停氣氛' : '台股漲停氣氛'}</b>
    <span>${items || '—'}</span>
    <small>${tag}　可配台積電（2330）漲停板套裝　非投資建議</small>
  </div>`;
}

export function limitUpState() {
  // 沒有真實接口：回傳占位範例，呼叫端必須在畫面標示「範例」。
  return { ...LIMIT_UP_PLACEHOLDER, items: LIMIT_UP_PLACEHOLDER.items.slice() };
}

const SKY_PAL = {
  day: { top: 0x6ea4d8, mid: 0x9fc4e8, hor: 0xf3d2a8, fog: 0xb9cce0, hemi: 0xcfe4ff, moon: 0xfff4d8, moonI: 0.35, exp: 1.12 },
  dusk: { top: 0x1a1540, mid: 0x4a2a5a, hor: 0xc26a4a, fog: 0x2a1830, hemi: 0xc9a088, moon: 0xffd0a0, moonI: 0.55, exp: 1.02 },
  night: { top: 0x01030a, mid: 0x0b1238, hor: 0x2a1d55, fog: 0x0a1030, hemi: 0x7088cc, moon: 0xa8c4ff, moonI: 0.9, exp: 1.05 },
  close: { top: 0x141824, mid: 0x2a3348, hor: 0x5a6478, fog: 0x1a2030, hemi: 0x8a96aa, moon: 0xd0d8e8, moonI: 0.45, exp: 0.98 },
  panic: { top: 0x0a0610, mid: 0x1a1020, hor: 0x3a2030, fog: 0x140c14, hemi: 0x887080, moon: 0xc8a090, moonI: 0.4, exp: 0.92 },
};

export function skyPalette(mood) { return SKY_PAL[mood] || SKY_PAL.night; }

export function pathStepForGo(go, avatar, floorNow) {
  // 一次只亮當前這一步。室內任務把路指到門口再進接引／打卡。
  if (floorNow && floorNow !== 'lobby') return -1;
  const z = avatar ? avatar.z : 13.5;
  const indoor = go === 'guide' || go === 'checkin' || go === 'mynm' || go === 'directory' || go === 'honor' || go === 'hr';
  const lift = go === 'guess' || go === 'reports' || go === 'weekboard' || go === 'leader' || go === 'ac_gate' || go === 'target';
  if (go === 'omail' || go === 'checkin') {
    if (z > 8) return 2; // 往雨遮／郵筒
    return 2;
  }
  if (go === 'ofountain') return 0;
  if (go === 'obboard' || go === 'obscreen') return 1;
  if (indoor || lift) {
    if (z > 16) return 0;
    if (z > 8) return 1;
    if (z > 2.2) return 2;
    if (z > 0.2) return 3;
    return 4;
  }
  return z > 8 ? 1 : 2;
}

/* ---------- 建立 3D 物件 ---------- */
export function installOutdoor(ctx) {
  const {
    THREE, keep, std, glow, box, cyl, plane, textTex, canvasTex, C, FONT,
    streetClassic, hitBoxes, boxGeo, hitMat, floorsLobby,
  } = ctx;

  const group = new THREE.Group();
  group.name = 'outdoorPlaza';
  streetClassic.add(group);

  const mats = {
    stone: std(0x1a2438, { metalness: .55, roughness: .4 }),
    metal: std(0x1b2440, { metalness: .85, roughness: .28 }),
    gold: std(0xd9a441, { metalness: 1, roughness: .3, envMapIntensity: 1 }),
    water: keep(new THREE.MeshStandardMaterial({ color: 0x1a6a88, metalness: .7, roughness: .15, transparent: true, opacity: .82, envMapIntensity: .8 })),
  };
  const cyan = glow(C.cyan, 1.8);
  const goldG = glow(C.gold, 1.6);
  const redG = glow(0xff5468, 1.7);

  // 繞樓步道（不改既有廣場地磚、金牛、看板）
  {
    const ring = new THREE.Mesh(keep(new THREE.RingGeometry(13.2, 18.5, 48)), std(0x0b1222, { metalness: .35, roughness: .55 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.01, -8.2);
    group.add(ring);
    const edge = new THREE.Mesh(keep(new THREE.RingGeometry(18.4, 18.7, 48)), cyan);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(0, 0.02, -8.2);
    group.add(edge);
  }

  function hit(id, x, y, z, sx, sy, sz) {
    const hb = new THREE.Mesh(boxGeo, hitMat);
    hb.scale.set(sx, sy, sz);
    hb.position.set(x, y, z);
    hb.userData.zone = id;
    hb.userData.fg = floorsLobby;
    hb.userData.outdoor = true;
    hb.userData.active = true;
    group.add(hb);
    hitBoxes.push(hb);
    return hb;
  }

  // 公告欄
  const board = new THREE.Group(); board.name = 'obboard'; board.position.set(OUT_POS.board.x, 0, OUT_POS.board.z); board.rotation.y = Math.PI / 2; group.add(board);
  box(.16, 3.2, .16, mats.metal, -1.7, 1.6, 0, board);
  box(.16, 3.2, .16, mats.metal, 1.7, 1.6, 0, board);
  box(3.8, .12, .2, mats.gold, 0, 3.15, 0, board);
  const boardTex = canvasTex(1024, 640, g => drawBoardTex(g, 1024, 640, FONT));
  plane(3.7, 2.35, boardTex, 0, 1.7, 0.08, board);
  box(3.9, 2.5, .08, mats.stone, 0, 1.7, 0, board);
  hit('obboard', OUT_POS.board.x + 1.6, 1.5, OUT_POS.board.z, 3.2, 3.2, 2.8);

  // 大螢幕
  const screen = new THREE.Group(); screen.name = 'obscreen'; screen.position.set(OUT_POS.screen.x, 0, OUT_POS.screen.z); screen.rotation.y = -Math.PI / 2; group.add(screen);
  box(.3, 5.2, .3, mats.metal, -2.9, 2.6, 0, screen);
  box(.3, 5.2, .3, mats.metal, 2.9, 2.6, 0, screen);
  box(6.2, .16, .3, goldG, 0, 5.3, 0, screen);
  const screenTex = canvasTex(1024, 576, g => drawScreenTex(g, 1024, 576, FONT, '還沒有人上榜'));
  plane(5.9, 3.3, screenTex, 0, 3.5, 0.1, screen);
  box(6.05, 3.45, .1, mats.stone, 0, 3.5, 0, screen);
  hit('obscreen', OUT_POS.screen.x - 1.8, 2.4, OUT_POS.screen.z, 3.4, 4.6, 3.2);

  // 噴泉
  const ftn = new THREE.Group(); ftn.name = 'ofountain'; ftn.position.set(OUT_POS.fountain.x, 0, OUT_POS.fountain.z); group.add(ftn);
  cyl(2.2, 2.3, .28, 24, mats.stone, 0, .14, 0, ftn);
  cyl(1.85, 1.85, .16, 24, mats.gold, 0, .28, 0, ftn);
  const pond = new THREE.Mesh(keep(new THREE.CircleGeometry(1.7, 24)), mats.water);
  pond.rotation.x = -Math.PI / 2; pond.position.y = .32; ftn.add(pond);
  cyl(.22, .28, .9, 12, mats.stone, 0, .7, 0, ftn);
  cyl(.55, .55, .08, 16, goldG, 0, 1.12, 0, ftn);
  const ftnSign = textTex(['噴泉心法', '生存課三張・已開啟'], { w: 1024, h: 320, size: 96, color: '#ffe3a0', border: '#3ef2ff' });
  plane(2.6, .8, ftnSign, 0, 2.25, 0.55, ftn);
  hit('ofountain', OUT_POS.fountain.x, 1.2, OUT_POS.fountain.z, 4.2, 3.2, 4.2);

  // 郵筒（加大、加底座，預設鏡頭從角色後方也能一眼看到）
  const mail = new THREE.Group(); mail.name = 'omail'; mail.position.set(OUT_POS.mail.x, 0, OUT_POS.mail.z); group.add(mail);
  cyl(.5, .5, .14, 16, mats.gold, 0, .07, 0, mail);
  box(.95, 1.55, .72, std(0x8a1c28, { metalness: .4, roughness: .38 }), 0, .95, 0, mail);
  box(1.08, .16, .84, redG, 0, 1.78, 0, mail);
  box(.48, .14, .14, mats.metal, 0, 1.32, .40, mail);
  cyl(.07, .07, .55, 8, mats.metal, 0, 2.14, 0, mail);
  const mailSign = textTex(['戶外郵筒', '每日打卡'], { w: 768, h: 320, size: 92, color: '#ffe3a0', border: '#ff5468' });
  plane(1.45, .6, mailSign, 0, 2.52, 0.40, mail);
  hit('omail', OUT_POS.mail.x, 1.2, OUT_POS.mail.z, 2.8, 3.4, 2.8);

  // 門口可點進門（不放「走進大樓」立體字牌，避免廣場／大門視線壓住大廳目錄）
  hit('ogate_in', 0, 1.2, 4.5, 4.4, 3, 3.2);

  // 發光小路加強點（沿既有步道中線，不另做固體擋路）
  const pathDots = [];
  PATH_DOTS.forEach((p, i) => {
    if (i === PATH_DOTS.length - 1) return; // 接引站在廳內，點由既有光環負責
    const m = new THREE.Mesh(keep(new THREE.RingGeometry(.28, .4, 24)), keep(new THREE.MeshBasicMaterial({ color: C.cyan, transparent: true, opacity: .15, depthWrite: false })));
    m.rotation.x = -Math.PI / 2;
    m.position.set(p[0], 0.07, p[2]);
    m.userData.idx = i;
    group.add(m);
    pathDots.push(m);
  });

  // 粒子
  const fw = makePoints(48, 0xff8a9a);
  fw.mesh.position.set(OUT_POS.firework.x, OUT_POS.firework.y, OUT_POS.firework.z);
  group.add(fw.mesh);
  const spray = makePoints(36, 0x9fe8ff);
  spray.mesh.position.set(OUT_POS.fountain.x, 1.2, OUT_POS.fountain.z);
  group.add(spray.mesh);
  const snow = makePoints(40, 0xe8f0ff);
  snow.mesh.position.set(0, 10, 10);
  group.add(snow.mesh);

  function makePoints(n, color) {
    const pos = new Float32Array(n * 3);
    const vel = [];
    for (let i = 0; i < n; i++) {
      pos[i * 3] = 0; pos[i * 3 + 1] = 0; pos[i * 3 + 2] = 0;
      vel.push({ x: 0, y: 0, z: 0, t: Math.random() });
    }
    const geo = keep(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = keep(new THREE.PointsMaterial({ color, size: 0.18, transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending }));
    const mesh = new THREE.Points(geo, mat);
    mesh.visible = false;
    return { mesh, geo, pos, vel, n, mat };
  }

  let tier = 'high', mood = 'night', pathStep = 1, fwOn = false, low = false, acc = 0;
  const st = { tier, mood, pathStep, fwOn, low, sampleFw: true };

  function applyTier(t, lowMotion) {
    tier = t;
    low = !!lowMotion || t === 'low';
    const c = fxCounts(low ? 'low' : t);
    fw.mesh.visible = !low && fwOn && c.firework > 0;
    spray.mesh.visible = !low && c.spray > 0;
    snow.mesh.visible = !low && mood === 'close' && c.snow > 0;
    const starN = c.stars;
    if (ctx.starPoints && ctx.starPoints.geometry) {
      const tot = ctx.starPoints.geometry.getAttribute('position').count;
      ctx.starPoints.geometry.setDrawRange(0, Math.min(tot, starN));
    }
    pathDots.forEach(d => { d.visible = true; });
  }

  function applySky(m, bag) {
    mood = m === 'dusk' ? 'dusk' : (SKY_PAL[m] ? m : 'night');
    const pal = skyPalette(mood);
    if (bag && bag.skyMat && bag.skyMat.uniforms) {
      const u = bag.skyMat.uniforms;
      if (u.top) u.top.value.setHex(pal.top);
      if (u.mid) u.mid.value.setHex(pal.mid);
      if (u.hor) u.hor.value.setHex(pal.hor);
    }
    if (bag && bag.fog) bag.fog.color.setHex(pal.fog);
    if (bag && bag.hemi) bag.hemi.color.setHex(pal.hemi);
    if (bag && bag.moon) {
      bag.moon.color.setHex(pal.moon);
      bag.moon.intensity = pal.moonI;
    }
    if (bag && bag.renderer && pal.exp) bag.renderer.toneMappingExposure = pal.exp;
    snow.mesh.visible = !low && mood === 'close' && fxCounts(tier).snow > 0;
  }

  function setPathStep(i) { pathStep = i | 0; }

  function setFireworks(on) {
    fwOn = !!on && !low && fxCounts(tier).firework > 0;
    fw.mesh.visible = fwOn;
  }

  function tick(dt, tAll) {
    acc += dt;
    const stepOk = acc >= 1 / 30;
    if (!stepOk) {
      // 小路光點仍可 60；大面積粒子最多約 30fps
    } else acc -= 1 / 30;
    pathDots.forEach(d => {
      const on = pathStep === d.userData.idx && !low;
      d.material.opacity = on ? (0.45 + Math.sin(tAll * 4) * 0.3) : 0.1;
      const s = on ? 1.15 + Math.sin(tAll * 3) * 0.12 : 1;
      d.scale.setScalar(s);
    });
    if (!stepOk || low) return;
    const c = fxCounts(tier);
    if (fwOn && c.firework > 0) {
      const n = Math.min(fw.n, c.firework);
      for (let i = 0; i < n; i++) {
        const v = fw.vel[i];
        v.t -= dt;
        if (v.t <= 0) {
          const a = Math.random() * Math.PI * 2, k = 1.2 + Math.random() * 3.2;
          v.x = Math.cos(a) * k; v.y = 1.5 + Math.random() * 3.5; v.z = Math.sin(a) * k; v.t = 0.9 + Math.random() * 0.8;
          fw.pos[i * 3] = 0; fw.pos[i * 3 + 1] = 0; fw.pos[i * 3 + 2] = 0;
        } else {
          v.y -= 4.2 * dt;
          fw.pos[i * 3] += v.x * dt;
          fw.pos[i * 3 + 1] += v.y * dt;
          fw.pos[i * 3 + 2] += v.z * dt;
        }
      }
      fw.geo.attributes.position.needsUpdate = true;
      fw.mesh.geometry.setDrawRange(0, n);
    }
    if (spray.mesh.visible && c.spray > 0) {
      const n = Math.min(spray.n, c.spray);
      for (let i = 0; i < n; i++) {
        const v = spray.vel[i];
        v.t -= dt;
        if (v.t <= 0) {
          const a = Math.random() * Math.PI * 2, r = Math.random() * .25;
          v.x = Math.cos(a) * r; v.y = 1.6 + Math.random() * 1.4; v.z = Math.sin(a) * r; v.t = 0.7 + Math.random() * .5;
          spray.pos[i * 3] = 0; spray.pos[i * 3 + 1] = 0; spray.pos[i * 3 + 2] = 0;
        } else {
          v.y -= 3.6 * dt;
          spray.pos[i * 3] += v.x * dt;
          spray.pos[i * 3 + 1] += v.y * dt;
          spray.pos[i * 3 + 2] += v.z * dt;
        }
      }
      spray.geo.attributes.position.needsUpdate = true;
      spray.mesh.geometry.setDrawRange(0, n);
    }
    if (snow.mesh.visible && c.snow > 0) {
      const n = Math.min(snow.n, c.snow);
      for (let i = 0; i < n; i++) {
        snow.pos[i * 3] = ((i * 17) % 80) - 40 + Math.sin(tAll * 0.3 + i) * 2;
        snow.pos[i * 3 + 1] = 16 - ((tAll * (0.8 + (i % 5) * 0.12) + i * 1.7) % 16);
        snow.pos[i * 3 + 2] = ((i * 13) % 60) - 10;
      }
      snow.geo.attributes.position.needsUpdate = true;
      snow.mesh.geometry.setDrawRange(0, n);
    }
    pond.material.opacity = 0.72 + Math.sin(tAll * 1.4) * 0.06;
  }

  function updateScreen(lines) {
    const g = screenTex._g, w = 1024, h = 576;
    drawScreenTex(g, w, h, FONT, null, lines);
    screenTex.needsUpdate = true;
  }

  return {
    group, boardTex, screenTex, st,
    applyTier, applySky, setPathStep, setFireworks, tick, updateScreen, pathDots,
  };
}

function drawBoardTex(g, w, h, FONT) {
  g.fillStyle = '#07101e'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#3ef2ff'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 70px ${FONT}`; g.fillStyle = '#ffe3a0'; g.shadowColor = '#ffc85a'; g.shadowBlur = 16;
  g.fillText('每日戰報', w / 2, 90); g.shadowBlur = 0;
  g.font = `800 40px ${FONT}`; g.fillStyle = '#9ff4ff';
  g.fillText('台股加權指數', w / 2, 200);
  g.font = `700 32px ${FONT}`; g.fillStyle = '#c9d6ea';
  g.fillText('資料更新中', w / 2, 255);
  g.font = `800 40px ${FONT}`; g.fillStyle = '#9ff4ff';
  g.fillText('那斯達克綜合指數（^IXIC）', w / 2, 360);
  g.font = `700 32px ${FONT}`; g.fillStyle = '#c9d6ea';
  g.fillText('資料更新中', w / 2, 415);
  g.font = `700 26px ${FONT}`; g.fillStyle = '#8fa3c4';
  g.fillText('非投資建議　不放其他市場', w / 2, 530);
}

function drawScreenTex(g, w, h, FONT, empty, lines) {
  g.fillStyle = '#060c1c'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#ffc85a'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 64px ${FONT}`; g.fillStyle = '#ffe3a0'; g.shadowColor = '#ffc85a'; g.shadowBlur = 14;
  g.fillText('本週猜盤總榜', w / 2, 80); g.shadowBlur = 0;
  g.font = `700 28px ${FONT}`; g.fillStyle = '#9fdcff';
  g.fillText('與 2 樓、4 樓同一張榜', w / 2, 140);
  if (lines && lines.length) {
    g.textAlign = 'left';
    lines.slice(0, 6).forEach((row, i) => {
      g.font = `800 32px ${FONT}`; g.fillStyle = row.me ? '#ffe3a0' : '#e8eef8';
      g.fillText(row, 80, 210 + i * 48);
    });
  } else {
    g.font = `800 48px ${FONT}`; g.fillStyle = '#c9d6ea';
    g.fillText(empty || '還沒有人上榜', w / 2, 300);
  }
  g.textAlign = 'center';
  g.font = `700 24px ${FONT}`; g.fillStyle = '#8fa3c4';
  g.fillText('非投資建議', w / 2, 520);
}
