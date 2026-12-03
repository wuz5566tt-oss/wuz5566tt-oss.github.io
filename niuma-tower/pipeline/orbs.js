/* 球體主題：純原生 Canvas，全部是裝飾動畫，不代表任何資料。
   每個主題是 { name, draw(o, t, st) }；o 是畫布物件（o.ctx、o.w、o.h），t 是秒，st = {mx,my} 指標視差（-1~1）。 */
(function () {
  'use strict';
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var TAU = Math.PI * 2, mobile = function () { return window.innerWidth < 760; };
  var P = [0, 0, 0, 0];
  // 先繞 Y 軸旋轉 ay、再繞 X 軸旋轉 ax，最後透視投影
  function proj(x, y, z, ax, ay, cx, cy, f) {
    var c = Math.cos(ay), s = Math.sin(ay), x1 = x * c + z * s, z1 = -x * s + z * c;
    c = Math.cos(ax); s = Math.sin(ax);
    var y1 = y * c - z1 * s, z2 = y * s + z1 * c, k = f / (f + z2);
    P[0] = cx + x1 * k; P[1] = cy + y1 * k; P[2] = z2; P[3] = k; return P;
  }
  var ORBS = {};

  /* ① 粒子環球（對應影片 1：銀白絲狀粒子環）*/
  ORBS.ring = {
    name: '粒子環球',
    draw: function (o, t, st) {
      var c = o.ctx, W = o.w, H = o.h;
      if (!o.ring) {
        var r = rng(31), N = mobile() ? 2200 : 4200, ps = [], i;
        for (i = 0; i < N; i++) ps.push({ th: r() * TAU, ph: r() * TAU, rho: 0.55 + 0.45 * Math.sqrt(r()), sp: 0.12 + r() * 0.22, s: 0.7 + r() * 1.4, w: r() });
        var ls = []; for (i = 0; i < 90; i++) ls.push({ ph: i / 90 * TAU, w: r() });
        o.ring = { ps: ps, ls: ls };
      }
      var cx = W * 0.5 + st.mx * 8, cy = H * 0.46 + st.my * 6, m = Math.min(W, H), R = m * 0.33, rr = R * 0.5, f = m * 2.6;
      var ax = 0.92 + 0.14 * Math.sin(t * 0.43) + st.my * 0.08, ay = 0.35 * Math.sin(t * 0.31) + st.mx * 0.15, i, p, q;
      c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
      var g = c.createRadialGradient(cx, cy, R * 0.3, cx, cy, R * 1.8); g.addColorStop(0, 'rgba(120,150,255,.16)'); g.addColorStop(.6, 'rgba(90,120,200,.07)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      // 細絲（環向小圓）
      c.lineWidth = 0.6;
      for (i = 0; i < o.ring.ls.length; i++) {
        var L = o.ring.ls[i], ph = L.ph + t * (0.18 + L.w * 0.1);
        c.beginPath();
        for (var k = 0; k <= 22; k++) {
          var th = k / 22 * TAU, rad = R + rr * Math.cos(th), x = rad * Math.cos(ph), z = rad * Math.sin(ph), y = rr * Math.sin(th);
          q = proj(x, y, z, ax, ay, cx, cy, f); if (k === 0) c.moveTo(q[0], q[1]); else c.lineTo(q[0], q[1]);
        }
        c.strokeStyle = 'rgba(200,222,255,' + (0.16 + 0.14 * L.w) + ')'; c.stroke();
      }
      // 粒子
      for (i = 0; i < o.ring.ps.length; i++) {
        p = o.ring.ps[i]; var ph2 = p.ph + t * p.sp, rad2 = R + rr * p.rho * Math.cos(p.th);
        q = proj(rad2 * Math.cos(ph2), rr * p.rho * Math.sin(p.th), rad2 * Math.sin(ph2), ax, ay, cx, cy, f);
        var a = Math.max(0.12, Math.min(1, 0.75 - q[2] / (R * 2.4))) * (0.55 + 0.45 * Math.sin(t * 1.5 + p.w * 30));
        c.fillStyle = p.w > .85 ? 'rgba(255,255,255,' + a + ')' : p.w > .35 ? 'rgba(205,220,255,' + a * .8 + ')' : 'rgba(150,170,230,' + a * .7 + ')';
        c.fillRect(q[0], q[1], p.s * q[3] * 1.4, p.s * q[3] * 1.4);
      }
      // 孔洞內側亮緣
      c.globalCompositeOperation = 'source-over';
      c.lineWidth = 1.2; c.strokeStyle = 'rgba(220,235,255,' + (0.35 + 0.15 * Math.sin(t * 2)) + ')';
      c.beginPath(); for (var j = 0; j <= 64; j++) { var u = j / 64 * TAU; q = proj((R - rr * 1.02) * Math.cos(u), 0, (R - rr * 1.02) * Math.sin(u), ax, ay, cx, cy, f); if (j === 0) c.moveTo(q[0], q[1]); else c.lineTo(q[0], q[1]); } c.stroke();
    }
  };

  /* ② 脈動球（對應影片 2：青綠發光球＋放射針＋橘色軌跡）*/
  ORBS.pulse = {
    name: '脈動球',
    draw: function (o, t, st) {
      var c = o.ctx, W = o.w, H = o.h;
      if (!o.pu) {
        var r = rng(77), N = mobile() ? 700 : 1300, sp = [], i;
        for (i = 0; i < N; i++) { var u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u); sp.push({ x: s * Math.cos(a), y: u, z: s * Math.sin(a), ph: r(), l: .25 + r() * .9, w: r() }); }
        var orb = [{ a: 1.0, b: .55, rx: .7, ry: .2, rz: .3, v: .6, col: '255,150,40' }, { a: .85, b: .85, rx: 1.2, ry: .6, rz: 0, v: -.45, col: '255,255,255' }, { a: 1.15, b: .4, rx: .2, ry: 1.0, rz: .9, v: .35, col: '40,225,215' }];
        o.pu = { sp: sp, orb: orb };
      }
      var cx = W * 0.42 + st.mx * 8, cy = H * 0.52 + st.my * 6, m = Math.min(W, H), R = m * 0.5, f = m * 2.2, ay = t * 0.25 + st.mx * .2, ax = 0.35 + st.my * .12, i, q, q2;
      c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
      var pul = 0.85 + 0.15 * Math.sin(t * 2.1), rc = R * 0.3 * pul;
      var g = c.createRadialGradient(cx, cy, 0, cx, cy, R * 1.25); g.addColorStop(0, 'rgba(210,255,250,.95)'); g.addColorStop(.12, 'rgba(60,230,215,.75)'); g.addColorStop(.38, 'rgba(20,150,150,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R * 1.25, 0, TAU); c.fill();
      var bd = c.createRadialGradient(cx, cy, R * .1, cx, cy, R * .62); bd.addColorStop(0, 'rgba(40,150,150,.35)'); bd.addColorStop(.8, 'rgba(20,90,95,.30)'); bd.addColorStop(1, 'rgba(10,50,55,0)'); c.fillStyle = bd; c.beginPath(); c.arc(cx, cy, R * .62, 0, TAU); c.fill();
      c.lineWidth = 0.7;
      for (i = 0; i < o.pu.sp.length; i++) {
        var s = o.pu.sp[i], ph = (s.ph + t * 0.12 * (0.5 + s.w)) % 1, r0 = rc * 0.9 + ph * R * 0.6, r1 = r0 + R * 0.34 * s.l * (1 - ph * .5);
        q = proj(s.x * r0, s.y * r0, s.z * r0, ax, ay, cx, cy, f).slice(); q2 = proj(s.x * r1, s.y * r1, s.z * r1, ax, ay, cx, cy, f);
        var a = (0.12 + (1 - ph) * 0.4) * Math.max(0.25, 1 - q2[2] / (R * 2));
        c.strokeStyle = s.w > .8 ? 'rgba(255,255,255,' + a + ')' : 'rgba(150,240,230,' + a * .8 + ')'; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q2[0], q2[1]); c.stroke();
      }
      // 軌跡
      for (var k = 0; k < o.pu.orb.length; k++) {
        var ob = o.pu.orb[k], head = t * ob.v * 1.4, seg = 70;
        for (i = 0; i < seg; i++) {
          var u = i / seg * TAU, x = ob.a * R * 1.05 * Math.cos(u), y = ob.b * R * 1.05 * Math.sin(u), z = 0;
          var cy1 = Math.cos(ob.rx + t * 0.1), sy1 = Math.sin(ob.rx + t * 0.1), yy = y * cy1 - z * sy1, zz = y * sy1 + z * cy1;
          var cz = Math.cos(ob.rz), sz = Math.sin(ob.rz), xx = x * cz - yy * sz, y3 = x * sz + yy * cz;
          q = proj(xx, y3, zz, ax + ob.ry * .3, ay, cx, cy, f);
          var d = ((u - head) % TAU + TAU) % TAU, al = Math.exp(-d * (ob.v > 0 ? 1.1 : -1.1)) ; if (ob.v < 0) al = Math.exp(-((TAU - d)) * 1.1);
          if (i % 1 === 0) { c.fillStyle = 'rgba(' + ob.col + ',' + Math.min(.9, 0.08 + al * .8) + ')'; c.fillRect(q[0], q[1], 1.5 + al * 2, 1.5 + al * 2); }
        }
      }
      // 外圈微粒
      for (i = 0; i < 60; i++) { var a2 = i * 2.399 + t * 0.05, rr = R * (1.1 + (i % 7) * 0.07); c.fillStyle = 'rgba(200,255,245,' + (0.15 + 0.2 * Math.sin(t + i)) + ')'; c.fillRect(cx + Math.cos(a2) * rr, cy + Math.sin(a2) * rr * .8, 1.3, 1.3); }
      c.globalCompositeOperation = 'source-over';
    }
  };

  /* ③ 吸積盤（對應影片 3：同心橢圓環＋中央瞳孔＋左側扇形針）*/
  ORBS.disc = {
    name: '吸積盤',
    draw: function (o, t, st) {
      var c = o.ctx, W = o.w, H = o.h;
      if (!o.dc) { var r = rng(5), ds = [], N = mobile() ? 600 : 1100; for (var i = 0; i < N; i++) ds.push({ r: .5 + r() * .5, a: r() * TAU, s: .5 + r() * 1.3, w: r() }); o.dc = ds; }
      var cx = W * 0.5 + st.mx * 6, cy = H * 0.48 + st.my * 4, m = Math.min(W, H), R = Math.min(W * 0.46, m * 0.72), ratio = 0.56 + st.my * 0.03, rot = -0.08, i;
      c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
      function E(r, a, b) { var x = r * Math.cos(a), y = r * ratio * Math.sin(a); return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot) + (b || 0)]; }
      var g = c.createRadialGradient(cx, cy, R * .2, cx, cy, R * 1.1); g.addColorStop(0, 'rgba(60,220,200,.10)'); g.addColorStop(.7, 'rgba(60,200,190,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      // 同心橢圓
      for (i = 0; i < 70; i++) {
        var rr = R * (0.40 + i / 70 * 0.60), a = 0.10 + 0.2 * Math.pow(i / 70, 2) + 0.05 * Math.sin(t * 1.2 + i * .5);
        c.strokeStyle = 'rgba(205,240,235,' + a + ')'; c.lineWidth = 0.9; c.beginPath();
        for (var k = 0; k <= 72; k++) { var p = E(rr, k / 72 * TAU); if (k === 0) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]); } c.stroke();
      }
      // 粒子沿橢圓
      for (i = 0; i < o.dc.length; i++) { var d = o.dc[i], an = d.a + t * (0.35 / d.r) * 0.28, p2 = E(R * d.r, an), front = Math.sin(an) > 0; c.fillStyle = 'rgba(230,255,250,' + ((front ? 0.55 : 0.25) * (0.5 + 0.5 * Math.sin(t * 2 + d.w * 20))) + ')'; c.fillRect(p2[0], p2[1], d.s, d.s); }
      // 左側扇形針與珠點
      for (i = 0; i < 26; i++) {
        var ang = Math.PI * (0.78 + i / 26 * 0.44) + Math.sin(t * .7 + i) * .02, len = R * (0.5 + 0.35 * ((i * 7) % 5) / 5), x0 = cx - R * 0.82, y0 = cy + Math.sin(i) * 3;
        c.strokeStyle = 'rgba(255,170,80,.28)'; c.lineWidth = .8; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len); c.stroke();
        c.fillStyle = i % 3 ? 'rgba(255,120,150,.9)' : 'rgba(255,220,120,.9)'; c.fillRect(x0 + Math.cos(ang) * len - 1.5, y0 + Math.sin(ang) * len - 1.5, 3, 3);
      }
      // 右上亮線
      c.strokeStyle = 'rgba(255,230,160,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(cx + R * .2, cy - R * .02); c.lineTo(cx + R * 1.1, cy - R * .5 + Math.sin(t) * 3); c.stroke();
      // 黑色瞳孔、青色環、中心亮點
      c.globalCompositeOperation = 'source-over';
      var hr = R * 0.34; c.fillStyle = '#02070a'; c.beginPath(); c.ellipse(cx, cy, hr * 1.5, hr * 0.62, rot, 0, TAU); c.fill();
      var pul = 1 + 0.06 * Math.sin(t * 2.4), pr = R * 0.15 * pul;
      c.globalCompositeOperation = 'lighter';
      c.shadowColor = '#3ef0cf'; c.shadowBlur = 16; c.lineWidth = 2.6; c.strokeStyle = 'rgba(80,245,215,.95)'; c.beginPath(); c.arc(cx, cy, pr, 0, TAU); c.stroke(); c.shadowBlur = 0;
      c.fillStyle = 'rgba(30,60,60,.9)'; c.beginPath(); c.arc(cx, cy, pr * .8, 0, TAU); c.fill();
      c.fillStyle = 'rgba(235,255,250,.95)'; c.beginPath(); c.arc(cx - pr * .15, cy, pr * .33, 0, TAU); c.fill();
      c.globalCompositeOperation = 'source-over';
    }
  };

  /* ④ 多環軌道（對應影片 4：白金色發光橢圓環旋轉）*/
  ORBS.orbits = {
    name: '多環軌道',
    draw: function (o, t, st) {
      var c = o.ctx, W = o.w, H = o.h;
      if (!o.ob) {
        var r = rng(9), rings = [], i, N = mobile() ? 300 : 650, dust = [];
        for (i = 0; i < 7; i++) rings.push({ a: .55 + r() * .5, b: .3 + r() * .5, rx: r() * 3, ry: r() * 3, rz: r() * 3, vx: (r() - .5) * .5, vy: (r() - .5) * .5, vz: (r() - .5) * .35, v: (r() > .5 ? 1 : -1) * (.5 + r() * .7), gold: r() > .45, th: 1.4 + r() * 2 });
        for (i = 0; i < N; i++) { var a = r() * TAU, rr = .4 + Math.pow(r(), .6) * 1.2; dust.push({ x: Math.cos(a) * rr, y: (r() - .5) * 1.0, z: Math.sin(a) * rr, w: r() }); }
        o.ob = { rings: rings, dust: dust };
      }
      var cx = W * 0.5 + st.mx * 10, cy = H * 0.5 + st.my * 8, m = Math.min(W, H), R = m * 0.5, f = m * 2.3, i, k, q;
      c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
      var g = c.createRadialGradient(cx, cy, 0, cx, cy, R * 1.2); g.addColorStop(0, 'rgba(70,60,55,.9)'); g.addColorStop(.5, 'rgba(35,30,28,.7)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R * 1.2, 0, TAU); c.fill();
      c.globalCompositeOperation = 'lighter';
      var g2 = c.createRadialGradient(cx, cy, R * .2, cx, cy, R * 1.3); g2.addColorStop(0, 'rgba(255,170,60,.18)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(0, 0, W, H);
      var ax = st.my * .25, ay = t * 0.12 + st.mx * .3;
      for (i = 0; i < o.ob.dust.length; i++) { var d = o.ob.dust[i]; q = proj(d.x * R, d.y * R, d.z * R, ax, ay + t * .03 * (d.w + .3), cx, cy, f); c.fillStyle = 'rgba(255,220,170,' + (0.1 + 0.28 * d.w * (0.6 + 0.4 * Math.sin(t * 2 + d.w * 40))) + ')'; c.fillRect(q[0], q[1], 1.2, 1.2); }
      c.lineCap = 'round';
      for (k = 0; k < o.ob.rings.length; k++) {
        var rg = o.ob.rings[k], head = t * rg.v * 1.8, seg = 84, rx = rg.rx + t * rg.vx * 2, ry = rg.ry + t * rg.vy * 2, rz = rg.rz + t * rg.vz * 2, cxr = Math.cos(rx), sxr = Math.sin(rx), cyr = Math.cos(ry), syr = Math.sin(ry), czr = Math.cos(rz), szr = Math.sin(rz);
        var prev = null;
        for (i = 0; i <= seg; i++) {
          var u = i / seg * TAU, x = rg.a * R * Math.cos(u), y = rg.b * R * Math.sin(u), z = 0, y1 = y * cxr, z1 = y * sxr, x2 = x * cyr + z1 * syr, z2 = -x * syr + z1 * cyr, x3 = x2 * czr - y1 * szr, y3 = x2 * szr + y1 * czr;
          q = proj(x3, y3, z2, ax, ay, cx, cy, f); var cur = [q[0], q[1], q[2]];
          if (prev) {
            var d2 = ((u - head) % TAU + TAU) % TAU; if (rg.v < 0) d2 = TAU - d2; var al = 0.12 + 0.88 * Math.exp(-d2 * 0.9), depth = Math.max(.35, 1 - cur[2] / (R * 2.2));
            c.strokeStyle = (rg.gold ? 'rgba(255,150,40,' : 'rgba(255,200,120,') + (al * .22 * depth) + ')'; c.lineWidth = rg.th * 4.2; c.beginPath(); c.moveTo(prev[0], prev[1]); c.lineTo(cur[0], cur[1]); c.stroke();
            c.strokeStyle = (rg.gold ? 'rgba(255,225,170,' : 'rgba(255,255,255,') + (al * depth) + ')'; c.lineWidth = rg.th * (0.6 + al); c.beginPath(); c.moveTo(prev[0], prev[1]); c.lineTo(cur[0], cur[1]); c.stroke();
          }
          prev = cur;
        }
      }
      c.globalCompositeOperation = 'source-over';
    }
  };

  /* ⑤ 磁力線（對應影片 6：偶極磁場環＋中央白球）*/
  ORBS.field = {
    name: '磁力線',
    draw: function (o, t, st) {
      var c = o.ctx, W = o.w, H = o.h;
      if (!o.fl) { var r = rng(21), pins = []; for (var i = 0; i < 16; i++) pins.push({ a: r() * TAU, rr: .7 + r() * .5, y: (r() - .5) * 1.4, col: r() > .5 ? '255,110,150' : '240,220,90' }); o.fl = pins; }
      var cx = W * 0.5 + st.mx * 6, cy = H * 0.5 + st.my * 4, m = Math.min(W, H), S = Math.min(W * 0.46, m * 0.5), f = m * 2.6, ay = t * 0.5 + st.mx * .3, ax = 0.28 + st.my * .12 + 0.05 * Math.sin(t * .5), i, k, j, q;
      c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; c.lineWidth = 1.1;
      var Ls = [1.0, 1.35, 1.8, 2.4, 3.1], az = 8;
      for (k = 0; k < Ls.length; k++) for (j = 0; j < az; j++) {
        var psi = j / az * TAU, L = Ls[k], sc = S / 3.2, pr = [];
        c.beginPath();
        for (i = 0; i <= 40; i++) {
          var th = 0.2 + (Math.PI - 0.4) * i / 40, r2 = L * Math.pow(Math.sin(th), 2) * sc * 1.6, x = r2 * Math.sin(th) * Math.cos(psi), y = r2 * Math.cos(th) * 1.15, z = r2 * Math.sin(th) * Math.sin(psi);
          q = proj(x, y, z, ax, ay, cx, cy, f); if (i === 0) c.moveTo(q[0], q[1]); else c.lineTo(q[0], q[1]);
        }
        var near = Math.cos(psi + ay) > 0; c.strokeStyle = (k % 2 ? 'rgba(255,255,255,' : 'rgba(240,215,100,') + (near ? 0.6 : 0.28) + ')'; c.stroke();
      }
      for (i = 0; i < o.fl.length; i++) {
        var pn = o.fl[i], a = pn.a + t * 0.2, x0 = Math.cos(a) * pn.rr * S, z0 = Math.sin(a) * pn.rr * S, y0 = pn.y * S * 0.8, q1 = proj(x0, y0, z0, ax, ay, cx, cy, f).slice(), q2 = proj(x0 * 1.06, y0 - S * 0.1, z0 * 1.06, ax, ay, cx, cy, f);
        c.strokeStyle = 'rgba(' + pn.col + ',.5)'; c.lineWidth = .8; c.beginPath(); c.moveTo(q1[0], q1[1]); c.lineTo(q2[0], q2[1]); c.stroke();
        c.fillStyle = 'rgba(' + pn.col + ',.95)'; c.beginPath(); c.arc(q2[0], q2[1], 2.2, 0, TAU); c.fill();
      }
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = 'rgba(2,4,14,.92)'; c.beginPath(); c.ellipse(cx, cy, S * 0.34, S * 0.17, 0, 0, TAU); c.fill();
      var pul = 1 + 0.04 * Math.sin(t * 2), gr = c.createRadialGradient(cx - 3, cy - 4, 1, cx, cy, S * 0.1 * pul); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#bcc7ee');
      c.fillStyle = gr; c.shadowColor = 'rgba(180,200,255,.9)'; c.shadowBlur = 14; c.beginPath(); c.arc(cx, cy, S * 0.1 * pul, 0, TAU); c.fill(); c.shadowBlur = 0;
      c.fillStyle = '#111a38'; c.fillRect(cx - S * 0.062, cy - S * 0.02, S * 0.05, S * 0.026); c.fillRect(cx + S * 0.012, cy - S * 0.02, S * 0.05, S * 0.026);
    }
  };

  /* ⑥ 心電波（對應影片 5：綠色脈搏監視牆）*/
  function ecg(x) { // x 為一拍內 0~1
    function g(m, s, a) { return a * Math.exp(-Math.pow((x - m) / s, 2)); }
    return g(.18, .035, .13) + g(.36, .008, -.18) + g(.385, .011, 1.0) + g(.41, .012, -.32) + g(.62, .06, .24);
  }
  ORBS.ecg = {
    name: '心電波',
    draw: function (o, t, st) {
      var c = o.ctx, W = o.w, H = o.h, i, row;
      c.clearRect(0, 0, W, H);
      var bg = c.createLinearGradient(0, 0, W, 0); bg.addColorStop(0, 'rgba(20,60,50,.35)'); bg.addColorStop(.6, 'rgba(10,30,28,.2)'); bg.addColorStop(1, 'rgba(90,20,40,.35)'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgba(100,255,190,.07)'; c.lineWidth = 1;
      for (i = 1; i < 10; i++) { c.beginPath(); c.moveTo(W * i / 10, 0); c.lineTo(W * i / 10, H); c.stroke(); }
      for (i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, H * i / 6); c.lineTo(W, H * i / 6); c.stroke(); }
      c.globalCompositeOperation = 'lighter';
      var rows = [{ y: H * 0.34, amp: H * 0.24, per: .85, sp: 230, col: '90,255,190', lw: 2.2 }, { y: H * 0.62, amp: H * 0.07, per: .6, sp: 190, col: '90,255,190', lw: 1.2 }, { y: H * 0.74, amp: H * 0.07, per: .7, sp: 200, col: '90,255,190', lw: 1.2 }, { y: H * 0.86, amp: H * 0.07, per: .9, sp: 170, col: '255,90,120', lw: 1.2 }];
      for (row = 0; row < rows.length; row++) {
        var R = rows[row], sw = ((t * R.sp) % (W + 60)), pts = [];
        c.lineJoin = 'round';
        for (i = 0; i < W; i += 2) {
          var age = (sw - i + W + 60) % (W + 60), tt = t - age / R.sp, ph = ((tt / R.per) % 1 + 1) % 1, n = Math.sin(tt * 40) * 0.01;
          var y = R.y - (ecg(ph) + n) * R.amp, al = Math.max(0, 1 - age / (W * 0.8));
          if (age > W) continue; if (i === 0 || age < 3) { pts.length = 0; }
          c.strokeStyle = 'rgba(' + R.col + ',' + (al * 0.9) + ')'; c.lineWidth = R.lw;
          if (pts.length) { c.beginPath(); c.moveTo(pts[0], pts[1]); c.lineTo(i, y); c.stroke(); }
          pts[0] = i; pts[1] = y;
          if (age < 3) { c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.arc(i, y, R.lw + 1.5, 0, TAU); c.fill(); }
        }
      }
      c.globalCompositeOperation = 'source-over';
    }
  };

  /* 合成預設：粒子環球的環帶材質 + 多環軌道與繞行光點，單一效果自動播放 */
  ORBS.combo = {
    name: '軌道環球',
    draw: function (o, t, st) {
      var c = o.ctx, W = o.w, H = o.h;
      if (!o.cb) {
        var r = rng(31), i, N = mobile() ? 1600 : 3200, ps = [], ls = [];
        for (i = 0; i < N; i++) ps.push({ th: r() * TAU, ph: r() * TAU, rho: 0.55 + 0.45 * Math.sqrt(r()), sp: 0.12 + r() * 0.22, s: 0.7 + r() * 1.4, w: r() });
        for (i = 0; i < 72; i++) ls.push({ ph: i / 72 * TAU, w: r() });
        var rings = [], Nd = mobile() ? 220 : 480, dust = [];
        for (i = 0; i < 7; i++) rings.push({ a: .62 + r() * .48, b: .32 + r() * .42, rx: r() * 3, ry: r() * 3, rz: r() * 3, vx: (r() - .5) * .4, vy: (r() - .5) * .4, vz: (r() - .5) * .28, v: (r() > .5 ? 1 : -1) * (.45 + r() * .7), gold: r() > .4, th: 1.3 + r() * 1.8 });
        for (i = 0; i < Nd; i++) { var a = r() * TAU, rr = .35 + Math.pow(r(), .6) * 1.15; dust.push({ x: Math.cos(a) * rr, y: (r() - .5) * .9, z: Math.sin(a) * rr, w: r() }); }
        o.cb = { ps: ps, ls: ls, rings: rings, dust: dust };
      }
      var cx = W * 0.5 + st.mx * 9, cy = H * 0.48 + st.my * 7, m = Math.min(W, H);
      var Ro = m * 0.46, Rt = m * 0.30, rr = Rt * 0.48, f = m * 2.4;
      var ax = 0.58 + 0.12 * Math.sin(t * 0.41) + st.my * 0.12;
      var ay = t * 0.11 + 0.22 * Math.sin(t * 0.29) + st.mx * 0.16;
      var i, k, p, q, prev, cur;
      c.clearRect(0, 0, W, H);
      c.globalCompositeOperation = 'source-over';
      var bg = c.createRadialGradient(cx, cy, 0, cx, cy, Ro * 1.25);
      bg.addColorStop(0, 'rgba(80,70,90,.55)'); bg.addColorStop(.45, 'rgba(30,36,60,.4)'); bg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = bg; c.beginPath(); c.arc(cx, cy, Ro * 1.25, 0, TAU); c.fill();
      c.globalCompositeOperation = 'lighter';
      var g = c.createRadialGradient(cx, cy, Rt * 0.2, cx, cy, Ro * 1.15);
      g.addColorStop(0, 'rgba(160,180,255,.16)'); g.addColorStop(.55, 'rgba(255,170,70,.10)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);

      // 粒子環帶：細絲
      c.lineWidth = 0.6;
      for (i = 0; i < o.cb.ls.length; i++) {
        var L = o.cb.ls[i], ph = L.ph + t * (0.18 + L.w * 0.1);
        c.beginPath();
        for (k = 0; k <= 22; k++) {
          var th = k / 22 * TAU, rad = Rt + rr * Math.cos(th);
          q = proj(rad * Math.cos(ph), rr * Math.sin(th), rad * Math.sin(ph), ax, ay, cx, cy, f);
          if (k === 0) c.moveTo(q[0], q[1]); else c.lineTo(q[0], q[1]);
        }
        c.strokeStyle = 'rgba(200,222,255,' + (0.14 + 0.12 * L.w) + ')'; c.stroke();
      }
      // 粒子環帶：粒子
      for (i = 0; i < o.cb.ps.length; i++) {
        p = o.cb.ps[i]; var ph2 = p.ph + t * p.sp, rad2 = Rt + rr * p.rho * Math.cos(p.th);
        q = proj(rad2 * Math.cos(ph2), rr * p.rho * Math.sin(p.th), rad2 * Math.sin(ph2), ax, ay, cx, cy, f);
        var a = Math.max(0.10, Math.min(1, 0.75 - q[2] / (Rt * 2.4))) * (0.55 + 0.45 * Math.sin(t * 1.5 + p.w * 30));
        c.fillStyle = p.w > .85 ? 'rgba(255,255,255,' + a + ')' : p.w > .35 ? 'rgba(205,220,255,' + a * .8 + ')' : 'rgba(150,170,230,' + a * .7 + ')';
        var sz = p.s * q[3] * 1.35; c.fillRect(q[0], q[1], sz, sz);
      }

      // 疏星塵（襯軌道）
      for (i = 0; i < o.cb.dust.length; i++) {
        var d = o.cb.dust[i];
        q = proj(d.x * Ro, d.y * Ro, d.z * Ro, ax, ay + t * .03 * (d.w + .3), cx, cy, f);
        c.fillStyle = 'rgba(255,220,170,' + (0.08 + 0.24 * d.w * (0.6 + 0.4 * Math.sin(t * 2 + d.w * 40))) + ')';
        c.fillRect(q[0], q[1], 1.15, 1.15);
      }

      // 多環軌道 + 繞行光點
      c.lineCap = 'round';
      for (k = 0; k < o.cb.rings.length; k++) {
        var rg = o.cb.rings[k], head = t * rg.v * 1.8, seg = 84;
        var rx = rg.rx + t * rg.vx * 2, ry = rg.ry + t * rg.vy * 2, rz = rg.rz + t * rg.vz * 2;
        var cxr = Math.cos(rx), sxr = Math.sin(rx), cyr = Math.cos(ry), syr = Math.sin(ry), czr = Math.cos(rz), szr = Math.sin(rz);
        prev = null;
        var hx, hy, hd, glow = 0;
        for (i = 0; i <= seg; i++) {
          var u = i / seg * TAU, x = rg.a * Ro * Math.cos(u), y = rg.b * Ro * Math.sin(u), z = 0;
          var y1 = y * cxr, z1 = y * sxr, x2 = x * cyr + z1 * syr, z2 = -x * syr + z1 * cyr, x3 = x2 * czr - y1 * szr, y3 = x2 * szr + y1 * czr;
          q = proj(x3, y3, z2, ax, ay, cx, cy, f);
          cur = [q[0], q[1], q[2], q[3]];
          if (prev) {
            var d2 = ((u - head) % TAU + TAU) % TAU; if (rg.v < 0) d2 = TAU - d2;
            var al = 0.12 + 0.88 * Math.exp(-d2 * 0.9), depth = Math.max(.35, 1 - cur[2] / (Ro * 2.2));
            c.strokeStyle = (rg.gold ? 'rgba(255,150,40,' : 'rgba(255,200,120,') + (al * .22 * depth) + ')';
            c.lineWidth = rg.th * 4.0; c.beginPath(); c.moveTo(prev[0], prev[1]); c.lineTo(cur[0], cur[1]); c.stroke();
            c.strokeStyle = (rg.gold ? 'rgba(255,225,170,' : 'rgba(255,255,255,') + (al * depth) + ')';
            c.lineWidth = rg.th * (0.6 + al); c.beginPath(); c.moveTo(prev[0], prev[1]); c.lineTo(cur[0], cur[1]); c.stroke();
            if (al > glow) { glow = al; hx = cur[0]; hy = cur[1]; hd = depth; }
          }
          prev = cur;
        }
        if (hx != null) {
          var bead = 2.4 + glow * 4.2;
          c.fillStyle = rg.gold ? 'rgba(255,230,180,' + (0.55 + 0.4 * glow) + ')' : 'rgba(255,255,255,' + (0.6 + 0.4 * glow) + ')';
          c.beginPath(); c.arc(hx, hy, bead, 0, TAU); c.fill();
          c.fillStyle = 'rgba(255,255,255,' + (0.35 + 0.4 * glow) + ')';
          c.beginPath(); c.arc(hx, hy, bead * 0.35, 0, TAU); c.fill();
        }
      }
      c.globalCompositeOperation = 'source-over';
    }
  };

  window.PL_ORBS = ORBS;
  window.PL_ORB_ORDER = ['combo', 'hole', 'ring', 'pulse', 'disc', 'orbits', 'field', 'ecg'];
  window.PL_ORB_NAMES = { combo: '軌道環球', hole: '黑洞環', ring: '粒子環球', pulse: '脈動球', disc: '吸積盤', orbits: '多環軌道', field: '磁力線', ecg: '心電波' };
})();
