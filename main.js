// Dandelion hero — Kali Birdsall
// An interactive, dithered dandelion patch drawn on a <canvas>.
// Move your pointer through it and the seeds break off and drift the way you move.
// Plain JavaScript, no libraries.
'use strict';

class DandelionHero {
  constructor() {
    this.state = { released: 0 };
    this.setState = (o) => Object.assign(this.state, o);
    this.cv = null; this.raf = 0; this.last = 0; this.lastMove = 0; this.lastAuto = 0; this.lastCount = 0; this.allGoneAt = 0;
    this.m = { tx: 0, ty: 0, x: 0, y: 0, vx: 0, vy: 0, inside: false, px: -999, py: -999, ppx: -999, ppy: -999, speed: 0 };
    this.B = [0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21].map(v => (v + .5) / 64);
    let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    this.rnd = rnd;
    const mkHead = (top, base, r, n) => {
      const seeds = []; const ga = Math.PI * (3 - Math.sqrt(5));
      n = Math.round(n * 1.3); r *= 1.2;
      for (let i = 0; i < n; i++) {
        const y = 1 - (i + .5) / n * 2, rr = Math.sqrt(1 - y * y), th = i * ga;
        const d = [Math.cos(th) * rr, y, Math.sin(th) * rr]; if (d[1] < -.72) continue;
        const ref = Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
        let e1 = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]]; const l = Math.hypot(...e1); e1 = e1.map(v => v / l);
        const e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]];
        seeds.push({ d, e1, e2, len: r * (.88 + rnd() * .2), on: true, g: 0, sx: -999, sy: -999 });
      }
      return { top, base, r, seeds, phase: rnd() * 6 };
    };
    this.groups = [{ p: [1.85, -2.0, .15], k: 40, d: 7, ph: 0 }, { p: [-.45, -2.0, .45], k: 24, d: 4.5, ph: 2.1 }, { p: [-2.8, -2.0, .35], k: 60, d: 9, ph: 4.3 }, { p: [-4.05, -2.0, .3], k: 50, d: 8, ph: 1.2 }, { p: [1.0, -2.0, .3], k: 40, d: 7, ph: 3.4 }].map(g => Object.assign(g, { x: 0, y: 0, vx: 0, vy: 0 }));
    const grp = (h, g) => { h.g = g; return h; };
    this.heads = [grp(mkHead([2.98, .05, 0], [2.68, -2.6, 0], .68, 140), 0), grp(mkHead([.8, -.18, .35], [1.05, -2.6, .3], .46, 95), 4), grp(mkHead([-1.18, -.75, .4], [-.98, -2.6, .4], .38, 70), 1), grp(mkHead([-.05, -1.05, .5], [-.2, -2.6, .5], .3, 50), 1), grp(mkHead([-2.75, -.95, .35], [-2.9, -2.6, .35], .36, 60), 2), grp(mkHead([1.75, -.4, .25], [2.5, -1.3, .02], .3, 55), 0), grp(mkHead([-4.05, -.42, .3], [-4.15, -2.6, .3], .5, 105), 3)];
    this.heads[5].fork = 0; this.heads[3].float = true;
    this.heads.forEach((h, i) => { h.hi = i; h.seeds.forEach(sd => { sd.hi = i; }); });
    this.base = [107, 128, 252];
    this.pal = [[255, 95, 126], [226, 99, 150], [200, 106, 174], [154, 120, 214]];
    this.hcol = this.heads.map(() => this.base.slice()); this.htgt = this.heads.map(() => this.base.slice());
    this.regrows = 0; this.lastPick = -1;
    this.recolor = () => {
      const r = this.rnd, nH = this.heads.length; this.regrows++;
      const n = 2;
      const hs = [...Array(nH).keys()].sort(() => r() - .5).slice(0, n);
      let ps = [...Array(this.pal.length).keys()].sort(() => r() - .5);
      if (n === 1 && ps[0] === this.lastPick) ps.push(ps.shift());
      this.htgt = this.heads.map(() => this.base.slice());
      hs.forEach((hi, k) => { this.htgt[hi] = this.pal[ps[k % ps.length]].slice(); });
      this.lastPick = ps[0];
      if (this.still) this.hcol = this.htgt.map(c => c.slice());
    };
    this.leaves = [];
    this.heads.forEach((h, hi) => {
      if (h.fork != null) return;
      const big = hi === 0 ? 1.15 : 1, cnt = hi === 0 ? 6 : 5;
      for (let i = 0; i < cnt; i++) {
        const side = i % 2 ? 1 : -1, len = (.95 + rnd() * .55) * big * 1.04, flat = rnd() < .2;
        const ax = side * (.45 + rnd() * .45), ay = flat ? .35 + rnd() * .2 : .7 + rnd() * .7, az = (rnd() - .5) * .8;
        const m = Math.hypot(ax, ay, az);
        this.leaves.push({ hi, b: [h.base[0] + side * .03, -2.0, h.base[2] + (rnd() - .5) * .1], d: [ax / m * len, ay / m * len, az / m * len], w: (.075 + rnd() * .045) * big * .88, g: h.g, ph: rnd() * 6, teeth: 5 + Math.floor(rnd() * 3), amp: .75 + rnd() * .25, under: rnd() < .25, delay: rnd() * .25, lobes: 3 + Math.floor(rnd() * 2), ls: Array.from({ length: 16 }, () => .7 + rnd() * .6), hook: .5 + rnd() * .8, curl: rnd() < .45, cd: rnd() < .5 ? 1 : -1, tone: Math.max(0, Math.min(1, .56 + (az / m) * .5 + (flat ? .08 : 0))) });
      }
    });
    this.grass = []; for (let i = 0; i < 0; i++) this.grass.push({ x: -3.9 + rnd() * 7.9, z: -.1 + rnd() * .8, h: .04 + Math.pow(rnd(), 2) * .2, lean: (rnd() - .5) * .08, ph: rnd() * 6, fork: rnd() < .12 });
    this.gust = [0, 0]; this.mw = [0, 0];
    this.total = this.heads.reduce((a, h) => a + h.seeds.length, 0);
    this.flying = [];
    this.oR = 0; this.oB = 0;
    this.fit = () => { const c = this.cv, sp = this.sp; if (!c || !sp) return; const cr = c.getBoundingClientRect(), sr = sp.getBoundingClientRect(); if (!sr.height || !cr.height) return; const k = 220 / sr.height; this.kpx = k; const W = Math.max(540, Math.round(cr.width * k)), H = Math.max(220, Math.round(cr.height * k)); this.oR = Math.max(0, (cr.right - sr.right) * k); this.oB = Math.max(0, (cr.bottom - sr.bottom) * k); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; this.draw(performance.now()); } };
    this.watch = () => { if (this.ro || !this.cv || !this.sp || typeof ResizeObserver === 'undefined') return; this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(this.cv); this.ro.observe(this.sp); };
    this.setSpacer = (el) => { this.sp = el; if (el) { this.fit(); this.watch(); } };
    this.setCanvas = (el) => { this.cv = el; if (el) { this.fit(); this.watch(); this.draw(performance.now()); } };
    this.onMove = (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      this.m.tx = ((e.clientX - r.left) / r.width) * 2 - 1; this.m.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
      this.m.inside = true; this.lastMove = performance.now();
      { const P0 = this.ptr, nt = performance.now(), dtm = Math.max(8, nt - P0.t); if (nt - P0.t < 200) P0.vx = P0.vx * .5 + .5 * ((e.clientX - P0.x) / dtm); P0.x = e.clientX; P0.y = e.clientY; P0.t = nt; }
      if (this.cv) { this.m.px = (e.clientX - r.left) / r.width * this.cv.width; this.m.py = (e.clientY - r.top) / r.height * this.cv.height; }
      if (this.still) { this.blow(performance.now()); this.draw(performance.now()); }
    };
    this.mkLetter = (n) => { const sm = n.classList.contains('sm'), hx = (n.style.getPropertyValue('--b') || '#17151F').trim().replace('#', ''), b = hx.length === 6 ? [parseInt(hx.slice(0, 2), 16), parseInt(hx.slice(2, 4), 16), parseInt(hx.slice(4, 6), 16)] : [23, 21, 31]; return { n, a: 0, v: 0, cs: sm ? 2 : 4, base: b }; };
    this.setName = (el) => { this.nameEl = el; this.letters = el ? Array.from(el.querySelectorAll('.lt')).map(this.mkLetter) : []; };
    this.ptr = { x: -9999, y: -9999, t: 0, vx: 0 };
    this.onLeave = () => { this.m.inside = false; this.m.px = -999; };
    this.reset = () => { this.regrow(); if (this.still) this.draw(performance.now()); };
    this.loop = (now) => { this.raf = requestAnimationFrame(this.loop); if (now - this.last < 33) return; this.last = now; this.draw(now); };
  }

  mount(root) {
    this.setName(root.querySelector('[data-name]'));
    this.setSpacer(root.querySelector('[data-spacer]'));
    this.setCanvas(root.querySelector('[data-canvas]'));
    const pad = root.querySelector('[data-pointer]');
    pad.addEventListener('pointermove', this.onMove);
    pad.addEventListener('pointerdown', this.onMove);
    pad.addEventListener('pointerleave', this.onLeave);
    root.querySelector('[data-regrow]').addEventListener('click', this.reset);
    this.mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.mq.addEventListener('change', () => this.sync());
    this.sync();
  }

  // Reduced motion: draw one still frame and only redraw when the visitor acts.
  sync() { this.still = this.mq.matches; cancelAnimationFrame(this.raf); if (this.still) { this.flying = []; this.heads.forEach(h => h.seeds.forEach(s => s.g = s.on ? 1 : 0)); this.draw(performance.now()); } else this.raf = requestAnimationFrame(this.loop); }

  regrow() { this.recolor(); const full = !this.still && this.regrows % 3 === 0; if (full) { this.born = 0; this.introQ = null; } this.heads.forEach(h => h.seeds.forEach(s => { if (!s.on || full) { s.on = true; s.g = this.still ? 1 : 0; } })); this.allGoneAt = 0; this.count(true); }
  count(force) { const n = this.heads.reduce((a, h) => a + h.seeds.filter(s => !s.on).length, 0); const now = performance.now(); if (n !== this.state.released && (force || now - this.lastCount > 150)) { this.lastCount = now; this.setState({ released: n }); } }
  release(s, tip, push) {
    s.on = false;
    if (this.still) return;
    const r = this.rnd;
    this.flying.push({ p: tip.slice(), v: [push[0] + .25 + (r() - .5) * .3, push[1] + .2 + r() * .3, (r() - .5) * .3], a: Math.atan2(s.d[0], s.d[1]), av: (r() - .5) * 2, ph: r() * 6, life: 0, hi: s.hi, born: performance.now(), settle: 0, fade: 0 });
  }
  blow(now) {
    const m = this.m; if (m.px < -100) return;
    const sp = Math.min(3, m.speed), R = 16 + sp * 10;
    for (const h of this.heads) for (const s of h.seeds) {
      if (!s.on || s.g < .9) continue;
      const dx = s.sx - m.px, dy = s.sy - m.py, d = Math.hypot(dx, dy);
      if (d < R && (this.still || Math.random() < .25 + sp * .3)) { const k = .25 / Math.max(4, d); this.release(s, s.tipW || s.tip, [this.mw[0] * .9 + dx * k, this.mw[1] * .9 - dy * k]); }
    }
    this.count();
  }
  draw(now) {
    const cv = this.cv; if (!cv) return; const ctx = cv.getContext('2d', { willReadFrequently: true }); if (!ctx) return;
    const W = cv.width, H = cv.height, t = now / 1000, m = this.m, still = this.still, dt = .033;
    if (!still && this.letters && this.letters.length) {
      const P0 = this.ptr, fresh = m.inside && P0.t > 0; this.fN = (this.fN || 0) + 1; const refresh = this.fN % 15 === 1;
      for (const L of this.letters) {
        if (L.k == null) L.k = 0;
        let tgt = 0;
        if (refresh || !L.r) L.r = L.n.getBoundingClientRect();
        if (fresh) { const r = L.r, cx = r.left + r.width / 2, cy = r.top + r.height / 2, sc = Math.max(.75, r.height / 60 || 1), d = Math.hypot(P0.x - cx, (P0.y - cy) * 1.2); tgt = Math.exp(-(d * d) / (2 * Math.pow(75 * sc, 2))); }
        L.k += (tgt - L.k) * Math.min(1, dt * (tgt > L.k ? 9 : 3.5));
        const dr = (L.cs * (.8 - .64 * L.k)).toFixed(2);
        if (dr !== L.dr) { L.dr = dr; L.n.style.setProperty('--dr', dr + 'px'); const q = Math.min(1, L.k * 2.2); L.n.style.setProperty('--dc', 'rgb(' + Math.round(L.base[0] + (91 - L.base[0]) * q) + ',' + Math.round(L.base[1] + (111 - L.base[1]) * q) + ',' + Math.round(L.base[2] + (245 - L.base[2]) * q) + ')'); }
      }
    }
    if (m.ppx > -100 && m.px > -100) m.speed = m.speed * .6 + .4 * Math.hypot(m.px - m.ppx, m.py - m.ppy) / 6; else m.speed *= .6;
    this.mvRaw = (m.ppx > -100 && m.px > -100) ? [(m.px - m.ppx) * (4.6 / 324) / .033, -(m.py - m.ppy) * (4.6 / 324) / .033] : [0, 0];
    m.ppx = m.px; m.ppy = m.py;
    if (!m.inside && !still) { m.tx = .3 * Math.cos(.27 * t); m.ty = .18 * Math.sin(.21 * t + .7); }
    if (still) { m.x = m.tx; m.y = m.ty; } else { m.vx += ((m.tx - m.x) * 40 - 7 * m.vx) * dt; m.vy += ((m.ty - m.y) * 40 - 7 * m.vy) * dt; m.x += m.vx * dt; m.y += m.vy * dt; }
    if (!this.born) this.born = now;
    const grow = still ? 1 : Math.min(1, (now - this.born) / 4600);
    const ease = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
    const dist = 4.6, f = 250, cyP = (H - 13 * (this.kpx || 1)) - f * (2.0 + (this.xtDepth || .7) + .24) / dist, cxP = W - this.oR - 36 - 270, cpc = Math.cos(.08), spc = Math.sin(.08);
    const pwx = m.inside ? (m.px - cxP) * dist / f : 0;
        for (const g of this.groups) {
      let tx, ty;
      if (m.inside) { const w = Math.exp(-Math.abs(pwx - g.p[0]) / 1.6); tx = .32 * Math.cos(.27 * t + g.ph) * (1 - w * .5) + m.tx * .3 * w; ty = .18 * Math.sin(.21 * t + .7 + g.ph) * (1 - w * .5) + m.ty * .25 * w; }
      else { tx = .32 * Math.cos(.27 * t + g.ph); ty = .18 * Math.sin(.21 * t + .7 + g.ph); }
      if (still) { g.x = tx; g.y = ty; } else { const kk = g.k * .3, dd = 1.9 * Math.sqrt(kk); g.vx += ((tx - g.x) * kk - dd * g.vx) * dt; g.vy += ((ty - g.y) * kk - dd * g.vy) * dt; g.x += g.vx * dt; g.y += g.vy * dt; }
      const yaw = g.x * .32 + (still ? 0 : .07 * Math.sin(t * .3 + g.ph)), pitch = g.y * .12;
      g.cy = Math.cos(yaw); g.sy = Math.sin(yaw); g.cp = Math.cos(pitch); g.sp = Math.sin(pitch);
    }
    let G = null, curOY = 0;
    const gfq = [.62, .8, .66, .72, .5], gob = this.groups.map((g, gi) => still ? 0 : .19 * Math.sin(t * gfq[gi] + g.ph * 1.3) + .05 * Math.sin(t * (1.3 + .23 * gi) + g.ph));
    const rotG = (q, g) => { const x = q[0] - g.p[0], y = q[1] - g.p[1], z = q[2] - g.p[2]; const x1 = x * g.cy + z * g.sy, z1 = -x * g.sy + z * g.cy; return [x1 + g.p[0], y * g.cp - z1 * g.sp + g.p[1], y * g.sp + z1 * g.cp + g.p[2]]; };
    const X = (q) => { const q0 = curOY ? [q[0], q[1] + curOY, q[2]] : q; const p = G ? rotG(q0, G) : q0; return [p[0], p[1] * cpc - p[2] * spc, p[1] * spc + p[2] * cpc + dist]; };
    const P = (q) => [cxP + f * q[0] / q[2], cyP - f * q[1] / q[2]];
    const items = []; let curHi = -1; const push0 = items.push; items.push = function (o) { o.hi = curHi; return push0.call(this, o); };
    for (let i = 0; i < this.hcol.length; i++) for (let j = 0; j < 3; j++) this.hcol[i][j] += (this.htgt[i][j] - this.hcol[i][j]) * Math.min(1, dt * 2.2);
    const stem = (base, top, sway, w, ph) => { let prev = null; const qs = [], N = 16, wt = still ? 0 : t * .55; for (let k = 0; k <= N; k++) { const u = k / N, b = u * u, env = Math.sin(u * Math.PI), wv = ph == null ? 0 : .13 * env; const q = [base[0] + (top[0] - base[0]) * u + sway * b + wv * Math.sin(u * 10.5 + ph + wt), base[1] + (top[1] - base[1]) * u, base[2] + (top[2] - base[2]) * u + wv * Math.cos(u * 9 + ph * 1.3 + wt)]; qs.push(q); const x = X(q); if (prev) items.push({ k: 'l', z: (prev[2] + x[2]) / 2, a: P(prev), b: P(x), w: f * w / x[2], g: 0, s: 1 }); prev = x; } return qs; };
    const swayOf = (ph) => still ? 0 : .07 * Math.sin(t * .8 + ph) + .03 * Math.sin(t * 1.9 + ph * 2);
    let attached = 0;
    for (const h of this.heads) {
      curHi = h.hi;
      G = this.groups[h.g]; curOY = gob[h.g];
      const hg = ease((grow - .2) / .5), top = [h.base[0] + (h.top[0] - h.base[0]) * hg, h.base[1] + (h.top[1] - h.base[1]) * hg, h.base[2] + (h.top[2] - h.base[2]) * hg];
      if (hg <= .02) continue;
      if (h.bx == null) { h.bx = 0; h.bvx = 0; h.by = 0; h.bvy = 0; }
      if (!still) {
        const nr = (m.inside && h.px != null) ? Math.exp(-Math.hypot(m.px - h.px, m.py - h.py) / (h.r * f / 4.6 * 1.6)) : 0; if (nr > .35) this.heroTouched = true;
        const tgx = Math.max(-1, Math.min(1, this.mw[0] / 2.5)) * .07 * nr, tgy = Math.max(-1, Math.min(1, this.mw[1] / 2.5)) * .025 * nr;
        h.bvx += ((tgx - h.bx) * 26 - 5.5 * h.bvx) * dt; h.bx += h.bvx * dt;
        h.bvy += ((tgy - h.by) * 26 - 5.5 * h.bvy) * dt; h.by += h.bvy * dt;
      }
      const hov = 0;
      const bob = (h.float ? .2 + (still ? 0 : .045 * Math.sin(t * 1.05 + h.phase)) : 0) + hov / Math.max(.2, hg);
      const sw = swayOf(h.phase) * hg + h.bx, c = [top[0] + sw, top[1] + h.by + bob * hg, top[2]];
      const sBase = h.fork != null && this.heads[h.fork].mid ? this.heads[h.fork].mid : h.base;
      const sTop = h.float ? [top[0], top[1] + h.by - .42 * hg + hov, top[2]] : [top[0], top[1] + h.by + hov, top[2]];
      const qs = stem(sBase, sTop, sw, h.fork != null ? .022 : .028, h.phase); h.mid = qs[8];
      if (h.float) { const bX = X([sTop[0] + sw, sTop[1], sTop[2]]); items.push({ k: 'dot', z: bX[2], p: P(bX), r: f * .03 / bX[2], g: 0, s: 1 }); }
      const spin = still ? 0 : t * .06 + h.phase, cs = Math.cos(spin), ss = Math.sin(spin);
      const rotY = (v) => [v[0] * cs + v[2] * ss, v[1], -v[0] * ss + v[2] * cs];
      const cX = X(c), cP = P(cX); h.px = cP[0]; h.py = cP[1];
      items.push({ k: 'dot', z: cX[2] + .001, p: cP, r: f * .084 / cX[2], g: 230 });
      for (const s of h.seeds) {
        if (!s.on) continue; attached++;
        if (!still && s.g < 1 && grow > .62) s.g = Math.min(1, s.g + dt * .45);
        const d = rotY(s.d), e1 = rotY(s.e1), e2 = rotY(s.e2), L = s.len * (.35 + .65 * s.g);
        const tip = [c[0] + d[0] * L, c[1] + d[1] * L, c[2] + d[2] * L]; s.tip = tip; s.tipW = rotG(tip, G);
        const a0 = X([c[0] + d[0] * .06, c[1] + d[1] * .06, c[2] + d[2] * .06]), tX = X(tip), tP = P(tX); s.sx = tP[0]; s.sy = tP[1];
        const front = Math.max(0, Math.min(1, (cX[2] - tX[2]) / (2 * L) + .5));
        items.push({ k: 'l', z: (a0[2] + tX[2]) / 2, a: P(a0), b: tP, w: .9, g: 60, s: front });
        const fl = .204 * s.g;
        for (let j = 0; j < 7; j++) { const an = j * .8976, ca = Math.cos(an), sa = Math.sin(an); const o = [d[0] * .55 + (e1[0] * ca + e2[0] * sa) * .85, d[1] * .55 + (e1[1] * ca + e2[1] * sa) * .85, d[2] * .55 + (e1[2] * ca + e2[2] * sa) * .85]; const q = X([tip[0] + o[0] * fl, tip[1] + o[1] * fl, tip[2] + o[2] * fl]); items.push({ k: 'l', z: (tX[2] + q[2]) / 2, a: tP, b: P(q), w: 1, g: 120, s: front }); }
      }
    }
    const mwc = [Math.max(-2.5, Math.min(2.5, this.mw[0])), Math.max(-2.5, Math.min(2.5, this.mw[1]))], mws = Math.min(1, Math.hypot(mwc[0], mwc[1]));
    for (const lf of this.leaves) {
      curHi = lf.hi; curOY = gob[lf.g];
      G = null;
      const lg = ease((grow - lf.delay) / .45); if (lg <= .01) continue;
      let near = 0; if (m.inside && lf.sp) { let md = 1e9; for (const q of lf.sp) { const dd = Math.hypot(m.px - q[0], m.py - q[1]); if (dd < md) md = dd; } near = Math.exp(-Math.pow(Math.max(0, md - lf.sr) / 9, 2)); }
      const kT = still ? 0 : .025 * Math.sin(t * .7 + lf.ph) + near * (mwc[0] * .3 + Math.sin(t * 3.2 + lf.ph) * .08 * mws);
      if (lf.kb == null) { lf.kb = 0; lf.kv = 0; }
      if (!still) { lf.kv += ((kT - lf.kb) * 16 - 3.6 * lf.kv) * dt; lf.kb += lf.kv * dt; lf.kb = Math.max(-1.2, Math.min(1.2, lf.kb)); }
      const kap = still ? 0 : lf.kb;
      const D = [lf.d[0] * lg, lf.d[1] * lg, lf.d[2] * lg], wid = lf.w * 1.3 * (.35 + .65 * lg), pts = [], pr = [];
      const dl = Math.hypot(D[0], D[1]) || 1, side = [-D[1] / dl, D[0] / dl, .25], d2 = [D[0] / dl, D[1] / dl], ps = side[0] >= 0 ? 1 : -1, pp = [side[0] * ps, side[1] * ps];
      const NT = 24, tA = [0], tP = [0], tG = [0]; { let x = 0, y = 0; for (let k = 1; k <= NT; k++) { const s0 = (k - .5) / NT, a = kap * (s0 * .55 + s0 * s0 * .9); x += Math.cos(a) / NT; y += Math.sin(a) / NT; tA.push(x); tP.push(y); tG.push(kap * ((k / NT) * .55 + (k / NT) * (k / NT) * .9)); } }
      const look = (arr, u) => { const v = Math.max(0, Math.min(1, u)) * NT, i = Math.min(NT - 1, Math.floor(v)), f2 = v - i; return arr[i] + (arr[i + 1] - arr[i]) * f2; };
      const spine = (u) => { const al = look(tA, u) + (u < 0 ? u : u > 1 ? u - 1 : 0), pv = look(tP, u), droop = .25 * u * u * Math.abs(D[0]); return [lf.b[0] + (d2[0] * al + pp[0] * pv) * dl + side[0] * -.12 * Math.sin(u * 3.14), lf.b[1] + (d2[1] * al + pp[1] * pv) * dl - droop, lf.b[2] + D[2] * u]; };
      const sideAt = (u) => { const a = look(tG, u), tx = d2[0] * Math.cos(a) + pp[0] * Math.sin(a), ty = d2[1] * Math.cos(a) + pp[1] * Math.sin(a); return [-ty, tx, .25]; };
      const breathe = (i) => still ? 1 : 1 + .14 * Math.sin(t * .7 + lf.ph + i * 1.9);
      const outline = (sg) => {
        const v = [[0, 0]], n = lf.lobes, a0 = .05, a1 = .68, seg = (a1 - a0) / n, off = sg > 0 ? 0 : seg * .5, env = (u) => wid * (.22 + .78 * Math.pow(u, .85));
        for (let i = 0; i < n; i++) {
          const s0 = a0 + i * seg + off; if (s0 > a1 - .02) break;
          const k = lf.ls[i * 2 + (sg > 0 ? 0 : 1)] * breathe(i + (sg > 0 ? 0 : 7));
          v.push([s0, env(s0) * .08]);
          v.push([s0 + seg * .05 - .06 * lf.hook, env(s0 + seg * .35) * 1.25 * k]);
          v.push([s0 + seg * .55, env(s0 + seg * .6) * .42]);
        }
        const kt = lf.ls[14 + (sg > 0 ? 0 : 1)];
        v.push([a1 + .01, env(a1) * .16]); v.push([a1 + .06, wid * 1.1 * kt]); v.push([a1 + .17, wid * .62 * kt]); v.push([1, 0]);
        return v;
      };
      for (const [u, w] of outline(1)) { const q = spine(u), sa = sideAt(u); pts.push(X([q[0] + sa[0] * w, q[1] + sa[1] * w, q[2] + sa[2] * w])); }
      for (const [u, w] of outline(-1)) { const q = spine(u), sa = sideAt(u), wb = w * .9; pr.unshift(X([q[0] - sa[0] * wb, q[1] - sa[1] * wb, q[2] - sa[2] * wb])); }
      const all = pts.concat(pr), zc = all.reduce((q, v) => q + v[2], 0) / all.length;
      const sh = .5 + .4 * Math.abs(side[0] * -.4 + side[1] * .65 + lf.d[2] * .3);
      const tone = Math.max(0, Math.min(1, lf.tone * .7 + sh * .3 + (lf.under ? .28 : 0)));
      items.push({ k: 'poly', z: zc + .3, pts: all.map(P), g: 180, s: tone });
      const mid = []; for (let k = 0; k <= 8; k++) mid.push(X(spine(k / 8)));
      lf.sp = mid.map(P); lf.sr = f * wid * .55 / mid[4][2];
      for (let k = 0; k < 8; k++) items.push({ k: 'l', z: zc + .29, a: P(mid[k]), b: P(mid[k + 1]), w: .8, g: 0, s: 1 });
      if (lf.curl && lg > .6) {
        const tip = spine(1), s1 = sideAt(1), tg = [s1[1] * dl, -s1[0] * dl, D[2]], dm = Math.hypot(tg[0], tg[1], tg[2]) || 1, dir = [tg[0] / dm, tg[1] / dm, tg[2] / dm], sl = Math.hypot(s1[0], s1[1], s1[2]), sd = [s1[0] / sl * lf.cd, s1[1] / sl * lf.cd, s1[2] / sl * lf.cd];
        const R0 = .045 * (lg - .6) / .4, c0 = [tip[0] + sd[0] * R0, tip[1] + sd[1] * R0, tip[2] + sd[2] * R0], tm = Math.PI * (3.1 + (still ? 0 : .35 * Math.sin(t * .5 + lf.ph)));
        let prev = X(tip);
        for (let k = 1; k <= 22; k++) { const th = tm * k / 22, rr = R0 * (1 - .78 * k / 22), q = [c0[0] + rr * (-sd[0] * Math.cos(th) + dir[0] * Math.sin(th)), c0[1] + rr * (-sd[1] * Math.cos(th) + dir[1] * Math.sin(th)), c0[2] + rr * (-sd[2] * Math.cos(th) + dir[2] * Math.sin(th))], x = X(q); items.push({ k: 'l', z: zc + .28, a: P(prev), b: P(x), w: .9, g: 0, s: 1 }); prev = x; }
      }
    }
    G = null;
    for (const gb of this.grass) {
      const gg = ease((grow - .05) / .5); if (gg <= .01) continue;
      const near = m.inside ? Math.exp(-Math.abs(pwx - gb.x) / .7) : 0;
      const sw = still ? 0 : .015 * Math.sin(t * 1.3 + gb.ph) + this.gust[0] * .02 + near * (mwc[0] * .025 + Math.sin(t * 12 + gb.ph) * .012 * mws);
      const h = gb.h * gg, b0 = X([gb.x, -1.98, gb.z]), m1 = X([gb.x + (gb.lean + sw) * .4, -1.98 + h * .55, gb.z]), tp = X([gb.x + gb.lean + sw, -1.98 + h, gb.z]);
      items.push({ k: 'l', z: b0[2] + .35, a: P(b0), b: P(m1), w: .9, g: 180, s: .62 });
      items.push({ k: 'l', z: b0[2] + .35, a: P(m1), b: P(tp), w: .8, g: 180, s: .62 });
      if (gb.fork) { const f2 = X([gb.x + gb.lean * .5 + sw + .05, -1.98 + h * .8, gb.z]); items.push({ k: 'l', z: b0[2] + .35, a: P(m1), b: P(f2), w: .8, g: 180, s: .62 }); }
    }
    if (!still) {
      if (!this.introQ && grow >= 1 && now - this.born > 5600) { const n = Math.random() < .5 ? 2 : 3; this.introQ = Array.from({ length: n }, (_, i) => now + 150 + i * (600 + Math.random() * 500)); }
      if (!this.heroTouched && this.introQ && now - this.born > 20000 && !(this.introQ.length) && (!this.nudgeAt || now >= this.nudgeAt)) { const n = Math.random() < .5 ? 2 : 3; this.introQ = Array.from({ length: n }, (_, i) => now + i * (500 + Math.random() * 500)); this.nudgeAt = now + 5000 + Math.random() * 2000; }
      if (this.introQ && this.introQ.length && now >= this.introQ[0]) { this.introQ.shift(); const pool = []; for (const h of this.heads) for (const s of h.seeds) if (s.on && s.g >= 1 && s.d[1] > .1 && s.d[0] > -.2) pool.push(s); if (pool.length) { const s = pool[Math.floor(Math.random() * pool.length)]; this.release(s, s.tipW || s.tip, [.08 + Math.random() * .12, .1 + Math.random() * .08]); this.count(); } }
      if (this.idleFrom !== this.lastMove) { this.idleFrom = this.lastMove; this.autoLeft = 1 + Math.floor(Math.random() * 3); this.nextAuto = 2500 + Math.random() * 2500; this.lastAuto = Math.max(now, this.lastMove); }
      if (this.autoLeft > 0 && now - this.lastMove > 3000 && now - this.lastAuto > this.nextAuto) {
        const pool = []; for (const h of this.heads) { const on = h.seeds.filter(s => s.on && s.g >= 1); if (on.length > h.seeds.length * .4) for (const s of on) if (s.d[1] > -.2) pool.push(s); }
        if (pool.length) { const s = pool[Math.floor(Math.random() * pool.length)]; this.release(s, s.tipW || s.tip, [.05 + Math.random() * .1, .08 + Math.random() * .08]); this.count(); }
        this.autoLeft--; this.lastAuto = now; this.nextAuto = 3000 + Math.random() * 4000;
      }
      if (this.state.released > 0 && now - this.lastMove > 30000 && this.idleRegrow !== this.lastMove) { this.idleRegrow = this.lastMove; this.regrow(); }
      if (attached === 0 && grow >= 1) { if (!this.allGoneAt) this.allGoneAt = now; else if (now - this.allGoneAt > 15000) this.regrow(); } else if (attached > 0) this.allGoneAt = 0;
      if (m.inside) this.blow(now);
      const wpp = dist / f, mv = m.inside && m.ppx > -100 ? [0, 0] : null;
      const tgt = this.mvRaw ? [Math.max(-3, Math.min(3, this.mvRaw[0])), Math.max(-3, Math.min(3, this.mvRaw[1]))] : [0, 0];
      this.mw[0] += (tgt[0] - this.mw[0]) * .35; this.mw[1] += (tgt[1] - this.mw[1]) * .35;
      const mag = Math.hypot(...this.mw), rate = mag > Math.hypot(...this.gust) ? 3 : .55;
      this.gust[0] += (this.mw[0] * .7 - this.gust[0]) * Math.min(1, rate * dt); this.gust[1] += (this.mw[1] * .7 - this.gust[1]) * Math.min(1, rate * dt);
      const wind = [.07 + this.gust[0] + .05 * Math.sin(t * .6), .05 + this.gust[1] + .04 * Math.sin(t * 1.1), 0];
      const pw = [(m.px - cxP) * wpp, -(m.py - cyP) * wpp];
      this.flying = this.flying.filter(q => { const zz = dist + q.p[2], sx = cxP + f * q.p[0] / zz, sy = cyP - f * q.p[1] / zz; return sx > -3 && sx < W + 3 && sy > -3 && sy < H + 3 && q.life < 45 && !(q.fade >= 1); });
      G = null; curOY = 0;
      for (const q of this.flying) {
        curHi = q.hi == null ? -1 : q.hi;
        q.life += dt;
        const gust = .25 * Math.sin(t * 2.1 + q.ph);
        if (q.born == null) { q.born = now; q.settle = 0; q.fade = 0; }
        if (m.inside) { const dd = Math.hypot(q.p[0] - pw[0], q.p[1] - pw[1]); if (dd < .6) { q.pushT = now; if (q.landed && Math.hypot(...this.mw) > .4) { q.landed = false; q.fade = 0; } if (!q.landed) { const k2 = (1 - dd / .6) * 5 * dt; q.v[0] += (this.mw[0] * 1.2 - q.v[0]) * k2; q.v[1] += (this.mw[1] * 1.2 - q.v[1]) * k2; } } }
        const calm = now - Math.max(q.born, q.pushT || 0) > 3500;
        q.settle = calm ? Math.min(1, q.settle + dt * .22) : Math.max(0, q.settle - dt * 1.5);
        if (q.landed) { q.fade = Math.min(1, q.fade + dt / 3); q.a += (1.35 * Math.sign(q.a || 1) - q.a) * Math.min(1, dt * 1.5); }
        else {
          if (!q.dv) { const r0 = Math.random(), sp = .15 + Math.random() * .14; q.dv = r0 < .5 ? [sp, (Math.random() - .3) * .12] : r0 < .75 ? [(Math.random() - .3) * .15, sp * .8] : r0 < .9 ? [-sp * .8, (Math.random() - .5) * .1] : [(Math.random() - .5) * .1, -sp * .7]; }
          const ramp = Math.min(1, (now - Math.max(q.born, q.pushT || 0)) / 1500), wx = wind[0] * 1.2 + q.dv[0] * ramp, wy = wind[1] + gust * .3 + q.dv[1] * ramp;
          q.v[0] += ((wx - q.v[0]) * .9) * dt; q.v[1] += ((wy - q.v[1]) * .9) * dt; q.v[2] += (-q.v[2] * .9) * dt;
          q.p[0] += q.v[0] * dt; q.p[1] += q.v[1] * dt; q.p[2] += q.v[2] * dt;
          q.av += (-(q.a) * 1.5 - q.av * .8 + gust) * dt; q.a += q.av * dt;
        }
        const up = [Math.sin(q.a), Math.cos(q.a), 0], side = [Math.cos(q.a), -Math.sin(q.a), 0];
        const top = q.p, bot = [top[0] - up[0] * .264, top[1] - up[1] * .264, top[2]];
        const tX = X(top), tP = P(tX), bX = X(bot);
        const al = 1 - (q.fade || 0);
        items.push({ k: 'l', z: (tX[2] + bX[2]) / 2, a: P(bX), b: tP, w: .9, g: 60, s: .9, al });
        items.push({ k: 'dot', z: bX[2], p: P(bX), r: .9, g: 230, al });
        for (let j = 0; j < 7; j++) { const an = -1.1 + j * .366; const o = [up[0] * Math.cos(an) * .4 + side[0] * Math.sin(an), up[1] * Math.cos(an) * .4 + side[1] * Math.sin(an), Math.sin(j * 1.7) * .3]; const e = X([top[0] + o[0] * .156, top[1] + o[1] * .156 + .036, top[2] + o[2] * .156]); items.push({ k: 'l', z: tX[2], a: tP, b: P(e), w: 1, g: 120, s: .9, al }); }
      }
    }
    // ---- sketch extras: buds, curlicues, roots (all blue) ----
    curHi = -1; G = null; curOY = 0;
    if (!this.xt) { let sd = 4242; const r2 = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      const bh = this.heads.filter(h => h.fork == null), bases = bh.map(h => [h.base[0], -2.0, h.base[2]]), bg = bh.map(h => h.g);
      const buds = [[0, [3.5, -1.05, .1], .3], [1, [.3, -1.3, .45], -.2], [2, [-1.62, -1.25, .45], .2], [4, [-2.25, -1.5, .35], .25]].map(([bi, top, tilt]) => ({ b: bases[bi], bi, top, tilt, ph: r2() * 6 }));
      const cues = []; bases.forEach((b, bi) => { for (let i = 0; i < 2; i++) cues.push({ bi, b: [b[0] + (r2() - .5) * .3, -2.0, b[2] + .05], a: (r2() - .5) * 1.1, L: .55 + r2() * .45, s: r2() < .5 ? -1 : 1, ph: r2() * 6 }); });
      const roots = []; bases.forEach((b, bi) => { for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .32 + (r2() - .5) * .15, L = .3 + r2() * .45; const pts = [[0, 0]]; let x = 0, y = 0, aa = a; for (let k = 0; k < 6; k++) { aa += (r2() - .5) * .6; x += Math.cos(aa) * L / 6; y += Math.sin(aa) * L / 6; pts.push([x, y]); } roots.push({ b, bi, pts, off: pts.map(() => [0, 0]), vel: pts.map(() => [0, 0]), ph: r2() * 6 }); } });
      this.xt = { bases, bg, buds, cues, roots, bk: bases.map(() => 0), pulses: [] }; this.xtDepth = Math.max(...roots.map(r => -Math.min(...r.pts.map(q => q[1])))); }
    { const xt = this.xt, pX = m.inside ? (m.px - cxP) * dist / f : -99, pY = m.inside ? -(m.py - cyP) * dist / f : -99, dtt = still ? 0 : dt;
      const L = (a, b2, w, g, s2) => { const A = X(a), Bq = X(b2); items.push({ k: 'l', z: (A[2] + Bq[2]) / 2, a: P(A), b: P(Bq), w: f * w / A[2], g, s: s2 }); };
      // roots below the ground line
      xt.bases.forEach((b, bi) => { const near = m.inside && Math.hypot(pX - b[0], pY - (b[1] - .35)) < .7; xt.bk[bi] += ((near ? 1 : 0) - xt.bk[bi]) * Math.min(1, dtt * 3); });
      xt.roots.forEach((r, ri) => { curOY = gob[xt.bg[r.bi]]; const k = xt.bk[r.bi]; const abs = r.pts.map((q, i) => [r.b[0] + q[0] + r.off[i][0], r.b[1] + q[1] + r.off[i][1], r.b[2]]), pYr = pY - curOY;
        for (let i = 1; i < r.pts.length; i++) { const q = abs[i], dx = q[0] - pX, dy = q[1] - pYr, d = Math.hypot(dx, dy) || 1, u = i / (r.pts.length - 1); let fx = 0, fy = 0; if (d < .3) { const kk = (1 - d / .3) * 2.2; fx = dx / d * kk; fy = dy / d * kk; } fx += Math.sin(t * 2.2 + r.ph + i) * .18 * k * u; r.vel[i][0] += (fx - r.off[i][0] * 30 - r.vel[i][0] * 5) * dtt; r.vel[i][1] += (fy - r.off[i][1] * 30 - r.vel[i][1] * 5) * dtt; r.off[i][0] += r.vel[i][0] * dtt; r.off[i][1] += r.vel[i][1] * dtt; }
        for (let i = 0; i < abs.length - 1; i++) { const u = i / (abs.length - 1); L(abs[i], abs[i + 1], .018 - .012 * u, k > .35 && ((i * 7 + ri * 3) % 10) / 10 < k ? 120 : 0, k > .35 ? .4 : 1); }
        r.abs = abs; if (k > .3 && Math.random() < dtt * 2 * k) xt.pulses.push({ r: ri, u: 1, sp: .5 + Math.random() * .5 }); });
      if (!xt.deep) { const dep = xt.roots.map(r => -r.pts[r.pts.length - 1][1]), md = Math.max(...dep); xt.deep = xt.roots.map((r, i) => i).filter(i => dep[i] > md * .45); }
      if (!still && Math.random() < dtt * 1.3) xt.pulses.push({ r: xt.deep[Math.floor(Math.random() * xt.deep.length)], u: 1, sp: .32 + Math.random() * .25 });
      this.xtDots = [];
      for (let i = xt.pulses.length - 1; i >= 0; i--) { const q = xt.pulses[i]; curOY = gob[xt.bg[xt.roots[q.r].bi]]; q.u -= dtt * q.sp; if (q.u <= 0) { xt.pulses.splice(i, 1); continue; } const ab = xt.roots[q.r].abs, fi = q.u * (ab.length - 1), i0 = Math.min(ab.length - 2, Math.floor(fi)), fr = fi - i0, pq = [ab[i0][0] + (ab[i0 + 1][0] - ab[i0][0]) * fr, ab[i0][1] + (ab[i0 + 1][1] - ab[i0][1]) * fr, ab[i0][2]], qq = X(pq); this.xtDots.push(P(qq)); }
      // curlicues
      xt.cues.forEach(c => { curOY = gob[xt.bg[c.bi]]; const wob = still ? 0 : Math.sin(t * .7 + c.ph) * .12; let prev = null; for (let k2 = 0; k2 <= 30; k2++) { const u = k2 / 30; let x, y; const ang = Math.PI / 2 + c.a + wob * u;
          if (u < .6) { const v = u / .6; x = c.b[0] + Math.cos(ang) * c.L * v; y = c.b[1] + Math.sin(ang) * c.L * v; }
          else { const v = (u - .6) / .4, ex = c.b[0] + Math.cos(ang) * c.L, ey = c.b[1] + Math.sin(ang) * c.L, R0 = .07, pa = ang + c.s * Math.PI / 2, cx = ex + Math.cos(pa) * R0, cy = ey + Math.sin(pa) * R0, rr = R0 * (1 - v * .6), th = pa + Math.PI + c.s * v * 5.5; x = cx + Math.cos(th) * rr; y = cy + Math.sin(th) * rr; }
          const q = [x, y, c.b[2]]; if (prev) L(prev, q, .014, 0, 1); prev = q; } });
      // buds on their own stems
      xt.buds.forEach(bd => { curOY = gob[xt.bg[bd.bi]]; const sw = swayOf(bd.ph); const top = [bd.top[0] + sw, bd.top[1], bd.top[2]]; stem(bd.b, top, sw, .018, bd.ph);
        const ct = Math.cos(bd.tilt), st2 = Math.sin(bd.tilt), tr = (x, y) => [top[0] + x * ct - y * st2, top[1] + x * st2 + y * ct, top[2]];
        for (let k2 = 0; k2 < 6; k2++) { const a = -Math.PI / 2 + (k2 - 2.5) * .5; L(tr(0, .01), tr(Math.cos(a) * .1, Math.sin(a) * .07 + .01), .017, 0, 1); }
        const c0 = X(tr(0, .05)); items.push({ k: 'dot', z: c0[2] - .005, p: P(c0), r: f * .045 / c0[2], g: 230 });
        for (let k2 = 0; k2 < 4; k2++) L(tr(-.03 + k2 * .02, .06), tr(-.035 + k2 * .023, .12), .015, 120, .3); });
    }
    curOY = 0;
    items.sort((A, Bb) => Bb.z - A.z);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const col = (s, g) => 'rgb(' + Math.round(Math.max(0, Math.min(1, s)) * 255) + ',' + g + ',0)';
    for (const it of items) {
      ctx.globalAlpha = it.al == null ? 1 : Math.max(0, it.al);
      if (it.k === 'l') { ctx.strokeStyle = col(it.s, it.g); ctx.lineWidth = Math.max(.9, it.w); ctx.beginPath(); ctx.moveTo(it.a[0], it.a[1]); ctx.lineTo(it.b[0], it.b[1]); ctx.stroke(); }
      else if (it.k === 'dot') { ctx.fillStyle = col(it.s == null ? .5 : it.s, it.g); ctx.beginPath(); ctx.arc(it.p[0], it.p[1], Math.max(.8, it.r), 0, 6.283); ctx.fill(); }
      else { ctx.fillStyle = col(it.s, it.g); ctx.beginPath(); ctx.moveTo(it.pts[0][0], it.pts[0][1]); for (let j = 1; j < it.pts.length; j++) ctx.lineTo(it.pts[j][0], it.pts[j][1]); ctx.closePath(); ctx.fill(); if (it.g === 180) { ctx.strokeStyle = col(.05, 180); ctx.lineWidth = .8; ctx.stroke(); } }
    }
    ctx.globalAlpha = 1;
    if (!this.idc) this.idc = document.createElement('canvas');
    const idc = this.idc; if (idc.width !== W || idc.height !== H) { idc.width = W; idc.height = H; }
    const ic = idc.getContext('2d', { willReadFrequently: true }); ic.clearRect(0, 0, W, H); ic.lineCap = 'round'; ic.lineJoin = 'round';
    for (const it of items) {
      const cs = 'rgb(' + (it.hi >= 0 ? 30 + it.hi * 40 : 0) + ',0,0)';
      if (it.hi < 0) { ic.globalCompositeOperation = 'destination-out'; } else ic.globalCompositeOperation = 'source-over';
      if (it.k === 'l') { ic.strokeStyle = cs; ic.lineWidth = Math.max(.9, it.w); ic.beginPath(); ic.moveTo(it.a[0], it.a[1]); ic.lineTo(it.b[0], it.b[1]); ic.stroke(); }
      else if (it.k === 'dot') { ic.fillStyle = cs; ic.beginPath(); ic.arc(it.p[0], it.p[1], Math.max(.8, it.r), 0, 6.283); ic.fill(); }
      else { ic.fillStyle = cs; ic.beginPath(); ic.moveTo(it.pts[0][0], it.pts[0][1]); for (let j = 1; j < it.pts.length; j++) ic.lineTo(it.pts[j][0], it.pts[j][1]); ic.closePath(); ic.fill(); if (it.g === 180) { ic.strokeStyle = cs; ic.lineWidth = .8; ic.stroke(); } }
    }
    ic.globalCompositeOperation = 'source-over';
    const IDd = ic.getImageData(0, 0, W, H).data, HC = this.hcol, BS = this.base;
    if (!this.glow || this.glow.length !== W * H) { const g = new Float32Array(W * H); for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) { const lx = xx - (W - this.oR - 36 - 540), ly = yy - (H - this.oB - 255); const bl = [[.08, .55, .14], [.2, .3, .1], [.33, .62, .13], [.45, .22, .11], [.52, .5, .1], [.62, .7, .12], [.7, .3, .13], [.8, .55, .1], [.9, .25, .12], [.95, .68, .1], [.27, .8, .1], [.58, .9, .09], [-.08, .45, .12], [-.22, .2, .1], [-.3, .62, .11], [-.42, .35, .1], [-.55, .7, .1], [-.62, .18, .09], [.15, .86, .1], [.4, .9, .1], [.66, .86, .11], [.86, .84, .1], [-.18, .86, .1], [-.46, .9, .1], [.05, 1.02, .1], [.3, 1.04, .1], [.55, 1.02, .1], [.78, 1.04, .1], [.97, 1.0, .1], [-.3, 1.03, .1], [-.58, 1.0, .1]]; let v = 0; for (const [bx, by, br] of bl) { const dx = (lx / 540 - bx) / (br * 1.6), dy = (ly / 220 - by) / (br * 1.6 * 540 / 220 * .5); v += Math.exp(-(dx * dx + dy * dy) * 1.4); } const hsh = Math.sin(xx * 12.9898 + yy * 78.233) * 43758.5453, nz = .55 + .9 * (hsh - Math.floor(hsh)); const bot = Math.min(1, Math.max(0, (250 - ly) / 52)); const tp = Math.min(1, Math.max(0, ly / 48.4)); g[yy * W + xx] = Math.min(.26, .17 * v) * nz * bot * tp * tp * (3 - 2 * tp); } this.glow = g; }
    const glow = this.glow;
    if (!this.lut || this.lut.length !== W * 3 || this.lutR !== this.oR) {
      const st = [[0, [107, 128, 252]], [1, [107, 128, 252]]], lt = new Float32Array(W * 3), x0 = W - this.oR - 36 - 540;
      for (let x = 0; x < W; x++) { const tt = Math.max(0, Math.min(1, (x - x0) / 540)); let i = 0; while (i < st.length - 2 && tt > st[i + 1][0]) i++; const [a, ca] = st[i], [b, cb] = st[i + 1], u = (tt - a) / (b - a); for (let j = 0; j < 3; j++) lt[x * 3 + j] = ca[j] + (cb[j] - ca[j]) * u; }
      this.lut = lt; this.lutR = this.oR;
    }
    const lut = this.lut;
    const img = ctx.getImageData(0, 0, W, H), D = img.data, Bm = this.B;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4, th = Bm[(y & 7) * 8 + (x & 7)], cov = 1 - D[o + 2] / 255;
      let c = null;
      if (cov > .18) {
        const g = (D[o + 1] - 255 * (1 - cov)) / cov, s = Math.max(0, Math.min(1, (D[o] - 255 * (1 - cov)) / cov / 255));
        if (g < 30) { if (.85 * cov > th) c = [58, 58, 60]; }
        else if (g < 90) { if ((.18 + .42 * s) * cov > th) c = [86, 86, 88]; }
        else if (g < 150) { if ((.1 + .36 * s) * cov > th) c = s > .65 ? [112, 112, 114] : [172, 172, 174]; }
        else if (g < 205) { if (((1 - s) * .4 + .42) * cov > th) c = s < .45 ? [52, 52, 54] : s < .72 ? [112, 112, 114] : [158, 158, 160]; }
        else { if (.9 * cov > th) c = [40, 40, 42]; }
      }
      let G0 = BS[0], G1 = BS[1], G2 = BS[2];
      if (c && IDd[o + 3] > 60) { const hc = HC[Math.round((IDd[o] - 30) / 40)]; if (hc) { G0 = hc[0]; G1 = hc[1]; G2 = hc[2]; } }
      if (c) {
        const L = c[0];
        c = L < 75 ? [G0 * .66, G1 * .66, G2 * .7] : L < 130 ? [G0, G1, G2] : [G0 + (255 - G0) * .22, G1 + (255 - G1) * .22, G2 + (255 - G2) * .22];
      } else {
        const gi = y * W + x; let gv = glow[gi];
        if (gv === undefined) gv = 0;
        const k = gv > .3 ? .3 : .17;
        c = gv > th ? [250 + (G0 - 250) * k, 250 + (G1 - 250) * k, 250 + (G2 - 250) * k] : [250, 250, 250];
      }
      D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    if (this.xtDots && this.xtDots.length) { ctx.fillStyle = 'rgb(255,95,126)'; for (const d of this.xtDots) ctx.fillRect(Math.round(d[0]), Math.round(d[1]) - 1, 1, 2); }
  }
}

new DandelionHero().mount(document.querySelector('.hero'));
