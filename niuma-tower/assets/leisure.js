/* 《牛馬交易上班日》五項休閒娛樂系統（純免費資源：Three.js 程序化物件／Canvas 2D／Web Audio 合成／localStorage）
   符合規則：不寫真實姓名、不用 SMC、不承諾獲利、不碰 A 股、不寫進場改寫布局、GM 版嚴格只看不寫入 Supabase。 */
import * as THREE from 'three';

const STORE_KEY = 'niuma-leisure-v1';
const LINE_MODEL_URL = 'https://line.me/ti/p/CBQvM2N2qf';

function tpeDayKey(now = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  } catch {
    const t = new Date(now.getTime() + 8 * 3600e3);
    return t.getUTCFullYear() + '-' + String(t.getUTCMonth() + 1).padStart(2, '0') + '-' + String(t.getUTCDate()).padStart(2, '0');
  }
}

/* ---------- 1. Web Audio API 輕量療癒音效合成（純瀏覽器內建、免音檔） ---------- */
class LeisureAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  ensure() {
    if (this.muted) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    } catch {
      return null;
    }
  }
  tone(freq, dur, type = 'sine', vol = 0.08, delay = 0, freqEnd = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }
  playWaterDrop() {
    this.tone(520, 0.14, 'sine', 0.09, 0, 880);
    this.tone(740, 0.18, 'sine', 0.05, 0.09, 1080);
  }
  playCatch(rare) {
    if (rare) {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.09, i * 0.07));
    } else {
      [440, 554.37, 659.25].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.07, i * 0.06));
    }
  }
  playCoffeePour() {
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const len = Math.floor(ctx.sampleRate * 0.45);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(950, ctx.currentTime);
      filt.frequency.linearRampToValueAtTime(1650, ctx.currentTime + 0.45);
      const g = ctx.createGain();
      g.gain.value = 0.055;
      src.connect(filt); filt.connect(g); g.connect(ctx.destination);
      src.start();
    } catch {}
    // 杯盤輕響
    this.tone(1760, 0.12, 'sine', 0.05, 0.36, 1680);
    this.tone(2340, 0.15, 'sine', 0.04, 0.42, 2200);
  }
  playShutter() {
    this.tone(920, 0.04, 'square', 0.05, 0, 320);
    this.tone(1280, 0.05, 'triangle', 0.04, 0.05, 620);
  }
  playArcadeHit(good) {
    if (good) this.tone(660, 0.1, 'triangle', 0.07, 0, 990);
    else this.tone(180, 0.18, 'sawtooth', 0.07, 0, 110);
  }
  playWindChime() {
    [1046.5, 1174.66, 1318.5, 1567.98, 2093].forEach((f, i) => this.tone(f, 0.42, 'sine', 0.045, i * 0.09));
  }
  playCatPurr() {
    this.tone(420, 0.12, 'sine', 0.06, 0, 620);
    this.tone(580, 0.18, 'sine', 0.05, 0.11, 460);
    this.tone(96, 0.36, 'triangle', 0.04, 0.18, 88);
  }
}

const audio = new LeisureAudio();

/* ---------- 2. 靜態資料（籤詩、漁獲、咖啡、小工位擺飾、稱號） ---------- */
const FORTUNE_SLIPS = [
  { grade: '大吉・穩健布局', text: '經歷過三次牛熊轉換才懂：慢一點，反而走得最遠。', tip: '董事長 LEO易凡提醒：先學會在市場活下來，比追短線更重要。' },
  { grade: '大吉・順勢而為', text: '不猜高低點，只看結構與紀律，今天心態滿分。', tip: '13年全職交易觀察家心法：不帶單、不喊單，把規則練成習慣。' },
  { grade: '中吉・先活下來', text: '看不懂的行情先空手喝茶，守住本金就是贏了一半。', tip: '史塔學院核心觀念：活在市場裡，機會自然會排隊。' },
  { grade: '中吉・喝杯黑咖啡再說', text: '情緒上頭前先離開螢幕三分鐘，沖一杯無糖黑咖啡。', tip: '冷靜時做的布局，永遠比急躁時漂亮。' },
  { grade: '大吉・現金流思維', text: '股息、房租與黃金般穩健的節奏，讓時間替你打工。', tip: '不在乎漲得多快，只在乎穩不穩、能不能安心睡覺。' },
  { grade: '小吉・守住紀律', text: '今天適合複盤與觀察，不隨群眾情緒起舞。', tip: '市場永遠都在，少做一次衝動決定就少走一段彎路。' },
  { grade: '吉・準時下班', text: '把該做的功課做完，剩下的交給市場，今晚好好休息。', tip: '交易是馬拉松，睡飽的牛馬最有判斷力。' },
  { grade: '中吉・小資金大紀律', text: '小資金靠好方法也能慢慢長大，重點是每一次都照規則走。', tip: '先練好技術與風控，規模只是時間問題。' },
  { grade: '大吉・清心寡慾', text: '別人狂熱時保持清醒，別人恐慌時看清有價資產。', tip: 'S.T.A.R 史塔財商培訓：建立自己的觀察系統，不盲從消息。' },
  { grade: '小吉・適度摸魚', text: '盯盤太久容易手癢，去花園水池釣條魚換個心情吧。', tip: '好的節奏包含留白，過度交易是新手最常見的陷阱。' },
  { grade: '中吉・風險優先', text: '任何布局之前，先想好最壞情況怎麼收尾。', tip: '13年全職交易心得：先算風險，再看空間。' },
  { grade: '大吉・厚積薄發', text: '今天累積的每一次複盤筆記，都是未來的底氣。', tip: '真正拉開差距的，是盤後安靜學習的那三十分鐘。' },
  { grade: '吉・心如止水', text: '漲跌只是市場呼吸，你的節奏不必跟著起伏。', tip: '不承諾獲利，只承諾把基本功打扎實。' },
  { grade: '中吉・遠離雜訊', text: '少看十則聳動標題，多看一次自己的觀察模型。', tip: '噪音越多，紀律越值錢。' },
  { grade: '大吉・貴人同行', text: '找對同行者與正派導師，少走三年冤枉路。', tip: '歡迎到 S.T.A.R 史塔財商培訓交流正確觀念。' },
  { grade: '小吉・量力而為', text: '倉位輕一點，心情穩十倍，睡眠品質自然好。', tip: '睡得著的部位，才是適合你的部位。' },
  { grade: '中吉・耐心等待', text: '好機會像廣場的櫻花，急不來，但等得到。', tip: '耐心是全職觀察家最強的武器。' },
  { grade: '吉・黑咖啡加持', text: '無糖無奶黑咖啡一口下肚，專注度直接拉滿。', tip: '董事長 LEO易凡日常同款，簡單純粹最耐喝。' },
  { grade: '大吉・長線格局', text: '把眼光拉長到三年五年，眼前的震盪只是小水花。', tip: '長期正現金流思維，讓生活越來越從容。' },
  { grade: '中吉・穩中求進', text: '不羨慕別人暴衝，守住自己的節奏就是最強護城河。', tip: '本內容純屬職場與心態趣味籤詩，非投資建議。' },
];

const FISH_CATCHES = {
  perfect: [
    { id: 'koi', name: '金幣鯉魚', ico: '🎏', coins: 60 },
    { id: 'lucky_coin', name: '幸運金幣', ico: '🪙', coins: 50 },
    { id: 'slacker_badge', name: '摸魚徽章', ico: '🏅', coins: 45 },
    { id: 'black_bean', name: '手沖黑咖啡豆', ico: '🫘', coins: 35 },
  ],
  good: [
    { id: 'silver_fish', name: '小銀魚', ico: '🐟', coins: 20 },
    { id: 'nap_ticket', name: '午休加時券', ico: '🎫', coins: 15 },
  ],
};

const COFFEE_MENU = [
  {
    id: 'black',
    name: '手沖黑咖啡',
    ico: '☕',
    price: 0,
    sub: '無糖無奶純粹風味・董事長 LEO易凡同款日常，免費提神 3 分鐘。',
    quote: '手沖黑咖啡上桌！無糖無奶最清醒，先穩住心態再看盤。',
  },
  {
    id: 'latte',
    name: '職人冰拿鐵',
    ico: '🥛',
    price: 20,
    sub: '綿密奶泡配濃縮，午後開會續命首選，附 3 分鐘提神光環。',
    quote: '冰拿鐵微涼順口，茶水間的短暫喘息最療癒。',
  },
  {
    id: 'scone',
    name: '奶油司康下午茶',
    ico: '🥐',
    price: 30,
    sub: '溫熱奶油香氣配黑咖啡，補滿下午好心情與 3 分鐘提神光環。',
    quote: '下午茶配好心態，不急不躁，準時下班！',
  },
];

const DESK_SLOTS = [
  { id: 's0', label: '左後角' },
  { id: 's1', label: '螢幕左' },
  { id: 's2', label: '螢幕右' },
  { id: 's3', label: '左前角' },
  { id: 's4', label: '右前角' },
  { id: 's5', label: '右後角' },
];

const DESK_ITEMS = [
  { id: 'succulent', name: '多肉小盆栽', ico: '🌵', price: 0 },
  { id: 'calendar', name: '迷你日曆', ico: '📅', price: 30 },
  { id: 'pourover', name: '手沖咖啡組', ico: '☕', price: 40 },
  { id: 'candle', name: '香氛蠟燭', ico: '🕯️', price: 50 },
  { id: 'maneki', name: '招財貓公仔', ico: '🐱', price: 60 },
  { id: 'lamp', name: '暖光小檯燈', ico: '💡', price: 70 },
  { id: 'goldbull', name: '金色小牛擺飾', ico: '🐂', price: 100 },
  { id: 'vinyl', name: '黑膠唱片機', ico: '🎵', price: 120 },
  { id: 'goldpony2027', name: '2027 鎏金小馬擺飾', ico: '🐴', price: 0, eventOnly: true },
];

const CAT_QUOTES = [
  '喵～摸一下心情變好，今天也記得穩健布局、不衝動喔！',
  '呼嚕呼嚕…廣場小貓說：先在市場活下來，才有罐罐吃！',
  '喵嗚～聽說茶水間的手沖黑咖啡剛煮好，去喝一杯吧。',
  '呼嚕～S.T.A.R 史塔廣場的陽光真舒服，偶爾也要放空一下！',
  '喵～別一直盯著報價啦，看看櫻花樹和彩虹路吧！',
];

const ARCADE_TITLES = [
  { min: 40, name: '摸魚實習生' },
  { min: 100, name: '茶水間戰神' },
  { min: 180, name: '準時下班王' },
  { min: 260, name: '摸魚大師' },
];

/* ---------- 3. 3D 場景擴充（由 scene3d.js 呼叫） ---------- */
export function installLeisure3D(ctx) {
  const { THREE: T = THREE, scene, streetClassic, avatar, body, head, arms, legs, camera, renderer, getComposer, getBloomOn, isOutdoor } = ctx;
  const root = new T.Group();
  root.name = 'leisure3dRoot';
  streetClassic.add(root);
  window.__dbgScene = { camera, scene, avatar, renderer };

  const pickMeshes = [];
  const registerHit = (id, x, y, z, w, h, d) => {
    const m = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    m.position.set(x, y, z);
    m.userData.leisureId = id;
    root.add(m);
    pickMeshes.push(m);
    return m;
  };

  /* (A) 廣場原木暖金長椅 (6.2, 0, 14.5) */
  const bench = new T.Group();
  bench.position.set(-15.5, 0, 6.5);
  bench.rotation.y = -0.35;
  const woodMat = new T.MeshStandardMaterial({ color: 0xc99662, roughness: 0.65, metalness: 0.08 });
  const goldMat = new T.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.35, metalness: 0.85 });
  const seat = new T.Mesh(new T.BoxGeometry(2.3, 0.12, 0.72), woodMat);
  seat.position.set(0, 0.52, 0); bench.add(seat);
  const back = new T.Mesh(new T.BoxGeometry(2.3, 0.45, 0.1), woodMat);
  back.position.set(0, 0.84, -0.31); back.rotation.x = -0.15; bench.add(back);
  [-0.95, 0.95].forEach(lx => {
    const leg = new T.Mesh(new T.BoxGeometry(0.1, 0.52, 0.65), goldMat);
    leg.position.set(lx, 0.26, 0); bench.add(leg);
    const arm = new T.Mesh(new T.BoxGeometry(0.08, 0.08, 0.68), goldMat);
    arm.position.set(lx, 0.68, -0.02); bench.add(arm);
  });
  root.add(bench);
  registerHit('bench', -15.5, 0.7, 6.5, 2.8, 1.6, 1.6);

  /* (B) 廣場可愛程序化橘白小貓 (-4.8, 0, 14.2) */
  const cat = new T.Group();
  cat.position.set(-6.2, 0, 8.6);
  cat.rotation.y = 0.55;
  const catOrange = new T.MeshStandardMaterial({ color: 0xefa156, roughness: 0.75 });
  const catCream = new T.MeshStandardMaterial({ color: 0xfff3df, roughness: 0.75 });
  const catDark = new T.MeshStandardMaterial({ color: 0x221a14, roughness: 0.3 });
  const catPink = new T.MeshStandardMaterial({ color: 0xff8fab, roughness: 0.5 });
  const catBody = new T.Mesh(new T.SphereGeometry(0.28, 14, 10), catOrange);
  catBody.scale.set(0.95, 0.85, 1.32); catBody.position.set(0, 0.28, 0); cat.add(catBody);
  const catBelly = new T.Mesh(new T.SphereGeometry(0.2, 12, 8), catCream);
  catBelly.position.set(0, 0.22, 0.14); cat.add(catBelly);
  const catHead = new T.Mesh(new T.SphereGeometry(0.22, 14, 10), catOrange);
  catHead.position.set(0, 0.54, 0.24); cat.add(catHead);
  [-1, 1].forEach(s => {
    const ear = new T.Mesh(new T.ConeGeometry(0.085, 0.16, 4), catOrange);
    ear.position.set(s * 0.13, 0.74, 0.22); ear.rotation.z = -s * 0.22; cat.add(ear);
    const eye = new T.Mesh(new T.SphereGeometry(0.032, 8, 6), catDark);
    eye.position.set(s * 0.08, 0.57, 0.43); cat.add(eye);
  });
  const nose = new T.Mesh(new T.SphereGeometry(0.025, 8, 6), catPink);
  nose.position.set(0, 0.52, 0.45); cat.add(nose);
  const collar = new T.Mesh(new T.TorusGeometry(0.16, 0.025, 8, 18), new T.MeshStandardMaterial({ color: 0xf5cf7a, metalness: 0.7, roughness: 0.3 }));
  collar.rotation.x = Math.PI / 2; collar.position.set(0, 0.41, 0.18); cat.add(collar);
  const catTail = new T.Mesh(new T.CylinderGeometry(0.035, 0.045, 0.48, 8), catOrange);
  catTail.position.set(0, 0.42, -0.34); catTail.rotation.x = -0.65; cat.add(catTail);
  root.add(cat);
  registerHit('cat', -6.2, 0.45, 8.6, 1.5, 1.3, 1.5);

  /* (C) 櫻花樹點擊感應區（前左櫻花 [-14, 10] 與前右櫻花 [14, 22]） */
  registerHit('sakura', -14, 3.2, 10, 5.2, 6.4, 5.2);
  registerHit('sakura', 14, 3.0, 22, 4.6, 6.0, 4.6);

  /* (D) 水池許願／釣魚波紋環 (-9.2, 0.36, 13.0) */
  const ripples = [];
  function triggerPondRipple() {
    for (let i = 0; i < 3; i++) {
      const m = new T.Mesh(
        new T.RingGeometry(0.18, 0.28, 28),
        new T.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.85, side: T.DoubleSide })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(-24.0, 0.37, 20.0);
      m.userData = { age: -i * 0.25, max: 1.5 };
      root.add(m);
      ripples.push(m);
    }
  }

  /* (E) 櫻花瓣雨粒子陣列 */
  const petals = [];
  const petalGeo = new T.PlaneGeometry(0.18, 0.12);
  const petalMats = [
    new T.MeshBasicMaterial({ color: 0xffb7cc, transparent: true, opacity: 0.9, side: T.DoubleSide }),
    new T.MeshBasicMaterial({ color: 0xffe4ec, transparent: true, opacity: 0.9, side: T.DoubleSide }),
    new T.MeshBasicMaterial({ color: 0xff8fb1, transparent: true, opacity: 0.88, side: T.DoubleSide }),
  ];
  function triggerSakuraRain() {
    const cx = avatar.position.x, cz = avatar.position.z;
    for (let i = 0; i < 72; i++) {
      const m = new T.Mesh(petalGeo, petalMats[i % petalMats.length]);
      m.position.set(
        cx + (Math.random() - 0.5) * 18,
        4.5 + Math.random() * 6.5,
        cz + (Math.random() - 0.5) * 16
      );
      m.userData = {
        vy: 0.9 + Math.random() * 0.9,
        vx: (Math.random() - 0.5) * 0.8,
        vz: (Math.random() - 0.5) * 0.8,
        spin: 2 + Math.random() * 3,
        life: 4.5 + Math.random() * 2.5,
      };
      root.add(m);
      petals.push(m);
    }
  }

  /* (F) 小貓愛心粒子 + 跳動狀態 */
  const hearts = [];
  let catHopT = 0;
  function petPlazaCat() {
    catHopT = 0.85;
    for (let i = 0; i < 10; i++) {
      const m = new T.Mesh(
        new T.SphereGeometry(0.075, 8, 6),
        new T.MeshBasicMaterial({ color: i % 2 ? 0xff7aa2 : 0xffd166, transparent: true, opacity: 0.95 })
      );
      m.position.set(-6.2 + (Math.random() - 0.5) * 0.6, 0.85 + Math.random() * 0.2, 8.6 + (Math.random() - 0.5) * 0.6);
      m.userData = { vy: 0.9 + Math.random() * 0.6, life: 1.4 + Math.random() * 0.4 };
      root.add(m);
      hearts.push(m);
    }
  }

  /* (G) 角色手沖咖啡杯道具 + 3 分鐘提神光環 */
  const cupGroup = new T.Group();
  cupGroup.visible = false;
  const cupBody = new T.Mesh(
    new T.CylinderGeometry(0.09, 0.07, 0.2, 12),
    new T.MeshStandardMaterial({ color: 0xf6efe4, roughness: 0.4 })
  );
  const cupCoffee = new T.Mesh(
    new T.CircleGeometry(0.082, 12),
    new T.MeshBasicMaterial({ color: 0x3b2210 })
  );
  cupCoffee.rotation.x = -Math.PI / 2; cupCoffee.position.y = 0.095;
  cupGroup.add(cupBody, cupCoffee);
  cupGroup.position.set(0, -0.7, 0.12);
  if (arms && arms[1]) arms[1].add(cupGroup);

  const auraGroup = new T.Group();
  auraGroup.visible = false;
  const auraRing = new T.Mesh(
    new T.RingGeometry(0.65, 0.92, 32),
    new T.MeshBasicMaterial({ color: 0xffd97d, transparent: true, opacity: 0.52, side: T.DoubleSide })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.06;
  auraGroup.add(auraRing);
  const auraDots = [];
  for (let i = 0; i < 14; i++) {
    const dot = new T.Mesh(
      new T.SphereGeometry(0.045, 6, 6),
      new T.MeshBasicMaterial({ color: i % 2 ? 0xffe9a8 : 0xffffff, transparent: true, opacity: 0.85 })
    );
    dot.userData.ph = (i / 14) * Math.PI * 2;
    auraGroup.add(dot);
    auraDots.push(dot);
  }
  avatar.add(auraGroup);

  let auraUntil = 0;
  let coffeeDrinkT = 0;
  let coffeePoseWas = false;
  let photoPose = null; // null | 'wave' | 'coffee' | 'thumbs'
  let camOverride = null; // null | { pos: [x,y,z], look: [x,y,z] }
  let benchOrbitOn = false;
  let benchOrbitAng = 0;
  let savedAvatarPos = null;
  let onPickCb = null;

  function setAuraDuration(sec = 180) {
    auraUntil = Date.now() + sec * 1000;
    coffeeDrinkT = 4.2;
    auraGroup.visible = true;
  }

  function setPhotoPose(pose) {
    photoPose = pose || null;
  }

  function setCamOverride(spec) {
    camOverride = spec || null;
  }

  function enterBenchOrbit() {
    if (!savedAvatarPos) savedAvatarPos = { x: avatar.position.x, z: avatar.position.z, ry: avatar.rotation.y };
    avatar.position.set(-15.5, 0, 6.55);
    avatar.rotation.y = -0.35;
    benchOrbitOn = true;
    benchOrbitAng = 0.4;
  }

  function exitBenchOrbit() {
    benchOrbitOn = false;
    if (savedAvatarPos) {
      avatar.position.set(savedAvatarPos.x, 0, savedAvatarPos.z);
      avatar.rotation.y = savedAvatarPos.ry;
      savedAvatarPos = null;
    }
  }

  function captureFrame() {
    try {
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/jpeg', 0.92);
    } catch (e) {
      console.warn('captureFrame failed:', e);
      return null;
    }
  }

  /* ---------- 2027 跨年戶外休閒互動區：釣魚區／露天咖啡座（招牌、發光地標、特效動畫） ---------- */
  const SPOTS = {
    fish: { x: -24.0, z: 23.15, label: '🎣 跨年釣魚區', sub: '走近或點擊開始釣魚' },
    cafe: { x: 24.0, z: 22.0, label: '☕ 露天咖啡座', sub: '走近或點擊喝杯咖啡' },
    bench: { x: -15.5, z: 6.5, label: '🪑 觀景長椅', sub: '坐下看風景' },
    cat: { x: -6.2, z: 8.6, label: '🐱 廣場小貓', sub: '摸摸牠' },
    wish: { x: -18.6, z: 20.4, label: '🪙 許願池', sub: '投幣抽籤' },
    arcade: { x: -33.0, z: 34.0, label: '🕹️ 舒壓機台', sub: '接住咖啡與金幣' },
    photo: { x: -7.0, z: 34.0, label: '📸 拍貼機', sub: '拍下跨年紀念照' },
    sakura: { x: -14.0, z: 13.2, label: '🌸 櫻花樹', sub: '搖一搖' },
  };
  function labelSprite(title, sub, accent) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 176;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(8, 10, 22, 0.88)';
    g.strokeStyle = accent;
    g.lineWidth = 6;
    const r = 34, x = 8, y = 8, w = 496, h = 160;
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
    g.fill(); g.stroke();
    g.strokeStyle = 'rgba(255, 232, 170, 0.35)'; g.lineWidth = 2;
    g.strokeRect(20, 20, 472, 136);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 62px "Noto Serif CJK TC", "PingFang TC", sans-serif';
    g.fillStyle = '#ffe6a3';
    g.shadowColor = 'rgba(255, 200, 90, 0.8)'; g.shadowBlur = 14;
    g.fillText(title, 256, 70);
    g.shadowBlur = 0;
    g.font = '500 34px "Noto Serif CJK TC", "PingFang TC", sans-serif';
    g.fillStyle = '#d9e4ff';
    g.fillText(sub, 256, 128);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sp.scale.set(3.4, 1.17, 1);
    return sp;
  }
  const glowRings = [];
  const spotLabels = [];
  function glowRing(x, z, color, radius) {
    const m = new T.Mesh(
      new T.RingGeometry(radius * 0.82, radius, 48),
      new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, side: T.DoubleSide, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.05, z);
    root.add(m);
    const disc = new T.Mesh(
      new T.CircleGeometry(radius * 0.8, 40),
      new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.14, side: T.DoubleSide, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(x, 0.045, z);
    root.add(disc);
    glowRings.push(m);
    return m;
  }
  function addLabel(key, y) {
    const sp = labelSprite(SPOTS[key].label, SPOTS[key].sub, key === 'cafe' ? '#ffcf7a' : '#ffd36b');
    sp.position.set(SPOTS[key].x, y, SPOTS[key].z);
    sp.userData.baseY = y;
    root.add(sp);
    spotLabels.push(sp);
    return sp;
  }
  const darkWood = new T.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.6 });
  const goldTrim = new T.MeshStandardMaterial({ color: 0xe0b252, roughness: 0.32, metalness: 0.85 });

  /* 釣魚區：木棧台伸向噴泉水池、釣竿架、水桶、燈籠 */
  const fishSpot = new T.Group();
  fishSpot.position.set(SPOTS.fish.x, 0, SPOTS.fish.z);
  const deck = new T.Mesh(new T.BoxGeometry(3.2, 0.16, 1.9), darkWood);
  deck.position.set(0, 0.12, 0); fishSpot.add(deck);
  for (let i = -1; i <= 1; i += 2) {
    const edge = new T.Mesh(new T.BoxGeometry(3.2, 0.05, 0.06), goldTrim);
    edge.position.set(0, 0.21, i * 0.92); fishSpot.add(edge);
  }
  const bucket = new T.Mesh(new T.CylinderGeometry(0.26, 0.2, 0.42, 14), new T.MeshStandardMaterial({ color: 0x2d5f8a, roughness: 0.4, metalness: 0.3 }));
  bucket.position.set(1.15, 0.41, 0.35); fishSpot.add(bucket);
  const rodStand = new T.Mesh(new T.CylinderGeometry(0.035, 0.045, 2.4, 8), new T.MeshStandardMaterial({ color: 0x3a2a1c }));
  rodStand.position.set(-1.25, 1.3, 0.55); fishSpot.add(rodStand);
  const signBoard = new T.Mesh(new T.BoxGeometry(1.3, 0.55, 0.08), new T.MeshStandardMaterial({ color: 0x14101a, roughness: 0.5 }));
  signBoard.position.set(-1.25, 2.25, 0.55); fishSpot.add(signBoard);
  const signTrim = new T.Mesh(new T.BoxGeometry(1.4, 0.64, 0.05), goldTrim);
  signTrim.position.set(-1.25, 2.25, 0.53); fishSpot.add(signTrim);
  root.add(fishSpot);
  // 不再另做水池：直接用左側外圍原本的噴泉（-9.2, 13.0）當釣魚水面
  const FISH_WATER = { x: -24.0, z: 20.0 };
  glowRing(FISH_WATER.x, FISH_WATER.z, 0x6fd8ff, 2.7);
  addLabel('fish', 3.9);
  registerHit('fishspot', SPOTS.fish.x, 1.2, SPOTS.fish.z, 3.6, 2.6, 2.6);
  registerHit('fishspot', FISH_WATER.x, 0.8, FISH_WATER.z, 4.4, 2.2, 4.4);

  /* 露天咖啡座：圓桌、兩張椅、遮陽傘、暖燈 */
  const cafe = new T.Group();
  cafe.position.set(SPOTS.cafe.x, 0, SPOTS.cafe.z);
  const tableTop = new T.Mesh(new T.CylinderGeometry(0.72, 0.72, 0.08, 24), new T.MeshStandardMaterial({ color: 0xfff4dc, roughness: 0.4, emissive: 0xc9a36a, emissiveIntensity: 0.55 }));
  tableTop.position.y = 0.86; cafe.add(tableTop);
  const tableRim = new T.Mesh(new T.TorusGeometry(0.72, 0.025, 8, 32), goldTrim);
  tableRim.rotation.x = Math.PI / 2; tableRim.position.y = 0.87; cafe.add(tableRim);
  const tableLeg = new T.Mesh(new T.CylinderGeometry(0.06, 0.09, 0.84, 10), goldTrim);
  tableLeg.position.y = 0.42; cafe.add(tableLeg);
  [-1, 1].forEach((sd) => {
    const seat = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 0.08, 16), new T.MeshStandardMaterial({ color: 0xc48a52, roughness: 0.55, emissive: 0x6a3e18, emissiveIntensity: 0.35 }));
    seat.position.set(sd * 1.15, 0.5, 0.25); cafe.add(seat);
    const leg = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 0.5, 8), goldTrim);
    leg.position.set(sd * 1.15, 0.25, 0.25); cafe.add(leg);
    const cb = new T.Mesh(new T.BoxGeometry(0.08, 0.5, 0.5), new T.MeshStandardMaterial({ color: 0xc48a52, roughness: 0.55, emissive: 0x6a3e18, emissiveIntensity: 0.35 }));
    cb.position.set(sd * 1.42, 0.78, 0.25); cafe.add(cb);
  });
  const pole = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 2.9, 8), goldTrim);
  // 遮陽傘往大樓方向退，避免走近時傘面擋住咖啡桌
  pole.position.set(0, 1.45, -2.0); cafe.add(pole);
  const umbrella = new T.Mesh(new T.ConeGeometry(1.75, 0.62, 12, 1, true), new T.MeshStandardMaterial({ color: 0xe2b15a, roughness: 0.45, side: T.DoubleSide, emissive: 0x8a5a18, emissiveIntensity: 0.45 }));
  umbrella.position.set(0, 2.85, -2.0); cafe.add(umbrella);
  const umbRim = new T.Mesh(new T.TorusGeometry(1.74, 0.035, 6, 36), goldTrim);
  umbRim.rotation.x = Math.PI / 2; umbRim.position.set(0, 2.55, -2.0); cafe.add(umbRim);
  const lamp = new T.Mesh(new T.SphereGeometry(0.13, 12, 10), new T.MeshBasicMaterial({ color: 0xffd98a }));
  lamp.position.set(0, 2.42, -2.0); cafe.add(lamp);
  const lampLight = new T.PointLight(0xffc978, 6, 7, 2);
  lampLight.position.set(0, 2.3, -2.0); cafe.add(lampLight);
  const tableCup = new T.Mesh(new T.CylinderGeometry(0.1, 0.08, 0.16, 12), new T.MeshStandardMaterial({ color: 0xf8f1e6 }));
  tableCup.position.set(0.2, 0.98, 0.1); cafe.add(tableCup);
  cafe.scale.setScalar(1.72);
  root.add(cafe);
  glowRing(SPOTS.cafe.x, SPOTS.cafe.z, 0xffc45c, 2.2);
  addLabel('cafe', 4.25);
  registerHit('cafe', SPOTS.cafe.x, 1.4, SPOTS.cafe.z, 3.8, 3.0, 3.4);

  /* 舒壓機台：外圍空位，不擋釣魚、咖啡、寵物區與大樓門口 */
  const arcadeCab = new T.Group();
  arcadeCab.position.set(SPOTS.arcade.x, 0, SPOTS.arcade.z);
  const cabBody = new T.Mesh(new T.BoxGeometry(1.7, 2.5, 0.9), new T.MeshStandardMaterial({ color: 0x1b2140, roughness: 0.45, metalness: 0.25, emissive: 0x1a1440, emissiveIntensity: 0.35 }));
  cabBody.position.set(0, 1.25, 0); arcadeCab.add(cabBody);
  const cabTrim = new T.Mesh(new T.BoxGeometry(1.86, 0.1, 1.0), goldTrim);
  cabTrim.position.set(0, 2.52, 0); arcadeCab.add(cabTrim);
  const cabBase = new T.Mesh(new T.BoxGeometry(1.9, 0.16, 1.05), goldTrim);
  cabBase.position.set(0, 0.08, 0); arcadeCab.add(cabBase);
  const cabScreen = new T.Mesh(new T.PlaneGeometry(1.25, 0.95), new T.MeshStandardMaterial({ color: 0x0d2a4a, emissive: 0x3ad0ff, emissiveIntensity: 0.85, roughness: 0.3 }));
  cabScreen.position.set(0, 1.62, 0.46); arcadeCab.add(cabScreen);
  const cabMarquee = new T.Mesh(new T.BoxGeometry(1.5, 0.36, 0.12), new T.MeshStandardMaterial({ color: 0x3a1020, emissive: 0xff5a8a, emissiveIntensity: 0.7 }));
  cabMarquee.position.set(0, 2.28, 0.42); arcadeCab.add(cabMarquee);
  const cabBtn = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.06, 14), new T.MeshStandardMaterial({ color: 0xffd36b, emissive: 0xffb020, emissiveIntensity: 0.8 }));
  cabBtn.rotation.x = Math.PI / 2; cabBtn.position.set(0, 1.0, 0.48); arcadeCab.add(cabBtn);
  root.add(arcadeCab);
  glowRing(SPOTS.arcade.x, SPOTS.arcade.z + 1.7, 0x7fe0ff, 2.4);
  const arcadeLabel = labelSprite(SPOTS.arcade.label, SPOTS.arcade.sub, '#8fe9ff');
  arcadeLabel.position.set(SPOTS.arcade.x, 3.7, SPOTS.arcade.z);
  arcadeLabel.userData.baseY = 3.7;
  root.add(arcadeLabel); spotLabels.push(arcadeLabel);
  // 舒壓機台改為限定寵物入口：隱藏機台本體、標籤、發光圈，不再註冊點擊範圍
  arcadeCab.visible = false;
  arcadeLabel.visible = false;
  root.children.forEach((o) => {
    if (o.isMesh && Math.abs(o.position.x - SPOTS.arcade.x) < 0.01 && Math.abs(o.position.z - (SPOTS.arcade.z + 1.7)) < 0.01 && o.position.y < 0.1) o.visible = false;
  });

  /* 拍貼機：外圍空位 */
  const booth = new T.Group();
  booth.position.set(SPOTS.photo.x, 0, SPOTS.photo.z);
  const boothBack = new T.Mesh(new T.BoxGeometry(2.4, 2.7, 0.12), new T.MeshStandardMaterial({ color: 0x6e1f3a, roughness: 0.6, emissive: 0x3a0c1c, emissiveIntensity: 0.3 }));
  boothBack.position.set(0, 1.35, -0.7); booth.add(boothBack);
  for (const sx of [-1.15, 1.15]) {
    const side = new T.Mesh(new T.BoxGeometry(0.12, 2.7, 1.5), new T.MeshStandardMaterial({ color: 0x8a2a4a, roughness: 0.6 }));
    side.position.set(sx, 1.35, 0); booth.add(side);
    const trim = new T.Mesh(new T.BoxGeometry(0.14, 2.7, 0.08), goldTrim);
    trim.position.set(sx, 1.35, 0.76); booth.add(trim);
  }
  const boothTop = new T.Mesh(new T.BoxGeometry(2.6, 0.34, 1.7), new T.MeshStandardMaterial({ color: 0x2a1830, emissive: 0xffc85a, emissiveIntensity: 0.45 }));
  boothTop.position.set(0, 2.85, 0); booth.add(boothTop);
  const curtain = new T.Mesh(new T.BoxGeometry(0.5, 2.2, 0.06), new T.MeshStandardMaterial({ color: 0xd94a6a, roughness: 0.8 }));
  curtain.position.set(-0.85, 1.2, 0.7); booth.add(curtain);
  root.add(booth);
  glowRing(SPOTS.photo.x, SPOTS.photo.z + 1.2, 0xff9fc0, 2.0);
  const photoLabel = labelSprite(SPOTS.photo.label, SPOTS.photo.sub, '#ffb0c8');
  photoLabel.position.set(SPOTS.photo.x, 4.0, SPOTS.photo.z);
  photoLabel.userData.baseY = 4.0;
  root.add(photoLabel); spotLabels.push(photoLabel);
  registerHit('photo', SPOTS.photo.x, 1.4, SPOTS.photo.z, 2.8, 3.0, 2.0);
  glowRing(SPOTS.wish.x, SPOTS.wish.z, 0xffe08a, 1.4);
  registerHit('wish', SPOTS.wish.x, 0.6, FISH_WATER.z, 2.2, 1.4, 2.2);

  glowRing(SPOTS.bench.x, SPOTS.bench.z, 0xffd98a, 1.8);
  addLabel('bench', 2.7);
  glowRing(SPOTS.cat.x, SPOTS.cat.z, 0xffb0c8, 1.3);
  addLabel('cat', 2.2);

  /* 釣魚動畫物件：釣竿、釣線、浮標、水花、跳出的魚、金色閃光 */
  const rodPivot = new T.Group();
  rodPivot.visible = false;
  const rod = new T.Mesh(new T.CylinderGeometry(0.035, 0.07, 2.6, 8), new T.MeshStandardMaterial({ color: 0xb9824a, roughness: 0.45, emissive: 0x5a3412, emissiveIntensity: 0.6 }));
  rod.position.y = 1.3; rodPivot.add(rod);
  avatar.add(rodPivot);
  const lineGeo = new T.BufferGeometry();
  lineGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3));
  const line = new T.Line(lineGeo, new T.LineBasicMaterial({ color: 0xfff4d0, transparent: true, opacity: 0.85 }));
  line.visible = false; line.frustumCulled = false;
  root.add(line);
  const bobber = new T.Group();
  const bobTop = new T.Mesh(new T.SphereGeometry(0.11, 10, 8), new T.MeshBasicMaterial({ color: 0xff3b3b }));
  bobTop.position.y = 0.06; bobber.add(bobTop);
  const bobBot = new T.Mesh(new T.SphereGeometry(0.11, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff }));
  bobBot.position.y = -0.05; bobber.add(bobBot);
  bobber.visible = false;
  root.add(bobber);
  const bangCv = document.createElement('canvas');
  bangCv.width = 128; bangCv.height = 128;
  {
    const g = bangCv.getContext('2d');
    g.font = '900 110px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 12; g.strokeStyle = '#5a1a00'; g.strokeText('!', 64, 70);
    g.fillStyle = '#ffd23a'; g.fillText('!', 64, 70);
  }
  const bang = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(bangCv), transparent: true, depthWrite: false }));
  bang.scale.set(0.9, 0.9, 1); bang.visible = false;
  root.add(bang);
  const fxBits = [];
  function burst(x, y, z, n, colors, opt = {}) {
    for (let i = 0; i < n; i++) {
      const m = new T.Mesh(
        new T.SphereGeometry(opt.size || 0.07, 6, 5),
        new T.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true, opacity: 1, depthWrite: false })
      );
      const a = Math.random() * Math.PI * 2, sp = (opt.spread || 1.6) * (0.4 + Math.random());
      m.position.set(x, y, z);
      m.userData = { vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: (opt.up || 2.6) * (0.6 + Math.random() * 0.7), life: opt.life || 1.1, max: opt.life || 1.1, grav: opt.grav == null ? 5.5 : opt.grav };
      root.add(m); fxBits.push(m);
    }
  }
  function rippleAt(x, z, color = 0xbfefff) {
    for (let i = 0; i < 2; i++) {
      const m = new T.Mesh(new T.RingGeometry(0.12, 0.2, 28), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: T.DoubleSide, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.37, z);
      m.userData = { age: -i * 0.22, max: 1.3 };
      root.add(m); ripples.push(m);
    }
  }
  const jumpFish = new T.Group();
  const fishBody = new T.Mesh(new T.SphereGeometry(0.26, 12, 8), new T.MeshStandardMaterial({ color: 0xffb13b, metalness: 0.6, roughness: 0.3, emissive: 0x6a3a00 }));
  fishBody.scale.set(0.7, 0.8, 1.6); jumpFish.add(fishBody);
  const fishTail = new T.Mesh(new T.ConeGeometry(0.2, 0.32, 4), new T.MeshStandardMaterial({ color: 0xff8a2a, metalness: 0.5, roughness: 0.35 }));
  fishTail.rotation.x = -Math.PI / 2; fishTail.position.z = -0.5; jumpFish.add(fishTail);
  jumpFish.visible = false;
  root.add(jumpFish);
  const goldFlash = new T.Sprite(new T.SpriteMaterial({ color: 0xffe08a, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }));
  {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 1, 32, 32, 31);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,220,130,0.8)'); gr.addColorStop(1, 'rgba(255,190,60,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    goldFlash.material.map = new T.CanvasTexture(c);
  }
  root.add(goldFlash);

  const WATER_Y = 0.36;
  const fishAnim = { phase: 'idle', t: 0, target: new T.Vector3(-5.4, WATER_Y, 7.2), biteT: 0, jumpT: 0, flashT: 0, castFrom: new T.Vector3() };
  const _tip = new T.Vector3();
  function rodTip() {
    rodPivot.updateWorldMatrix(true, false);
    _tip.set(0, 2.6, 0).applyMatrix4(rodPivot.matrixWorld);
    return _tip;
  }
  function updateLine(tip, end) {
    const arr = line.geometry.attributes.position.array;
    arr[0] = tip.x; arr[1] = tip.y; arr[2] = tip.z;
    arr[3] = end.x; arr[4] = end.y; arr[5] = end.z;
    line.geometry.attributes.position.needsUpdate = true;
  }
  function startFishing() {
    // 角色已走路到釣魚區，不再瞬移；只轉面向水池
    avatar.rotation.y = Math.PI; // 面向北側的釣魚水池（原噴泉）
    rodPivot.visible = true;
    rodPivot.position.set(0.32, 0.9, 0.1);
    fishAnim.phase = 'cast'; fishAnim.t = 0;
    fishAnim.target.set(FISH_WATER.x + (Math.random() - 0.5) * 0.8, WATER_Y, FISH_WATER.z + (Math.random() - 0.5) * 0.6);
    bobber.visible = false; line.visible = false; bang.visible = false;
  }
  function stopFishing() {
    fishAnim.phase = 'idle';
    rodPivot.visible = false; line.visible = false; bobber.visible = false; bang.visible = false; jumpFish.visible = false;
    rodPivot.rotation.x = 0;
  }
  function placeAtFishSpot() {
    // 不再瞬移：只在已經走到定位（誤差極小）時校正，並轉面向水池
    if (Math.hypot(avatar.position.x - SPOTS.fish.x, avatar.position.z - SPOTS.fish.z) < 0.2) avatar.position.set(SPOTS.fish.x, 0, SPOTS.fish.z);
    avatar.rotation.y = Math.PI; // 面向北側的釣魚水池
  }
  // 釣魚鏡頭：從角色側後方看向水池，角色、釣竿、浮標與水面都在畫面中
  function setFishCam(on) {
    if (on) {
      camOverride = { fish: true, pos: [SPOTS.fish.x + 6.2, 3.2, SPOTS.fish.z - 1.2], look: [SPOTS.fish.x - 0.3, 1.0, FISH_WATER.z + 1.6] };
      benchOrbitOn = false;
    } else if (camOverride && camOverride.fish) {
      camOverride = null;
    }
  }
  function fishBite() {
    if (fishAnim.phase === 'idle' || fishAnim.phase === 'cast') return;
    fishAnim.phase = 'bite'; fishAnim.t = 0;
    bang.visible = true;
    burst(bobber.position.x, WATER_Y + 0.05, bobber.position.z, 22, [0xdff6ff, 0x9fe0ff, 0xffffff], { up: 3.2, spread: 1.4 });
    rippleAt(bobber.position.x, bobber.position.z);
  }
  function fishCatch(perfect) {
    if (fishAnim.phase === 'idle') return;
    fishAnim.phase = 'catch'; fishAnim.t = 0; fishAnim.jumpT = 0;
    bang.visible = false;
    jumpFish.visible = true;
    jumpFish.position.set(bobber.position.x, WATER_Y, bobber.position.z);
    burst(bobber.position.x, WATER_Y + 0.05, bobber.position.z, 30, [0xdff6ff, 0x9fe0ff, 0xffffff], { up: 3.8, spread: 1.8 });
    rippleAt(bobber.position.x, bobber.position.z, perfect ? 0xffe08a : 0xbfefff);
    if (perfect) {
      fishAnim.flashT = 0.9;
      goldFlash.position.set(bobber.position.x, 1.6, bobber.position.z);
      burst(bobber.position.x, 1.4, bobber.position.z, 26, [0xffe08a, 0xfff6cf, 0xffc23a], { up: 2.4, spread: 2.2, grav: 1.2, life: 1.4, size: 0.06 });
    }
  }
  function fishMiss() {
    if (fishAnim.phase === 'idle') return;
    bang.visible = false;
    burst(bobber.position.x, WATER_Y + 0.05, bobber.position.z, 10, [0xdff6ff, 0xffffff], { up: 1.8, spread: 0.9 });
    rippleAt(bobber.position.x, bobber.position.z);
    fishAnim.phase = 'wait'; fishAnim.t = 0; fishAnim.biteT = 1.2 + Math.random();
  }

  /* 咖啡蒸汽粒子 */
  const steam = [];
  let steamAcc = 0;
  let coffeeShowT = 0;
  const steamTex = (() => {
    const c = document.createElement('canvas'); c.width = 32; c.height = 32;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(16, 16, 1, 16, 16, 15);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    return new T.CanvasTexture(c);
  })();
  function spawnSteam(x, y, z) {
    const m = new T.Sprite(new T.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0.55, depthWrite: false }));
    m.position.set(x + (Math.random() - 0.5) * 0.06, y, z + (Math.random() - 0.5) * 0.06);
    m.scale.setScalar(0.12);
    m.userData = { life: 1.8, max: 1.8, ph: Math.random() * 6 };
    root.add(m); steam.push(m);
  }
  const _cupW = new T.Vector3();
  function startCoffeeShow() {
    // 角色已走路到咖啡座，不再瞬移；只轉面向桌子
    avatar.rotation.y = Math.PI / 2;
    coffeeDrinkT = 7.5;
    coffeeShowT = 7.5;
    auraUntil = Math.max(auraUntil, Date.now() + 180 * 1000);
    auraGroup.visible = true;
    burst(avatar.position.x, 1.2, avatar.position.z, 24, [0xffe08a, 0xfff3c4, 0xffc95a], { up: 1.6, spread: 1.2, grav: -0.2, life: 1.8, size: 0.055 });
  }

  let nearSpot = null;
  let onNearCb = null;
  function checkNear() {
    let best = null, bd = 3.4;
    const outdoorNow = !isOutdoor || isOutdoor();
    if (outdoorNow) {
      for (const k of ['fish', 'cafe', 'bench', 'cat', 'photo']) {
        const d = Math.hypot(avatar.position.x - SPOTS[k].x, avatar.position.z - SPOTS[k].z);
        if (d < bd) { bd = d; best = k; }
      }
    }
    if (best !== nearSpot) { nearSpot = best; if (onNearCb) onNearCb(best); }
  }

  /* ---------- 2027 寵物區：多隻小牛馬在區域內跑跳，走近點擊領取 ---------- */
  const PET_ZONE = { x: 21.0, z: 39.0, rx: 5.6, rz: 4.4 };
  const petZoneGroup = new T.Group();
  petZoneGroup.name = 'nyePetZone';
  window.__nyePetZoneGroup = petZoneGroup;
  root.add(petZoneGroup);
  const zoneRing = new T.Mesh(
    new T.RingGeometry(1, 1.06, 64),
    new T.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.8, side: T.DoubleSide, depthWrite: false })
  );
  zoneRing.rotation.x = -Math.PI / 2;
  zoneRing.scale.set(PET_ZONE.rx, PET_ZONE.rz, 1);
  zoneRing.position.set(PET_ZONE.x, 0.05, PET_ZONE.z);
  petZoneGroup.add(zoneRing);
  const zoneDisc = new T.Mesh(
    new T.CircleGeometry(1, 48),
    new T.MeshBasicMaterial({ color: 0xffc45c, transparent: true, opacity: 0.10, side: T.DoubleSide, depthWrite: false })
  );
  zoneDisc.rotation.x = -Math.PI / 2;
  zoneDisc.scale.set(PET_ZONE.rx, PET_ZONE.rz, 1);
  zoneDisc.position.set(PET_ZONE.x, 0.04, PET_ZONE.z);
  petZoneGroup.add(zoneDisc);
  const zoneLabel = labelSprite('🐾 寵物領養區', '走過去，點一隻小牛馬領取', '#ffd36b');
  zoneLabel.position.set(PET_ZONE.x, 3.8, PET_ZONE.z);
  zoneLabel.userData.baseY = 3.3;
  petZoneGroup.add(zoneLabel);
  spotLabels.push(zoneLabel);

  const zonePets = [];
  const SPECIES_COL = {
    starlight: { coat: 0x1a2856, accent: 0xffd274, glow: 0xffe69c },
    crimson: { coat: 0xf7eee3, accent: 0xd9382e, glow: 0xffb35c },
  };
  let petZoneReady = false;
  function buildPetZone() {
    if (petZoneReady) return;
    const src = scene.getObjectByName('nye2027PetGroup');
    if (!src) return;
    petZoneReady = true;
    const N = 8;
    for (let i = 0; i < N; i++) {
      const species = (i % 4 === 0 || i % 4 === 3) ? 'starlight' : 'crimson';
      const clone = src.clone(true);
      clone.visible = true;
      const drop = [];
      clone.traverse((o) => {
        if (o.isLight) drop.push(o);
        if (o.isMesh || o.isSprite) {
          if (o.material) {
            o.material = o.material.clone();
            // 依原模型配色對應到該款：以顏色接近度判斷部位
            const m = o.material;
            if (m.color && species === 'crimson') {
              const hex = m.color.getHex();
              if (hex === 0x1a2856) m.color.setHex(SPECIES_COL.crimson.coat);
              else if (hex === 0xffd274) m.color.setHex(SPECIES_COL.crimson.accent);
              else if (hex === 0x24345c) m.color.setHex(0x6b221e);
              if (m.emissive && hex === 0x1a2856) m.emissive.setHex(0x6a4a3a);
            }
            if (o.isSprite && m.color && species === 'crimson') m.color.setHex(SPECIES_COL.crimson.glow);
            if (m.emissive && m.color) { m.emissive.copy(m.color); m.emissiveIntensity = Math.max(m.emissiveIntensity || 0, species === 'starlight' ? 0.9 : 0.3); }
          }
        }
      });
      drop.forEach((l) => l.parent && l.parent.remove(l));
      clone.scale.setScalar(1.85);
      const a = (i / N) * Math.PI * 2;
      const pet = {
        g: clone, species, i,
        x: PET_ZONE.x + [-2.4, -0.8, 0.8, 2.4, -3.0, -1.0, 1.0, 3.0][i],
        z: PET_ZONE.z + [-1.5, -0.7, -0.7, -1.5, 0.8, 1.6, 1.6, 0.8][i],
        tx: 0, tz: 0, speed: 1.1 + Math.random() * 0.7,
        wait: Math.random() * 1.5, hop: Math.random() * 6, spin: 0, claimed: false,
        ry: Math.random() * 6,
      };
      pickPetTarget(pet);
      clone.position.set(pet.x, 0, pet.z);
      clone.userData.zonePet = i;
      petZoneGroup.add(clone);
      zonePets.push(pet);
    }
    window.__nyePetZone = { count: () => zonePets.filter(p => !p.claimed).length, pets: () => zonePets.map(p => ({ species: p.species, x: +p.x.toFixed(2), z: +p.z.toFixed(2), claimed: p.claimed })) };
  }
  function pickPetTarget(pet) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random());
    pet.tx = PET_ZONE.x + (Math.random() - 0.5) * PET_ZONE.rx * 1.7;
    pet.tz = PET_ZONE.z + (Math.random() - 0.5) * PET_ZONE.rz * 1.6;
  }
  function petClaimedState() {
    try {
      const gm = new URLSearchParams(location.search).get('gm') === '1';
      if (gm) return window.__nyeGmPetClaim || { claimed: true, species: 'starlight' };
      const raw = JSON.parse(localStorage.getItem('niuma-pet-2027-v1') || 'null');
      return raw || { claimed: false };
    } catch { return { claimed: false }; }
  }
  let nearPet = -1;
  let onNearPetCb = null;
  function tickPetZone(dt, tAll) {
    buildPetZone();
    const outdoorNow = !isOutdoor || isOutdoor();
    petZoneGroup.visible = outdoorNow;
    zoneRing.material.opacity = 0.55 + Math.sin(tAll * 2.4) * 0.25;
    let best = -1, bd = 3.6;
    for (let a1 = 0; a1 < zonePets.length; a1++) {
      const pa = zonePets[a1]; if (pa.claimed) continue;
      for (let b1 = a1 + 1; b1 < zonePets.length; b1++) {
        const pb = zonePets[b1]; if (pb.claimed) continue;
        const sx = pb.x - pa.x, sz = pb.z - pa.z; const sd = Math.hypot(sx, sz);
        if (sd < 1.55 && sd > 0.0001) {
          const push = (1.25 - sd) * 0.5 * Math.min(1, dt * 8);
          pa.x -= (sx / sd) * push; pa.z -= (sz / sd) * push;
          pb.x += (sx / sd) * push; pb.z += (sz / sd) * push;
        }
      }
    }
    // 寵物不要疊在玩家身上，戶外才看得到角色；靠近仍可領取
    if (outdoorNow && avatar) {
      const keep = 2.7;
      zonePets.forEach((pet) => {
        if (pet.claimed) return;
        const sx = pet.x - avatar.position.x, sz = pet.z - avatar.position.z;
        const sd = Math.hypot(sx, sz);
        if (sd < keep) {
          const nx = sd > 0.001 ? sx / sd : 1, nz = sd > 0.001 ? sz / sd : 0;
          pet.x = avatar.position.x + nx * keep;
          pet.z = avatar.position.z + nz * keep;
        }
      });
    }
    zonePets.forEach((pet, idx) => {
      if (pet.claimed) { pet.g.visible = false; return; }
      pet.g.visible = true;
      if (pet.wait > 0) {
        pet.wait -= dt;
        pet.spin += dt * 2.2;
        pet.g.rotation.y += dt * 2.2;
      } else {
        const dx = pet.tx - pet.x, dz = pet.tz - pet.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.15) { pet.wait = 0.4 + Math.random() * 1.4; pickPetTarget(pet); }
        else {
          pet.x += (dx / d) * pet.speed * dt;
          pet.z += (dz / d) * pet.speed * dt;
          const want = Math.atan2(dx, dz);
          let diff = want - pet.ry;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          pet.ry += diff * Math.min(1, dt * 6);
          pet.g.rotation.y = pet.ry;
        }
      }
      pet.hop += dt * (pet.wait > 0 ? 3 : 9);
      const bounce = Math.abs(Math.sin(pet.hop)) * (pet.wait > 0 ? 0.22 : 0.12);
      pet.g.position.set(pet.x, bounce, pet.z);
      if (outdoorNow) {
        const dd = Math.hypot(avatar.position.x - pet.x, avatar.position.z - pet.z);
        if (dd < bd) { bd = dd; best = idx; }
      }
    });
    if (best !== nearPet) {
      nearPet = best;
      if (onNearPetCb) onNearPetCb(best < 0 ? null : { index: best, species: zonePets[best].species, claimed: !!petClaimedState().claimed });
    }
  }
  function claimZonePet(idx) {
    const pet = zonePets[idx];
    if (!pet || pet.claimed) return null;
    const st = petClaimedState();
    if (st.claimed) return { already: true, species: st.species };
    pet.claimed = true;
    pet.g.visible = false;
    return { already: false, species: pet.species };
  }
  function zonePetAt(ray) {
    if (!zonePets.length) return -1;
    const objs = [];
    zonePets.forEach((p) => { if (!p.claimed) p.g.traverse((o) => { if (o.isMesh) { o.userData.zonePetIdx = p.i; objs.push(o); } }); });
    const hit = ray.intersectObjects(objs, false)[0];
    return hit ? hit.object.userData.zonePetIdx : -1;
  }

  function tickLeisureFx(dt, tAll) {
    tickPetZone(dt, tAll);
    root.visible = !isOutdoor || isOutdoor() || true;
    glowRings.forEach((m, i) => { const p = 1 + Math.sin(tAll * 2.2 + i) * 0.06; m.scale.set(p, p, 1); m.material.opacity = 0.55 + Math.sin(tAll * 2.2 + i) * 0.25; });
    spotLabels.forEach((sp, i) => { sp.position.y = sp.userData.baseY + Math.sin(tAll * 1.6 + i) * 0.12; });
    lamp.material.color.setHSL(0.11, 1, 0.72 + Math.sin(tAll * 5) * 0.05);

    for (let i = fxBits.length - 1; i >= 0; i--) {
      const b = fxBits[i];
      const u = b.userData;
      u.life -= dt;
      u.vy -= u.grav * dt;
      b.position.x += u.vx * dt; b.position.y += u.vy * dt; b.position.z += u.vz * dt;
      b.material.opacity = Math.max(0, u.life / u.max);
      if (u.life <= 0 || b.position.y < 0.02) { root.remove(b); fxBits.splice(i, 1); }
    }
    if (fishAnim.flashT > 0) {
      fishAnim.flashT -= dt;
      const k = Math.max(0, fishAnim.flashT / 0.9);
      goldFlash.material.opacity = k;
      goldFlash.scale.setScalar(1.2 + (1 - k) * 3.2);
    } else goldFlash.material.opacity = 0;

    if (fishAnim.phase !== 'idle') {
      fishAnim.t += dt;
      const tip = rodTip();
      if (fishAnim.phase === 'cast') {
        const k = Math.min(1, fishAnim.t / 0.9);
        // 拋竿：先往後拉再向前甩
        rodPivot.rotation.x = k < 0.35 ? -0.9 * (k / 0.35) : -0.9 + 1.55 * ((k - 0.35) / 0.65);
        rodPivot.rotation.x -= 0.0;
        const from = fishAnim.castFrom;
        if (k >= 0.35) {
          const kk = (k - 0.35) / 0.65;
          bobber.visible = true;
          bobber.position.lerpVectors(tip, fishAnim.target, kk);
          bobber.position.y += Math.sin(kk * Math.PI) * 2.2;
          line.visible = true;
          updateLine(tip, bobber.position);
        } else {
          from.copy(tip);
        }
        if (k >= 1) {
          fishAnim.phase = 'wait'; fishAnim.t = 0; fishAnim.biteT = 1.6 + Math.random() * 1.2;
          bobber.position.copy(fishAnim.target);
          rippleAt(fishAnim.target.x, fishAnim.target.z);
          burst(fishAnim.target.x, WATER_Y, fishAnim.target.z, 8, [0xdff6ff, 0xffffff], { up: 1.4, spread: 0.6 });
        }
      } else {
        rodPivot.rotation.x = 0.55 + Math.sin(tAll * 1.3) * 0.03;
        bobber.visible = true; line.visible = true;
        let by = WATER_Y + Math.sin(tAll * 3.1) * 0.05;
        if (fishAnim.phase === 'wait') {
          fishAnim.biteT -= dt;
          if (fishAnim.biteT <= 0) fishBite();
        }
        if (fishAnim.phase === 'bite') {
          by = WATER_Y - 0.08 + Math.sin(tAll * 18) * 0.07;
          bang.visible = true;
          bang.position.set(bobber.position.x, 1.25 + Math.sin(tAll * 9) * 0.08, bobber.position.z);
          const bs = 0.8 + Math.sin(tAll * 12) * 0.12; bang.scale.set(bs, bs, 1);
          if (Math.random() < dt * 8) burst(bobber.position.x, WATER_Y, bobber.position.z, 2, [0xdff6ff, 0xffffff], { up: 1.6, spread: 0.6 });
          if (fishAnim.t > 2.6) { bang.visible = false; fishAnim.phase = 'wait'; fishAnim.t = 0; fishAnim.biteT = 1.4 + Math.random(); }
        }
        bobber.position.y = by;
        if (fishAnim.phase === 'catch') {
          const k = Math.min(1, fishAnim.t / 1.3);
          jumpFish.visible = k < 1;
          jumpFish.position.y = WATER_Y + Math.sin(k * Math.PI) * 2.4;
          jumpFish.position.x += (tip.x - jumpFish.position.x) * dt * 1.6;
          jumpFish.position.z += (tip.z - jumpFish.position.z) * dt * 1.6;
          jumpFish.rotation.z = k * Math.PI * 1.2;
          rodPivot.rotation.x = 0.55 - Math.sin(k * Math.PI) * 0.9;
          bobber.position.lerp(jumpFish.position, 0.5);
          if (k >= 1) { fishAnim.phase = 'wait'; fishAnim.t = 0; fishAnim.biteT = 1.5 + Math.random(); bobber.position.copy(fishAnim.target); jumpFish.visible = false; rippleAt(fishAnim.target.x, fishAnim.target.z); }
        }
        updateLine(tip, bobber.position);
      }
    }

    // 蒸汽：喝咖啡時從杯子冒出，咖啡座桌上的杯子也持續冒熱氣
    steamAcc += dt;
    if (steamAcc > 0.16) {
      steamAcc = 0;
      if (cupGroup.visible) {
        cupGroup.getWorldPosition(_cupW);
        spawnSteam(_cupW.x, _cupW.y + 0.12, _cupW.z);
      }
      tableCup.getWorldPosition(_cupW);
      if (!isOutdoor || isOutdoor()) spawnSteam(_cupW.x, _cupW.y + 0.1, _cupW.z);
    }
    for (let i = steam.length - 1; i >= 0; i--) {
      const m = steam[i];
      m.userData.life -= dt;
      const k = 1 - m.userData.life / m.userData.max;
      m.position.y += dt * 0.42;
      m.position.x += Math.sin(tAll * 2 + m.userData.ph) * dt * 0.12;
      m.scale.setScalar(0.12 + k * 0.34);
      m.material.opacity = 0.55 * (1 - k);
      if (m.userData.life <= 0) { root.remove(m); steam.splice(i, 1); }
    }
    if (coffeeShowT > 0) coffeeShowT = Math.max(0, coffeeShowT - dt);
    const fishPoseOn = rodPivot.visible && fishAnim.phase !== 'idle';
    if (fishPoseOn) applyFishBodyMotion(tAll);
    else if (fishPoseWasOn) resetFishBodyMotion();
    fishPoseWasOn = fishPoseOn;
    applyRidePose();
    checkNear();
  }

  // 釣魚時角色本身的動作：拿竿、拋竿、等待、咬鉤、收竿，手臂與身體跟著動
  function applyFishBodyMotion(tAll) {
    if (!rodPivot.visible || fishAnim.phase === 'idle' || !arms) return;
    const A = arms, ph = fishAnim.phase, t = fishAnim.t;
    let r = -0.95, l = -0.7, lean = 0.04, twist = 0;
    if (ph === 'cast') {
      const k = Math.min(1, t / 0.9);
      if (k < 0.35) { const q = k / 0.35; r = -0.95 - 1.25 * q; l = -0.7 - 0.8 * q; lean = -0.16 * q; twist = -0.35 * q; }
      else { const q = (k - 0.35) / 0.65; r = -2.2 + 1.35 * q; l = -1.5 + 0.85 * q; lean = -0.16 + 0.34 * q; twist = -0.35 + 0.55 * q; }
    } else if (ph === 'wait') {
      r = -0.9 + Math.sin(tAll * 1.6) * 0.06; l = -0.65 + Math.sin(tAll * 1.6) * 0.05;
    } else if (ph === 'bite') {
      r = -1.05 + Math.sin(tAll * 16) * 0.22; l = -0.8 + Math.sin(tAll * 16) * 0.18; lean = 0.12;
    } else if (ph === 'catch') {
      const k = Math.min(1, t / 1.3);
      const pull = Math.sin(k * Math.PI);
      r = -0.9 - 1.35 * pull; l = -0.65 - 1.05 * pull; lean = -0.28 * pull; twist = -0.25 * pull;
    }
    if (A[1]) { A[1].rotation.x = r; A[1].rotation.z = -0.18; }
    if (A[0]) { A[0].rotation.x = l; A[0].rotation.z = 0.22; }
    if (body) { body.rotation.x = lean; body.rotation.y = twist; }
    rodPivot.rotation.z = 0;
  }
  let fishPoseWasOn = false;
  function resetFishBodyMotion() {
    if (arms) { if (arms[0]) arms[0].rotation.z = 0; if (arms[1]) arms[1].rotation.z = 0; }
    if (body) { body.rotation.x = 0; body.rotation.y = 0; }
  }

  // 騎乘：角色坐在寵物背上，雙腿向前跨坐
  function applyRidePose() {
    const riding = !!window.__nyePetRide;
    if (riding && legsRef) {
      legsRef[0].rotation.x = -1.25; legsRef[1].rotation.x = -1.25;
      legsRef[0].rotation.z = 0.42; legsRef[1].rotation.z = -0.42;
      if (arms && coffeeDrinkT <= 0 && !(rodPivot.visible && fishAnim.phase !== 'idle')) {
        arms[0].rotation.x = -0.85; arms[1].rotation.x = -0.85;
      }
    } else if (ridePoseWas && legsRef) {
      legsRef[0].rotation.z = 0; legsRef[1].rotation.z = 0;
    }
    ridePoseWas = riding;
  }
  let ridePoseWas = false;
  const legsRef = legs || null;

  function tick(dt, tAll) {
    tickLeisureFx(dt, tAll);
    tickArcade3D(dt);
    // 小貓尾巴與跳動
    catTail.rotation.z = Math.sin(tAll * 3.2) * 0.25;
    if (catHopT > 0) {
      catHopT = Math.max(0, catHopT - dt);
      cat.position.y = Math.sin((1 - catHopT / 0.85) * Math.PI * 2) * 0.22;
      if (cat.position.y < 0) cat.position.y = 0;
    } else {
      cat.position.y = 0;
    }

    // 愛心粒子
    for (let i = hearts.length - 1; i >= 0; i--) {
      const h = hearts[i];
      h.userData.life -= dt;
      h.position.y += h.userData.vy * dt;
      h.material.opacity = Math.max(0, h.userData.life / 1.5);
      if (h.userData.life <= 0) { root.remove(h); hearts.splice(i, 1); }
    }

    // 水池波紋
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.userData.age += dt;
      if (r.userData.age < 0) { r.visible = false; continue; }
      r.visible = true;
      const p = r.userData.age / r.userData.max;
      r.scale.setScalar(1 + p * 6.2);
      r.material.opacity = Math.max(0, (1 - p) * 0.85);
      if (p >= 1) { root.remove(r); ripples.splice(i, 1); }
    }

    // 櫻花瓣雨
    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i];
      p.userData.life -= dt;
      p.position.y -= p.userData.vy * dt;
      p.position.x += (p.userData.vx + Math.sin(tAll * 2 + i) * 0.4) * dt;
      p.position.z += (p.userData.vz + Math.cos(tAll * 1.7 + i) * 0.3) * dt;
      p.rotation.x += p.userData.spin * dt;
      p.rotation.y += p.userData.spin * 0.7 * dt;
      if (p.position.y < 0.08 || p.userData.life <= 0) {
        root.remove(p);
        petals.splice(i, 1);
      }
    }

    // 提神光環
    const auraLeft = auraUntil - Date.now();
    if (auraLeft > 0) {
      auraGroup.visible = true;
      auraRing.rotation.z = tAll * 0.8;
      auraRing.material.opacity = 0.38 + Math.sin(tAll * 3) * 0.14;
      auraDots.forEach((d, i) => {
        const a = tAll * 1.6 + d.userData.ph;
        const r = 0.72 + Math.sin(tAll * 2 + i) * 0.12;
        d.position.set(Math.cos(a) * r, 0.35 + ((tAll * 0.65 + i * 0.23) % 1.85), Math.sin(a) * r);
      });
    } else if (auraGroup.visible) {
      auraGroup.visible = false;
    }

    // 角色動作（咖啡喝杯 or 拍貼動作）
    const wantCup = coffeeDrinkT > 0 || photoPose === 'coffee';
    if (coffeeDrinkT <= 0 && coffeePoseWas) { coffeePoseWas = false; cupGroup.scale.setScalar(1); if (head && !photoPose) head.rotation.x = 0; if (arms && arms[1]) arms[1].rotation.z = 0; }
    cupGroup.visible = wantCup;
    if (coffeeDrinkT > 0) {
      coffeeDrinkT = Math.max(0, coffeeDrinkT - dt);
      // 喝咖啡動作：杯子舉到嘴邊 → 停住喝一口（點頭）→ 放下，循環，一眼看得出在喝
      const cyc = (7.5 - coffeeDrinkT) % 2.4;
      let lift;
      if (cyc < 0.8) lift = cyc / 0.8;
      else if (cyc < 1.7) lift = 1;
      else lift = Math.max(0, 1 - (cyc - 1.7) / 0.7);
      lift = lift * lift * (3 - 2 * lift);
      if (arms && arms[1]) {
        arms[1].rotation.x = -0.55 + (-1.95 - -0.55) * lift; // 舉到嘴邊就停，不再舉過頭
        arms[1].rotation.z = 0.05 - 0.62 * lift;
      }
      if (arms && arms[0]) arms[0].rotation.x = -0.35 * lift;
      if (head) head.rotation.x = (cyc >= 0.8 && cyc < 1.7) ? 0.16 + Math.sin(tAll * 7) * 0.05 : -0.05 * lift;
      cupGroup.scale.setScalar(1.7);
      coffeePoseWas = true;
    } else if (photoPose === 'wave' && arms && arms[0]) {
      arms[0].rotation.z = -2.55 + Math.sin(tAll * 11) * 0.35;
      arms[0].rotation.x = -0.25;
    } else if (photoPose === 'coffee' && arms && arms[1]) {
      arms[1].rotation.x = -1.15;
      arms[1].rotation.z = 0.22;
    } else if (photoPose === 'thumbs' && arms && arms[1]) {
      arms[1].rotation.x = -1.55;
      arms[1].rotation.z = 0.35;
      if (arms[0]) arms[0].rotation.z = -0.2;
    }
  }

  function applyCamera(camPosT, camLookT) {
    if (camOverride) {
      camPosT.set(camOverride.pos[0], camOverride.pos[1], camOverride.pos[2]);
      camLookT.set(camOverride.look[0], camOverride.look[1], camOverride.look[2]);
      return true;
    }
    if (benchOrbitOn) {
      benchOrbitAng += 0.0045;
      const r = 13.5;
      camPosT.set(-15.5 + Math.sin(benchOrbitAng) * r, 5.4, 6.5 + Math.cos(benchOrbitAng) * r);
      camLookT.set(2.0, 2.2, 8.0);
      return true;
    }
    return false;
  }

  function pick(ray) {
    if (isOutdoor && !isOutdoor()) return false;
    const zp = zonePetAt(ray);
    if (zp >= 0) { if (onPickCb) onPickCb('zonepet:' + zp); return true; }
    const hit = ray.intersectObjects(pickMeshes, false)[0];
    if (!hit) return false;
    const id = hit.object.userData.leisureId;
    if (onPickCb) onPickCb(id);
    return true;
  }

  /* 舒壓機台：掉落物在實際 3D 場景中落下，角色左右移動接住 */
  const arcadeEmojiTex = {};
  function emojiTex(ico) {
    if (arcadeEmojiTex[ico]) return arcadeEmojiTex[ico];
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    g.font = '96px "Apple Color Emoji", "Noto Color Emoji", "Segoe UI Emoji", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(ico, 64, 70);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    arcadeEmojiTex[ico] = tex;
    return tex;
  }
  const arcadeGame = { on: false, running: false, px: 0, dir: 0, items: [], events: [], tray: null };
  const arcadeTray = new T.Group();
  const trayMesh = new T.Mesh(new T.CylinderGeometry(0.62, 0.5, 0.1, 20), new T.MeshStandardMaterial({ color: 0xf5cf7a, metalness: 0.6, roughness: 0.3, emissive: 0x8a5a18, emissiveIntensity: 0.4 }));
  trayMesh.position.y = 0.95; arcadeTray.add(trayMesh);
  arcadeTray.visible = false;
  root.add(arcadeTray);
  const ARCADE_LANE = 2.6;
  function arcadeStandX() { return SPOTS.arcade.x + arcadeGame.px; }
  function placeAtArcade() {
    arcadeGame.px = 0;
    avatar.position.set(SPOTS.arcade.x, 0, SPOTS.arcade.z + 2.3);
    avatar.rotation.y = Math.PI;
    arcadeTray.visible = true;
    arcadeTray.position.set(SPOTS.arcade.x, 0, SPOTS.arcade.z + 1.55);
    arcadeGame.on = true;
  }
  function setArcadeCam(on) {
    if (on) {
      camOverride = { arcade: true, pos: [SPOTS.arcade.x, 5.2, SPOTS.arcade.z + 9.2], look: [SPOTS.arcade.x, 1.8, SPOTS.arcade.z + 0.6] };
      benchOrbitOn = false;
    } else if (camOverride && camOverride.arcade) camOverride = null;
  }
  function clearArcadeItems() {
    arcadeGame.items.forEach(it => root.remove(it.sp));
    arcadeGame.items = [];
  }
  function leaveArcadeScene() {
    arcadeGame.on = false; arcadeGame.running = false; arcadeGame.dir = 0;
    clearArcadeItems();
    arcadeTray.visible = false;
    setArcadeCam(false);
  }
  function arcadeSpawn(kind) {
    const sp = new T.Sprite(new T.SpriteMaterial({ map: emojiTex(kind.ico), transparent: true, depthWrite: false }));
    sp.scale.set(1.25, 1.25, 1);
    const x = SPOTS.arcade.x + (Math.random() - 0.5) * ARCADE_LANE * 2;
    sp.position.set(x, 4.3, SPOTS.arcade.z + 1.55);
    root.add(sp);
    arcadeGame.items.push({ sp, speed: kind.speed / 42, good: kind.good, pts: kind.pts, ico: kind.ico });
  }
  function tickArcade3D(dt) {
    if (!arcadeGame.on) return;
    if (arcadeGame.running && arcadeGame.dir) {
      arcadeGame.px = Math.max(-ARCADE_LANE, Math.min(ARCADE_LANE, arcadeGame.px + arcadeGame.dir * 4.2 * dt));
    }
    if (arcadeGame.running) {
      avatar.position.x += (arcadeStandX() - avatar.position.x) * Math.min(1, dt * 14);
      avatar.position.z = SPOTS.arcade.z + 2.3;
    }
    arcadeTray.position.x = avatar.position.x;
    for (let i = arcadeGame.items.length - 1; i >= 0; i--) {
      const it = arcadeGame.items[i];
      it.sp.position.y -= it.speed * dt;
      if (it.sp.position.y <= 1.25 && it.sp.position.y >= 0.55 && Math.abs(it.sp.position.x - avatar.position.x) < 0.75) {
        arcadeGame.events.push({ hit: true, good: it.good, pts: it.pts });
        burst(it.sp.position.x, 1.1, it.sp.position.z, it.good ? 14 : 8, it.good ? [0xffe08a, 0xfff6cf, 0xffc23a] : [0xff6b7a, 0xff9aa5], { up: 2.2, spread: 1.2 });
        root.remove(it.sp); arcadeGame.items.splice(i, 1);
        continue;
      }
      if (it.sp.position.y < 0.2) { root.remove(it.sp); arcadeGame.items.splice(i, 1); }
    }
  }
  function placeAtWish() {
    avatar.position.set(SPOTS.wish.x, 0, SPOTS.wish.z + 1.4);
    avatar.rotation.y = Math.PI;
  }
  function setWishCam(on) {
    if (on) {
      camOverride = { wish: true, pos: [SPOTS.wish.x + 3.8, 4.2, SPOTS.wish.z + 6.2], look: [FISH_WATER.x + 1.5, 0.8, FISH_WATER.z] };
      benchOrbitOn = false;
    } else if (camOverride && camOverride.wish) camOverride = null;
  }
  function wishSplash() {
    triggerPondRipple();
    burst(FISH_WATER.x + 2.2, 0.6, FISH_WATER.z + 0.4, 26, [0xffe08a, 0xfff6cf, 0xbfefff], { up: 2.6, spread: 1.6 });
  }
  function setCafeCam(on) {
    if (on) {
      // 從角色正面斜前方看：角色面向 +x，正面鏡頭才看得到手上的杯子與舉杯喝的動作
      camOverride = { cafe: true, pos: [SPOTS.cafe.x + 4.6, 2.9, SPOTS.cafe.z + 3.4], look: [SPOTS.cafe.x - 1.0, 1.35, SPOTS.cafe.z + 0.2] };
      benchOrbitOn = false;
    } else if (camOverride && camOverride.cafe) camOverride = null;
  }
  function placeAtEgg(kind) {
    if (kind === 'sakura') { avatar.position.set(SPOTS.sakura.x + 1.2, 0, SPOTS.sakura.z); avatar.rotation.y = -0.6; }
    else if (kind === 'cat') { avatar.position.set(SPOTS.cat.x + 1.1, 0, SPOTS.cat.z + 0.9); avatar.rotation.y = -2.3; }
  }

  const handle = {
    pick,
    tick,
    applyCamera,
    triggerPondRipple,
    triggerSakuraRain,
    petPlazaCat,
    setAuraDuration,
    getAuraUntil: () => auraUntil,
    setPhotoPose,
    setCamOverride,
    enterBenchOrbit,
    exitBenchOrbit,
    isBenchOrbit: () => benchOrbitOn,
    captureFrame,
    setOnPick: (fn) => { onPickCb = fn; },
    spots: SPOTS,
    startFishing,
    stopFishing,
    placeAtFishSpot,
    setFishCam,
    rodVisible: () => rodPivot.visible,
    lineVisible: () => line.visible,
    bobberVisible: () => bobber.visible,
    fishBite,
    fishCatch,
    fishMiss,
    startCoffeeShow,
    fishPhase: () => fishAnim.phase,
    coffeeShowing: () => coffeeShowT > 0,
    steamCount: () => steam.length,
    setOnNear: (fn) => { onNearCb = fn; },
    getNear: () => nearSpot,
    petZone: PET_ZONE,
    claimZonePet,
    getNearPet: () => nearPet,
    setOnNearPet: (fn) => { onNearPetCb = fn; },
    placeAvatar: (x, z, ry) => {
      avatar.position.set(x, 0, z);
      avatar.rotation.y = ry;
    },
    getAvatarState: () => ({ x: avatar.position.x, z: avatar.position.z, ry: avatar.rotation.y }),
    placeAtArcade,
    setArcadeCam,
    leaveArcadeScene,
    arcadeSpawn,
    arcadeSetDir: (d) => { arcadeGame.dir = d; },
    arcadeSetRunning: (v) => { arcadeGame.running = !!v; },
    arcadeTakeEvents: () => { const e = arcadeGame.events; arcadeGame.events = []; return e; },
    arcadeClear: clearArcadeItems,
    arcadeOn: () => arcadeGame.on,
    arcadeItemCount: () => arcadeGame.items.length,
    placeAtWish,
    setWishCam,
    wishSplash,
    setCafeCam,
    placeAtEgg,
  };

  window.__niumaLeisure = handle;
  return handle;
}

/* ---------- 4. UI 休閒中心與五項功能互動（由 app.js 呼叫） ---------- */
export function installLeisure(ctx) {
  const { isGM, getCoins, addCoins, toast, getWorld, closePanel } = ctx;

  function freshData() {
    return {
      wishDay: null,
      wishCount: 0,
      lastWish: null,
      fishBag: {},
      coffeeCount: 0,
      arcadeBest: 0,
      titles: [],
      deskOwned: ['succulent'],
      deskSlots: { s0: 'succulent' },
    };
  }

  let memGmData = freshData();
  memGmData.deskOwned = DESK_ITEMS.map(i => i.id);

  function loadData() {
    if (isGM()) return memGmData;
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      return { ...freshData(), ...(raw || {}) };
    } catch {
      return freshData();
    }
  }

  function saveData(d) {
    if (isGM()) { memGmData = d; return; }
    try { localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch {}
  }

  let data = loadData();
  let activeTab = 'pet';
  let selectedSlot = 's0';

  /* 建立 DOM 容器（只建立一次） */
  const auraPill = document.createElement('div');
  auraPill.id = 'lsAuraPill';
  auraPill.className = 'ls-aura-pill';
  auraPill.hidden = true;
  document.body.appendChild(auraPill);

  const overlay = document.createElement('div');
  overlay.id = 'leisureHub';
  overlay.className = 'ls-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="ls-modal" role="dialog" aria-modal="true" aria-labelledby="lsTitle">
      <header class="ls-head">
        <div class="ls-head-left">
          <p class="ls-kicker">🎆 S.T.A.R 史塔廣場・2027 跨年遊樂場</p>
          <h2 class="ls-title" id="lsTitle">🎮 跨年遊樂場 <span class="ls-gm-tag" id="lsGmTag" hidden>GM 預覽</span></h2>
        </div>
        <div class="ls-head-actions">
          <span class="ls-coin-badge">🪙 <b id="lsCoins">0</b></span>
          <button type="button" class="ls-icon-btn" id="lsMuteBtn" aria-label="切換音效">🔊</button>
          <button type="button" class="ls-icon-btn" id="lsCloseBtn" aria-label="關閉">✕</button>
        </div>
      </header>
      <nav class="ls-tabs" role="tablist">
        <button type="button" class="ls-tab" data-tab="pet">🐾 限定寵物</button>
        <button type="button" class="ls-tab" data-tab="pond">🎣 釣魚區</button>
        <button type="button" class="ls-tab" data-tab="coffee">☕ 露天咖啡座</button>
        <button type="button" class="ls-tab" data-tab="photo">📸 拍貼機</button>
        <button type="button" class="ls-tab" data-tab="egg">🐱 彩蛋工位</button>
      </nav>
      <div class="ls-body" id="lsBody"></div>
    </div>
  `;
  document.body.appendChild(overlay);

  /* 拍貼機浮動條 */
  const photoBar = document.createElement('div');
  photoBar.id = 'lsPhotoBar';
  photoBar.className = 'ls-photo-bar';
  photoBar.hidden = true;
  photoBar.innerHTML = `
    <div class="ls-photo-row">
      <span class="ls-photo-label">機位</span>
      <button type="button" class="ls-chip-btn on" data-cam="sakura">🌸 櫻花樹下</button>
      <button type="button" class="ls-chip-btn" data-cam="rainbow">🌈 彩虹路</button>
      <button type="button" class="ls-chip-btn" data-cam="gate">🏛️ 大樓正門</button>
    </div>
    <div class="ls-photo-row">
      <span class="ls-photo-label">動作</span>
      <button type="button" class="ls-chip-btn on" data-pose="wave">👋 揮手</button>
      <button type="button" class="ls-chip-btn" data-pose="coffee">☕ 喝咖啡</button>
      <button type="button" class="ls-chip-btn" data-pose="thumbs">👍 比讚</button>
    </div>
    <div class="ls-photo-row">
      <span class="ls-photo-label">浮水印</span>
      <button type="button" class="ls-chip-btn on" id="lsNyeStampBtn">🎆 2027 新年宣言</button>
    </div>
    <div class="ls-photo-row" style="justify-content:space-between;margin-top:2px">
      <button type="button" class="ls-btn" id="lsSnapBtn">📸 拍下存圖</button>
      <button type="button" class="ls-btn ghost" id="lsPhotoExitBtn">✕ 離開拍貼</button>
    </div>
  `;
  document.body.appendChild(photoBar);

  /* 長椅看風景起身條 */
  const benchBar = document.createElement('div');
  benchBar.id = 'lsBenchBar';
  benchBar.className = 'ls-bench-bar';
  benchBar.hidden = true;
  benchBar.innerHTML = `<span>🪑 坐在廣場長椅欣賞風景中…</span><button type="button" class="ls-btn" id="lsBenchStandBtn">起身</button>`;
  document.body.appendChild(benchBar);

  /* 提神光環倒數計時器 */
  function syncAuraPill() {
    const l3 = window.__niumaLeisure;
    const until = l3 ? l3.getAuraUntil() : 0;
    const rem = Math.ceil((until - Date.now()) / 1000);
    if (rem > 0) {
      const m = Math.floor(rem / 60);
      const sec = String(rem % 60).padStart(2, '0');
      auraPill.textContent = `✨ 提神光環 ${m}:${sec}`;
      auraPill.hidden = false;
    } else if (!auraPill.hidden) {
      auraPill.hidden = true;
    }
  }
  setInterval(syncAuraPill, 1000);

  function refreshHeader() {
    const coinsEl = overlay.querySelector('#lsCoins');
    const gmTag = overlay.querySelector('#lsGmTag');
    if (coinsEl) coinsEl.textContent = isGM() ? '∞' : Number(getCoins() || 0).toLocaleString('zh-TW');
    if (gmTag) gmTag.hidden = !isGM();
    overlay.querySelectorAll('.ls-tab').forEach(b => b.classList.toggle('on', b.dataset.tab === activeTab));
  }

  /* 清理進行中的小遊戲計時器 */
  let fishRaf = 0;
  let arcadeRaf = 0;
  let arcadeKeyHandler = null;
  let fishKeyHandler = null;

  function stopMiniGames() {
    if (fishRaf) { cancelAnimationFrame(fishRaf); fishRaf = 0; }
    if (arcadeRaf) { cancelAnimationFrame(arcadeRaf); arcadeRaf = 0; }
    if (arcadeKeyHandler) { window.removeEventListener('keydown', arcadeKeyHandler); window.removeEventListener('keyup', arcadeKeyHandler); arcadeKeyHandler = null; }
    if (fishKeyHandler) { window.removeEventListener('keydown', fishKeyHandler); fishKeyHandler = null; }
    if (sceneFish.active) leaveSceneFish(true);
    else stowRod();
    if (sceneArcade.active) leaveSceneArcade(true);
  }

  function stowRod() {
    const l3 = window.__niumaLeisure;
    if (l3 && l3.stopFishing) l3.stopFishing();
  }

  function openHub(tab = 'pet') {
    if (sceneFish.active) leaveSceneFish(true);
    leaveOtherScenes(null);
    data = loadData();
    activeTab = tab;
    if (closePanel) closePanel();
    overlay.hidden = false;
    refreshHeader();
    renderTab();
  }

  function closeHub() {
    stopMiniGames();
    overlay.hidden = true;
  }

  overlay.querySelector('#lsCloseBtn').onclick = closeHub;
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeHub(); });
  overlay.querySelector('#lsMuteBtn').onclick = (e) => {
    audio.muted = !audio.muted;
    e.currentTarget.textContent = audio.muted ? '🔇' : '🔊';
    toast(audio.muted ? '休閒音效已靜音' : '休閒音效已開啟');
  };
  overlay.querySelectorAll('.ls-tab').forEach(btn => {
    btn.onclick = () => {
      stopMiniGames();
      activeTab = btn.dataset.tab;
      refreshHeader();
      renderTab();
    };
  });

  /* ---------- 場景釣魚：在實際戶外 3D 場景裡玩，操作列浮在場景下方 ---------- */
  const sceneFish = { active: false, playing: false };
  const fishHud = document.createElement('div');
  fishHud.id = 'lsFishHud';
  fishHud.className = 'ls-fish-hud';
  fishHud.hidden = true;
  fishHud.innerHTML = `
    <div class="ls-fish-hud-top">
      <b>🎣 跨年釣魚區</b>
      <span class="ls-fish-hud-timer" id="lsFishTimer">準備就緒</span>
      <button type="button" class="ls-fish-hud-x" id="lsFishLeave" aria-label="離開釣魚">✕ 離開</button>
    </div>
    <div class="ls-fish-meta">
      <span>本次漁獲：<b id="lsFishScore">0</b> 薪水</span>
      <span id="lsFishMsg">點下方開始 10 秒釣魚</span>
    </div>
    <div class="ls-fish-stage" id="lsFishStage">
      <div class="ls-fish-zone" id="lsFishZone" style="left:36%;width:24%"></div>
      <div class="ls-fish-cursor" id="lsFishCursor" style="left:10%"></div>
    </div>
    <button type="button" class="ls-btn cyan full" id="lsFishBtn">🎣 開始 10 秒釣魚</button>
  `;
  document.body.appendChild(fishHud);

  function stopMiniGamesSoft() {
    if (fishRaf) { cancelAnimationFrame(fishRaf); fishRaf = 0; }
    if (arcadeRaf) { cancelAnimationFrame(arcadeRaf); arcadeRaf = 0; }
    if (arcadeKeyHandler) { window.removeEventListener('keydown', arcadeKeyHandler); window.removeEventListener('keyup', arcadeKeyHandler); arcadeKeyHandler = null; }
    if (fishKeyHandler) { window.removeEventListener('keydown', fishKeyHandler); fishKeyHandler = null; }
  }

  function leaveSceneFish(silent) {
    if (!sceneFish.active && fishHud.hidden) { stowRod(); return; }
    sceneFish.active = false;
    sceneFish.playing = false;
    stopMiniGamesSoft();
    fishHud.hidden = true;
    stowRod();
    const l3 = window.__niumaLeisure;
    if (l3 && l3.setFishCam) l3.setFishCam(false);
    if (!silent) toast('已收起釣竿，離開釣魚區');
  }

  /* 走路前往戶外休閒點：人在室內先走出大樓；出到戶外後從當時位置沿既有路徑走過去，不瞬移 */
  let leisureWalkSeq = 0;
  const WALK_TXT = { fish: '🎣 正在走向跨年釣魚區…', cafe: '☕ 正在走向露天咖啡座…', pet: '🐾 正在走向寵物領養區…' };
  const walkTip = document.createElement('div');
  walkTip.id = 'lsWalkTip';
  walkTip.className = 'ls-near-bar';
  walkTip.hidden = true;
  walkTip.style.pointerEvents = 'none';
  document.body.appendChild(walkTip);
  async function walkToLeisureSpot(x, z, face, kind) {
    const seq = ++leisureWalkSeq;
    const w = getWorld && getWorld();
    if (!w || !w.walkLeisureTo) return false;
    if (w.isOutdoor && !w.isOutdoor() && w.exitToPlaza) {
      try { await w.exitToPlaza(); } catch {}
      if (seq !== leisureWalkSeq) return false;
    }
    walkTip.innerHTML = `<span>${WALK_TXT[kind] || '正在走過去…'}</span>`;
    walkTip.hidden = false;
    let ok = false;
    try { ok = await w.walkLeisureTo(x, z, face); } catch { ok = false; }
    if (seq === leisureWalkSeq) walkTip.hidden = true;
    return seq === leisureWalkSeq && !!ok;
  }

  async function enterSceneFish() {
    overlay.hidden = true;
    stopMiniGamesSoft();
    leaveOtherScenes('fish');
    data = loadData();
    const l3 = window.__niumaLeisure;
    stowRod();
    if (l3 && l3.setFishCam) l3.setFishCam(false);
    fishHud.hidden = true;
    sceneFish.active = false;
    sceneFish.playing = false;
    const ok = await walkToLeisureSpot(-24.0, 23.15, Math.PI, 'fish');
    if (!ok) return;
    if (l3 && l3.placeAtFishSpot) l3.placeAtFishSpot(); // 已走到定位，只校正面向水池
    if (l3 && l3.setFishCam) l3.setFishCam(true);
    sceneFish.active = true;
    sceneFish.playing = false;
    fishHud.hidden = false;
    bindSceneFishRound();
    const nb = document.getElementById('lsNearBar');
    if (nb) nb.hidden = true;
  }
  fishHud.querySelector('#lsFishLeave').onclick = () => leaveSceneFish(false);

  // 走開釣魚區、離開戶外：收竿並收起操作列；任何情況下沒在釣魚就不准拿著竿
  setInterval(() => {
    const l3 = window.__niumaLeisure;
    if (!sceneFish.active) {
      if (l3 && l3.rodVisible && l3.rodVisible()) l3.stopFishing();
      return;
    }
    const st = l3 && l3.getAvatarState ? l3.getAvatarState() : null;
    const w = getWorld && getWorld();
    const leftOutdoor = w && w.isOutdoor && !w.isOutdoor();
    if (leftOutdoor || (st && Math.hypot(st.x - (-24.0), st.z - 23.15) > 4.6)) leaveSceneFish(true);
    else if (!sceneFish.playing && l3 && l3.rodVisible && l3.rodVisible()) l3.stopFishing();
  }, 300);

  /* ---------- 分頁 1：花園水池「摸魚釣魚／許願池」 ---------- */
  /* 互動視窗內的釣魚動畫（拋竿、浮標、水波、咬鉤、水花、魚躍、金光） */
  const pondAnim = { cv: null, g: null, raf: 0, phase: 'idle', t: 0, parts: [], rings: [], biteT: 0, flash: 0, fish: null, last: 0 };
  function pondBurst(x, y, n, cols, up = 4) {
    for (let i = 0; i < n; i++) pondAnim.parts.push({ x: 420 + (Math.random() - 0.5) * 10, y: 214, vx: (Math.random() - 0.5) * 5, vy: -up * (0.5 + Math.random()), life: 0.9, max: 0.9, c: cols[i % cols.length], r: 2 + Math.random() * 3 });
  }
  function pondStart() {
    pondAnim.phase = 'cast'; pondAnim.t = 0; pondAnim.fish = null; pondAnim.biteT = 0;
    pondAnim.parts.length = 0; pondAnim.rings.length = 0;
    pondLoop();
  }
  function pondBite() { if (pondAnim.phase === 'wait' || pondAnim.phase === 'idle') { pondAnim.phase = 'bite'; pondAnim.t = 0; pondBurst(0, 0, 14, ['#e8f8ff', '#9fdcff', '#fff'], 4); pondAnim.rings.push({ r: 6, a: 1 }); } }
  function pondCatch(perfect) {
    pondAnim.phase = 'catch'; pondAnim.t = 0;
    pondAnim.fish = { perfect };
    pondBurst(0, 0, 26, ['#e8f8ff', '#9fdcff', '#fff'], 6);
    if (perfect) { pondAnim.flash = 1; pondBurst(0, 0, 24, ['#ffe08a', '#fff6cf', '#ffc23a'], 3); }
  }
  function pondMiss() { pondAnim.phase = 'wait'; pondAnim.t = 0; pondBurst(0, 0, 8, ['#e8f8ff', '#fff'], 3); }
  function pondLoop(ts = performance.now()) {
    pondAnim.raf = 0;
    const cv = pondAnim.cv;
    if (!cv || !cv.isConnected) return;
    const dt = Math.min(0.05, pondAnim.last ? (ts - pondAnim.last) / 1000 : 0.016);
    pondAnim.last = ts;
    drawPond(dt, ts / 1000);
    pondAnim.raf = requestAnimationFrame(pondLoop);
  }
  function drawPond(dt, t) {
    const g = pondAnim.g, W = 640, H = 300;
    const horizon = 118;
    // 夜空
    const sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#05081a'); sky.addColorStop(1, '#141a3a');
    g.fillStyle = sky; g.fillRect(0, 0, W, horizon);
    // 遠方煙火
    for (let k = 0; k < 3; k++) {
      const ph = (t * 0.45 + k * 0.37) % 1;
      const cx = 120 + k * 200, cy = 40 + (k % 2) * 18;
      const cols = ['#ffd36b', '#ff6fb5', '#7fd8ff'];
      g.globalAlpha = Math.max(0, 1 - ph) * 0.9;
      g.strokeStyle = cols[k]; g.lineWidth = 2;
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        const r0 = ph * 46, r1 = ph * 60;
        g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 + ph * ph * 14); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 + ph * ph * 18); g.stroke();
      }
    }
    g.globalAlpha = 1;
    g.fillStyle = '#ffe6a3'; g.font = '700 20px "Noto Serif CJK TC", serif'; g.textAlign = 'left';
    g.fillText('🎆 2027 跨年釣魚區', 16, 30);
    // 水面
    const water = g.createLinearGradient(0, horizon, 0, H);
    water.addColorStop(0, '#0d3a5c'); water.addColorStop(1, '#04162a');
    g.fillStyle = water; g.fillRect(0, horizon, W, H - horizon);
    g.strokeStyle = 'rgba(160, 220, 255, 0.18)'; g.lineWidth = 1.5;
    for (let y = horizon + 14; y < H; y += 18) {
      g.beginPath();
      for (let x = 0; x <= W; x += 12) { const yy = y + Math.sin(x * 0.03 + t * 2 + y) * 2.2; if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy); }
      g.stroke();
    }
    // 木棧台
    g.fillStyle = '#5a3a22'; g.fillRect(0, 196, 150, 104);
    g.strokeStyle = '#d9a441'; g.lineWidth = 3; g.beginPath(); g.moveTo(150, 196); g.lineTo(150, 300); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2;
    for (let y = 210; y < 300; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(150, y); g.stroke(); }

    const A = pondAnim;
    A.t += dt;
    const bobX = 420, bobY = 214;
    // 角色（簡化牛馬）：身體、頭、手
    const px = 78, py = 196;
    g.fillStyle = '#1d2746'; g.fillRect(px - 16, py - 62, 32, 62);
    g.fillStyle = '#f1d2b6'; g.beginPath(); g.arc(px, py - 78, 15, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2a1d14'; g.beginPath(); g.arc(px, py - 86, 15, Math.PI, 0); g.fill();

    // 釣竿角度
    let ang = -0.95;
    let bx = bobX, by = bobY + Math.sin(t * 3.2) * 4;
    let showBob = A.phase !== 'idle';
    if (A.phase === 'cast') {
      const k = Math.min(1, A.t / 0.9);
      ang = k < 0.35 ? -0.95 - 1.1 * (k / 0.35) : -2.05 + 1.25 * ((k - 0.35) / 0.65);
      if (k >= 0.35) {
        const kk = (k - 0.35) / 0.65;
        bx = px + 60 + (bobX - px - 60) * kk;
        by = py - 120 + (bobY - (py - 120)) * kk - Math.sin(kk * Math.PI) * 90;
      } else showBob = false;
      if (k >= 1) { A.phase = 'wait'; A.t = 0; A.biteT = 1.5 + Math.random(); A.rings.push({ r: 4, a: 1 }); pondBurst(bobX, bobY, 8, ['#e8f8ff', '#fff'], 3); }
    } else if (A.phase === 'wait') {
      A.biteT -= dt;
      if (A.biteT <= 0) pondBite();
      if (Math.random() < dt * 0.8) A.rings.push({ r: 4, a: 0.6 });
    } else if (A.phase === 'bite') {
      by = bobY + 8 + Math.sin(t * 20) * 5;
      ang = -0.8 + Math.sin(t * 16) * 0.06;
      if (Math.random() < dt * 10) pondBurst(bobX, bobY, 2, ['#e8f8ff', '#fff'], 3);
      if (A.t > 2.6) { A.phase = 'wait'; A.t = 0; A.biteT = 1.4 + Math.random(); }
    } else if (A.phase === 'catch') {
      const k = Math.min(1, A.t / 1.3);
      ang = -0.95 - Math.sin(k * Math.PI) * 0.9;
      showBob = false;
      const fx = bobX + (px + 70 - bobX) * k;
      const fy = bobY - Math.sin(k * Math.PI) * 150;
      g.save(); g.translate(fx, fy); g.rotate(-Math.PI / 2 + k * Math.PI * 1.4);
      g.fillStyle = A.fish && A.fish.perfect ? '#ffbf3f' : '#ff9a4a';
      g.beginPath(); g.ellipse(0, 0, 14, 30, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(0, 26); g.lineTo(-14, 46); g.lineTo(14, 46); g.closePath(); g.fill();
      g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(5, -16, 2.5, 0, Math.PI * 2); g.fill();
      g.restore();
      bx = fx; by = fy;
      if (k >= 1) { A.phase = 'wait'; A.t = 0; A.biteT = 1.4 + Math.random(); A.rings.push({ r: 4, a: 0.8 }); }
    } else if (A.phase === 'idle') {
      ang = -0.95;
    }
    // 手臂 + 釣竿
    const hx = px + 12, hy = py - 44;
    const tipX = hx + Math.sin(-ang) * 0 + Math.cos(ang) * 150;
    const tipY = hy + Math.sin(ang) * 150;
    g.strokeStyle = '#f1d2b6'; g.lineWidth = 7; g.beginPath(); g.moveTo(px + 8, py - 50); g.lineTo(hx, hy); g.stroke();
    g.strokeStyle = '#3a2616'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(hx - 14, hy + 8); g.lineTo(tipX, tipY); g.stroke();
    g.strokeStyle = '#e0b252'; g.lineWidth = 2; g.beginPath(); g.moveTo(hx - 6, hy + 3); g.lineTo(hx + 4, hy - 2); g.stroke();
    // 釣線
    if (showBob || A.phase === 'catch') {
      g.strokeStyle = 'rgba(255, 246, 214, 0.85)'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(tipX, tipY); g.quadraticCurveTo((tipX + bx) / 2, Math.max(tipY, by) + 18, bx, by - 6); g.stroke();
    }
    // 水波
    for (let i = A.rings.length - 1; i >= 0; i--) {
      const r = A.rings[i]; r.r += dt * 46; r.a -= dt * 0.8;
      if (r.a <= 0) { A.rings.splice(i, 1); continue; }
      g.strokeStyle = `rgba(190, 235, 255, ${Math.max(0, r.a)})`; g.lineWidth = 2;
      g.beginPath(); g.ellipse(bobX, bobY + 4, r.r, r.r * 0.32, 0, 0, Math.PI * 2); g.stroke();
    }
    // 浮標
    if (showBob) {
      g.fillStyle = '#ff3b3b'; g.beginPath(); g.arc(bx, by - 4, 8, Math.PI, 0); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(bx, by - 4, 8, 0, Math.PI); g.fill();
      g.strokeStyle = '#222'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx, by - 12); g.lineTo(bx, by - 20); g.stroke();
    }
    // 咬鉤驚嘆號
    if (A.phase === 'bite') {
      const s = 1 + Math.sin(t * 12) * 0.12;
      g.save(); g.translate(bobX, bobY - 58 + Math.sin(t * 9) * 4); g.scale(s, s);
      g.font = '900 52px sans-serif'; g.textAlign = 'center'; g.lineWidth = 7; g.strokeStyle = '#5a1a00'; g.strokeText('!', 0, 0);
      g.fillStyle = '#ffd23a'; g.fillText('!', 0, 0); g.restore();
    }
    // 粒子
    for (let i = A.parts.length - 1; i >= 0; i--) {
      const p = A.parts[i];
      p.life -= dt; p.vy += 9 * dt; p.x += p.vx * 60 * dt * 0.4; p.y += p.vy * 60 * dt * 0.4;
      if (p.life <= 0) { A.parts.splice(i, 1); continue; }
      g.globalAlpha = Math.max(0, p.life / p.max);
      g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    // 金光
    if (A.flash > 0) {
      A.flash = Math.max(0, A.flash - dt * 1.1);
      const rr = 30 + (1 - A.flash) * 120;
      const gr = g.createRadialGradient(bobX, bobY - 60, 2, bobX, bobY - 60, rr);
      gr.addColorStop(0, `rgba(255, 246, 210, ${A.flash})`); gr.addColorStop(0.4, `rgba(255, 205, 90, ${A.flash * 0.6})`); gr.addColorStop(1, 'rgba(255, 190, 60, 0)');
      g.fillStyle = gr; g.beginPath(); g.arc(bobX, bobY - 60, rr, 0, Math.PI * 2); g.fill();
    }
    // 狀態字
    g.textAlign = 'right'; g.font = '700 18px "Noto Serif CJK TC", serif'; g.fillStyle = '#ffe6a3';
    const label = { idle: '點「開始釣魚」拋竿', cast: '拋竿中…', wait: '浮標漂著，等魚咬鉤', bite: '咬鉤了！快收竿！', catch: '拉起來了！' }[A.phase] || '';
    g.fillText(label, W - 16, 30);
  }
  function mountPondAnim(body) {
    const cv = body.querySelector('#lsFishAnim');
    if (!cv) return;
    pondAnim.cv = cv; pondAnim.g = cv.getContext('2d');
    pondAnim.last = 0;
    if (!pondAnim.raf) pondAnim.raf = requestAnimationFrame(pondLoop);
  }

  function renderPond(body) {
    const today = tpeDayKey();
    const freeToday = data.wishDay !== today;
    const wishCost = isGM() || freeToday ? 0 : 50;
    const bagEntries = Object.entries(data.fishBag || {});
    const allMeta = [...FISH_CATCHES.perfect, ...FISH_CATCHES.good];
    const shelfHtml = bagEntries.length
      ? bagEntries.map(([id, cnt]) => {
          const m = allMeta.find(x => x.id === id) || { ico: '🎁', name: id };
          return `<span class="ls-trinket">${m.ico} ${m.name} ×${cnt}</span>`;
        }).join('')
      : '<span class="ls-trinket">尚未釣到飾品，快試試 10 秒節奏釣魚！</span>';

    const slip = data.lastWish;
    const slipHtml = slip ? `
      <div class="ls-fortune-box">
        <span class="ls-fortune-grade">${slip.grade}</span>
        <p class="ls-fortune-text">「${slip.text}」</p>
        <p class="ls-fortune-tip">${slip.tip}</p>
        <div style="margin-top:10px">
          <a class="ls-btn ghost" style="display:inline-block;text-decoration:none;font-size:0.78rem;padding:6px 11px" href="${LINE_MODEL_URL}" target="_blank" rel="noopener">🎁 免費領取交易觀察模型（私訊成長）</a>
        </div>
      </div>
    ` : '';

    body.innerHTML = `
      <div class="ls-grid-2">
        <section class="ls-card">
          <h3>🪙 花園許願池 <span style="font-size:0.75rem;color:var(--ls-cyan)">${freeToday ? '今日首次免費' : (isGM() ? 'GM 免費' : '50 薪水')}</span></h3>
          <p class="ls-desc">對著廣場水池許個願，抽出每日職場與交易心態趣味籤詩（不帶單、不承諾獲利，純放鬆參考）。</p>
          <button type="button" class="ls-btn full" id="lsWishBtn">${wishCost === 0 ? '✨ 前往許願池免費投幣' : '🪙 前往許願池投 50 薪水'}</button>
          <p class="ls-desc" style="margin:8px 0 0;font-size:0.76rem">投幣與抽籤在戶外水池邊進行，結果會顯示在場景下方的輕量提示列。</p>
        </section>

        <section class="ls-card">
          <h3>🎣 戶外釣魚區・10 秒摸魚釣魚</h3>
          <p class="ls-desc">釣魚在戶外廣場的跨年釣魚區場景裡進行：角色站在木棧台上對水池拋竿，浮標、咬鉤、收竿、魚跳出與水花都在場景中演出。游標滑過「黃金魚影區」時立刻收竿。</p>
          <button type="button" class="ls-btn cyan full" id="lsFishGoScene">🎣 前往釣魚區開始釣魚</button>
          <div class="ls-shelf" id="lsFishShelf">${shelfHtml}</div>
        </section>
      </div>
    `;

    body.querySelector('#lsWishBtn').onclick = () => enterSceneWish(true);

    body.querySelector('#lsFishGoScene').onclick = () => enterSceneFish();
  }

  /* 10 秒節奏釣魚：操作列在場景下方，畫面主體是實際 3D 場景 */
  function bindSceneFishRound() {
    const body = fishHud;
    const allMeta = [...FISH_CATCHES.perfect, ...FISH_CATCHES.good];
    let playing = false;
    let timeLeft = 10;
    let pos = 0.08;
    let dir = 1;
    let zoneL = 0.36;
    let zoneW = 0.24;
    let roundCoins = 0;
    let lastTs = 0;

    const cursorEl = body.querySelector('#lsFishCursor');
    const zoneEl = body.querySelector('#lsFishZone');
    const timerEl = body.querySelector('#lsFishTimer');
    const scoreEl = body.querySelector('#lsFishScore');
    const msgEl = body.querySelector('#lsFishMsg');
    const btnEl = body.querySelector('#lsFishBtn');
    const stageEl = body.querySelector('#lsFishStage');

    timerEl.textContent = '準備就緒';
    scoreEl.textContent = '0';
    msgEl.textContent = '點下方開始 10 秒釣魚';
    btnEl.textContent = '🎣 開始 10 秒釣魚';

    function randomizeZone() {
      zoneW = 0.2 + Math.random() * 0.1;
      zoneL = 0.14 + Math.random() * (0.72 - zoneW);
      zoneEl.style.left = (zoneL * 100).toFixed(1) + '%';
      zoneEl.style.width = (zoneW * 100).toFixed(1) + '%';
    }

    function strike() {
      if (!playing || !sceneFish.active) return;
      const l3 = window.__niumaLeisure;
      const inGold = pos >= zoneL && pos <= zoneL + zoneW;
      const near = pos >= zoneL - 0.1 && pos <= zoneL + zoneW + 0.1;
      if (inGold) {
        const c = FISH_CATCHES.perfect[Math.floor(Math.random() * FISH_CATCHES.perfect.length)];
        roundCoins += c.coins;
        data.fishBag[c.id] = (data.fishBag[c.id] | 0) + 1;
        msgEl.textContent = `✨ 完美！釣到 ${c.ico} ${c.name} +${c.coins}`;
        audio.playCatch(true);
        if (l3 && l3.fishCatch) l3.fishCatch(true);
      } else if (near) {
        const c = FISH_CATCHES.good[Math.floor(Math.random() * FISH_CATCHES.good.length)];
        roundCoins += c.coins;
        data.fishBag[c.id] = (data.fishBag[c.id] | 0) + 1;
        msgEl.textContent = `👍 不錯！釣到 ${c.ico} ${c.name} +${c.coins}`;
        audio.playCatch(false);
        if (l3 && l3.fishCatch) l3.fishCatch(false);
      } else {
        msgEl.textContent = '💦 差一點點，魚溜走了！再拉一次';
        audio.playWaterDrop();
        if (l3 && l3.fishMiss) l3.fishMiss();
      }
      if (l3 && l3.triggerPondRipple) l3.triggerPondRipple();
      scoreEl.textContent = String(roundCoins);
      randomizeZone();
    }

    function finishFish() {
      playing = false;
      sceneFish.playing = false;
      if (fishRaf) { cancelAnimationFrame(fishRaf); fishRaf = 0; }
      if (fishKeyHandler) { window.removeEventListener('keydown', fishKeyHandler); fishKeyHandler = null; }
      stowRod(); // 回合結束：收回釣竿、釣線、浮標
      timerEl.textContent = '回合結束';
      btnEl.textContent = '🎣 再釣 10 秒';
      if (roundCoins > 0) {
        if (!isGM()) addCoins(roundCoins, '摸魚釣魚獎勵');
        saveData(data);
        toast(isGM() ? `GM 體驗釣魚結束：本局累計 ${roundCoins} 薪水（不入帳）` : `釣魚收穫滿滿！獲得 +${roundCoins} 薪水`);
      } else {
        toast('這局魚兒太滑溜，再挑戰一次！');
      }
      msgEl.textContent = '釣竿已收回，可再釣一局或按離開';
    }

    function loop(ts) {
      if (!playing || !sceneFish.active) return;
      const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
      lastTs = ts;
      timeLeft = Math.max(0, timeLeft - dt);
      timerEl.textContent = `剩餘 ${timeLeft.toFixed(1)}s`;
      pos += dir * dt * 1.15;
      if (pos >= 0.96) { pos = 0.96; dir = -1; }
      if (pos <= 0.04) { pos = 0.04; dir = 1; }
      cursorEl.style.left = (pos * 100).toFixed(1) + '%';
      const l3 = window.__niumaLeisure;
      const phase = l3 && l3.fishPhase ? l3.fishPhase() : '';
      if (phase === 'bite' && !msgEl.dataset.bite) { msgEl.dataset.bite = '1'; msgEl.textContent = '❗ 咬鉤了！看準黃金區收竿'; }
      if (phase !== 'bite') delete msgEl.dataset.bite;
      if (timeLeft <= 0) { finishFish(); return; }
      fishRaf = requestAnimationFrame(loop);
    }

    function startFish() {
      if (!sceneFish.active) return;
      playing = true;
      sceneFish.playing = true;
      timeLeft = 10;
      roundCoins = 0;
      lastTs = 0;
      scoreEl.textContent = '0';
      msgEl.textContent = '拋竿中…等浮標下沉、出現「！」再收竿';
      btnEl.textContent = '⚡ 立刻收竿！（空白鍵）';
      randomizeZone();
      audio.playWaterDrop();
      const l3 = window.__niumaLeisure;
      if (l3 && l3.startFishing) l3.startFishing();
      if (fishKeyHandler) window.removeEventListener('keydown', fishKeyHandler);
      fishKeyHandler = (e) => {
        if (e.code === 'Space') { e.preventDefault(); strike(); }
      };
      window.addEventListener('keydown', fishKeyHandler);
      if (fishRaf) cancelAnimationFrame(fishRaf);
      fishRaf = requestAnimationFrame(loop);
    }

    btnEl.onclick = () => { if (!playing) startFish(); else strike(); };
    stageEl.onclick = () => { if (playing) strike(); };
  }

  /* ---------- 分頁 2：大樓茶水間「手沖咖啡吧台」 ---------- */
  function renderCoffee(body) {
    const l3 = window.__niumaLeisure;
    const rem = l3 ? Math.max(0, Math.ceil((l3.getAuraUntil() - Date.now()) / 1000)) : 0;
    const statusText = rem > 0
      ? `✨ 提神光環發光中（剩餘 ${Math.floor(rem / 60)} 分 ${String(rem % 60).padStart(2, '0')} 秒）`
      : '尚未開啟提神光環，點選任一飲品即可獲得 3 分鐘暖金光環與角色喝咖啡動作！';

    body.innerHTML = `
      <section class="ls-card">
        <h3>☕ 戶外露天咖啡座・手沖咖啡 <span style="font-size:0.76rem;color:var(--ls-cyan)">累計已喝 ${data.coffeeCount | 0} 杯</span></h3>
        <p class="ls-desc">${statusText}</p>
        <div class="ls-coffee-list">
          ${COFFEE_MENU.map(c => `
            <div class="ls-coffee-item">
              <div class="ls-coffee-ico">${c.ico}</div>
              <div class="ls-coffee-name">${c.name}</div>
              <div class="ls-coffee-sub">${c.sub}</div>
              <button type="button" class="ls-btn full" data-coffee="${c.id}">${c.price === 0 || isGM() ? '免費享用' : `🪙 ${c.price} 薪水`}</button>
            </div>
          `).join('')}
        </div>
        <p class="ls-desc" style="margin:0;font-size:0.76rem">點選飲品會直接帶你到戶外露天咖啡座，舉杯喝咖啡、蒸汽與 3 分鐘「提神光環」都在場景裡演出。</p>
      </section>
    `;

    body.querySelectorAll('[data-coffee]').forEach(btn => {
      btn.onclick = () => {
        const item = COFFEE_MENU.find(x => x.id === btn.dataset.coffee);
        if (!item) return;
        if (!isGM() && item.price > 0 && (getCoins() | 0) < item.price) {
          toast(`薪水不足 ${item.price}，推薦先喝免費手沖黑咖啡！`);
          return;
        }
        if (!isGM() && item.price > 0) addCoins(-item.price, item.name);
        data.coffeeCount = (data.coffeeCount | 0) + 1;
        saveData(data);
        audio.playCoffeePour();
        serveCoffeeOutdoor(item);
      };
    });
  }

  /* ---------- 分頁 3：「廣場打卡拍貼機」 ---------- */
  let photoCam = 'sakura';
  let photoPose = 'wave';
  let photoNyeMode = true;
  let photoSavedAvatar = null;
  let lastPhotoDataUrl = null;

  const PHOTO_PRESETS = {
    sakura: {
      name: '櫻花樹下',
      av: [-11.2, 12.2, 0.55],
      cam: [-8.6, 2.35, 16.0],
      look: [-11.5, 1.85, 11.8],
    },
    rainbow: {
      name: '彩虹路',
      av: [0, 14.2, 0],
      cam: [0.4, 2.1, 18.4],
      look: [0, 1.5, 13.8],
    },
    gate: {
      name: '大樓正門',
      av: [0, 5.4, 0],
      cam: [1.6, 2.5, 10.6],
      look: [0, 2.8, 2.0],
    },
  };

  function applyPhotoPreset() {
    const l3 = window.__niumaLeisure;
    if (!l3) return;
    const p = PHOTO_PRESETS[photoCam] || PHOTO_PRESETS.sakura;
    l3.placeAvatar(p.av[0], p.av[1], p.av[2]);
    l3.setCamOverride({ pos: p.cam, look: p.look });
    l3.setPhotoPose(photoPose);
    photoBar.querySelectorAll('[data-cam]').forEach(b => b.classList.toggle('on', b.dataset.cam === photoCam));
    photoBar.querySelectorAll('[data-pose]').forEach(b => b.classList.toggle('on', b.dataset.pose === photoPose));
  }

  function enterPhotoBooth() {
    const w = getWorld && getWorld();
    if (!w || w.kind !== '3d' || !window.__niumaLeisure) {
      toast('拍貼機需要 3D 立體版，請先切換回立體版！');
      return;
    }
    if (w.isOutdoor && !w.isOutdoor() && w.exitToPlaza) {
      w.exitToPlaza();
    }
    closeHub();
    leaveOtherScenes('photo');
    photoSavedAvatar = window.__niumaLeisure.getAvatarState();
    document.body.classList.add('photo-booth-mode');
    photoBar.hidden = false;
    photoResult.hidden = true;
    window.__niumaLeisure.placeAvatar(-7.0, 35.3, 0);
    window.__niumaLeisure.setCamOverride({ pos: [-7.0, 3.2, 40.6], look: [-7.0, 1.6, 34.0] });
    window.__niumaLeisure.setPhotoPose(photoPose);
    photoBar.querySelectorAll('[data-pose]').forEach(b => b.classList.toggle('on', b.dataset.pose === photoPose));
    photoBar.querySelectorAll('[data-cam]').forEach(b => b.classList.remove('on'));
    toast('已進入拍貼機模式：選好機位與動作，一鍵存下紀念圖！');
  }

  function exitPhotoBooth() {
    document.body.classList.remove('photo-booth-mode');
    photoBar.hidden = true;
    photoResult.hidden = true;
    const l3 = window.__niumaLeisure;
    if (l3) {
      l3.setCamOverride(null);
      l3.setPhotoPose(null);
      if (photoSavedAvatar) {
        l3.placeAvatar(photoSavedAvatar.x, photoSavedAvatar.z, photoSavedAvatar.ry);
        photoSavedAvatar = null;
      }
    }
  }

  function snapPhoto() {
    const l3 = window.__niumaLeisure;
    if (!l3) return;
    audio.playShutter();
    const rawUrl = l3.captureFrame();
    if (!rawUrl) { toast('擷取畫面失敗，請再試一次'); return; }
    const img = new Image();
    img.onload = () => {
      const cw = Math.min(1280, img.width || 1280);
      const ch = Math.round(cw * ((img.height || 720) / (img.width || 1280)));
      const c = document.createElement('canvas');
      c.width = cw;
      c.height = ch;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0, cw, ch);

      // 外框與底部柔暗漸層
      const grad = g.createLinearGradient(0, ch * 0.72, 0, ch);
      grad.addColorStop(0, 'rgba(6, 11, 24, 0)');
      grad.addColorStop(1, 'rgba(6, 11, 24, 0.82)');
      g.fillStyle = grad;
      g.fillRect(0, ch * 0.72, cw, ch * 0.28);

      g.strokeStyle = 'rgba(245, 207, 122, 0.75)';
      g.lineWidth = Math.max(3, Math.round(cw * 0.004));
      g.strokeRect(14, 14, cw - 28, ch - 28);

      // 史塔印章與品牌浮水印
      const pad = Math.round(cw * 0.032);
      const fBig = Math.max(18, Math.round(cw * 0.024));
      const fSm = Math.max(13, Math.round(cw * 0.015));

      if (photoNyeMode) {
        const nyeWish = (window.__niumaNye && window.__niumaNye.getWish && window.__niumaNye.getWish()) || '2027 先學會在市場活下來';
        g.strokeStyle = 'rgba(255, 224, 146, 0.45)';
        g.lineWidth = 1.5;
        g.strokeRect(24, 24, cw - 48, ch - 48);
        g.fillStyle = '#fff5d4';
        g.font = `800 ${Math.round(fBig * 0.95)}px "Noto Sans TC", sans-serif`;
        g.textAlign = 'left';
        g.fillText('🎆 2027 新年宣言：「' + nyeWish + '」', pad, ch - pad - fSm * 3.1);
        g.fillStyle = '#ffe29c';
        g.font = `800 ${fBig}px "Noto Sans TC", sans-serif`;
        g.fillText('2027 跨年盛典｜S.T.A.R 史塔財商培訓｜董事長 LEO易凡', pad, ch - pad - fSm * 1.45);
      } else {
        g.fillStyle = '#ffe29c';
        g.font = `800 ${fBig}px "Noto Sans TC", sans-serif`;
        g.textAlign = 'left';
        g.fillText('S.T.A.R 史塔財商培訓｜董事長 LEO易凡', pad, ch - pad - fSm * 1.45);
      }

      g.fillStyle = '#e4eeff';
      g.font = `600 ${fSm}px "Noto Sans TC", sans-serif`;
      const presetName = (PHOTO_PRESETS[photoCam] || PHOTO_PRESETS.sakura).name;
      g.fillText(`牛馬交易上班日・${presetName}打卡紀念｜${tpeDayKey()}`, pad, ch - pad);

      // 右下角圓形紅金印章
      const r = Math.max(26, Math.round(cw * 0.036));
      const sx = cw - pad - r;
      const sy = ch - pad - r;
      g.save();
      g.translate(sx, sy);
      g.rotate(-0.12);
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.fillStyle = 'rgba(20, 28, 48, 0.78)';
      g.fill();
      g.lineWidth = 2.5;
      g.strokeStyle = '#f5cf7a';
      g.stroke();
      g.fillStyle = '#ffdf94';
      g.font = `900 ${Math.round(r * 0.42)}px sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('S.T.A.R', 0, -r * 0.16);
      g.font = `700 ${Math.round(r * 0.34)}px "Noto Sans TC", sans-serif`;
      g.fillText('史塔印章', 0, r * 0.3);
      g.restore();

      lastPhotoDataUrl = c.toDataURL('image/png');
      showPhotoResult();
      toast('紀念照已拍好！可在下方預覽或直接下載 PNG');
    };
    img.src = rawUrl;
  }

  photoBar.querySelectorAll('[data-cam]').forEach(b => {
    b.onclick = () => { photoCam = b.dataset.cam; applyPhotoPreset(); };
  });
  photoBar.querySelectorAll('[data-pose]').forEach(b => {
    b.onclick = () => { photoPose = b.dataset.pose; applyPhotoPreset(); };
  });
  const nyeStampBtn = photoBar.querySelector('#lsNyeStampBtn');
  if (nyeStampBtn) nyeStampBtn.onclick = () => { photoNyeMode = !photoNyeMode; nyeStampBtn.classList.toggle('on', photoNyeMode); };
    photoBar.querySelector('#lsSnapBtn').onclick = snapPhoto;
  photoBar.querySelector('#lsPhotoExitBtn').onclick = exitPhotoBooth;

  function renderPhoto(body) {
    body.innerHTML = `
      <section class="ls-card">
        <h3>📸 廣場打卡拍貼機</h3>
        <p class="ls-desc">到戶外拍貼機位置，切換「櫻花樹下／彩虹路／大樓正門」三組精選機位與「揮手／喝咖啡／比讚」動作，拍下帶史塔印章浮水印的高質感紀念圖！拍好的照片在場景下方的輕量列預覽與下載。</p>
        <button type="button" class="ls-btn full" id="lsEnterPhotoBtn">📸 前往戶外拍貼機</button>
      </section>
    `;
    const enterBtn = body.querySelector('#lsEnterPhotoBtn');
    if (enterBtn) enterBtn.onclick = enterPhotoBooth;
  }

  /* ---------- 分頁 1：跨年主打・新年限定寵物（帶去戶外既有寵物領養區） ---------- */
  const PET_CLAIM_DAYS = 3;
  function petCheckinDays() {
    try { const n = window.__niuma && window.__niuma.realDays; return typeof n === 'function' ? (n() | 0) : 0; } catch { return 0; }
  }
  function petClaimGateText() {
    const d = petCheckinDays();
    if (isGM()) return `🔒 領取條件：曾經簽到 3 天（累積打卡滿 3 天）。GM 預覽：一般玩家目前累積簽到 ${d} 天。`;
    return d >= PET_CLAIM_DAYS
      ? `✅ 領取條件：曾經簽到 3 天。你已累積簽到 ${d} 天，可以領取限定寵物！`
      : `🔒 領取條件：曾經簽到 3 天。你目前累積簽到 ${d} 天，還差 ${PET_CLAIM_DAYS - d} 天。`;
  }
  function petInfo() {
    try {
      const p = window.__niumaNye && window.__niumaNye.getPet ? window.__niumaNye.getPet() : null;
      if (p) return p;
    } catch {}
    if (isGM()) return window.__nyeGmPetClaim || { claimed: true, species: 'starlight', xp: 165 };
    try { return JSON.parse(localStorage.getItem('niuma-pet-2027-v1') || 'null') || { claimed: false }; } catch { return { claimed: false }; }
  }
  function petStageOf(p) {
    let xp = Math.max(0, (p && p.xp) | 0), lv = 1, need = 50;
    while (xp >= need && lv < 20) { xp -= need; lv += 1; need = 50 + (lv - 1) * 20; }
    const xpStage = lv >= 7 ? 3 : (lv >= 4 ? 2 : 1);
    // 每日照顧養成・五階進化：保留舊階段（stageFloor）與照顧天數階段取較高者（與 pet2027.js 同一規則）
    const gm = isGM();
    if (gm && p && p.gmStagePick) return Math.max(1, Math.min(5, p.gmStagePick | 0));
    const floor = (p && p.stageFloor != null) ? Math.max(1, Math.min(5, p.stageFloor | 0)) : xpStage;
    const days = Math.max(0, (p && p.careDays) | 0);
    const careStage = days >= 21 ? 5 : (days >= 14 ? 4 : (days >= 7 ? 3 : (days >= 3 ? 2 : 1)));
    let st = Math.max(floor, careStage);
    if (gm) st = Math.max(st, xpStage);
    return Math.max(1, Math.min(5, st));
  }
  function petCanRideOf(p) {
    if (!p || !p.claimed) return false;
    const st = petStageOf(p);
    if (st >= 5) return true;
    const gm = isGM();
    if (!gm && st >= 3) {
      if (p.legacyRide === true) return true;
      if (p.legacyRide == null && ((p.stageFloor | 0) >= 3 || (p.careDays | 0) >= 7)) return true;
    }
    return false;
  }
  function petCareSummaryHtml(p) {
    let today = '';
    try { today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); } catch { today = ''; }
    const sameDay = p && p.careDate === today;
    const n = sameDay ? Math.max(0, Math.min(3, (p.careToday | 0))) : 0;
    const days = Math.max(0, (p && p.careDays) | 0);
    const stage = petStageOf(p);
    const next = stage >= 5
      ? '已達最高第 5 階，可以騎乘 🐎'
      : (stage === 4 ? '距離第 5 階（可騎乘）還差 ' + Math.max(0, 21 - days) + ' 個照顧天'
        : (stage === 3 ? '距離第 4 階還差 ' + Math.max(0, 14 - days) + ' 個照顧天'
          : (stage === 2 ? '距離第 3 階還差 ' + Math.max(0, 7 - days) + ' 個照顧天'
            : '距離第 2 階還差 ' + Math.max(0, 3 - days) + ' 個照顧天')));
    const hearts = [0, 1, 2].map(i => '<span style="font-size:1.1rem">' + (i < n ? '💖' : '🤍') + '</span>').join(' ');
    return '<section class="ls-card" id="lsPetCareSummary" data-today="' + n + '" data-days="' + days + '" data-stage="' + stage + '">' +
      '<h3>🐾 每日照顧養成（五階進化） <span style="font-size:.78rem;color:var(--ls-gold)">今日照顧 ' + n + '/3</span></h3>' +
      '<p class="ls-desc" style="margin:4px 0">' + hearts + '</p>' +
      '<p class="ls-desc" style="margin:4px 0">累積照顧天數 <b>' + days + '</b> 天・目前第 ' + stage + ' / 5 階</p>' +
      '<p class="ls-desc" style="margin:4px 0;color:#ffe6b0;font-weight:700">' + next + '</p>' +
      '<p class="ls-desc" style="margin:4px 0;font-size:.74rem">每天完成 3 種不同的照顧（撫摸、餵食、丟玩具、特技、每日驚喜、廣場點擊）算 1 個照顧天；累積 3 天升第 2 階、7 天升第 3 階、14 天升第 4 階、21 天升第 5 階並解鎖騎乘。每天台北時間 0 點重新計算今日照顧。</p>' +
      '<button type="button" class="ls-btn ghost full" id="lsPetCareOpen">💛 去照顧小牛馬（開啟限定寵物養成頁）</button>' +
      '</section>\n';
  }
  function renderPetTab(body) {
    const p = petInfo();
    const claimed = !!p.claimed;
    const stage = petStageOf(p);
    const canRide = petCanRideOf(p);
    const riding = !!window.__nyePetRide;
    const rideHtml = !claimed
      ? '<button type="button" class="ls-btn ghost full" disabled>🐎 騎乘：領取限定寵物並進化到第 5 階後解鎖</button>'
      : !canRide
        ? `<button type="button" class="ls-btn ghost full" id="lsPetRideBtn" disabled>🔒 騎乘尚未解鎖：進化到最後一階（第 5 階）才能騎乘（目前第 ${stage} 階）</button>`
        : `<button type="button" class="ls-btn cyan full" id="lsPetRideBtn">${riding ? '🐎 下騎：從寵物背上下來' : '🐎 騎乘：坐上第 ' + stage + ' 階小牛馬'}</button>`;
    body.innerHTML = `
      <section class="ls-card">
        <h3>🐾 跨年主打・新年限定寵物 <span style="font-size:0.76rem;color:var(--ls-gold)">新年才有</span></h3>
        <p class="ls-desc">跨年遊樂場的第一個活動：新年限定的兩款小牛馬——<b>鎏金星光小牛馬</b>與<b>赤焰福運小牛馬</b>，只在這次跨年的寵物領養區登場。</p>
        <p class="ls-desc" id="lsPetGate">${petClaimGateText()}</p>
        <button type="button" class="ls-btn cyan full" id="lsPetGoZone">🐾 前往寵物領養區</button>
      </section>
      ${claimed ? petCareSummaryHtml(p) : ''}
      <section class="ls-card">
        <h3>✨ 限定寵物功能</h3>
        <ul class="ls-desc" id="lsPetFeatures" style="margin:6px 0 0;padding-left:1.2em;line-height:1.7">
          <li>兩款二選一：鎏金星光小牛馬、赤焰福運小牛馬</li>
          <li>廣場跟隨，可開關</li>
          <li>撫摸</li>
          <li>餵食零食</li>
          <li>丟玩具</li>
          <li>專屬特技：鎏金星光「星軌繞身懸浮」；赤焰福運「火環跳躍福運火花」</li>
          <li>跟牠合照</li>
          <li>每日驚喜冒泡</li>
          <li>五階進化（第 4 階御駿披風光環、第 5 階神駿雙翼皇冠與坐騎光圈）</li>
          <li>自訂寵物暱稱</li>
          <li>在 3D 廣場點擊小牛馬會互動</li>
          <li>猜盤連勝 3 天解鎖榮譽氣場</li>
          <li>進化到最後一階（第 5 階）可以騎乘</li>
        </ul>
        <p class="ls-desc" style="margin:8px 0 0">領取條件：曾經簽到 3 天（累積打卡滿 3 天）。</p>
      </section>
      <section class="ls-card">
        <h3>🐎 騎乘</h3>
        <p class="ls-desc">小牛馬進化到第 5 階後，可以騎上牠的背，跟著一起移動。</p>
        ${rideHtml}
        ${isGM() ? '<p class="ls-desc" style="margin:6px 0 0;font-size:.76rem">GM 可在跨年盛典「🐾 限定寵物」頁用階段預覽切到 5 階，再回來騎乘。GM 不寫入存檔。</p>' : ''}
      </section>
    `;
    body.querySelector('#lsPetGoZone').onclick = () => goPetZone();
    const careOpen = body.querySelector('#lsPetCareOpen');
    if (careOpen) careOpen.onclick = () => {
      closeHub();
      try { if (window.__niumaNye && window.__niumaNye.openTab) window.__niumaNye.openTab('pet'); } catch {}
    };
    const rb = body.querySelector('#lsPetRideBtn');
    if (rb && !rb.disabled) rb.onclick = () => {
      if (window.__nyePetRide) setPetRide(false);
      else setPetRide(true);
      renderPetTab(body);
      closeHub();
    };
  }
  function setPetRide(on) {
    const p = petInfo();
    if (on) {
      if (!p.claimed) { toast('先領取限定寵物，進化到第 5 階才能騎乘'); return false; }
      if (!petCanRideOf(p)) { toast('騎乘尚未解鎖：進化到最後一階（第 5 階）才能騎乘'); return false; }
      window.__nyePetRide = true;
      toast('🐎 騎上小牛馬！牠會載著你一起移動');
    } else {
      window.__nyePetRide = false;
      toast('已從寵物背上下來');
    }
    return true;
  }
  async function goPetZone() {
    overlay.hidden = true;
    leaveOtherScenes('pet');
    // 站在寵物領養區前緣，看得到區內的小牛馬
    await walkToLeisureSpot(21.0, 39.0 - 5.6, 0, 'pet');
  }

  /* ---------- 分頁 4：休息室「30 秒舒壓小機台」 ---------- */
  function renderArcade(body) {
    const unlocked = data.titles || [];
    const titlesHtml = unlocked.length
      ? unlocked.map(t => `<span class="ls-title-pill">🏆 ${t}</span>`).join('')
      : '<span class="ls-trinket">達 40 / 100 / 180 / 260 分可解鎖趣味職場稱號</span>';
    body.innerHTML = `
      <section class="ls-card">
        <h3>🕹️ 30 秒舒壓小機台 <span style="font-size:0.76rem;color:var(--ls-gold)">最高紀錄：${data.arcadeBest | 0} 分</span></h3>
        <p class="ls-desc">到戶外廣場外圍的舒壓機台前玩：角色左右移動，接住從空中落下的 ☕ 黑咖啡 (+10) 與 🪙 金幣 (+20)，閃開紅色 📋 加班通知 (-15) 與 📢 臨時會議 (-20)！純放鬆不碰行情。</p>
        <button type="button" class="ls-btn cyan full" id="lsArcadeGoScene">🕹️ 前往舒壓機台開始玩</button>
        <div class="ls-titles-bar" id="arcTitles" style="margin-top:10px">${titlesHtml}</div>
      </section>
    `;
    body.querySelector('#lsArcadeGoScene').onclick = () => enterSceneArcade();
  }

  /* ---------- 分頁 5：「廣場彩蛋＋個人小工位佈置」 ---------- */
  function triggerEgg(id) {
    const l3 = window.__niumaLeisure;
    if (typeof id === 'string' && id.startsWith('zonepet:')) {
      claimPetFromZone(Number(id.split(':')[1]));
      return;
    }
    if (id === 'sakura') {
      ensureOutdoor();
      if (l3 && l3.placeAtEgg) l3.placeAtEgg('sakura');
      audio.playWindChime();
      if (l3) l3.triggerSakuraRain();
      toast('🌸 櫻花樹輕搖，廣場飄起浪漫花瓣雨！');
      closeHub();
    } else if (id === 'bench') {
      const w = getWorld && getWorld();
      if (w && w.isOutdoor && !w.isOutdoor() && w.exitToPlaza) w.exitToPlaza();
      if (l3) l3.enterBenchOrbit();
      benchBar.hidden = false;
      toast('🪑 坐上廣場長椅，切換慢速環繞看風景');
      closeHub();
    } else if (id === 'fishspot') {
      goOutdoorSpot('fish');
    } else if (id === 'cafe') {
      goOutdoorSpot('cafe');
    } else if (id === 'arcade') {
      enterSceneArcade();
    } else if (id === 'photo') {
      enterPhotoBooth();
    } else if (id === 'wish') {
      enterSceneWish(false);
    } else if (id === 'cat') {
      ensureOutdoor();
      if (l3 && l3.placeAtEgg) l3.placeAtEgg('cat');
      audio.playCatPurr();
      if (l3) l3.petPlazaCat();
      const q = CAT_QUOTES[Math.floor(Math.random() * CAT_QUOTES.length)];
      toast(q);
      closeHub();
    }
  }

  benchBar.querySelector('#lsBenchStandBtn').onclick = () => {
    benchBar.hidden = true;
    if (window.__niumaLeisure) window.__niumaLeisure.exitBenchOrbit();
    toast('已從長椅起身，繼續逛廣場！');
  };

  function renderEggAndDesk(body) {
    const slotsHtml = DESK_SLOTS.map(sl => {
      const itemId = data.deskSlots && data.deskSlots[sl.id];
      const it = DESK_ITEMS.find(x => x.id === itemId);
      return `
        <button type="button" class="ls-slot${selectedSlot === sl.id ? ' on' : ''}" data-slot="${sl.id}">
          <span class="ls-slot-ico">${it ? it.ico : '＋'}</span>
          <span class="ls-slot-name">${it ? it.name : sl.label}</span>
        </button>
      `;
    }).join('');

    const ownedSet = new Set(isGM() ? DESK_ITEMS.map(x => x.id) : (data.deskOwned || ['succulent']));
    const decorHtml = DESK_ITEMS.map(it => {
      const owned = ownedSet.has(it.id);
      const placedHere = data.deskSlots && data.deskSlots[selectedSlot] === it.id;
      return `
        <div class="ls-decor-card${owned ? ' owned' : ''}">
          <span class="ls-decor-ico">${it.ico}</span>
          <span class="ls-decor-name">${it.name}</span>
          <button type="button" class="ls-btn ls-decor-btn${owned ? ' ghost' : ''}" data-decor="${it.id}">
            ${placedHere ? '移除' : (owned ? '擺上去' : `🪙 ${it.price}`)}
          </button>
        </div>
      `;
    }).join('');

    body.innerHTML = `
      <section class="ls-card" style="margin-bottom:12px">
        <h3>✨ 廣場環境彩蛋（也可在 3D 廣場直接點擊互動）</h3>
        <div class="ls-egg-row">
          <button type="button" class="ls-egg-btn" data-egg="sakura">
            <span style="font-size:1.5rem">🌸</span>
            <div><b>搖櫻花樹</b><small>落花瓣雨＋風鈴聲</small></div>
          </button>
          <button type="button" class="ls-egg-btn" data-egg="bench">
            <span style="font-size:1.5rem">🪑</span>
            <div><b>坐廣場長椅</b><small>慢速環繞看風景</small></div>
          </button>
          <button type="button" class="ls-egg-btn" data-egg="cat">
            <span style="font-size:1.5rem">🐱</span>
            <div><b>摸廣場小貓</b><small>撒嬌跳動＋愛心呼嚕</small></div>
          </button>
        </div>
      </section>

      <section class="ls-card">
        <h3>🪴 個人小工位佈置 <span style="font-size:0.75rem;color:var(--ls-gold)">原木奶油風・已選：${(DESK_SLOTS.find(s => s.id === selectedSlot) || DESK_SLOTS[0]).label}</span></h3>
        <p class="ls-desc">先點選桌面任一格位，再用打卡薪水購買或替換喜歡的小擺飾，打造專屬舒壓工位！</p>
        <div class="ls-desk-stage">
          <div class="ls-desk-wall-sign">
            <span>🪵 原木奶油小工位</span>
            <span>S.T.A.R 史塔</span>
          </div>
          <div class="ls-desk-monitor">
            <span>穩健布局・先活下來</span>
            <small style="opacity:.75;font-size:.62rem">非投資建議</small>
          </div>
          <div class="ls-desk-slots">${slotsHtml}</div>
        </div>
        <div class="ls-decor-grid">${decorHtml}</div>
      </section>
    `;

    body.querySelectorAll('[data-egg]').forEach(b => {
      b.onclick = () => triggerEgg(b.dataset.egg);
    });
    body.querySelectorAll('[data-slot]').forEach(b => {
      b.onclick = () => { selectedSlot = b.dataset.slot; renderEggAndDesk(body); };
    });
    body.querySelectorAll('[data-decor]').forEach(b => {
      b.onclick = () => {
        const it = DESK_ITEMS.find(x => x.id === b.dataset.decor);
        if (!it) return;
        const owned = isGM() || (data.deskOwned || []).includes(it.id);
        if (!owned) {
          if ((getCoins() | 0) < it.price) {
            toast(`薪水不足 ${it.price}，先去打卡、釣魚或玩舒壓機台吧！`);
            return;
          }
          addCoins(-it.price, `購買工位擺飾：${it.name}`);
          data.deskOwned.push(it.id);
          toast(`已入手【${it.name}】並擺上桌面！`);
        }
        data.deskSlots = data.deskSlots || {};
        if (data.deskSlots[selectedSlot] === it.id) {
          delete data.deskSlots[selectedSlot];
          toast(`已將【${it.name}】收起`);
        } else {
          data.deskSlots[selectedSlot] = it.id;
          if (owned) toast(`已在桌面擺上【${it.name}】`);
        }
        saveData(data);
        refreshHeader();
        renderEggAndDesk(body);
      };
    });
  }

  function renderTab() {
    const body = overlay.querySelector('#lsBody');
    if (activeTab === 'pet') renderPetTab(body);
    else if (activeTab === 'pond') renderPond(body);
    else if (activeTab === 'coffee') renderCoffee(body);
    else if (activeTab === 'photo') renderPhoto(body);
    else renderEggAndDesk(body);
  }


  /* ---------- 戶外場景互動：咖啡座／許願池／舒壓機台／拍貼預覽（輕量操作列，不開小框） ---------- */
  function ensureOutdoor() {
    const w = getWorld && getWorld();
    if (w && w.isOutdoor && !w.isOutdoor() && w.exitToPlaza) w.exitToPlaza();
  }
  function leaveOtherScenes(except) {
    if (sceneFish.active) leaveSceneFish(true);
    if (except !== 'arcade' && sceneArcade.active) leaveSceneArcade(true);
    if (except !== 'wish') wishHud.hidden = true;
    if (except !== 'cafe') cafeHud.hidden = true;
    if (except !== 'photo' && !photoBar.hidden) exitPhotoBooth();
    if (!benchBar.hidden && except !== 'bench') { benchBar.hidden = true; if (window.__niumaLeisure) window.__niumaLeisure.exitBenchOrbit(); }
    const l3 = window.__niumaLeisure;
    if (l3) {
      if (except !== 'cafe' && l3.setCafeCam) l3.setCafeCam(false);
      if (except !== 'wish' && l3.setWishCam) l3.setWishCam(false);
    }
  }

  /* 露天咖啡座 */
  const cafeHud = document.createElement('div');
  cafeHud.id = 'lsCafeHud';
  cafeHud.className = 'ls-fish-hud ls-scene-hud';
  cafeHud.hidden = true;
  document.body.appendChild(cafeHud);
  let cafeActive = false;
  function renderCafeHud(msg) {
    cafeHud.innerHTML = `
      <div class="ls-fish-hud-top"><b>☕ 露天咖啡座</b><span class="ls-fish-hud-timer">已喝 ${data.coffeeCount | 0} 杯</span><button type="button" class="ls-fish-hud-x" id="lsCafeLeave">✕ 離開</button></div>
      <div class="ls-fish-meta"><span id="lsCafeMsg">${msg || '點一杯，在咖啡座舉杯享用'}</span></div>
      <div class="ls-scene-row">
        ${COFFEE_MENU.map(c => `<button type="button" class="ls-btn" data-cafe-drink="${c.id}">${c.ico} ${c.name}${c.price === 0 || isGM() ? '' : ' 🪙' + c.price}</button>`).join('')}
      </div>`;
    cafeHud.querySelector('#lsCafeLeave').onclick = () => leaveSceneCafe();
    cafeHud.querySelectorAll('[data-cafe-drink]').forEach(b => {
      b.onclick = () => {
        const item = COFFEE_MENU.find(x => x.id === b.dataset.cafeDrink);
        if (item) serveCoffeeOutdoor(item);
      };
    });
  }
  async function enterSceneCafe() {
    leaveOtherScenes('cafe');
    overlay.hidden = true;
    data = loadData();
    const l3 = window.__niumaLeisure;
    if (l3 && l3.setCafeCam) l3.setCafeCam(false);
    cafeHud.hidden = true;
    cafeActive = false;
    const ok = await walkToLeisureSpot(24.0 - 1.15, 22.0 + 0.25, Math.PI / 2, 'cafe');
    if (!ok) return;
    if (l3 && l3.placeAvatar) l3.placeAvatar(24.0 - 1.15, 22.0 + 0.25, Math.PI / 2); // 已在定位，只校正面向
    if (l3 && l3.setCafeCam) l3.setCafeCam(true);
    cafeActive = true;
    renderCafeHud();
    cafeHud.hidden = false;
  }
  function leaveSceneCafe() {
    cafeActive = false;
    cafeHud.hidden = true;
    const l3 = window.__niumaLeisure;
    if (l3 && l3.setCafeCam) l3.setCafeCam(false);
  }
  async function serveCoffeeOutdoor(item) {
    if (!isGM() && item.price > 0 && (getCoins() | 0) < item.price) {
      toast(`薪水不足 ${item.price}，推薦先喝免費手沖黑咖啡！`);
      return;
    }
    if (!isGM() && item.price > 0) addCoins(-item.price, item.name);
    data.coffeeCount = (data.coffeeCount | 0) + 1;
    saveData(data);
    audio.playCoffeePour();
    leaveOtherScenes('cafe');
    overlay.hidden = true;
    const l3 = window.__niumaLeisure;
    const st0 = l3 && l3.getAvatarState ? l3.getAvatarState() : null;
    const atCafe = st0 && Math.hypot(st0.x - (24.0 - 1.15), st0.z - (22.0 + 0.25)) < 0.6;
    if (!atCafe) {
      if (l3 && l3.setCafeCam) l3.setCafeCam(false);
      cafeHud.hidden = true;
      const ok = await walkToLeisureSpot(24.0 - 1.15, 22.0 + 0.25, Math.PI / 2, 'cafe');
      if (!ok) return;
    }
    if (l3 && l3.setAuraDuration) l3.setAuraDuration(180);
    if (l3 && l3.startCoffeeShow) l3.startCoffeeShow();
    if (l3 && l3.setCafeCam) l3.setCafeCam(true);
    syncAuraPill();
    cafeActive = true;
    renderCafeHud(item.quote);
    cafeHud.hidden = false;
    toast(item.quote);
  }

  /* 許願池 */
  const wishHud = document.createElement('div');
  wishHud.id = 'lsWishHud';
  wishHud.className = 'ls-fish-hud ls-scene-hud';
  wishHud.hidden = true;
  document.body.appendChild(wishHud);
  function drawWish() {
    const t = tpeDayKey();
    const isFree = isGM() || data.wishDay !== t;
    const cost = isFree ? 0 : 50;
    if (!isGM() && cost > 0 && (getCoins() | 0) < cost) {
      toast('薪水不足 50，先去釣魚或玩舒壓機台賺點薪水！');
      return null;
    }
    if (!isGM() && cost > 0) addCoins(-cost, '許願池投幣');
    const pick = FORTUNE_SLIPS[Math.floor(Math.random() * FORTUNE_SLIPS.length)];
    data.wishDay = t;
    data.wishCount = (data.wishCount | 0) + 1;
    data.lastWish = pick;
    saveData(data);
    audio.playWaterDrop();
    const l3 = window.__niumaLeisure;
    if (l3 && l3.wishSplash) l3.wishSplash();
    else if (l3 && l3.triggerPondRipple) l3.triggerPondRipple();
    return pick;
  }
  function renderWishHud(pick) {
    const slip = pick || data.lastWish;
    wishHud.innerHTML = `
      <div class="ls-fish-hud-top"><b>🪙 花園許願池</b><button type="button" class="ls-fish-hud-x" id="lsWishLeave">✕ 離開</button></div>
      ${slip ? `<div class="ls-wish-result"><b>${slip.grade}</b><span>「${slip.text}」</span><small>${slip.tip}</small></div>` : '<div class="ls-fish-meta"><span>站在水池邊，投幣許願抽一張籤</span></div>'}
      <button type="button" class="ls-btn full" id="lsWishAgain">${slip ? '✨ 再抽一次' : '✨ 投幣抽籤'}</button>`;
    wishHud.querySelector('#lsWishLeave').onclick = () => leaveSceneWish();
    wishHud.querySelector('#lsWishAgain').onclick = () => {
      const got = drawWish();
      if (got) { renderWishHud(got); toast(`抽中【${got.grade}】！`); }
    };
  }
  function enterSceneWish(draw) {
    ensureOutdoor();
    leaveOtherScenes('wish');
    overlay.hidden = true;
    data = loadData();
    const l3 = window.__niumaLeisure;
    if (l3 && l3.placeAtWish) l3.placeAtWish();
    if (l3 && l3.setWishCam) l3.setWishCam(true);
    let got = null;
    if (draw) got = drawWish();
    renderWishHud(got);
    wishHud.hidden = false;
    if (got) toast(`抽中【${got.grade}】！`);
  }
  function leaveSceneWish() {
    wishHud.hidden = true;
    const l3 = window.__niumaLeisure;
    if (l3 && l3.setWishCam) l3.setWishCam(false);
  }

  /* 舒壓機台 */
  const sceneArcade = { active: false, running: false };
  const arcadeHud = document.createElement('div');
  arcadeHud.id = 'lsArcadeHud';
  arcadeHud.className = 'ls-fish-hud ls-scene-hud';
  arcadeHud.hidden = true;
  arcadeHud.innerHTML = `
    <div class="ls-fish-hud-top"><b>🕹️ 舒壓機台</b><span class="ls-fish-hud-timer" id="lsArcTimer">準備就緒</span><button type="button" class="ls-fish-hud-x" id="lsArcLeave">✕ 離開</button></div>
    <div class="ls-fish-meta"><span>⭐ 分數 <b id="lsArcScore">0</b></span><span>🔥 連擊 <b id="lsArcCombo">0</b></span><span id="lsArcMsg">左右移動接住咖啡與金幣</span></div>
    <div class="ls-scene-row">
      <button type="button" class="ls-btn ghost" id="lsArcLeft">◀ 往左</button>
      <button type="button" class="ls-btn" id="lsArcStart" style="flex:1.4">▶ 開始 30 秒</button>
      <button type="button" class="ls-btn ghost" id="lsArcRight">往右 ▶</button>
    </div>`;
  document.body.appendChild(arcadeHud);
  let arcState = null;
  function enterSceneArcade() {
    // 舒壓機台已改為限定寵物：舊入口一律改帶去寵物領養區
    return goPetZone();
    ensureOutdoor();
    leaveOtherScenes('arcade');
    overlay.hidden = true;
    data = loadData();
    const l3 = window.__niumaLeisure;
    if (l3 && l3.placeAtArcade) l3.placeAtArcade();
    if (l3 && l3.setArcadeCam) l3.setArcadeCam(true);
    sceneArcade.active = true;
    arcadeHud.hidden = false;
    arcadeHud.querySelector('#lsArcMsg').textContent = '左右移動接住咖啡與金幣';
    const nb = document.getElementById('lsNearBar');
    if (nb) nb.hidden = true;
  }
  function leaveSceneArcade(silent) {
    sceneArcade.active = false;
    sceneArcade.running = false;
    if (arcadeRaf) { cancelAnimationFrame(arcadeRaf); arcadeRaf = 0; }
    arcadeHud.hidden = true;
    const l3 = window.__niumaLeisure;
    if (l3 && l3.leaveArcadeScene) l3.leaveArcadeScene();
    if (arcadeKeyHandler) { window.removeEventListener('keydown', arcadeKeyHandler); window.removeEventListener('keyup', arcadeKeyHandler); arcadeKeyHandler = null; }
  }
  function finishSceneArcade() {
    const st = arcState;
    if (!st) return;
    sceneArcade.running = false;
    if (arcadeRaf) { cancelAnimationFrame(arcadeRaf); arcadeRaf = 0; }
    const l3 = window.__niumaLeisure;
    if (l3 && l3.arcadeSetRunning) l3.arcadeSetRunning(false);
    if (l3 && l3.arcadeClear) l3.arcadeClear();
    const score = st.score;
    const reward = Math.max(10, Math.floor(score / 4));
    if (score > (data.arcadeBest | 0)) data.arcadeBest = score;
    const newTitles = [];
    ARCADE_TITLES.forEach(t => {
      if (score >= t.min && !data.titles.includes(t.name)) { data.titles.push(t.name); newTitles.push(t.name); }
    });
    if (!isGM()) addCoins(reward, '舒壓小機台獎勵');
    saveData(data);
    arcadeHud.querySelector('#lsArcTimer').textContent = '時間到';
    arcadeHud.querySelector('#lsArcStart').textContent = '▶ 再玩一局';
    arcadeHud.querySelector('#lsArcMsg').textContent = `得分 ${score}・獎勵 +${reward} 薪水`;
    toast(newTitles.length ? `解鎖新稱號【${newTitles.join('、')}】！獲得 +${reward} 薪水` : (isGM() ? `GM 試玩得分 ${score}（不入帳）` : `舒壓完成！得分 ${score}，獲得 +${reward} 薪水`));
  }
  function startSceneArcade() {
    if (!sceneArcade.active || sceneArcade.running) return;
    const l3 = window.__niumaLeisure;
    arcState = { score: 0, combo: 0, timeLeft: 30, spawnT: 0.2, lastTs: 0 };
    sceneArcade.running = true;
    if (l3 && l3.arcadeClear) l3.arcadeClear();
    if (l3 && l3.arcadeSetRunning) l3.arcadeSetRunning(true);
    arcadeHud.querySelector('#lsArcScore').textContent = '0';
    arcadeHud.querySelector('#lsArcCombo').textContent = '0';
    arcadeHud.querySelector('#lsArcStart').textContent = '🎮 進行中…';
    arcadeHud.querySelector('#lsArcMsg').textContent = '接住 ☕ 🪙，閃開 📋 📢';
    arcadeRaf = requestAnimationFrame(sceneArcadeStep);
  }
  function sceneArcadeStep(ts) {
    const st = arcState;
    if (!sceneArcade.running || !sceneArcade.active || !st) return;
    const l3 = window.__niumaLeisure;
    const dt = Math.min(0.05, st.lastTs ? (ts - st.lastTs) / 1000 : 0.016);
    st.lastTs = ts;
    st.timeLeft = Math.max(0, st.timeLeft - dt);
    arcadeHud.querySelector('#lsArcTimer').textContent = `剩餘 ${st.timeLeft.toFixed(1)}s`;
    st.spawnT -= dt;
    if (st.spawnT <= 0 && l3 && l3.arcadeSpawn) {
      st.spawnT = 0.42 + Math.random() * 0.25;
      const r = Math.random();
      let kind;
      if (r < 0.42) kind = { ico: '☕', pts: 10, good: true, speed: 125 + Math.random() * 55 };
      else if (r < 0.72) kind = { ico: '🪙', pts: 20, good: true, speed: 150 + Math.random() * 65 };
      else if (r < 0.88) kind = { ico: '📋', pts: -15, good: false, speed: 160 + Math.random() * 60 };
      else kind = { ico: '📢', pts: -20, good: false, speed: 175 + Math.random() * 60 };
      l3.arcadeSpawn(kind);
    }
    const evs = l3 && l3.arcadeTakeEvents ? l3.arcadeTakeEvents() : [];
    evs.forEach(ev => {
      if (ev.good) {
        st.combo += 1;
        const mult = st.combo >= 8 ? 3 : st.combo >= 4 ? 2 : 1;
        st.score += ev.pts * mult;
        audio.playArcadeHit(true);
      } else {
        st.combo = 0;
        st.score = Math.max(0, st.score + ev.pts);
        audio.playArcadeHit(false);
      }
    });
    if (evs.length) {
      arcadeHud.querySelector('#lsArcScore').textContent = String(st.score);
      arcadeHud.querySelector('#lsArcCombo').textContent = String(st.combo);
    }
    if (st.timeLeft <= 0) { finishSceneArcade(); return; }
    arcadeRaf = requestAnimationFrame(sceneArcadeStep);
  }
  arcadeHud.querySelector('#lsArcStart').onclick = startSceneArcade;
  arcadeHud.querySelector('#lsArcLeave').onclick = () => leaveSceneArcade(false);
  const holdArc = (el, d) => {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (window.__niumaLeisure) window.__niumaLeisure.arcadeSetDir(d); });
    const stop = () => { if (window.__niumaLeisure) window.__niumaLeisure.arcadeSetDir(0); };
    el.addEventListener('pointerup', stop);
    el.addEventListener('pointerleave', stop);
    el.addEventListener('pointercancel', stop);
  };
  holdArc(arcadeHud.querySelector('#lsArcLeft'), -1);
  holdArc(arcadeHud.querySelector('#lsArcRight'), 1);
  arcadeKeyHandler = null;
  window.addEventListener('keydown', (e) => {
    if (!sceneArcade.running) return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') window.__niumaLeisure && window.__niumaLeisure.arcadeSetDir(-1);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') window.__niumaLeisure && window.__niumaLeisure.arcadeSetDir(1);
  });
  window.addEventListener('keyup', (e) => {
    if (!sceneArcade.active) return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowRight' || e.code === 'KeyD') window.__niumaLeisure && window.__niumaLeisure.arcadeSetDir(0);
  });
  setInterval(() => {
    if (!sceneArcade.active) return;
    const l3 = window.__niumaLeisure;
    const st = l3 && l3.getAvatarState ? l3.getAvatarState() : null;
    const w = getWorld && getWorld();
    const leftOutdoor = w && w.isOutdoor && !w.isOutdoor();
    if (leftOutdoor || (st && !sceneArcade.running && Math.hypot(st.x - (-33.0), st.z - 36.3) > 6.5)) leaveSceneArcade(true);
  }, 300);

  /* 拍貼：拍完在場景下方輕量列預覽與下載 */
  const photoResult = document.createElement('div');
  photoResult.id = 'lsPhotoResult';
  photoResult.className = 'ls-photo-result';
  photoResult.hidden = true;
  photoBar.appendChild(photoResult);
  function showPhotoResult() {
    if (!lastPhotoDataUrl) return;
    photoBar.hidden = false;
    document.body.classList.add('photo-booth-mode');
    photoResult.hidden = false;
    photoResult.innerHTML = `
      <img class="ls-photo-thumb" id="lsPhotoPreview" src="${lastPhotoDataUrl}" alt="廣場拍貼紀念圖">
      <a class="ls-btn" id="lsPhotoDownload" href="${lastPhotoDataUrl}" download="niuma-tower-${tpeDayKey()}.png" style="text-decoration:none">⬇️ 下載紀念圖</a>
      <button type="button" class="ls-btn ghost" id="lsPhotoAgain">📸 再拍一張</button>`;
    photoResult.querySelector('#lsPhotoAgain').onclick = () => { photoResult.hidden = true; applyPhotoPreset(); };
  }

  /* ---------- 戶外休閒互動：走近提示、快捷入口、直接觸發 ---------- */
  function goOutdoorSpot(kind) {
    const w = getWorld && getWorld();
    const l3 = window.__niumaLeisure;
    if (w && w.isOutdoor && !w.isOutdoor() && w.exitToPlaza) w.exitToPlaza();
    if (kind === 'fish') {
      enterSceneFish();
    } else if (kind === 'cafe') {
      enterSceneCafe();
    } else if (kind === 'arcade') {
      enterSceneArcade();
    } else if (kind === 'photo') {
      enterPhotoBooth();
    } else if (kind === 'wish') {
      enterSceneWish(false);
    } else if (kind === 'bench' || kind === 'cat') {
      triggerEgg(kind);
    }
  }

  const PET_NAMES = { starlight: '鎏金星光小牛馬', crimson: '赤焰福運小牛馬' };
  function claimPetFromZone(idx) {
    const l3 = window.__niumaLeisure;
    if (!l3 || !l3.claimZonePet) return;
    const alreadyOwned = (() => { try { const p = petInfo(); return !!p.claimed; } catch { return false; } })();
    if (!alreadyOwned && !isGM() && petCheckinDays() < PET_CLAIM_DAYS) {
      toast(`🔒 限定寵物要曾經簽到 3 天才能領。你目前累積簽到 ${petCheckinDays()} 天。`);
      return;
    }
    const res = l3.claimZonePet(idx);
    if (!res) return;
    if (res.already) {
      burstHeartsNear();
      toast('🐾 小牛馬開心地蹭蹭你：已經有夥伴跟著你囉，摸摸牠們吧！');
      return;
    }
    const gm = isGM();
    const sp = res.species || 'starlight';
    try {
      if (gm) {
        window.__nyeGmPetClaim = { claimed: true, species: sp };
      } else {
        const raw = JSON.parse(localStorage.getItem('niuma-pet-2027-v1') || 'null') || {};
        Object.assign(raw, { claimed: true, species: sp, name: PET_NAMES[sp], follow: true });
        if (raw.xp == null) raw.xp = 0;
        if (raw.hunger == null) raw.hunger = 85;
        if (raw.intimacy == null) raw.intimacy = 20;
        localStorage.setItem('niuma-pet-2027-v1', JSON.stringify(raw));
      }
    } catch {}
    try { if (window.__niumaNye && window.__niumaNye.sync3DState) window.__niumaNye.sync3DState(); } catch {}
    if (gm) {
      // GM 預設已有跟隨寵物：只在本機記憶體記錄，不寫入任何資料
    }
    toast(`🎉 你在寵物區領到「${PET_NAMES[sp]}」！牠會跟著你一起逛跨年廣場`);
    petNearBar.hidden = true;
  }
  function burstHeartsNear() {
    const l3 = window.__niumaLeisure;
    if (l3 && l3.petPlazaCat) l3.petPlazaCat();
  }

  const petNearBar = document.createElement('div');
  petNearBar.id = 'nyePetNearBar';
  petNearBar.className = 'ls-near-bar ls-pet-near';
  petNearBar.hidden = true;
  document.body.appendChild(petNearBar);
  function bindNearPet() {
    const l3 = window.__niumaLeisure;
    if (!l3 || !l3.setOnNearPet || petNearBar.dataset.bound) return;
    petNearBar.dataset.bound = '1';
    l3.setOnNearPet((info) => {
      if (!info) { petNearBar.hidden = true; return; }
      const label = info.claimed ? `🐾 ${PET_NAMES[info.species]}` : `🐾 ${PET_NAMES[info.species]}`;
      petNearBar.innerHTML = `<span>${label}</span><button type="button">${info.claimed ? '摸摸牠' : '領取'}</button>`;
      petNearBar.querySelector('button').onclick = () => claimPetFromZone(info.index);
      petNearBar.hidden = false;
    });
  }
  setInterval(() => {
    bindNearPet();
    const hud = document.getElementById('hud');
    if (!petNearBar.hidden && (!(hud && !hud.hidden) || !overlay.hidden)) petNearBar.hidden = true;
  }, 600);

  const fab = document.createElement('div');
  fab.id = 'nyeLeisureFab';
  fab.className = 'nye-leisure-fab';
  fab.hidden = true;
  fab.innerHTML = `
    <button type="button" class="nlf-main" id="nlfMain" aria-label="跨年遊樂場">
      <span class="nlf-ico" aria-hidden="true">🎮</span>
      <span class="nlf-txt"><b>跨年遊樂場</b><small>限定寵物＋4 項互動</small></span>
      <span class="nlf-spark" aria-hidden="true">✦</span>
    </button>
`;
  document.body.appendChild(fab);
  fab.querySelector('#nlfMain').onclick = () => openHub(activeTab);
  fab.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => goOutdoorSpot(b.dataset.go); });

  const nearBar = document.createElement('div');
  nearBar.id = 'lsNearBar';
  nearBar.className = 'ls-near-bar';
  nearBar.hidden = true;
  document.body.appendChild(nearBar);
  const NEAR_TXT = { fish: '🎣 跨年釣魚區', cafe: '☕ 露天咖啡座', bench: '🪑 觀景長椅', cat: '🐱 廣場小貓', arcade: '🕹️ 舒壓機台', photo: '📸 拍貼機' };
  const NEAR_ACT = { fish: '開始釣魚', cafe: '點杯咖啡', bench: '坐下看風景', cat: '摸摸牠', arcade: '開始玩', photo: '拍一張' };
  function bindNear() {
    const l3 = window.__niumaLeisure;
    if (!l3 || !l3.setOnNear || nearBar.dataset.bound) return;
    nearBar.dataset.bound = '1';
    l3.setOnNear((k) => {
      if (!k) { nearBar.hidden = true; return; }
      nearBar.innerHTML = `<span>${NEAR_TXT[k]}</span><button type="button">${NEAR_ACT[k]}</button>`;
      nearBar.querySelector('button').onclick = () => goOutdoorSpot(k);
      nearBar.hidden = false;
    });
  }
  setInterval(() => {
    bindNear();
    const hud = document.getElementById('hud');
    const l3 = window.__niumaLeisure;
    const playing = hud && !hud.hidden;
    fab.hidden = !playing;
    const old = document.getElementById('btnLeisure');
    if (old && !old.hidden) old.hidden = true;
    if (!nearBar.hidden && (!playing || !overlay.hidden || sceneFish.active)) nearBar.hidden = true;
  }, 600);

  /* 綁定 3D 場景點擊回呼 */
  const bind3DPick = () => {
    if (window.__niumaLeisure) {
      window.__niumaLeisure.setOnPick((id) => triggerEgg(id));
    }
  };
  bind3DPick();

  /* 綁定 HUD 按鈕 */
  const btn = document.getElementById('btnLeisure');
  if (btn) { btn.onclick = () => openHub(activeTab); btn.hidden = true; }

  const api = { openHub, closeHub, bind3DPick, triggerEgg, goOutdoorSpot };
  window.__niumaLeisureUI = api;
  return api;
}
