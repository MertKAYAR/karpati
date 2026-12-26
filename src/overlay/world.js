// Kar dünyası: taneler, pencere üstlerinde biriken kar, kartopu ve kardan adamlar.
import { drawStack, drawHead } from './snowman.js';
const COL = 4, G = 2100, rnd = (a = 1, b = 0) => b + Math.random() * (a - b), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class World {
  constructor() { this.W = 1; this.H = 1; this.groundY = 1; this.ledges = new Map(); this.wins = []; this.flakes = []; this.puffs = []; this.balls = []; this.stacks = []; this.events = []; this.wind = 0; this.gust = 0; this.t = 0; this.acc = 0;
    this.o = { snow: 1, pile: 1, front: false }; this.held = null; this.ground = this.mk('ground', 0, 0, 0); this.ground.ground = true; }
  mk(id, x, y, w) { return { id, x, y, w, h: new Float32Array(Math.max(1, Math.ceil(w / COL) + 1)), segs: [], cov: null, vx: 0, vy: 0 }; }
  resize(W, H, groundY) { this.W = W; this.H = H; this.groundY = groundY; const g = this.ground, old = g.h, fresh = g.w < 2; g.w = W; g.y = groundY; g.h = new Float32Array(Math.ceil(W / COL) + 1); for (let i = 0; i < g.h.length; i++) g.h[i] = fresh ? 5 + 3 * Math.sin(i * .11) + 2 * Math.sin(i * .043 + 1) : old[Math.min(i, old.length - 1)]; this.ledges.set('ground', g); this.setWindows(this.wins); }
  // wins: önden arkaya sıralı pencere dikdörtgenleri
  setWindows(wins, dt = .03) {
    this.wins = wins; const seen = new Set(['ground']);
    wins.forEach((w, i) => {
      if (w.y < 26 || w.y > this.groundY - 40 || w.w < 120) return;
      seen.add(w.id); let l = this.ledges.get(w.id);
      if (!l) { l = this.mk(w.id, w.x, w.y, w.w); this.ledges.set(w.id, l); if (this.t < 2) for (let k = 0; k < l.h.length; k++) l.h[k] = 5 + 2.5 * Math.sin(k * .13 + w.x) + 1.5 * Math.sin(k * .05); }
      else {
        const dx = w.x - l.x, dy = w.y - l.y;
        if (Math.abs(w.w - l.w) > 1) { const n = new Float32Array(Math.ceil(w.w / COL) + 1), s = Math.round(dx / COL); for (let k = 0; k < n.length; k++) n[k] = l.h[k + s] || 0; l.h = n; for (const q of [...this.balls, ...this.stacks]) if (q.on === l.id) q.dx -= dx; }
        const sp = Math.hypot(dx, dy) / dt; if (sp > 700) this.shed(l, Math.min(.5, sp / 9000), dx, dy);
        l.x = w.x; l.y = w.y; l.w = w.w;
      }
      let segs = [[Math.max(0, w.x), Math.min(this.W, w.x + w.w)]];
      for (let j = 0; j < i; j++) { const f = wins[j]; if (f.y < w.y + 3 && f.y + f.h > w.y - 2) segs = segs.flatMap(([a, b]) => f.x >= b || f.x + f.w <= a ? [[a, b]] : [[a, f.x], [f.x + f.w, b]].filter(s => s[1] - s[0] > 10)); }
      l.segs = segs.filter(s => s[1] - s[0] > 10);
    });
    for (const [id, l] of this.ledges) if (!seen.has(id)) { this.shed(l, 1, 0, 0); this.ledges.delete(id); }
    const g = this.ground; g.segs = [[0, this.W]]; g.cov = wins.filter(w => w.y + w.h > this.groundY - 8 && w.y < this.groundY - 40).map(w => [w.x, w.x + w.w]);
  }
  covered(l, x) { return l.cov && l.cov.some(c => x > c[0] && x < c[1]); }
  vis(l, x) { return l.segs.some(s => x >= s[0] && x <= s[1]); }
  hAt(l, x) { const f = clamp((x - l.x) / COL, 0, l.h.length - 1), i = f | 0, a = l.h[i], b = l.h[Math.min(i + 1, l.h.length - 1)]; return a + (b - a) * (f - i); }
  cap(l, i) { if (l.ground) return this.covered(l, i * COL) ? 7 : 44 * this.o.pile; const d = Math.min(i, l.h.length - 1 - i) * COL; return 26 * this.o.pile * Math.min(1, .15 + Math.sqrt(clamp(d / 46, 0, 1))); }
  add(l, x, vol, r = 3) { const c = Math.round((x - l.x) / COL); let s = 0; for (let k = -r; k <= r; k++) s += 1 - Math.abs(k) / (r + 1); for (let k = -r; k <= r; k++) { const i = c + k; if (i >= 0 && i < l.h.length) l.h[i] += vol / s * (1 - Math.abs(k) / (r + 1)); } }
  take(l, x, amt, r = 3) { const c = Math.round((x - l.x) / COL); let got = 0; for (let k = -r; k <= r; k++) { const i = c + k; if (i >= 0 && i < l.h.length) { const q = Math.min(l.h[i], amt * (1 - (k * k) / ((r + 1) * (r + 1)))); l.h[i] -= q; got += q; } } return got; }
  shed(l, frac, dx, dy) { for (const [a, b] of l.segs) for (let x = a; x < b; x += 9) { const h = this.hAt(l, x); if (h > 1.5 && Math.random() < frac) { this.take(l, x, h * Math.min(1, frac * 1.6), 1); this.puff(x, l.y - h / 2, 1 + (h / 9 | 0), rnd(40, -40) - dx * 6, -30, true); } } }
  puff(x, y, n, vx = 0, vy = -80, keep = false, sp = 90) { for (let i = 0; i < n && this.puffs.length < 520; i++) this.puffs.push({ x: x + rnd(6, -6), y: y + rnd(4, -4), vx: vx + rnd(sp, -sp), vy: vy + rnd(sp * .5, -sp), r: rnd(3.4, 1), a: 1, life: rnd(1.3, .6), keep }); }
  ledgeUnder(x, y0, y1) { let best = null; for (const l of this.ledges.values()) { if (!this.vis(l, x)) continue; const s = l.y - this.hAt(l, x) * .6; if (s >= y0 - 1 && s <= y1 && (!best || s < best.s)) best = { l, s }; } return best; }
  inWin(x, y) { for (const w of this.wins) if (x > w.x && x < w.x + w.w && y > w.y && y < w.y + w.h) return true; return false; }

  update(dt, cur) {
    this.t += dt; this.gust += (Math.sin(this.t * .13) * 26 + Math.sin(this.t * .41 + 2) * 14 - this.gust) * dt; const wind = this.gust;
    const want = Math.round(this.W * this.H / 7600 * this.o.snow); while (this.flakes.length < want) this.flakes.push(this.flake(true)); if (this.flakes.length > want) this.flakes.length = want;
    for (const f of this.flakes) {
      const y0 = f.y; f.ph += dt * f.w; f.y += f.v * dt; f.x += (wind * f.z + Math.sin(f.ph) * 16) * dt;
      if (cur && cur.here) { const dx = f.x - cur.x, dy = f.y - cur.y, d = dx * dx + dy * dy; if (d < 4900 && cur.sp > 250) { const k = Math.min(2.4, cur.sp / 700) * (1 - d / 4900); f.x += cur.vx * dt * k * .5; f.y += cur.vy * dt * k * .5; } }
      if (f.x < -10) f.x += this.W + 20; if (f.x > this.W + 10) f.x -= this.W + 20;
      const tgt = this.o.front ? 1 : this.inWin(f.x, f.y) ? 0 : 1; f.a += clamp(tgt - f.a, -dt * 9, dt * 3);
      if (f.z > .4) { const u = this.ledgeUnder(f.x, y0, f.y); if (u) { this.add(u.l, f.x, 5.5 * f.z, 3); Object.assign(f, this.flake(false)); continue; } }
      if (f.y > this.groundY + 4) Object.assign(f, this.flake(false));
    }
    if ((this.acc += dt) > .05) { this.acc = 0; for (const l of this.ledges.values()) this.relax(l); }
    for (let i = this.puffs.length; i--;) { const p = this.puffs[i], y0 = p.y; p.vy += 330 * dt; p.vx *= 1 - 1.7 * dt; p.vy *= 1 - 1.1 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; p.a = clamp(p.life * 2.2, 0, 1);
      let dead = p.life <= 0; if (p.vy > 0) { const u = this.ledgeUnder(p.x, y0, p.y); if (u) { this.add(u.l, p.x, p.r * (p.keep ? 3 : 1.1), 2); dead = true; } } if (dead) { this.puffs[i] = this.puffs[this.puffs.length - 1]; this.puffs.pop(); } }
    // imleç karın içinden hızla geçince kar savrulur
    if (cur && cur.here && cur.sp > 420 && !this.held) for (const l of this.ledges.values()) { const h = this.hAt(l, cur.x); if (h > 3 && cur.y > l.y - h - 5 && cur.y < l.y + 3 && this.vis(l, cur.x) && !this.covered(l, cur.x)) { this.take(l, cur.x, Math.max(0, h - 8) * .35, 3); this.puff(cur.x, l.y - h, 3, clamp(cur.vx * .22, -400, 400), -120); } }
    this.updHeld(dt, cur); for (const b of [...this.balls]) this.body(b, dt, b.r, 'ball'); for (const s of [...this.stacks]) { this.body(s, dt, 0, 'stack'); s.wobv += (-s.wob * 190 - s.wobv * 7) * dt; s.wob += s.wobv * dt; s.age += dt; }
  }
  flake(any) { const z = Math.random(); return { x: rnd(this.W), y: any ? rnd(this.groundY) : -8, z, r: .8 + z * z * 2.5, v: 26 + z * 62, w: rnd(1.6, .5), ph: rnd(6.3), a: 0 }; }
  relax(l) { const h = l.h, n = h.length; for (let i = 1; i < n; i++) { const d = h[i] - h[i - 1]; if (Math.abs(d) > 2.6) { const m = (Math.abs(d) - 2.6) * .25 * Math.sign(d); h[i] -= m; h[i - 1] += m; } else { h[i] -= d * .012; h[i - 1] += d * .012; } }
    for (let i = 0; i < n; i++) { const c = this.cap(l, i); if (h[i] > c) h[i] += (c - h[i]) * .05; } }

  // --- kartopu ve kardan adam ---
  pick(x, y) { for (const s of [...this.stacks].reverse()) if (this.shown(s)) { let yy = s.y; for (const r of s.balls) { yy -= r * .86; if (Math.hypot(x - s.x, y - yy) < r + 3) return { k: 'stack', o: s }; yy -= r * .86; } }
    for (const b of [...this.balls].reverse()) if (Math.hypot(x - b.x, y - b.y) < b.r + 4 && this.shown(b)) return { k: 'ball', o: b };
    for (const l of this.ledges.values()) { if (!this.vis(l, x) || this.covered(l, x)) continue; const h = this.hAt(l, x); if (h >= 5 && y > l.y - h - 3 && y < l.y) return { k: 'snow', o: l }; } return null; }
  shown(b) { if (!b.on) return true; const l = this.ledges.get(b.on); return !l || this.vis(l, b.x); }
  grab(x, y) { const p = this.pick(x, y); if (!p) return null; let o = p.o; if (p.k === 'snow') { o = { x, y, r: 6, rot: 0, seed: Math.random() * 99, vx: 0, vy: 0 }; o.r = Math.max(6, Math.sqrt(36 + this.take(p.o, x, 7, 4) * .6)); this.balls.push(o); this.puff(x, y, 5); }
    o.on = null; this.held = { o, k: p.k === 'stack' ? 'stack' : 'ball', x, y, x0: x, y0: y, moved: 0, ox: p.k === 'snow' ? 0 : o.x - x, oy: p.k === 'snow' ? 0 : o.y - y, vx: 0, vy: 0, t: 0 }; this.events.push({ type: 'grab', x, y }); return this.held; }
  updHeld(dt, cur) { const h = this.held; if (!h || !cur) return; const o = h.o, nx = cur.x + h.ox, ny = cur.y + h.oy, dx = nx - o.x; h.t += dt; const mv = Math.hypot(cur.x - h.x, cur.y - h.y), cvy = (cur.y - h.y) / dt; h.moved = Math.max(h.moved, Math.hypot(cur.x - h.x0, cur.y - h.y0)); h.x = cur.x; h.y = cur.y;
    h.vx += ((dx) / dt - h.vx) * .3; h.vy += (cvy - h.vy) * .3; o.x = nx; let y = ny;
    if (h.k === 'ball') { o.rot += dx / o.r; for (const l of this.ledges.values()) { const s = this.hAt(l, nx); if (s > .8 && this.vis(l, nx) && ny > l.y - o.r - s - 8 && ny < l.y + 26) { y = l.y - o.r - s * .25; if (mv > .4) { const got = this.take(l, nx, Math.min(2.2, mv * .20) * (o.r < 36 && !o.items ? 1 : 0), Math.max(2, o.r / 6 | 0)); o.r = Math.min(37, Math.sqrt(o.r * o.r + got * 1.15)); if (Math.random() < .3) this.puff(nx - Math.sign(dx) * o.r * .6, l.y - 3, 1, -dx * 4, -40); } break; } } }
    o.y = y; o.vx = h.vx; o.vy = h.vy; if (h.k === 'stack') { o.wobv += -dx * .10; } }
  drop() { const h = this.held; if (!h) return null; this.held = null; const o = h.o; o.vx = clamp(h.vx, -2200, 2200); o.vy = clamp(h.vy, -2000, 1600); if (h.k === 'stack') { o.vx *= .15; o.vy = Math.min(200, Math.max(-200, o.vy)); } o.thrown = Math.hypot(o.vx, o.vy) > 420; o.safe = true;
    if (h.k === 'ball' && !o.thrown || h.k === 'ball' && Math.abs(o.vx) < 620) { // kartopunu üst üste koymayı kolaylaştır
      let best = null; for (const q of [...this.stacks.filter(s => s.balls.length < 3), ...this.balls]) if (q !== o && q.on && this.shown(q)) { const top = q.balls ? q.y - q.balls.reduce((a, r) => a + r * 1.72, 0) : q.y - q.r, r = q.balls ? q.balls[0] : q.r, d = Math.abs(o.x - q.x); if (d < Math.max(30, r * 1.5) && o.y < top + r * .6 && o.y > top - 190 && (!best || d < best.d)) best = { d, q, top }; }
      if (best) { o.x = best.q.x; o.y = Math.min(o.y, best.top - o.r); o.vx = 0; o.vy = Math.max(0, o.vy); o.thrown = false; } else if (!o.thrown) o.vx *= .3; }
    return h; }
  // Kedi kafayı kapınca: üst top ayrılır, giysisi üstünde kalır; kafa geri konursa kardan adam eski haline döner
  behead(s) { const r = s.balls.pop(), items = { hat: s.items.hat, face: s.items.face }; s.saved = { ...s.items }; s.items.hat = s.items.face = null; return { r, items, seed: s.seed + 2 }; }
  burst(b, vol = 1) { this.puff(b.x, b.y, 10 + b.r * .7 | 0, b.vx * .12, -70, true, 60 + b.r * 4); this.balls = this.balls.filter(q => q !== b); }
  body(o, dt, r, kind) {
    if (this.held && this.held.o === o) return;
    if (o.on) { const l = this.ledges.get(o.on); if (!l) { o.on = null; o.vx = o.vy = 0; o.safe = true; } else { o.x = l.x + o.dx; if (o.x < l.x - 4 || o.x > l.x + l.w + 4) { o.on = null; return; } o.y = l.y - r - Math.min(3, this.hAt(l, o.x) * .3); 
        if (kind === 'ball') { if (Math.abs(o.vx) > 4) { const v = o.vx * dt; o.dx += v; o.rot += v / r; o.vx *= 1 - (Math.abs(o.vx) < 90 ? 5 : 1.5) * dt; if (r < 30 && !o.items) o.r = Math.min(32, Math.sqrt(r * r + this.take(l, o.x, .35, 2) * .7)); for (const b of this.balls) if (b !== o && b.on === o.on && Math.abs(b.dx - o.dx) < b.r + r) { b.vx += o.vx * .7; o.vx *= -.2; o.dx = b.dx - Math.sign(b.dx - o.dx) * (b.r + r + .5); } } else o.vx = 0; }
        if (o.x < r) { o.dx = r - l.x; o.vx = Math.abs(o.vx) * .4; } if (o.x > this.W - r) { o.dx = this.W - r - l.x; o.vx = -Math.abs(o.vx) * .4; } return; } }
    o.vy += G * dt; const y0 = o.y + r; o.x += o.vx * dt; o.y += o.vy * dt; if (o.rot != null) o.rot += o.vx * dt / Math.max(r, 6);
    const m = Math.max(r, 12); if (o.x < m) { o.x = m; o.vx = Math.abs(o.vx) * .4; } if (o.x > this.W - m) { o.x = this.W - m; o.vx = -Math.abs(o.vx) * .4; }
    if (kind === 'ball' && o.vy > -50) { // başka topun üstüne konarsa kardan adam olur
      for (const s of this.stacks) { const top = s.y - s.balls.reduce((a, q) => a + q * 1.72, 0), tr = s.balls[s.balls.length - 1]; if (Math.abs(o.x - s.x) < tr * .95 && o.y + r > top - 3 && o.y < top + tr * 1.4 && this.shown(s)) { if (s.balls.length < 3 && !(o.thrown && Math.abs(o.vx) > 500)) { s.balls.push(clamp(r, tr * .55, tr * .82)); s.wobv += clamp(o.vx * .01, -3, 3) + 1.2; this.balls = this.balls.filter(q => q !== o); this.puff(s.x, top, 8); if (s.balls.length === 3) { if (o.items) Object.assign(s.items, o.items); else if (s.saved) Object.assign(s.items, s.saved); else { s.items.face = 'gulen'; s.items.hat = ['bere', 'kedi', 'silindir'][Math.random() * 3 | 0]; s.items.arms = 'dal'; } s.saved = null; s.age = 0; this.events.push({ type: 'snowman', s }); } } else { s.wobv += clamp(o.vx * .012, -7, 7); this.burst(o); } return; } }
      for (const b of this.balls) if (b !== o && b.on && !(o.thrown && Math.abs(o.vx) > 500) && Math.abs(o.x - b.x) < b.r * .95 && o.y + r > b.y - b.r - 2 && o.y < b.y) { const s = { x: b.x, y: b.y + b.r, on: b.on, dx: b.dx, vx: 0, vy: 0, balls: [Math.max(b.r, 13), clamp(r, b.r * .55, b.r * .84)], items: { hat: null, scarf: null, face: null, arms: null }, wob: 0, wobv: 1.5, age: 9, seed: b.seed }; this.balls = this.balls.filter(q => q !== o && q !== b); this.stacks.push(s); this.puff(b.x, b.y - b.r, 7); this.events.push({ type: 'stack', s }); return; } }
    if (o.vy > 0) { const u = this.ledgeUnder(o.x, y0 - 24, o.y + r); if (u) { const sp = Math.hypot(o.vx, o.vy); this.puff(o.x, u.s, 5 + sp / 120 | 0, o.vx * .1, -50);
        if (kind === 'ball' && !o.safe && sp > 1500 && r < 12) { this.burst(o); return; } o.on = u.l.id; o.dx = o.x - u.l.x; if (kind === 'stack') { o.vx = 0; o.wobv += 2.2; } else { o.vx *= .55; this.events.push({ type: 'land', b: o, thrown: o.thrown }); o.thrown = false; } o.vy = 0; this.body(o, 0, r, kind); } }
    if (o.y > this.H + 200) { o.y = -40; o.vy = 0; }
  }

  // --- çizim ---
  path(g, l, a, b, k0, tp) { const k = k0; const i0 = Math.max(0, Math.floor((a - l.x) / COL)), i1 = Math.min(l.h.length - 1, Math.ceil((b - l.x) / COL)); g.beginPath(); const base = x => { if (l.ground) return l.y + 2; const d = Math.min(x - l.x, l.x + l.w - x), R = 8; return l.y + 1.5 + (d < R ? R - Math.sqrt(Math.max(0, R * R - (R - d) * (R - d))) : 0); };
    g.moveTo(a, base(a)); let px = a, py = l.y - (tp ? 0 : this.hAt(l, a) * k); g.lineTo(px, Math.min(py, base(a))); for (let i = i0; i <= i1; i++) { const x = clamp(l.x + i * COL, a, b), y = Math.min(l.y - l.h[i] * k * (tp ? Math.min(1, (x - a) / 26, (b - x) / 26) : 1), base(x)); g.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2); px = x; py = y; } g.lineTo(b, py); g.lineTo(b, base(b)); for (let x = b; x >= a;) { g.lineTo(x, base(x)); const d = Math.min(x - l.x, l.x + l.w - x); x -= l.ground ? 200 : d < 10 ? 1.5 : Math.max(1.5, Math.min(60, (x - l.x) - 9)); } g.lineTo(a, base(a)); g.closePath(); }
  drawLedge(g, l, k = 1, x0 = -1e9, x1 = 1e9) { for (const s of l.segs) { const a = Math.max(s[0], x0), b = Math.min(s[1], x1); if (b - a < 4) continue; const m = (l.ground ? 44 : 26) * Math.max(1, this.o.pile);
      const gr = g.createLinearGradient(0, l.y - m, 0, l.y + 3); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.62, '#f5f9ff'); gr.addColorStop(1, '#c9daf0'); this.path(g, l, a, b, k, k < 1); g.fillStyle = gr; g.fill(); if (k < 1) continue; g.lineWidth = 1; g.strokeStyle = 'rgba(112,142,188,.30)'; g.stroke();
      g.fillStyle = 'rgba(150,178,220,.40)'; for (let x = Math.ceil(a / 23) * 23; x < b; x += 23) { const q = Math.abs(Math.sin((x - l.x) * 12.9898 + 4.1) * 43758.5453) % 1, h = this.hAt(l, x) * k; if (h > 6) { const tw = .5 + .5 * Math.sin(this.t * 1.6 + q * 40); g.globalAlpha = .25 + .75 * tw * tw; g.fillRect(x + q * 14, l.y - h * (.2 + q * .55), 1.6, 1.6); } } g.globalAlpha = 1; } }
  draw(g) { for (const f of this.flakes) if (f.a > .02) { g.globalAlpha = f.a * (.35 + .6 * f.z); g.fillStyle = '#fff'; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.3); g.fill(); if (f.z > .55) { g.strokeStyle = 'rgba(120,150,195,.35)'; g.lineWidth = .6; g.stroke(); } } g.globalAlpha = 1;
    for (const l of this.ledges.values()) this.drawLedge(g, l);
    for (const b of this.balls) if (this.shown(b)) drawHead(g, b.x, b.y, b.r, b.items, b.rot, b.seed); for (const s of this.stacks) if (this.shown(s)) drawStack(g, s, this.t); }
  drawFront(g) { for (const p of this.puffs) { g.globalAlpha = p.a * .95; g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(120,150,195,.28)'; g.lineWidth = .6; g.stroke(); } g.globalAlpha = 1; }
}
