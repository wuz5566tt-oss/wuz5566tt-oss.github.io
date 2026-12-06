/* 開場「開始上班」載入狀態：只包現有 fetch 計算真實下載進度，不多抓檔、不改載入順序。 */
const KNOWN = {
  'assets/fxpack/index.json': 3056,
  'assets/fxpack/core-00.txt': 1333332,
  'assets/fxpack/core-01.txt': 1333332,
  'assets/fxpack/core-02.txt': 1333332,
  'assets/fxpack/core-03.txt': 1333332,
  'assets/fxpack/core-04.txt': 1004092,
  'assets/fxpack/sky-00.txt': 1333332,
  'assets/fxpack/sky-01.txt': 1333332,
  'assets/fxpack/sky-02.txt': 1333332,
  'assets/fxpack/sky-03.txt': 1333332,
  'assets/fxpack/sky-04.txt': 1333332,
  'assets/fxpack/sky-05.txt': 602000,
  'assets/fxpack/music-00.txt': 1238888,
};

const jobs = [];
let hooked = false, released = false, raf = 0;
let origFetch = null;

function pathKey(url) {
  try {
    const u = new URL(url, location.href);
    const i = u.pathname.indexOf('/assets/fxpack/');
    if (i < 0) return '';
    return 'assets/fxpack/' + u.pathname.slice(i + '/assets/fxpack/'.length);
  } catch { return ''; }
}

function knownSize(url) {
  const k = pathKey(url);
  return k && KNOWN[k] ? KNOWN[k] : 0;
}

function isFxpackGet(url, init, input) {
  const k = pathKey(url);
  if (!k || !KNOWN[k]) return false;
  const method = (init && init.method) || (input && input.method) || 'GET';
  return String(method).toUpperCase() === 'GET';
}

function bodyTotal(url, res) {
  const known = knownSize(url);
  if (known) return known;
  const enc = (res.headers.get('content-encoding') || '').toLowerCase();
  const cl = +res.headers.get('content-length');
  if ((!enc || enc === 'identity') && cl > 0) return cl;
  return 0;
}

function packOf(url) {
  const k = pathKey(url);
  if (k.includes('/core-')) return 'core';
  if (k.includes('/sky-')) return 'sky';
  if (k.includes('/music-')) return 'music';
  return '';
}

function expectedJobs() {
  const packs = new Set();
  for (const j of jobs) {
    const pk = packOf(j.url);
    if (pk) packs.add(pk);
  }
  // 進度線只在「場景會用到的 core／sky 包」開始下載後才顯示；
  // 避免開場音樂先抓完時進度暫時跳到 100%。
  if (!packs.has('core') && !packs.has('sky')) return [];
  const want = new Set();
  for (const j of jobs) {
    const k = pathKey(j.url);
    if (k) want.add(k);
  }
  for (const [k] of Object.entries(KNOWN)) {
    const pk = k.includes('/core-') ? 'core' : k.includes('/sky-') ? 'sky' : k.includes('/music-') ? 'music' : '';
    if (pk && packs.has(pk)) want.add(k);
  }
  return [...want];
}

function snapshot() {
  const keys = expectedJobs();
  if (!keys.length) {
    return { jobs: jobs.length, got: 0, total: 0, p: null, known: false, done: false };
  }
  const by = {};
  for (const j of jobs) {
    const k = pathKey(j.url) || j.url;
    const prev = by[k];
    if (!prev || j.got > prev.got) by[k] = j;
  }
  let got = 0, tot = 0, known = true;
  for (const k of keys) {
    const sz = KNOWN[k] || (by[k] && by[k].total) || 0;
    if (!sz) { known = false; continue; }
    tot += sz;
    got += by[k] ? Math.min(by[k].got, sz) : 0;
  }
  const p = known && tot > 0 ? Math.max(0, Math.min(1, got / tot)) : null;
  return {
    jobs: jobs.length,
    got,
    total: tot,
    p,
    known,
    done: known && keys.every((k) => by[k] && by[k].done),
  };
}

function paint() {
  raf = 0;
  if (released) return;
  const btn = document.getElementById('btnStart');
  if (!btn || !btn.classList.contains('is-loading')) return;
  const s = snapshot();
  if (s.known && s.p != null) {
    btn.classList.add('has-progress');
    btn.style.setProperty('--p', String(s.p));
  } else {
    btn.classList.remove('has-progress');
    btn.style.removeProperty('--p');
  }
}

function schedule() {
  if (released || raf) return;
  raf = requestAnimationFrame(paint);
}

function countBody(res, job) {
  const src = res.body;
  if (!src || !src.getReader) { job.done = true; if (job.total) job.got = job.total; schedule(); return res; }
  const reader = src.getReader();
  const out = new ReadableStream({
    async pull(c) {
      try {
        const { done, value } = await reader.read();
        if (done) {
          job.done = true;
          if (job.total && job.got > job.total) job.got = job.total;
          schedule();
          c.close();
          return;
        }
        job.got += value.byteLength;
        schedule();
        c.enqueue(value);
      } catch (e) {
        job.done = true;
        schedule();
        c.error(e);
      }
    },
    cancel(r) { job.done = true; schedule(); return reader.cancel(r); },
  });
  return new Response(out, { status: res.status, statusText: res.statusText, headers: res.headers });
}

function hookFetch() {
  if (hooked) return;
  hooked = true;
  origFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const p = origFetch(input, init);
    try {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      if (!isFxpackGet(url, init, input)) return p;
      return p.then((res) => {
        if (!res || !res.ok || released) return res;
        const job = { url, got: 0, total: bodyTotal(url, res), done: false };
        jobs.push(job);
        schedule();
        try { return countBody(res, job); } catch (e) { job.done = true; return res; }
      });
    } catch (e) { return p; }
  };
}

hookFetch();

export function attachStartButton() {
  released = false;
  const btn = document.getElementById('btnStart');
  const hint = document.getElementById('startSlowHint');
  if (btn) {
    btn.classList.add('is-loading');
    btn.classList.remove('is-ready');
    btn.disabled = true;
    btn.setAttribute('aria-disabled', 'true');
    btn.setAttribute('aria-busy', 'true');
    const label = '準備中…';
    const nodes = [...btn.childNodes].filter((n) => n.nodeType === 3);
    if (nodes.length) nodes.forEach((n, i) => { n.textContent = i === 0 ? label : ''; });
    else btn.insertBefore(document.createTextNode(label), btn.firstChild);
  }
  if (hint) hint.hidden = true;
  schedule();
}

export function releaseStartButton(opts = {}) {
  if (released) return;
  released = true;
  if (raf) { cancelAnimationFrame(raf); raf = 0; }
  const btn = document.getElementById('btnStart');
  const hint = document.getElementById('startSlowHint');
  if (hint) hint.hidden = true;
  if (!btn) return;
  btn.classList.remove('is-loading', 'has-progress');
  btn.style.removeProperty('--p');
  btn.disabled = false;
  btn.removeAttribute('aria-disabled');
  btn.removeAttribute('aria-busy');
  const nodes = [...btn.childNodes].filter((n) => n.nodeType === 3);
  if (nodes.length) nodes.forEach((n, i) => { n.textContent = i === 0 ? '開始上班' : ''; });
  else btn.insertBefore(document.createTextNode('開始上班'), btn.firstChild);
  const reduced = !!opts.reduced;
  if (!reduced) {
    btn.classList.add('is-ready');
    const clear = () => btn.classList.remove('is-ready');
    btn.addEventListener('animationend', clear, { once: true });
    setTimeout(clear, 800);
  }
}

export function bootProgressState() { return snapshot(); }

try {
  window.__niumaStartBtn = {
    state() {
      const btn = document.getElementById('btnStart');
      const hint = document.getElementById('startSlowHint');
      return {
        ...snapshot(),
        loading: !!(btn && btn.classList.contains('is-loading')),
        ready: !!(btn && btn.classList.contains('is-ready')),
        text: btn ? btn.innerText.replace(/\s+/g, ' ').trim() : '',
        hint: !!(hint && !hint.hidden),
        disabled: !!(btn && btn.disabled),
        pCss: btn ? btn.style.getPropertyValue('--p') : '',
      };
    },
  };
} catch (e) { /* ignore */ }
