/* 台股盤後流水線 — 純原生 JS，無外部資源。
   資料：先試 PIPELINE_CONFIG.livePath（同源相對路徑），讀不到才用 data.js 的範例資料並標示。 */
(function () {
  'use strict';
  var CFG = window.PIPELINE_CONFIG || {};
  var $ = function (s) { return document.querySelector(s); };
  var NS_STAGES = ['收盤資料', '異常量價', '法人', '情緒', '觀察名單', '檢查清單'];
  var CAT = [
    { k: 'volume_price', list: '#listVp', panel: '#pVp', name: '異常量價' },
    { k: 'institutional', list: '#listIn', panel: '#pIn', name: '法人買超' },
    { k: 'ptt_sentiment', list: '#listPt', panel: '#pPt', name: 'PTT 情緒極端值' }
  ];
  var METRIC_LABEL = {
    close: '收盤價', pct_change: '漲跌幅', vol_ratio: '量比', volume_lots: '成交量', avg20_volume_lots: '20日均量',
    trading_value: '成交值', margin_balance_lots: '融資餘額', margin_balance_chg_lots: '融資增減',
    net_buy_lots: '買超張數', vol_share_pct: '買超占成交比', est_net_buy_amount: '估算買超金額',
    consecutive_buy_days: '連買天數', three_inst_net_lots: '三大法人合計', institution: '法人別',
    foreign_streak: '外資連買', trust_streak: '投信連買', dealer_streak: '自營商連買',
    vs_index_pct: '超額漲跌',
    volume_ratio: '量比', change_pct: '漲跌幅', net_buy_amount: '買超金額', consecutive_days: '連買天數', mention_rate: '討論度'
  };
  var INST_NAME = { foreign: '外資', trust: '投信', dealer: '自營商' };
  var PRIMARY = {
    volume_price: ['vol_ratio', 'pct_change', 'volume_ratio', 'change_pct', 'close', 'trading_value'],
    institutional: ['vol_share_pct', 'consecutive_buy_days', 'consecutive_days', 'net_buy_lots', 'est_net_buy_amount', 'pct_change'],
    ptt_sentiment: ['mention_rate']
  };
  var SIGN_KEYS = { pct_change: 1, change_pct: 1, margin_balance_chg_lots: 1, vs_index_pct: 1 };
  var IS_WEB = document.body.dataset.mode === 'web', PANEL_LIMIT = IS_WEB ? 99 : 5, WATCH_LIMIT = IS_WEB ? 99 : 8;
  var CHECK_DO = ['先看過今日盤後戰報', '確認資料日期是最近一個交易日', '寫下自己能承受的最大虧損', '寫下這次觀察的理由'];
  var CHECK_DONT = ['因為怕錯過而追高', '只聽別人報的明牌就動作', '一次把資金全部投入', '在情緒激動時做決定'];

  var D = null, usingDemo = true, fallbackNote = '';
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var low = reduced;
  try { if (localStorage.getItem('pl_low') === '1') low = true; if (localStorage.getItem('pl_low') === '0' && !reduced) low = false; } catch (e) {}
  var stageNow = 5, hasExtras = false;

  /* ---------- 工具 ---------- */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(v) { if (typeof v !== 'number') return esc(v); var a = Math.abs(v); return a >= 1000 ? v.toLocaleString('en-US') : String(Math.round(v * 100) / 100); }
  function sgn(v, unit) { return (v > 0 && unit === '%' ? '+' : '') + fmt(v); }
  function lvl(label) { return label === '強' ? 's' : label === '中' ? 'm' : 'w'; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function safePath(p) { return typeof p === 'string' && /^(\.{1,2}\/)*[\w\-.\/]+$/.test(p) && !/^[a-z][a-z0-9+.-]*:/i.test(p) && p.indexOf('//') !== 0; }

  function hasVal(v) { return v !== undefined && v !== null && v !== ''; }
  function num(v) {
    if (typeof v === 'number' && isFinite(v)) return v;
    if (typeof v === 'string' && v.trim() !== '' && isFinite(Number(v))) return Number(v);
    return null;
  }
  function pick(obj, keys) {
    if (!obj || typeof obj !== 'object') return undefined;
    for (var i = 0; i < keys.length; i++) {
      if (Object.prototype.hasOwnProperty.call(obj, keys[i]) && hasVal(obj[keys[i]])) return obj[keys[i]];
    }
    return undefined;
  }
  function pickNum(obj, keys) { return num(pick(obj, keys)); }
  function firstObj(list) {
    for (var i = 0; i < list.length; i++) { if (list[i] && typeof list[i] === 'object' && !Array.isArray(list[i])) return list[i]; }
    return null;
  }
  function chgClass(v) { return v > 0 ? 'up' : v < 0 ? 'dn' : 'flat'; }
  function dispCode(s) {
    if (s && hasVal(s.code)) return String(s.code);
    if (s && (s.target_type === 'market' || /加權/.test(s.name || ''))) return 'TAIEX';
    return '';
  }

  /* ---------- 載入資料 ---------- */
  function applyDemoVariant(d, v) {
    if (v === 'insufficient') {
      d.signals.ptt_sentiment = []; d.category_status.ptt_sentiment = { status: 'insufficient', note: '發文 60 篇，低於 100 篇門檻，樣本不足' };
      d.data_status = 'partial'; d.summary.ptt_sentiment = 0; d.summary.total = 6;
    } else if (v === 'failed') {
      d.data_status = 'failed';
      Object.keys(d.signals).forEach(function (k) { d.signals[k] = []; d.category_status[k] = { status: 'failed', note: '抓取失敗' }; });
      d.summary = { volume_price: 0, institutional: 0, ptt_sentiment: 0, total: 0 };
    }
    return d;
  }
  function valid(j) { return j && j.signals && j.signals.volume_price && j.signals.institutional && j.signals.ptt_sentiment && j.category_status; }
  function load() {
    var qs = new URLSearchParams(location.search), demo = qs.get('demo');
    var path = qs.get('src') || CFG.livePath;
    if (demo !== null || !safePath(path)) {
      return Promise.resolve({ d: applyDemoVariant(clone(window.PIPELINE_DEMO), demo), demo: true, note: demo !== null ? '' : '' });
    }
    return fetch(path, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (j) { if (!valid(j)) throw 1; return { d: j, demo: CFG.treatFileAsLive === true ? false : j.mode !== 'live', note: '' }; })
      .catch(function () { return { d: clone(window.PIPELINE_DEMO), demo: true, note: '未讀到盤後資料檔，已改用內建示範內容' }; });
  }

  /* ---------- 渲染：文字區 ---------- */
  function catOk(k) { var s = D.category_status[k]; return s && s.status === 'ok'; }
  function allSignals() { var a = []; CAT.forEach(function (c) { (D.signals[c.k] || []).forEach(function (s) { a.push(Object.assign({ _cat: c.k }, s)); }); }); return a; }
  function metricChip(k, v, u) {
    if (k === 'institution') { var nm = INST_NAME[v]; return nm ? '<span>' + METRIC_LABEL[k] + ' <b>' + nm + '</b></span>' : ''; }
    if (typeof v !== 'number') return '';
    var un = (u && u[k]) || '';
    var plus = SIGN_KEYS[k] && v > 0 ? '+' : '';
    var lab = METRIC_LABEL[k];
    if (!lab) return '';
    var cls = SIGN_KEYS[k] ? ' class="chg ' + chgClass(v) + '"' : '';
    return '<span>' + lab + ' <b' + cls + '>' + plus + fmt(v) + esc(un) + '</b></span>';
  }
  function vsIndexVal(s) {
    var v = pickNum(s, ['vs_index_pct']);
    if (v == null) v = pickNum(s.metrics || {}, ['vs_index_pct']);
    return v;
  }
  function yesterdayFlag(s) {
    var keys = ['appeared_yesterday', 'seen_yesterday', 'also_yesterday', 'in_yesterday', 'yesterday_also', 'repeat_yesterday', 'hit_yesterday'];
    var v = pick(s, keys);
    if (v == null) v = pick(s.metrics || {}, keys);
    return v === true || v === 1 || v === 'true' || v === '是';
  }
  var TYPE_LABEL = {
    volume_spike: '放量', price_volume_divergence: '價量背離', big_move: '大幅漲跌',
    inst_foreign_buy: '外資買超', inst_trust_buy: '投信買超', inst_dealer_buy: '自營商買超',
    inst_consecutive_buy: '法人連續買超', ptt_chase_extreme: '追高極端',
    ptt_fomo_extreme: '害怕錯過極端', ptt_panic_extreme: '恐慌極端'
  };
  function yesterdayHtml(s) {
    if (!yesterdayFlag(s)) return '';
    var labs = [];
    (s.yesterday_signal_types || []).forEach(function (tp) { if (TYPE_LABEL[tp]) labs.push(TYPE_LABEL[tp]); });
    return '<span class="yday">昨日也出現' + (labs.length ? '（' + labs.join('、') + '）' : '') + '</span>';
  }
  function sigRow(s, cat) {
    var code = dispCode(s);
    var codeHtml = code ? '<i>' + esc(code) + '</i>' : '';
    if (s.status !== 'ok') {
      return '<div class="sig failed"><div class="sig-h"><b>' + esc(s.name) + '</b>' + codeHtml + '<span class="lbl">' + esc(s.signal_label || '') + '</span></div>' +
        '<div class="sig-m"><span class="fail">抓取失敗</span><span>不補舊資料，等待下次更新</span></div></div>';
    }
    var m = s.metrics || {}, u = s.metrics_units || {}, pri = (PRIMARY[cat] || []).filter(function (k) { return k in m; });
    var rest = Object.keys(m).filter(function (k) { return pri.indexOf(k) < 0 && k !== 'vs_index_pct'; });
    var L = lvl(s.strength_label);
    var vs = vsIndexVal(s);
    var yday = yesterdayFlag(s);
    var priHtml = pri.map(function (k) { return metricChip(k, m[k], u); }).join('');
    var extraBits = '';
    if (vs != null) extraBits += '<span>超額漲跌 <b class="chg ' + chgClass(vs) + '">' + (vs > 0 ? '+' : '') + fmt(vs) + '%</b></span>';
    extraBits += yesterdayHtml(s);
    var ref = '';
    var hasStr = typeof s.strength === 'number' && isFinite(s.strength) && s.strength_label;
    if (hasStr) {
      ref = '<div class="sig-ref"><div class="bar st-' + L + '"><span style="--w:' + s.strength + '%"></span></div><em class="st st-' + L + '">參考強度 ' + esc(s.strength_label) + ' ' + s.strength + '</em><span>不能跨日比較</span></div>';
    }
    return '<div class="sig"><div class="sig-h"><b>' + esc(s.name) + '</b>' + codeHtml + '<span class="lbl">' + esc(s.signal_label) + '</span></div>' +
      '<div class="sig-pri">' + priHtml + extraBits + '</div>' +
      '<div class="sig-m">' +
      (rest.length ? '<button type="button" class="sig-more" aria-expanded="false">更多指標</button>' : '') +
      (s.backtest_ref == null ? '<span class="nb">尚未回測</span>' : '') + '</div>' +
      ref +
      (rest.length ? '<div class="sig-x" hidden>' + rest.map(function (k) { return metricChip(k, m[k], u); }).join('') + '</div>' : '') + '</div>';
  }
  function catSummary(k) {
    var st = (D.category_status || {})[k] || {};
    var sumCat = (D.summary && D.summary.categories && D.summary.categories[k]) || {};
    if (D.summary && D.summary[k] && typeof D.summary[k] === 'object') sumCat = Object.assign({}, D.summary[k], sumCat);
    var obj = Object.assign({}, sumCat, st);
    var trig = pickNum(obj, ['triggered', 'triggered_count', 'trigger_count', 'n_triggered', 'triggers', 'n_trigger']);
    var shown = pickNum(obj, ['displayed', 'displayed_count', 'display_count', 'kept_count', 'shown_count', 'listed_count', 'kept', 'n_displayed', 'n_shown']);
    var dist = obj.strength_counts || obj.strength_dist || obj.counts || obj.strength_breakdown || obj.by_strength;
    var w, mid, s, nnull;
    if (dist && typeof dist === 'object') {
      w = pickNum(dist, ['弱', 'weak']);
      mid = pickNum(dist, ['中', 'mid', 'medium', 'middle']);
      s = pickNum(dist, ['強', 'strong']);
      nnull = pickNum(dist, ['null', '未標', 'none']);
    }
    if (w == null) w = pickNum(obj, ['weak_count', 'n_weak', 'count_weak']);
    if (mid == null) mid = pickNum(obj, ['mid_count', 'medium_count', 'n_mid', 'count_mid']);
    if (s == null) s = pickNum(obj, ['strong_count', 'n_strong', 'count_strong']);
    var parts = [];
    if (trig != null) parts.push('觸發 ' + trig + ' 筆');
    if (shown != null) parts.push('顯示 ' + shown + ' 筆');
    var labeled = (w || 0) + (mid || 0) + (s || 0);
    var buckets = [];
    if (nnull > 0 && labeled === 0) {
      buckets.push('未標強度 ' + nnull);
    } else if (labeled > 0) {
      if (w != null) buckets.push('弱 ' + w);
      if (mid != null) buckets.push('中 ' + mid);
      if (s != null) buckets.push('強 ' + s);
      if (nnull > 0) buckets.push('未標 ' + nnull);
    }
    if (buckets.length) parts.push(buckets.join('／') + ' 筆');
    return parts.join(' · ');
  }
  function renderCatSums() {
    [['volume_price', 'sumVp'], ['institutional', 'sumIn'], ['ptt_sentiment', 'sumPt']].forEach(function (pair) {
      var el = $('#' + pair[1]); if (!el) return;
      var txt = catSummary(pair[0]);
      if (txt) { el.hidden = false; el.textContent = txt; }
      else { el.hidden = true; el.textContent = ''; }
    });
  }
  function pttInfo() {
    var st = (D.category_status || {}).ptt_sentiment || {};
    var sm = st.sample || {};
    var postsTodayKnown = Object.prototype.hasOwnProperty.call(sm, 'posts_today');
    var posts = postsTodayKnown ? num(sm.posts_today) : null;
    return {
      status: st.status,
      note: st.note || '',
      posts: posts,
      postsMissing: postsTodayKnown && sm.posts_today == null,
      threshold: pickNum(sm, ['posts_threshold']),
      valid: pickNum(sm, ['valid_days']),
      window: pickNum(sm, ['valid_days_required']),
      recent: sm.recent_post_counts || null
    };
  }
  function renderRecentPosts(rec) {
    if (!rec) return '';
    var items = [];
    if (Array.isArray(rec)) {
      rec.forEach(function (x) {
        if (typeof x === 'number') items.push({ d: '', n: x });
        else if (x && num(x.count != null ? x.count : (x.posts != null ? x.posts : x.n)) != null)
          items.push({ d: x.date || x.trade_date || x.day || '', n: num(x.count != null ? x.count : (x.posts != null ? x.posts : x.n)) });
      });
    } else if (typeof rec === 'object') {
      Object.keys(rec).sort().forEach(function (k) {
        var n = num(rec[k]);
        if (n != null) items.push({ d: k, n: n });
      });
    }
    if (!items.length) return '';
    var max = 1;
    items.forEach(function (x) { if (x.n > max) max = x.n; });
    return '<div class="ptt-recent"><div class="ptt-recent-cap">近幾日發文數（樣本狀況，不是情緒訊號）</div><div class="ptt-bars">' +
      items.map(function (x) {
        var h = Math.max(4, Math.round(x.n / max * 100));
        return '<div class="ptt-d"><i style="height:' + h + '%"></i><em>' + x.n + '</em><s>' + esc(String(x.d).replace(/^\d{4}-/, '')) + '</s></div>';
      }).join('') + '</div></div>';
  }
  function pttStateHtml() {
    var p = pttInfo();
    var main = '樣本不足，不計算極端值';
    var bits = [];
    if (p.postsMissing) {
      bits.push('當日發文數尚未產出' + (p.threshold != null ? '，門檻 ' + p.threshold + ' 篇' : ''));
    } else if (p.posts != null && p.threshold != null) {
      bits.push('當日 ' + p.posts + '/' + p.threshold + ' 篇');
    } else if (p.posts != null) {
      bits.push('當日 ' + p.posts + ' 篇');
    } else if (p.threshold != null) {
      bits.push('門檻 ' + p.threshold + ' 篇');
    }
    if (p.valid != null && p.window != null) bits.push('有效日 ' + p.valid + '/' + p.window);
    else if (p.valid != null) bits.push('有效日 ' + p.valid);
    var line = main + (bits.length ? '；' + bits.join('，') : '');
    return '<div class="state-box">樣本不足<small>' + esc(line) + '</small>' +
      '<small class="ptt-caveat">這是樣本狀況，不是情緒訊號。PTT 為全市場情緒，不對應個股。</small>' +
      renderRecentPosts(p.recent) + '</div>';
  }
  function renderLists() {
    CAT.forEach(function (c) {
      var el = $(c.list), st = D.category_status[c.k] || { status: 'failed' }, arr = D.signals[c.k] || [];
      if (st.status === 'insufficient') {
        el.innerHTML = c.k === 'ptt_sentiment' ? pttStateHtml() : '<div class="state-box">樣本不足<small>' + esc(clean(st.note) || '資料量未達門檻，這一類先不判斷') + '</small></div>';
      } else if (st.status === 'failed') {
        el.innerHTML = '<div class="state-box bad">資料更新中<small>抓取失敗，不顯示舊資料</small></div>';
      } else if (!arr.length) {
        el.innerHTML = '<div class="state-box">今日沒有達門檻的訊號<small>這不代表有或沒有機會</small>' + (c.k === 'ptt_sentiment' ? renderRecentPosts(pttInfo().recent) : '') + '</div>';
      } else {
        var h = arr.map(function (s, i) { return '<div class="rowwrap' + (i >= PANEL_LIMIT ? ' extra' : '') + '"' + (i >= PANEL_LIMIT ? ' hidden' : '') + '>' + sigRow(s, c.k) + '</div>'; }).join('');
        if (arr.length > PANEL_LIMIT) h += '<button type="button" class="more-btn" data-n="' + arr.length + '" aria-expanded="false">展開全部 ' + arr.length + ' 筆</button>';
        if (c.k === 'ptt_sentiment') h += renderRecentPosts(pttInfo().recent);
        el.innerHTML = h;
      }
    });
    renderCatSums();
  }
  function clean(t) { return String(t == null ? '' : t).replace(/老闆/g, '').replace(/；\s*；/g, '；'); }
  function watchlist() {
    var map = {};
    allSignals().forEach(function (s) {
      if (s.status !== 'ok' || !s.code || !catOk(s._cat)) return;
      var w = map[s.code] || (map[s.code] = { name: s.name, code: s.code, cats: {}, labels: [], max: 0 });
      w.cats[s._cat] = 1; if (w.labels.indexOf(s.signal_label) < 0) w.labels.push(s.signal_label); w.max = Math.max(w.max, s.strength || 0);
    });
    return Object.keys(map).map(function (k) { var w = map[k]; w.n = Object.keys(w.cats).length; return w; })
      .sort(function (a, b) { return b.n - a.n || b.max - a.max; });
  }
  function renderWatch() {
    var w = watchlist(), el = $('#watch');
    if (!w.length) { el.innerHTML = '<div class="state-box wide" style="grid-column:1/-1">目前沒有可列入的觀察檔<small>資料更新後會自動出現</small></div>'; }
    else el.innerHTML = w.map(function (x, i) {
      return '<div class="wt' + (i === 0 && w.length % 2 ? ' wide' : '') + (i >= WATCH_LIMIT ? ' extra' : '') + '"' + (i >= WATCH_LIMIT ? ' hidden' : '') + ' style="--w:' + x.max + '%;--k:' + (x.max / 100) + '"><b>' + esc(x.name) + ' <i>' + esc(x.code) + '</i></b>' +
        '<div class="tags">' + x.labels.map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('') + '</div><div class="hit">命中 ' + x.n + ' 類 · 最高強度 ' + x.max + '</div></div>';
    }).join('') + (w.length > WATCH_LIMIT ? '<button type="button" class="more-btn wide" data-n="' + w.length + '" aria-expanded="false" style="grid-column:1/-1">展開全部 ' + w.length + ' 檔</button>' : '');
    $('#statWatch').textContent = w.length; $('#hsWatch').textContent = w.length; $('#bsWatch').textContent = w.length;
  }
  function renderChecks() {
    var saved = {}; try { saved = JSON.parse(localStorage.getItem('pl_chk') || '{}'); } catch (e) {}
    function mk(list, pre, host) {
      $(host).innerHTML = list.map(function (t, i) {
        var id = pre + i;
        return '<button type="button" class="chk' + (saved[id] ? ' on' : '') + '" data-id="' + id + '" role="checkbox" aria-checked="' + (!!saved[id]) + '"><span class="box">✓</span><span class="tx">' + esc(t) + '</span></button>';
      }).join('');
    }
    mk(CHECK_DO, 'd', '#chkDo'); mk(CHECK_DONT, 'n', '#chkDont');
    function upd() {
      var all = document.querySelectorAll('.chk'), on = document.querySelectorAll('.chk.on');
      $('#ring').style.setProperty('--p', Math.round(on.length / all.length * 100));
      $('#ringTxt').textContent = on.length + '/' + all.length;
      $('#doneMsg').hidden = on.length !== all.length;
      var o = {}; on.forEach(function (b) { o[b.dataset.id] = 1; });
      try { localStorage.setItem('pl_chk', JSON.stringify(o)); } catch (e) {}
    }
    document.querySelectorAll('.chk').forEach(function (b) {
      b.addEventListener('click', function () { b.classList.toggle('on'); b.setAttribute('aria-checked', b.classList.contains('on')); upd(); });
    });
    upd();
  }
  function strengthCaption() {
    var texts = [];
    function add(v) { if (typeof v === 'string' && v) texts.push(v); }
    add(D.strength_basis); add(D.strength_definition); add(D.strength_note); add(D.strength_method);
    if (D.meta) { add(D.meta.strength_basis); add(D.meta.strength_definition); add(D.meta.strength_note); }
    if (D.summary && typeof D.summary === 'object') add(D.summary.strength_basis);
    if (D.category_status) {
      Object.keys(D.category_status).forEach(function (k) { var c = D.category_status[k]; if (c) add(c.note); });
    }
    var n = pickNum(D, ['strength_window_days', 'percentile_days', 'strength_lookback']);
    if (n == null && D.meta) n = pickNum(D.meta, ['strength_window_days', 'percentile_days', 'strength_lookback']);
    var text = texts.join(' ');
    var m = text.match(/近\s*(\d+)\s*日/);
    if (m || n != null || /分位/.test(text)) {
      if (m || n != null) return '強度為該股近 ' + (m ? m[1] : n) + ' 日分位，不能跨日比較。歷史不足則不標強度。';
      return '強度為該股近時段分位，不能跨日比較。歷史不足則不標強度。';
    }
    return '強度為當日候選內相對位置，不能跨日比較。';
  }
  function badgeText() {
    var rec = D.official_recheck === true;
    var demoMode = (D.mode === 'demo') || usingDemo;
    if (demoMode && rec) return '示範資料・官數已複核・尚未回測';
    if (demoMode) return '示範資料・尚未回測・尚未官數複核';
    if (rec) return '官數已複核・尚未回測';
    return '尚未回測・尚未官數複核';
  }
  function renderMeta() {
    var el = $('#metaLine'); if (!el) return;
    var rec = D.official_recheck === true ? '是' : (D.official_recheck === false ? '否' : '');
    var parts = [];
    if (D.mode) parts.push('模式：' + (D.mode === 'demo' ? '示範' : D.mode === 'live' ? '即時' : D.mode));
    if (rec) parts.push('官數複核：' + rec);
    if (D.trade_date) parts.push('交易日 ' + D.trade_date);
    if (D.generated_at) parts.push('產製 ' + String(D.generated_at).replace('T', ' ').slice(0, 16));
    el.textContent = parts.join('  ·  ');
  }
  function marketData() {
    var roots = [D.market, D.market_summary, D.taiex, D.index, D.indexes, D.TAIEX];
    if (D.market && typeof D.market === 'object') {
      roots.push(D.market.taiex, D.market.TAIEX, D.market.index, D.market.summary);
    }
    var i, t, close, chg, pct;
    for (i = 0; i < roots.length; i++) {
      t = roots[i];
      if (!t || typeof t !== 'object') continue;
      if (t.status === 'failed') continue;
      close = pickNum(t, ['close', 'taiex_close', 'close_price', 'last', 'value', 'price']);
      chg = pickNum(t, ['change_pts', 'change', 'chg', 'diff', 'taiex_change', 'change_points', 'points', 'change_pt']);
      pct = pickNum(t, ['change_pct', 'pct_change', 'chg_pct', 'taiex_pct', 'taiex_change_pct']);
      if (close != null || chg != null || pct != null) return { close: close, change: chg, pct: pct };
    }
    close = pickNum(D, ['taiex_close']);
    chg = pickNum(D, ['taiex_change']);
    pct = pickNum(D, ['taiex_change_pct', 'taiex_pct']);
    if (close != null || chg != null || pct != null) return { close: close, change: chg, pct: pct };
    return null;
  }
  function taiexHtml(md) {
    var bits = ['<span class="nm">加權指數</span><span class="code">TAIEX</span>'];
    if (md.close != null) bits.push('<span class="px">' + fmt(md.close) + '</span>');
    var chgTxt = '';
    if (md.change != null) chgTxt += (md.change > 0 ? '+' : '') + fmt(md.change);
    if (md.pct != null) chgTxt += (chgTxt ? '  ' : '') + (md.pct > 0 ? '+' : '') + fmt(md.pct) + '%';
    if (chgTxt) {
      var cls = md.pct != null ? chgClass(md.pct) : (md.change != null ? chgClass(md.change) : 'flat');
      bits.push('<span class="chg ' + cls + '">' + chgTxt + '</span>');
    }
    return bits.join('');
  }
  function renderTaiex() {
    var md = marketData();
    ['heroTaiex', 'bigTaiex'].forEach(function (id) {
      var el = $('#' + id); if (!el) return;
      if (!md) { el.hidden = true; el.innerHTML = ''; }
      else { el.hidden = false; el.innerHTML = taiexHtml(md); }
    });
    var hero = $('#hero');
    if (hero) hero.classList.toggle('has-taiex', !!(md && !IS_WEB));
  }
  function parseBreadth(b) {
    if (!b || typeof b !== 'object' || b.status === 'failed') return null;
    var up = pickNum(b, ['up', 'up_count', 'advances', 'n_up', '上漲']);
    var down = pickNum(b, ['down', 'down_count', 'declines', 'n_down', '下跌']);
    var flat = pickNum(b, ['unchanged', 'flat', 'unch', 'n_flat', '平盤']);
    var untr = pickNum(b, ['untraded', 'n_untraded', '未成交']);
    var lu = pickNum(b, ['limit_up', 'limitUp', 'n_limit_up', '漲停']);
    var ld = pickNum(b, ['limit_down', 'limitDown', 'n_limit_down', '跌停']);
    if (up == null && down == null && lu == null && ld == null && flat == null && untr == null) return null;
    return { up: up, down: down, flat: flat, untraded: untr, limit_up: lu, limit_down: ld };
  }
  function auxData() {
    var breadth = parseBreadth(D.market_breadth);
    var opt = null, fut = null;
    var dp = D.derivatives_positioning;
    if (dp && typeof dp === 'object' && dp.status !== 'failed') {
      var vol = pickNum(dp, ['pc_volume_ratio']);
      var oi = pickNum(dp, ['pc_oi_ratio']);
      if (vol != null || oi != null) opt = { vol: vol, oi: oi };
      var net = pickNum(dp, ['foreign_tx_net_oi_lots']);
      if (net != null) fut = { net: net, unit: '口' };
    }
    return { breadth: breadth, opt: opt, fut: fut };
  }
  function kv(label, val, cls) {
    if (val == null) return '';
    return '<div class="kv"><s>' + esc(label) + '</s><b class="' + (cls || '') + '">' + val + '</b></div>';
  }
  function renderAux() {
    var el = $('#pAux'), grid = $('#auxGrid');
    if (!el || !grid) return;
    var a = auxData(), cards = [];
    if (a.breadth) {
      var b = a.breadth;
      cards.push('<article class="aux-card"><h3>上市漲跌家數與漲跌停</h3><div class="row">' +
        kv('上漲', b.up != null ? b.up : null, 'chg up') +
        kv('下跌', b.down != null ? b.down : null, 'chg dn') +
        kv('平盤', b.flat != null ? b.flat : null, 'chg flat') +
        kv('未成交', b.untraded != null ? b.untraded : null, 'chg flat') +
        kv('漲停', b.limit_up != null ? b.limit_up : null, 'chg up') +
        kv('跌停', b.limit_down != null ? b.limit_down : null, 'chg dn') +
        '</div></article>');
    }
    if (a.opt) {
      var o = a.opt, row = '';
      if (o.vol != null) row += kv('成交量買賣權比', fmt(o.vol));
      if (o.oi != null) row += kv('未平倉買賣權比', fmt(o.oi));
      cards.push('<article class="aux-card"><h3>選擇權 P/C</h3><div class="row">' + row + '</div></article>');
    }
    if (a.fut) {
      var f = a.fut, abs = fmt(Math.abs(f.net)), unit = f.unit || '口', lab, txt, cls;
      if (f.net < 0) { lab = '外資台指期淨空'; txt = abs + unit; cls = 'chg dn'; }
      else if (f.net > 0) { lab = '外資台指期淨多'; txt = abs + unit; cls = 'chg up'; }
      else { lab = '外資台指期淨部位'; txt = '0' + unit; cls = 'chg flat'; }
      cards.push('<article class="aux-card"><h3>外資台指期淨部位</h3><div class="row">' + kv(lab, txt, cls) + '</div></article>');
    }
    if (!cards.length) { el.hidden = true; grid.innerHTML = ''; return; }
    el.hidden = false;
    grid.innerHTML = cards.join('') + '<p class="aux-note" style="grid-column:1/-1">以上是市場統計，與 PTT 鄉民情緒分開，不是情緒訊號。</p>';
  }
  function renderTop() {
    $('#tradeDate').textContent = D.trade_date || '—';
    var g = D.generated_at ? String(D.generated_at).replace('T', ' ').slice(0, 16) : '';
    $('#genAt').textContent = g ? '產出 ' + g : '';
    var badge = $('#demoBadge');
    badge.textContent = badgeText();
    badge.style.borderColor = 'var(--y)';
    badge.style.color = 'var(--y)';
    badge.style.background = 'rgba(255,210,63,.08)';
    document.querySelectorAll('.demo-tag').forEach(function (tg) {
      if (tg.closest('#pCheck')) return;
      tg.style.display = 'none';
    });
    renderMeta();
    var n = $('#notice');
    if (fallbackNote) { n.hidden = false; n.textContent = fallbackNote; }
    else if (D.data_status === 'failed') { n.hidden = false; n.textContent = '資料更新中：目前沒有可用的盤後資料，不顯示舊資料'; }
    else if (D.data_status === 'partial') { n.hidden = false; n.textContent = '部分資料尚未齊全'; }
    else n.hidden = true;
    $('#disc').textContent = '僅供學習，非投資建議；系統不下單、不喚單、不給價位。';
    var cap = strengthCaption();
    $('#footNote').textContent = cap;
    var rn = document.querySelector('.rule-note');
    if (rn) rn.textContent = cap;
    var sig = allSignals().filter(function (s) { return s.status === 'ok'; });
    var tot = D.summary && typeof D.summary.total === 'number' ? D.summary.total : sig.length;
    $('#statStrong').textContent = sig.filter(function (s) { return s.strength_label === '強'; }).length;
    $('#statCats').textContent = CAT.filter(function (c) { return catOk(c.k); }).length + '/3';
    countUp($('#bigTotal'), tot); countUp($('#bigV'), tot);
    var strongN = sig.filter(function (s) { return s.strength_label === '強'; }).length, catN = CAT.filter(function (c) { return catOk(c.k); }).length;
    $('#hsTotal').textContent = tot; $('#hsStrong').textContent = strongN; $('#hsCats').textContent = catN + '/3';
    $('#bsStrong').textContent = strongN; $('#bsCats').textContent = catN + '/3'; $('#capBar').style.width = Math.round(catN / 3 * 100) + '%';
    $('#bigSub').textContent = '資料日 ' + (D.trade_date || '—');
    renderTaiex();
    renderAux();
  }
  function countUp(el, to) {
    if (low) { el.textContent = to; return; }
    var t0 = performance.now();
    (function s(t) { var p = Math.min(1, (t - t0) / 1100); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(s); })(t0);
  }
  /* 階段 */
  function deriveStage() { return D.data_status === 'failed' ? 0 : 5; }
  function renderStages(now, warn) {
    var bad = {};
    if (!usingDemo) { CAT.forEach(function (c, i) { if (!catOk(c.k)) bad[i + 1] = 1; }); }
    $('#stages').innerHTML = NS_STAGES.map(function (n, i) {
      var cls = i < now ? 'done' : i === now ? 'now' : '';
      if (bad[i] && i !== now) cls = 'warn';
      return '<li class="' + cls + (warn && i === now ? ' warn' : '') + '">' + n + '</li>';
    }).join('');
  }
  function renderTape() {
    var sig = allSignals().filter(function (s) { return s.status === 'ok'; });
    var parts = ['資料日 <em>' + esc(D.trade_date) + '</em>', strengthCaption(), '收盤資料 → 異常量價 → 法人 → 情緒 → 觀察名單 → 檢查清單']
      .concat(CAT.map(function (c) { var s = D.category_status[c.k]; return c.name + '：' + (s.status === 'ok' ? (D.signals[c.k] || []).filter(function (x) { return x.status === 'ok'; }).length + ' 筆' : s.status === 'insufficient' ? '樣本不足' : '資料更新中'); }))
      .concat(sig.slice(0, 5).map(function (s) { return esc(s.name) + (dispCode(s) ? ' ' + dispCode(s) : '') + ' ' + esc(s.signal_label) + (s.strength != null ? ' 參考強度 ' + s.strength : ''); }))
      .concat(['僅供學習，非投資建議', '系統不下單']);
    var h = parts.map(function (p) { return '<span>◆ ' + p + '</span>'; }).join('');
    $('#tapeIn').innerHTML = h + h;
  }
  /* 訊號流水 */
  var flowItems = [], flowIdx = 0, clock = 0;
  function pushFlow() {
    if (!flowItems.length) return;
    var s = flowItems[flowIdx++ % flowItems.length];
    clock += 3 + Math.floor(Math.random() * 6);
    var hh = 16, mm = 5 + Math.floor(clock / 60), ss = clock % 60;
    var t = usingDemo ? hh + ':' + String(mm % 60).padStart(2, '0') + ':' + String(ss).padStart(2, '0') : String(D.trade_date || '').slice(5);
    var L = lvl(s.strength_label);
    var li = document.createElement('li');
    li.innerHTML = '<span class="t">' + t + '</span><span class="n">' + esc(s.name) + (dispCode(s) ? ' <i>' + esc(dispCode(s)) + '</i>' : '') + ' ' + esc(s.signal_label) + '</span><span class="s st-' + L + '">' + esc(s.strength_label || '') + ' ' + (s.strength != null ? s.strength : '') + '</span>';
    var ul = $('#flow'); ul.insertBefore(li, ul.firstChild);
    while (ul.children.length > 9) ul.removeChild(ul.lastChild);
  }
  function setupFlow() {
    flowItems = allSignals().filter(function (s) { return s.status === 'ok'; });
    var ul = $('#flow'); ul.innerHTML = '';
    if (!flowItems.length) { ul.classList.add('empty'); ul.innerHTML = '<li style="grid-template-columns:1fr"><span class="n">等待資料…</span></li>'; return; }
    for (var i = 0; i < 6; i++) pushFlow();
    if (!low) setInterval(function () { if (!document.hidden) pushFlow(); }, 1500);
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.sig-more');
    if (b) { var x = b.closest('.sig').querySelector('.sig-x'); x.hidden = !x.hidden; b.setAttribute('aria-expanded', !x.hidden); b.textContent = x.hidden ? '更多指標' : '收合指標'; return; }
    b = e.target.closest && e.target.closest('.more-btn');
    if (b) {
      var scope = b.parentNode, open = b.getAttribute('aria-expanded') !== 'true';
      scope.querySelectorAll('.extra').forEach(function (n) { n.hidden = !open; });
      b.setAttribute('aria-expanded', open); b.textContent = open ? '收合' : '展開全部 ' + b.dataset.n + (scope.id === 'watch' ? ' 檔' : ' 筆');
    }
  });

  /* ---------- Canvas 基礎 ---------- */
  var cvs = [];
  function mkCanvas(el, draw) {
    var o = { el: el, ctx: el.getContext('2d'), w: 0, h: 0, draw: draw, vis: true };
    function rs() {
      var dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 760 ? 1.75 : 2);
      var r = el.getBoundingClientRect(); if (!r.width) return;
      o.w = r.width; o.h = r.height; el.width = Math.round(r.width * dpr); el.height = Math.round(r.height * dpr);
      o.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); if (low) o.draw(o, 8.0);
    }
    o.resize = rs; new ResizeObserver(rs).observe(el);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { o.vis = e[0].isIntersecting; }).observe(el);
    cvs.push(o); rs(); return o;
  }
  var FONT = '10px ' + getComputedStyle(document.documentElement).getPropertyValue('--mono');

  /* ---- 黑洞環球體 ---- */
  var orbState = { mx: 0, my: 0 }, orbCv = null, theme = 'hole', wide = false;
  function orbMain(o, t) { if (theme === 'hole') orbDraw(o, t); else window.PL_ORBS[theme].draw(o, t, orbState); }
  function setTheme(id, persist) {
    if (!(id === 'hole' || (window.PL_ORBS && window.PL_ORBS[id]))) id = 'hole';
    theme = id; document.body.dataset.theme = id;
    if (orbCv) { orbCv.ps = orbCv.ring = orbCv.pu = orbCv.dc = orbCv.ob = orbCv.fl = null; if (low) orbCv.draw(orbCv, 8.0); }
    document.querySelectorAll('.tchip[data-t]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.t === id); });
    $('#hero').classList.toggle('ecg-mode', id === 'ecg');
    if (persist) { try { localStorage.setItem('pl_theme', id); } catch (e) {} }
  }
  function buildThemeBar() {
    $('#themeBar').innerHTML = window.PL_ORB_ORDER.map(function (k) { return '<button type="button" class="tchip" data-t="' + k + '" aria-pressed="false">' + window.PL_ORB_NAMES[k] + '</button>'; }).join('');
    $('#themeBar').addEventListener('click', function (e) { var b = e.target.closest('.tchip'); if (b) setTheme(b.dataset.t, true); });
  }
  function setWide(v, persist) {
    wide = v; document.body.classList.toggle('wide', v);
    setTimeout(function () { cvs.forEach(function (o) { o.resize && o.resize(); }); }, 60);
  }
  /* 提示特效：輪播目前真實資料裡的強訊號（只是觀察提示） */
  var alertIdx = 0;
  function showAlert() {
    if (low || document.hidden) return;
    var sig = allSignals().filter(function (s) { return s.status === 'ok' && s.strength != null; }).sort(function (x, y) { return y.strength - x.strength; }).slice(0, 8);
    if (!sig.length) return;
    var s = sig[alertIdx++ % sig.length], b = $('#alertBanner'), hero = $('#hero');
    b.innerHTML = esc(s.name) + (dispCode(s) ? ' ' + esc(dispCode(s)) : '') + ' ' + esc(s.signal_label) + '<small>參考強度 ' + s.strength + '・只是觀察提示，不是買賣指示</small>';
    b.hidden = false; b.classList.remove('show'); hero.classList.remove('flash'); void b.offsetWidth; b.classList.add('show'); hero.classList.add('flash');
    setTimeout(function () { b.hidden = true; b.classList.remove('show'); hero.classList.remove('flash'); }, 3300);
  }
  window.__showAlert = showAlert;
  /* App 版底部分頁：點擊跳轉＋捲動時標示目前區塊 */
  function initTabs() {
    var tabs = document.querySelectorAll('.tab'), ids = [].map.call(tabs, function (t) { return t.dataset.go; });
    var lockUntil = 0;
    function mark(id) { tabs.forEach(function (t) { t.setAttribute('aria-current', t.dataset.go === id); }); }
    tabs.forEach(function (t) { t.addEventListener('click', function () { var el = document.getElementById(t.dataset.go); if (el) el.scrollIntoView({ behavior: low ? 'auto' : 'smooth', block: 'start' }); mark(t.dataset.go); lockUntil = Date.now() + 900; }); });
    var tick = false;
    addEventListener('scroll', function () {
      if (tick) return; tick = true;
      requestAnimationFrame(function () {
        tick = false; if (Date.now() < lockUntil) return; var cur = ids[0], y = window.innerHeight * 0.35;
        ids.forEach(function (id) { var el = document.getElementById(id); if (el && !el.hidden && el.getBoundingClientRect().top <= y) cur = id; });
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = ids[ids.length - 1];
        mark(cur);
      });
    }, { passive: true });
  }
  function tickClock() { var d = new Date(); $('#clock').textContent = [d.getHours(), d.getMinutes(), d.getSeconds()].map(function (n) { return String(n).padStart(2, '0'); }).join(':'); }
  function orbInit(o) {
    var mobile = window.innerWidth < 760, N = mobile ? 1500 : 2600, r = rng(11), ps = [], i;
    for (i = 0; i < N; i++) { var rr = 1.2 + Math.pow(r(), 1.5) * 1.55; ps.push({ r: rr, th: r() * 6.283, sp: 0.95 / Math.pow(rr, 1.5), sz: 0.8 + r() * 1.5, j: (r() - .5) * .16, b: Math.min(4, Math.floor((rr - 1.2) / 1.55 * 5.2)), l: r() }); }
    var stars = []; for (i = 0; i < 90; i++) stars.push({ x: r(), y: r(), z: .2 + r() * .8, p: r() * 6 });
    var cols = ['255,244,214', '255,190,90', '255,222,80', '120,255,150', '60,225,255'];
    o.ps = ps; o.stars = stars; o.cols = cols;
  }
  function orbDraw(o, t) {
    var c = o.ctx, W = o.w, H = o.h; if (!o.ps) orbInit(o);
    c.clearRect(0, 0, W, H);
    var cx = W * 0.57 + orbState.mx * 6, cy = H * 0.4 + orbState.my * 4;
    var R = Math.min(W * 0.155, H * 0.19) * (1 + 0.025 * Math.sin(t * 1.7));
    var tilt = 0.30 + orbState.my * 0.04, roll = -0.2 + orbState.mx * 0.05, cr = Math.cos(roll), sr = Math.sin(roll);
    c.globalCompositeOperation = 'lighter';
    o.stars.forEach(function (s) { var a = .25 + .25 * Math.sin(t * 1.3 + s.p); c.fillStyle = 'rgba(180,255,230,' + (a * s.z) + ')'; c.fillRect(s.x * W, s.y * H, s.z * 1.4, s.z * 1.4); });
    var g = c.createRadialGradient(cx, cy, R, cx, cy, R * 4.2);
    g.addColorStop(0, 'rgba(255,150,40,.20)'); g.addColorStop(.35, 'rgba(41,229,255,.10)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    function P(x, y) { return [cx + x * cr - y * sr, cy + x * sr + y * cr]; }
    var near = [], i, p, th, x, y, s, q, cs, a, pt;
    for (i = 0; i < o.ps.length; i++) {
      p = o.ps[i]; th = p.th + p.sp * t * 1.0; s = Math.sin(th); cs = Math.cos(th);
      x = p.r * R * cs; y = p.r * R * s * tilt + p.j * R;
      a = Math.min(1, (0.5 + 0.6 * (0.5 - cs * 0.5)) * (0.65 + 0.35 * Math.sin(t * 2 + p.l * 20)));
      pt = P(x, y);
      if (s >= 0) { near.push([pt[0], pt[1], p, a]); }
      else {
        c.fillStyle = 'rgba(' + o.cols[p.b] + ',' + (a * .85).toFixed(2) + ')'; c.fillRect(pt[0], pt[1], p.sz, p.sz);
        // 重力透鏡弧：遠側粒子投到黑洞上方
        if (p.r < 2.6) {
          var lx = x * 0.88, ly = -Math.sqrt(Math.max(0, Math.pow(p.r * R * 0.95, 2) - lx * lx)) * 0.92 - R * 0.06; q = P(lx, ly);
          c.fillStyle = 'rgba(' + o.cols[p.b] + ',' + (a * .7).toFixed(2) + ')'; c.fillRect(q[0], q[1], p.sz * .9, p.sz * .9);
        }
      }
    }
    // 黑洞本體
    c.globalCompositeOperation = 'source-over';
    var hg = c.createRadialGradient(cx, cy, R * .55, cx, cy, R * 1.06);
    hg.addColorStop(0, '#000'); hg.addColorStop(.86, '#000'); hg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = hg; c.beginPath(); c.arc(cx, cy, R * 1.06, 0, 6.283); c.fill();
    c.globalCompositeOperation = 'lighter';
    // 光子環
    var pulse = .75 + .25 * Math.sin(t * 1.7);
    c.lineWidth = 6; c.strokeStyle = 'rgba(255,170,60,' + (.12 * pulse) + ')'; c.beginPath(); c.arc(cx, cy, R * 1.04, 0, 6.283); c.stroke();
    c.lineWidth = 1.6; c.strokeStyle = 'rgba(210,255,240,' + (.8 * pulse) + ')'; c.shadowColor = '#29e5ff'; c.shadowBlur = 14;
    c.beginPath(); c.arc(cx, cy, R * 1.015, 0, 6.283); c.stroke(); c.shadowBlur = 0;
    // 近側粒子（在黑洞前方）
    for (i = 0; i < near.length; i++) { var n = near[i]; c.fillStyle = 'rgba(' + o.cols[n[2].b] + ',' + n[3].toFixed(2) + ')'; c.fillRect(n[0], n[1], n[2].sz * 1.1, n[2].sz * 1.1); }
    // 外圈 HUD 虛線環旋轉
    c.save(); c.translate(cx, cy); c.rotate(t * 0.25); c.setLineDash([2, 9]); c.lineWidth = 1; c.strokeStyle = 'rgba(41,229,255,.45)';
    c.beginPath(); c.arc(0, 0, R * 3.1, 0, 6.283); c.stroke(); c.rotate(-t * 0.55); c.setLineDash([18, 22]); c.strokeStyle = 'rgba(57,255,136,.35)';
    c.beginPath(); c.arc(0, 0, R * 2.8, 0, 6.283); c.stroke(); c.restore(); c.setLineDash([]);
    c.globalCompositeOperation = 'source-over';
  }

  /* ---- K 線回放 ---- */
  function candleInit(o) {
    var r = rng((D.demo_extras && D.demo_extras.replay_seed) || 7), arr = [], v = 0, i;
    o.r = r; for (i = 0; i < 44; i++) { arr.push(newCandle(o, v)); v = arr[i].c; }
    o.cs = arr; o.last = 0; o.cur = newCandle(o, v);
  }
  function newCandle(o, open) {
    var d = (o.r() - .47) * 0.34, c = open + d, hi = Math.max(open, c) + o.r() * .12, lo = Math.min(open, c) - o.r() * .12;
    return { o: open, c: c, h: hi, l: lo };
  }
  function candleDraw(o, t) {
    if (!o.cs) candleInit(o);
    var c = o.ctx, W = o.w, H = o.h;
    if (!low && (t - o.last) > 1.0) { o.cs.push(o.cur); o.cs.shift(); o.cur = newCandle(o, o.cur.c); o.last = t; }
    var p = low ? 1 : Math.min(1, (t - o.last) / 1.0), ease = 1 - Math.pow(1 - p, 3);
    var live = { o: o.cur.o, c: o.cur.o + (o.cur.c - o.cur.o) * ease + (low ? 0 : Math.sin(t * 9) * .012), h: o.cur.h, l: o.cur.l };
    var all = o.cs.concat([live]), mn = 1e9, mx = -1e9; all.forEach(function (k) { mn = Math.min(mn, k.l); mx = Math.max(mx, k.h); });
    var pad = 14, sy = function (v) { return pad + (mx - v) / (mx - mn || 1) * (H - pad * 2); }, bw = W / all.length;
    c.clearRect(0, 0, W, H); c.lineWidth = 1; c.strokeStyle = 'rgba(57,255,136,.08)';
    for (var g = 1; g < 5; g++) { c.beginPath(); c.moveTo(0, H * g / 5); c.lineTo(W, H * g / 5); c.stroke(); }
    all.forEach(function (k, i) {
      var up = k.c >= k.o, col = up ? '255,90,110' : '57,255,136', x = i * bw + bw / 2, y1 = sy(k.o), y2 = sy(k.c);
      c.strokeStyle = 'rgba(' + col + ',.9)'; c.beginPath(); c.moveTo(x, sy(k.h)); c.lineTo(x, sy(k.l)); c.stroke();
      c.fillStyle = 'rgba(' + col + (i === all.length - 1 ? ',1)' : ',.78)'); if (i === all.length - 1) { c.shadowColor = 'rgb(' + col + ')'; c.shadowBlur = 10; }
      c.fillRect(x - bw * .3, Math.min(y1, y2), bw * .6, Math.max(1.5, Math.abs(y2 - y1))); c.shadowBlur = 0;
    });
    var ly = sy(live.c); c.setLineDash([3, 4]); c.strokeStyle = 'rgba(255,210,63,.7)'; c.beginPath(); c.moveTo(0, ly); c.lineTo(W, ly); c.stroke(); c.setLineDash([]);
    var pct = live.c, el = $('#replayNum'); el.textContent = (pct >= 0 ? '+' : '') + pct.toFixed(2) + '%'; el.className = 'rnum' + (pct < 0 ? ' dn' : '');
  }

  /* ---- 量比分布 ---- */
  function histDraw(o, t) {
    var c = o.ctx, W = o.w, H = o.h, ex = D.demo_extras, vals, hl = {}, bars;
    c.clearRect(0, 0, W, H); c.font = FONT;
    var sigs = (D.signals.volume_price || []).filter(function (s) { return s.status === 'ok'; });
    var ok = catOk('volume_price');
    if (!ok) { c.fillStyle = 'rgba(255,210,63,.6)'; c.textAlign = 'center'; c.fillText('資料更新中', W / 2, H / 2); return; }
    if (ex && ex.volume_ratio_hist) {
      vals = ex.volume_ratio_hist; var mx = Math.max.apply(null, vals);
      sigs.forEach(function (s) { var vr = s.metrics && s.metrics.volume_ratio; if (vr != null) hl[Math.min(vals.length - 1, Math.max(0, Math.round((vr - .6) / .15)))] = 1; });
      var bw = (W - 8) / vals.length;
      vals.forEach(function (v, i) {
        var br = low ? 1 : (0.93 + 0.07 * Math.sin(t * 2.2 + i * .7)), h = (v / mx) * (H - 22) * br, x = 4 + i * bw, y = H - 14 - h, isH = hl[i];
        var g = c.createLinearGradient(0, y, 0, H - 14); g.addColorStop(0, isH ? '#ff8a2a' : '#29e5ff'); g.addColorStop(1, isH ? 'rgba(255,138,42,.15)' : 'rgba(41,229,255,.12)');
        c.fillStyle = g; if (isH) { c.shadowColor = '#ff8a2a'; c.shadowBlur = 10; } c.fillRect(x + 1, y, bw - 3, h); c.shadowBlur = 0;
      });
      c.fillStyle = 'rgba(127,163,145,.9)'; c.textAlign = 'left'; c.fillText('0.6倍', 4, H - 2); c.textAlign = 'right'; c.fillText('3.0倍', W - 4, H - 2);
      $('#capVp').textContent = '量比分布（示意）· 橘＝今日訊號';
    } else { barsFromSignals(o, sigs, '#ff8a2a', t); $('#capVp').textContent = '訊號強度'; }
  }
  function barsFromSignals(o, sigs, col, t) {
    var c = o.ctx, W = o.w, H = o.h, n = Math.max(sigs.length, 1), bw = (W - 8) / n;
    sigs.forEach(function (s, i) {
      var h = (s.strength / 100) * (H - 22) * (low ? 1 : 0.95 + 0.05 * Math.sin(t * 2 + i)), x = 4 + i * bw;
      var g = c.createLinearGradient(0, H - 14 - h, 0, H - 14); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,.08)');
      c.fillStyle = g; c.fillRect(x + bw * .2, H - 14 - h, bw * .6, h);
      if (bw >= 30 || i % 2 === 0) { c.fillStyle = 'rgba(230,255,241,.9)'; c.textAlign = 'center'; c.fillText(dispCode(s) || s.name || '', x + bw / 2, H - 2); }
    });
  }

  /* ---- 法人折線 ---- */
  function lineInit(o) {
    var ex = D.demo_extras; if (!(ex && ex.inst_cumulative_seed)) { o.series = null; return; }
    var r = rng(ex.inst_cumulative_seed); o.series = [0, 1, 2].map(function (k) { var v = 0, a = []; for (var i = 0; i < 32; i++) { v += (r() - (k === 0 ? .38 : .5)) * (k === 0 ? 1.2 : .8); a.push(v); } return a; });
  }
  function lineDraw(o, t) {
    var c = o.ctx, W = o.w, H = o.h; c.clearRect(0, 0, W, H); c.font = FONT;
    if (!catOk('institutional')) { c.fillStyle = 'rgba(255,210,63,.6)'; c.textAlign = 'center'; c.fillText('資料更新中', W / 2, H / 2); return; }
    if (o.series === undefined) lineInit(o);
    if (!o.series) { $('#legIn').style.display = 'none'; barsFromSignals(o, (D.signals.institutional || []).filter(function (s) { return s.status === 'ok'; }), '#39ff88', t); return; }
    var cols = ['#29e5ff', '#39ff88', '#ffd23f'], mn = 1e9, mx = -1e9, n = o.series[0].length;
    o.series.forEach(function (a) { a.forEach(function (v) { mn = Math.min(mn, v); mx = Math.max(mx, v); }); });
    var sy = function (v) { return 22 + (mx - v) / (mx - mn) * (H - 34); }, sx = function (i) { return 6 + i / (n - 1) * (W - 12); };
    c.strokeStyle = 'rgba(57,255,136,.08)'; c.lineWidth = 1; for (var g = 1; g < 5; g++) { c.beginPath(); c.moveTo(0, H * g / 5); c.lineTo(W, H * g / 5); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.setLineDash([2, 4]); c.beginPath(); c.moveTo(0, sy(0)); c.lineTo(W, sy(0)); c.stroke(); c.setLineDash([]);
    var loop = 9, ph = low ? 1 : Math.min(1, (t % loop) / 6), head = ph * (n - 1);
    o.series.forEach(function (a, k) {
      c.strokeStyle = cols[k]; c.lineWidth = 1.8; c.shadowColor = cols[k]; c.shadowBlur = 8; c.beginPath();
      var i, last = Math.floor(head);
      for (i = 0; i <= last; i++) { if (i === 0) c.moveTo(sx(i), sy(a[i])); else c.lineTo(sx(i), sy(a[i])); }
      var fx = sx(head), fv = a[last] + ((a[Math.min(n - 1, last + 1)] - a[last]) * (head - last)); c.lineTo(fx, sy(fv)); c.stroke(); c.shadowBlur = 0;
      c.fillStyle = cols[k]; c.beginPath(); c.arc(fx, sy(fv), 3 + (low ? 0 : Math.sin(t * 6) * .8), 0, 6.283); c.fill();
      if (k === 0) { var gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(41,229,255,.18)'); gr.addColorStop(1, 'rgba(41,229,255,0)'); c.fillStyle = gr; c.lineTo(fx, H); c.lineTo(sx(0), H); c.fill(); }
    });
  }

  /* ---- 儀表 + 熱力 ---- */
  function gaugeDraw(o, t) {
    var c = o.ctx, W = o.w, H = o.h, cx = W / 2, cy = H - 6, R = Math.min(W / 2 - 6, H - 10); c.clearRect(0, 0, W, H);
    var sigs = (D.signals.ptt_sentiment || []).filter(function (s) { return s.status === 'ok'; });
    var st = D.category_status.ptt_sentiment.status, val = sigs.length ? Math.max.apply(null, sigs.map(function (s) { return s.strength; })) : 0;
    var A0 = Math.PI, A1 = 2 * Math.PI, i;
    c.lineWidth = 7; c.lineCap = 'butt';
    for (i = 0; i < 30; i++) { var a = A0 + (A1 - A0) * i / 30, on = i / 30 * 100 < val && st === 'ok'; var col = i < 10 ? '41,229,255' : i < 20 ? '255,210,63' : '255,138,42';
      c.strokeStyle = 'rgba(' + col + ',' + (on ? 1 : .14) + ')'; if (on) { c.shadowColor = 'rgb(' + col + ')'; c.shadowBlur = 8; } c.beginPath(); c.arc(cx, cy, R, a + .01, a + (A1 - A0) / 30 - .01); c.stroke(); c.shadowBlur = 0; }
    var wob = (!low && st === 'ok') ? Math.sin(t * 2.4) * 0.018 : 0, na = A0 + (A1 - A0) * (val / 100 + wob);
    if (st === 'ok') { c.strokeStyle = '#fff'; c.lineWidth = 2; c.shadowColor = '#fff'; c.shadowBlur = 8; c.beginPath(); c.moveTo(cx + Math.cos(na) * R * .55, cy + Math.sin(na) * R * .55); c.lineTo(cx + Math.cos(na) * R * .86, cy + Math.sin(na) * R * .86); c.stroke(); c.shadowBlur = 0; }
    $('#gaugeNum').textContent = st === 'ok' ? val : '—';
  }
  function heatDraw(o, t) {
    var c = o.ctx, W = o.w, H = o.h; c.clearRect(0, 0, W, H);
    if (!o.cells) { var r = rng((D.demo_extras && D.demo_extras.ptt_heat && D.demo_extras.ptt_heat.seed) || 3); o.cells = []; for (var y = 0; y < 3; y++) { o.cells.push([]); for (var x = 0; x < 16; x++) { var base = y === 0 ? .35 : y === 1 ? .5 : .2; o.cells[y].push(Math.min(1, Math.max(0.05, base + (r() - .4) * .6 + (x > 5 && x < 11 ? .2 : 0)))); } } }
    var cols = ['255,138,42', '255,210,63', '41,229,255'], cw = W / 16, ch = H / 3;
    for (var yy = 0; yy < 3; yy++) for (var xx = 0; xx < 16; xx++) {
      var v = o.cells[yy][xx] * (low ? 1 : 0.85 + 0.15 * Math.sin(t * 1.8 + xx * .6 + yy * 1.7));
      c.fillStyle = 'rgba(' + cols[yy] + ',' + (0.1 + v * .85).toFixed(2) + ')'; c.fillRect(xx * cw + 1, yy * ch + 1, cw - 2, ch - 2);
    }
  }

  /* ---------- 迴圈 ---------- */
  var T0 = performance.now(), running = false;
  function frame(now) {
    if (document.hidden || low) { running = false; return; }
    var t = (now - T0) / 1000, minGap = window.innerWidth < 760 ? 1000 / 40 : 1000 / 60;
    if (now - (frame.last || 0) >= minGap - 1) {
      frame.last = now;
      cvs.forEach(function (o) { if (o.vis && o.w) o.draw(o, t); });
    }
    requestAnimationFrame(frame);
  }
  function start() { if (!running && !low && !document.hidden) { running = true; requestAnimationFrame(frame); } }
  function staticAll() { cvs.forEach(function (o) { if (o.w) o.draw(o, 8.0); }); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { start(); } });

  /* 階段動畫（範例模式輪流高亮；實際模式固定） */
  function runStages() {
    var warn = D.data_status !== 'ok';
    if (!usingDemo || low) { stageNow = deriveStage(); renderStages(stageNow, warn); return; }
    var i = 0;
    renderStages(0, false);
    setInterval(function () { if (document.hidden) return; i = (i + 1) % 9; var cur = Math.min(i, 5); renderStages(cur, false); }, CFG.demoStageMs || 1900);
  }

  /* 兩側裝飾 */
  function decor() {
    if (!$('#vbarsL')) return;
    ['L', 'R'].forEach(function (s) {
      var el = $('#vbars' + s); if (!el) return; var h = ''; for (var i = 0; i < 26; i++) h += '<i></i>'; el.innerHTML = h;
    });
    function tick() {
      document.querySelectorAll('.vbars i').forEach(function (b) { b.style.height = (12 + Math.random() * 88) + '%'; });
      $('#vnumL').textContent = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
      $('#vnumR').textContent = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
    }
    if (!$('#vbarsL')) return;
    tick(); if (!low) setInterval(function () { if (!document.hidden) tick(); }, 1100);
  }

  /* ---------- 低動態開關 ---------- */
  function setLow(v, persist) {
    low = v; document.body.classList.toggle('low', v);
    var b = $('#lowBtn'); b.setAttribute('aria-pressed', v); b.textContent = '低動態：' + (v ? '開' : '關');
    if (persist) { try { localStorage.setItem('pl_low', v ? '1' : '0'); } catch (e) {} }
    if (v) { staticAll(); } else { start(); }
  }

  /* ---------- 啟動 ---------- */
  load().then(function (r) {
    D = r.d; usingDemo = r.demo; fallbackNote = r.note; hasExtras = !!D.demo_extras;
    document.body.classList.toggle('low', low);
    renderTop(); renderLists(); renderWatch(); renderChecks(); renderTape(); runStages(); setupFlow(); decor();
    var showRep = usingDemo && D.demo_extras && D.demo_extras.replay_seed;
    $('#replayPanel').hidden = !showRep;
    if (D.category_status.ptt_sentiment.status !== 'ok') {
      $('#ptBody').style.display = 'none'; $('#heatX').style.display = 'none';
    } else if (!(D.demo_extras && D.demo_extras.ptt_heat)) {
      $('#heatWrap').style.display = 'none'; $('#heatX').style.display = 'none'; $('#ptBody').style.gridTemplateColumns = '1fr'; $('#ptBody').querySelector('.gauge').style.margin = '0 auto'; $('#ptBody').querySelector('.gauge').style.width = '150px';
    }
    var b = $('#lowBtn'); b.addEventListener('click', function () { setLow(!low, true); });
    buildThemeBar(); var qs = new URLSearchParams(location.search), th = qs.get('theme'), sv = null;
    try { sv = localStorage.getItem('pl_theme'); } catch (e) {}
    if ($('#tabbar')) initTabs();
    tickClock(); setInterval(tickClock, 1000);
    setInterval(showAlert, 11000); setTimeout(showAlert, 3500);
    orbCv = mkCanvas($('#orb'), orbMain);
    if (showRep) mkCanvas($('#candle'), candleDraw);
    mkCanvas($('#cVp'), histDraw); mkCanvas($('#cIn'), lineDraw);
    if (D.category_status.ptt_sentiment.status === 'ok') {
      mkCanvas($('#cGauge'), gaugeDraw);
      if (D.demo_extras && D.demo_extras.ptt_heat) mkCanvas($('#cHeat'), heatDraw);
    }
    var sc = $('#hero'); sc.addEventListener('pointermove', function (e) { var r = sc.getBoundingClientRect(); orbState.mx = (e.clientX - r.left) / r.width * 2 - 1; orbState.my = (e.clientY - r.top) / r.height * 2 - 1; });
    setTheme(th || sv || 'hole', false); setWide(document.body.dataset.mode === 'web', false);
    setLow(low, false);
    window.__ready = true;
  });
})();
