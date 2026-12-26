// 共用資料轉接層（Data Adapter）
// 排行榜、溫度計票數：Supabase 免費專案 niuma-tower（REST + 匿名登入，不載入額外套件）。
// 每日漲跌結果、ETF 收盤價、戰報題庫：讀 data/*.json（由平日排程更新，見 /workspace/scripts/niuma-fin-data.py）。
//
// 介面：
//   mode                         'remote' | 'local-mock'（?mock=1 測試用）
//   loadResults() / loadPrices() / loadQuiz()
//   setGM(fn)                    GM 模式：只讀不寫（不註冊、不上傳、不投票）
//   syncMe(snap)                 上傳自己的成績（合併、防抖，最快 15 秒一次；伺服器端另有夾限與限速）
//   submitVote({ date, market, pick })   → { ok, reason? }（伺服器一人一市場一天一票）
//   getVoteTally(date, market)   → { up, down, offline? }
//   getLeaderboard(kind, me)     → 陣列 [{ name, rank, value, extra, me }]，陣列上帶 .status：'ok' | 'offline'
//   status()                     → { online, auth: 'ok'|'off'|'none' }
//
// 安全：這裡只放 publishable key（公開金鑰，本來就可以放前端）；service_role／secret key 不可放進任何檔案。
// 每張表都開 RLS：任何人可讀排行榜；只能寫自己的那一列；投票只看得到自己的票、投了不能改。

const SB_URL = 'https://cryqjmwdqtyeiubpdlzn.supabase.co';
const SB_KEY = 'sb_publishable_kftbKBylMZYtr43huCr5jQ_sLeaZV3B';
const SESS_KEY = 'niuma-sb-session-v1';
const SENT_KEY = 'niuma-sb-sent-v1';
const BOARD_TTL = 60e3, TALLY_TTL = 30e3, DOWN_FOR = 60e3, MIN_GAP = 15e3, DEBOUNCE = 4e3, TIMEOUT = 6e3, TOP = 20;

const fileCache = {};
async function getJSON(path) {
  if (fileCache[path]) return fileCache[path];
  const p = fetch(path, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  fileCache[path] = p.catch(e => { delete fileCache[path]; throw e; });
  return fileCache[path];
}
const files = {
  loadResults: () => getJSON('./data/market-results.json'),
  loadPrices: () => getJSON('./data/etf-prices.json'),
  loadQuiz: () => getJSON('./data/report-quiz.json'),
};
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
// 台北時間「本週週一」yyyy-mm-dd（週界線：週一 00:00 起算）
export function tpeWeekKey(now = new Date()) {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const d = new Date(ymd + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
const WSENT_KEY = 'niuma-sb-week-v1';
const tpeMonth = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit' }).format(new Date()).slice(0, 7);

function remoteBackend() {
  let isGM = () => false;
  let downUntil = 0, authState = 'none', sess = lsGet(SESS_KEY), signing = null;
  const cache = new Map();
  let pending = null, timer = null, lastSend = 0, sending = false;

  async function call(path, { method = 'GET', body, auth = false, prefer } = {}) {
    if (Date.now() < downUntil) throw new Error('offline');
    const h = { apikey: SB_KEY, 'Content-Type': 'application/json' };
    if (auth) { const s = await session(); if (!s) throw new Error('noauth'); h.Authorization = 'Bearer ' + s.access_token; }
    if (prefer) h.Prefer = prefer;
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), TIMEOUT);
    let r;
    try { r = await fetch(SB_URL + path, { method, headers: h, body: body == null ? undefined : JSON.stringify(body), signal: ac.signal, cache: 'no-store' }); }
    catch (e) { downUntil = Date.now() + DOWN_FOR; throw new Error('offline'); }
    finally { clearTimeout(to); }
    if (r.status >= 500 || r.status === 0) { downUntil = Date.now() + DOWN_FOR; throw new Error('offline'); }
    const txt = await r.text(); let data = null; try { data = txt ? JSON.parse(txt) : null; } catch { data = txt; }
    if (!r.ok) { const e = new Error((data && (data.message || data.msg || data.error_code)) || ('HTTP ' + r.status)); e.status = r.status; e.data = data; throw e; }
    return data;
  }
  function keep(s) {
    if (!s || !s.access_token) return null;
    sess = { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at || (Math.floor(Date.now() / 1000) + (s.expires_in || 3600)), uid: (s.user && s.user.id) || s.uid };
    lsSet(SESS_KEY, sess); authState = 'ok'; return sess;
  }
  async function session() {
    if (isGM()) return null; // GM 不註冊、不登入
    if (sess && sess.access_token && sess.expires_at - 60 > Date.now() / 1000) { authState = 'ok'; return sess; }
    if (signing) return signing;
    signing = (async () => {
      try {
        if (sess && sess.refresh_token) {
          try { return keep(await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: sess.refresh_token } })); }
          catch (e) { if (e.message === 'offline') throw e; sess = null; lsSet(SESS_KEY, null); }
        }
        if (authState === 'off') return null;
        try { return keep(await call('/auth/v1/signup', { method: 'POST', body: { data: {} } })); } // 匿名登入（不需要 email、不需要真名）
        catch (e) { if (e.data && /anonymous/i.test(JSON.stringify(e.data))) authState = 'off'; throw e; }
      } finally { signing = null; }
    })();
    try { return await signing; } catch { return null; }
  }
  const myId = () => (sess && sess.uid) || null;
  function cached(key, ttl, fn) {
    const c = cache.get(key);
    if (c && Date.now() - c.t < ttl) return c.p;
    const p = fn(); cache.set(key, { t: Date.now(), p });
    p.catch(() => cache.delete(key));
    return p;
  }

  // ---- 上傳自己的成績：合併、防抖、相同就不送 ----
  function syncMe(snap) {
    if (isGM() || !snap) return;
    const last = lsGet(SENT_KEY) || {};
    const s = Object.assign({}, last.snap || {}, pending || {}, snap);
    if (snap.sim_month === undefined && last.snap) { s.sim_month = last.snap.sim_month; s.sim_ret = last.snap.sim_ret; s.sim_mdd = last.snap.sim_mdd; }
    pending = s;
    if (last.key === JSON.stringify(s) && last.uid === myId()) { pending = null; return; }
    clearTimeout(timer);
    const wait = Math.max(DEBOUNCE, lastSend + MIN_GAP - Date.now());
    timer = setTimeout(flush, wait);
  }
  async function flush() {
    if (!pending || sending || isGM()) return;
    sending = true; const s = pending; pending = null; lastSend = Date.now();
    try {
      const body = {
        p_nick: s.nick, p_rank: s.rank, p_wealth: s.wealth | 0, p_streak: s.streak | 0, p_best: s.best | 0, p_win: s.win | 0, p_n: s.n | 0,
        p_sim_month: s.sim_month || null, p_sim_ret: +(s.sim_ret || 0).toFixed(2), p_sim_mdd: +(s.sim_mdd || 0).toFixed(2) };
      try {
        await call('/rest/v1/rpc/submit_score', { method: 'POST', auth: true, body });
      } catch (e) {
        const legacy = s.rankLegacy;
        const rankRejected = /board_rank_check|check constraint/i.test(String(e.message || '') + JSON.stringify(e.data || ''));
        if (!rankRejected || !legacy || legacy === s.rank) throw e;
        await call('/rest/v1/rpc/submit_score', { method: 'POST', auth: true, body: Object.assign({}, body, { p_rank: legacy }) });
      }
      lsSet(SENT_KEY, { key: JSON.stringify(s), snap: s, uid: myId(), at: Date.now() });
      [...cache.keys()].forEach(k => k.startsWith('b:') && cache.delete(k));
    } catch (e) {
      if (e.message === 'rate_limited') { pending = Object.assign({}, s, pending || {}); timer = setTimeout(flush, MIN_GAP); }
      else if (e.message === 'bad_nick') { lastBad = s.nick; }
      // 其他錯誤（離線、暫停）安靜略過，下次再送
    } finally { sending = false; }
  }
  let lastBad = null;

  const SEL = {
    wealth: { q: 'select=player_id,nick,rank,wealth&order=wealth.desc,updated_at.asc', v: r => r.wealth },
    'arena-streak': { q: 'select=player_id,nick,rank,arena_streak,arena_best,arena_win,arena_n&arena_n=gt.0&order=arena_streak.desc,arena_rate.desc', v: r => r.arena_streak },
    'arena-rate': { q: 'select=player_id,nick,rank,arena_rate,arena_win,arena_n&arena_n=gte.5&order=arena_rate.desc,arena_n.desc', v: r => +r.arena_rate },
    sim: { q: () => `select=player_id,nick,rank,sim_ret,sim_mdd&sim_month=eq.${tpeMonth()}&order=sim_ret.desc`, v: r => +r.sim_ret },
    // 等級榜：board.rank 是文字職級名（多為舊 6 階名稱），伺服器無法依階數排序，所以多抓一些回來在前端依職級順序排
    level: { q: 'select=player_id,nick,rank,wealth,updated_at&order=wealth.desc,updated_at.asc', v: r => r.wealth, limit: 500 },
  };
  // 職級順序：目前 16 階＋資料庫裡的舊職級名（舊名對到相近的階）
  const LEVELS = ['實習專員', '助理專員', '專員', '資深專員', '主任', '組長', '副理', '經理', '資深經理', '協理', '副總監', '總監', '資深總監', '執行總監', '事業協理', '資深副總'];
  const LEGACY = { '實習牛馬': 0, '正職牛馬': 2, '董事': 15 };
  const levelOf = name => { const t = String(name || '').trim(); const i = LEVELS.indexOf(t); return i >= 0 ? i : (t in LEGACY ? LEGACY[t] : -1); };
  async function getLeaderboard(kind, me) {
    const S = SEL[kind]; let rows, status = 'ok';
    try {
      const q = typeof S.q === 'function' ? S.q() : S.q;
      const data = await cached('b:' + kind + ':' + q, BOARD_TTL, () => call(`/rest/v1/board?${q}&limit=${S.limit || TOP}`));
      const id = myId();
      if (kind === 'level') data.sort((a, b) => (levelOf(b.rank) - levelOf(a.rank)) || ((b.wealth | 0) - (a.wealth | 0)) || String(a.updated_at || '').localeCompare(String(b.updated_at || '')));
      rows = data.slice(0, TOP).map(r => ({ name: r.nick, rank: r.rank, value: S.v(r), me: !!id && r.player_id === id, level: kind === 'level' ? levelOf(r.rank) : undefined,
        extra: kind === 'sim' ? { ret: +r.sim_ret, mdd: +r.sim_mdd } : kind.startsWith('arena') ? { win: r.arena_win, n: r.arena_n } : null }));
    } catch { rows = []; status = 'offline'; }
    if (me && !rows.some(r => r.me)) rows.push({ ...me, me: true, unranked: status === 'ok' });
    rows.status = status;
    return rows;
  }
  // ---- 本週猜盤總榜（week_board）：只上傳自己的本週猜盤結果；GM 不寫 ----
  let wPending = null, wTimer = null, wLast = 0, wSending = false, wBadNick = null;
  function syncWeek(snap) {
    if (isGM() || !snap || snap.wk !== tpeWeekKey()) return;
    const last = lsGet(WSENT_KEY) || {};
    const s = Object.assign({}, snap);
    if (wBadNick && s.nick === wBadNick) s.nick = '牛馬' + String(s.fallback || '0000').slice(-4);
    wPending = s;
    const key = JSON.stringify({ ...s, fallback: undefined });
    if (last.key === key && last.uid === myId()) { wPending = null; return; }
    clearTimeout(wTimer);
    wTimer = setTimeout(flushWeek, Math.max(DEBOUNCE, wLast + MIN_GAP - Date.now()));
  }
  async function flushWeek() {
    if (!wPending || wSending || isGM()) return;
    wSending = true; const s = wPending; wPending = null; wLast = Date.now();
    try {
      await call('/rest/v1/rpc/submit_week', { method: 'POST', auth: true, body: {
        p_wk: s.wk, p_nick: s.nick, p_tw_win: s.tw.win | 0, p_tw_lose: s.tw.lose | 0, p_tw_pend: s.tw.pending | 0,
        p_us_win: s.us.win | 0, p_us_lose: s.us.lose | 0, p_us_pend: s.us.pending | 0, p_streak: s.streak | 0 } });
      lsSet(WSENT_KEY, { key: JSON.stringify({ ...s, fallback: undefined }), uid: myId(), at: Date.now() });
      [...cache.keys()].forEach(k => k.startsWith('w:') && cache.delete(k));
    } catch (e) {
      if (e.message === 'rate_limited') { wPending = Object.assign({}, s, wPending || {}); wTimer = setTimeout(flushWeek, MIN_GAP); }
      else if (e.message === 'bad_nick') { wBadNick = s.nick; wPending = Object.assign({}, s, { nick: '牛馬' + String(s.fallback || '0000').slice(-4) }); wTimer = setTimeout(flushWeek, MIN_GAP); }
      // wrong_week、離線、暫停：安靜略過，下次再送
    } finally { wSending = false; }
  }
  const markOf = (win, lose, pend) => ({ win: win | 0, lose: lose | 0, n: (win | 0) + (lose | 0), pending: pend | 0 });
  async function getWeekBoard() {
    const wk = tpeWeekKey(); let rows, status = 'ok';
    try {
      const q = `select=player_id,nick,tw_win,tw_lose,tw_pend,us_win,us_lose,us_pend,pts,streak&wk=eq.${wk}&order=pts.desc,updated_at.asc`;
      const data = await cached('w:' + wk, BOARD_TTL, () => call(`/rest/v1/week_board?${q}&limit=${TOP}`));
      const id = myId();
      rows = data.map(r => ({ name: r.nick, pts: r.pts | 0, streak: r.streak | 0, me: !!id && r.player_id === id,
        tw: markOf(r.tw_win, r.tw_lose, r.tw_pend), us: markOf(r.us_win, r.us_lose, r.us_pend) }));
    } catch { rows = []; status = 'offline'; }
    rows.status = status; rows.wk = wk;
    return rows;
  }
  async function getVoteTally(date, market) {
    try {
      const t = await cached(`t:${date}:${market}`, TALLY_TTL, () => call('/rest/v1/rpc/vote_tally', { method: 'POST', body: { d: date, m: market } }));
      return { up: +t.up || 0, down: +t.down || 0 };
    } catch { return { up: 0, down: 0, offline: true }; }
  }
  async function submitVote({ date, market, pick }) {
    if (isGM()) return { ok: false, reason: 'gm' };
    try {
      await call('/rest/v1/votes', { method: 'POST', auth: true, prefer: 'return=minimal', body: { vdate: date, market, pick } });
      cache.delete(`t:${date}:${market}`); return { ok: true };
    } catch (e) {
      if (e.status === 409) return { ok: false, reason: 'dup' };
      return { ok: false, reason: e.message };
    }
  }
  return {
    mode: 'remote', ...files,
    setGM(fn) { isGM = fn; },
    syncMe, submitVote, getVoteTally, getLeaderboard, syncWeek, getWeekBoard,
    status: () => ({ online: Date.now() >= downUntil, auth: authState, badNick: lastBad }),
    flushNow: () => { clearTimeout(timer); clearTimeout(wTimer); return Promise.all([flush(), flushWeek()]); },
    _id: myId,
  };
}

// 測試用（?mock=1）：完全不連網，排行榜只有自己
function mockBackend() {
  const VK = 'niuma-mock-votes-v1', votes = lsGet(VK) || {};
  return {
    mode: 'local-mock', ...files,
    setGM() {}, syncMe() {}, syncWeek() {}, async getWeekBoard() { const r = []; r.status = 'ok'; r.wk = tpeWeekKey(); return r; }, flushNow: async () => {},
    async submitVote({ date, market, pick }) { const k = date + ':' + market; if (votes[k]) return { ok: false, reason: 'dup' }; votes[k] = pick; lsSet(VK, votes); return { ok: true }; },
    async getVoteTally(date, market) { const v = votes[date + ':' + market]; return { up: v === 'up' ? 1 : 0, down: v === 'down' ? 1 : 0 }; },
    async getLeaderboard(kind, me) { const rows = me ? [{ ...me, me: true }] : []; rows.status = 'ok'; return rows; },
    status: () => ({ online: true, auth: 'mock' }),
  };
}

export const backend = new URLSearchParams(location.search).has('mock') ? mockBackend() : remoteBackend();
