// Kedinin davranışı. Uzun davranışlar üreteç (generator) olarak yazılır; her kare bir adım ilerler.
import { Rig, strideOf } from './rig.js';
import { VIEW_UNITS, FOOT } from './catgl.js';
import { drawHead } from './snowman.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), pickOf = a => a[Math.random() * a.length | 0], TAU = Math.PI * 2, ease = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t));
// Baş dönmesi için farenin aralıksız sallanması gereken süre (sn)
export const DIZZY_AFTER = 2.8;

export class Brain {
  constructor(world) { this.w = world; this.rig = new Rig(); this.x = 300; this.y = 300; this.vx = 0; this.vy = 0; this.dir = 1; this.phase = 0; this.pose = 'sit'; this.pt = 0; this.pk = 0; this.gv = 0; this.q = 190; this.t = 0; this.idle = 0; this.script = null; this.on = null; this.dx = 0; this.mode = 'oyuncu'; this.attackOk = true; this.moving = false; this.side = 1; this.recall = 0; this.tilt = 0; this.spin = 0; this.spinV = 0; this.zz = []; this.cool = 3; this.busy = false; this.typing = 0; this.away = false; this.shake = 0; this.air = 0; this.focus = null; this.stars = 0; this.ax = 0; this.ay = 0; this.pvx = 0; this.pvy = 0; }
  get s() { return this.q / VIEW_UNITS; }
  setPose(n, pt) { if (n !== this.pose) this.pt = 0; this.pose = n; if (pt != null) this.pt = pt; }
  run(gen, busy = false) { this.focus = null; this.carry = null; this.script = gen; this.busy = busy; }
  stop() { if (this.carry) this.release(0); this.script = null; this.busy = false; this.focus = null; this.air = 0; this.tilt = 0; }
  ledge() { return this.on && this.w.ledges.get(this.on); }

  // --- hareket parçaları ---
  *wait(s, pose, f) { let t = 0; if (pose) this.setPose(pose); while (t < s) { const dt = yield; t += dt; if (f) f(t, dt); } }
  *hop(tx, ty, on, prep = .20) { // çömelir, patlar, yay çizer, ezilerek iner
    this.dir = tx() >= this.x ? 1 : -1; if (Math.sign(this.rig.face) !== this.dir) yield* this.wait(.12); yield* this.wait(prep, 'crouch'); this.rig.squash(-5.5); if (this.on) this.w.puff(this.x, this.y, 5, -this.dir * 60, -50); const x0 = this.x, y0 = this.y; this.leave();
    const d = Math.hypot(tx() - x0, ty() - y0), T = clamp(d / 1450 + .10, .28, .80), up = clamp(d * .20, 26, 150) + Math.max(0, y0 - ty()) * .10; let t = 0; this.setPose('leap');
    while (t < T) { const dt = yield; t += dt; const k = Math.min(1, t / T); this.pk = k; const ox = this.x, oy = this.y; this.x = x0 + (tx() - x0) * k; this.y = y0 + (ty() - y0) * k - 4 * k * (1 - k) * up; const vx = Math.abs(this.x - ox), vy = oy - this.y; this.tilt = clamp(Math.atan2(vy, Math.max(vx, 2)) * .75, -.95, .95); }
    this.tilt = 0; if (on) this.land(on); yield* this.touch(d); }
  *touch(d = 200) { this.rig.squash(clamp(d / 60, 3, 9)); if (this.on) this.w.puff(this.x, this.y, 7 + d / 40 | 0, 0, -70); yield* this.wait(.26, 'land'); }
  land(id) { this.on = id; const l = this.ledge(); if (l) this.dx = this.x - l.x; }
  leave() { this.on = null; }
  gait(v, dt, g) { const u = Math.abs(v) / this.s; g = g || (u < 3.4 ? 'walk' : u < 7.5 ? 'trot' : 'run'); this.gv = u; this.phase += Math.min(5.6, u / strideOf(g, u)) * dt; this.setPose(g); }
  *walk(tx, speed = 135, g, near = 4) { let l, v = 0; while ((l = this.ledge())) { const dt = yield, goal = clamp(typeof tx === 'function' ? tx() : tx, l.x + 14, l.x + l.w - 14), d = goal - this.x; if (Math.abs(d) < near) break; this.dir = Math.sign(d); const turned = clamp(this.rig.face * this.dir, 0, 1), want = Math.sign(d) * Math.min(speed, Math.sqrt(Math.abs(d) * 900) + 18) * turned; v += (want - v) * Math.min(1, dt * 9); this.dx += v * dt; if (turned < .3) this.setPose('stand'); else this.gait(v, dt, g); this.w.take(l, this.x, .25, 1); if (Math.abs(v) > 300 && Math.random() < dt * 22) this.w.puff(this.x - this.dir * 20, l.y - 4, 1, -v * .25, -80); if (!this.w.vis(l, l.x + this.dx)) break; } }

  // --- yer seçimi ---
  spots() { const r = []; for (const l of this.w.ledges.values()) for (const [a, b] of l.segs) if (b - a > 130 && (l.ground || l.y > this.q * .55)) r.push({ l, a: a + 36, b: b - 36, y: l.y }); return r; }
  spotNear(x, y, avoid) { let best = null, bs = 1e9; for (const s of this.spots()) { const px = clamp(x + rnd(-160, 160), s.a, s.b), d = Math.hypot(px - x, (s.y - y) * 1.2) - this.w.hAt(s.l, px) * 9 + (avoid && Math.hypot(px - x, s.y - y) < 170 ? 700 : 0) + rnd(0, 120); if (d < bs) { bs = d; best = { l: s.l, x: px }; } } return best; }
  *goTo(sp, speed) { const l = sp.l, off = sp.x - l.x; if (this.on === l.id && this.w.vis(l, sp.x)) { yield* this.walk(() => l.x + off, speed || (Math.abs(sp.x - this.x) > 260 ? 430 : 150)); return this.on === l.id; }
    yield* this.hop(() => l.x + off, () => l.y - this.lift(l, l.x + off), l.id); return this.on === l.id; }
  lift(l, x) { return this.q * .034 + Math.max(0, this.w.hAt(l, x) * .5 - 3); }
  freeSide(l, x, gap) { const a = x - gap, b = x + gap, ok = p => p > l.x + 16 && p < l.x + l.w - 16 && this.w.vis(l, p); const near = Math.abs(this.x - a) < Math.abs(this.x - b) ? a : b, far = near === a ? b : a; return ok(near) ? near : ok(far) ? far : clamp(near, l.x + 16, l.x + l.w - 16); }

  // --- karda oyunlar ---
  *arc(to, up, T) { const x0 = this.dx; let t = 0; this.rig.squash(-5); this.setPose('leap'); while (t < T) { const dt = yield; t += dt; if (!this.ledge()) return false; const k = Math.min(1, t / T); this.pk = k; this.dx = x0 + (to() - x0) * k; const v = 4 * up * (1 - 2 * k); this.air = 4 * k * (1 - k) * up; this.tilt = clamp(Math.atan2(v, Math.abs(to() - x0) + 1) * .9, -1, 1); } this.air = 0; return true; }
  *pounce() { yield* this.wait(rnd(.9, 1.5), 'wiggle'); const l = this.ledge(); if (!l) return; const off = clamp(this.x + this.dir * rnd(52, 96), l.x + 20, l.x + l.w - 20) - l.x; if (!(yield* this.arc(() => off, 58, .40))) return; this.tilt = 0;
    this.w.take(l, this.x + this.dir * 14, 9, 7); this.w.puff(this.x + this.dir * 22, l.y - 6, 26, 0, -150, false, 130); this.rig.squash(5); yield* this.wait(rnd(.9, 1.3), 'dive'); this.w.puff(this.x + this.dir * 20, l.y - 8, 12, 0, -170); this.snowOnHead = 1.4; yield* this.wait(.75, 'watch'); this.w.puff(this.x + this.dir * 14, this.y - this.q * .38, 9, 0, -90, false, 150); this.snowOnHead = Math.min(this.snowOnHead, .25); yield* this.wait(.8, 'shake'); yield* this.wait(.5, 'content'); }
  *dig() { yield* this.wait(rnd(1.4, 2.4), 'dig', (t, dt) => { const l = this.ledge(); if (l && Math.random() < dt * 26) { this.w.take(l, this.x + this.dir * 24, .9, 3); this.w.puff(this.x + this.dir * 6, l.y - 8, 2, -this.dir * 210, -200, false, 50); } }); yield* this.wait(.9, 'watch'); }
  *rollAbout() { this.rig.squash(3); yield* this.wait(rnd(2.2, 3.4), 'roll', (t, dt) => { const l = this.ledge(); if (l) { this.dx += Math.cos(t * 2.6) * 22 * dt; if (Math.random() < dt * 9) this.w.puff(this.x + rnd(-30, 30), l.y - 5, 1); } }); yield* this.wait(.8, 'shake'); }
  *catchFlakes() { yield* this.wait(rnd(.9, 1.6), 'look'); yield* this.wait(rnd(1.3, 2.3), 'swat'); }
  *slideRun() { const l = this.ledge(); if (!l) return; const m = l.x + l.w / 2; this.dir = Math.abs(this.x - m) > l.w * .15 ? Math.sign(m - this.x) || 1 : this.dir; yield* this.walk(this.x + this.dir * 120, 430); if (!this.ledge()) return; let v = this.dir * 560; this.setPose('slide'); this.rig.squash(4); while (Math.abs(v) > 45 && this.ledge()) { const dt = yield, nx = this.dx + v * dt; if (nx < 30 || nx > l.w - 30 || !this.w.vis(l, l.x + nx)) break; this.dx = nx; v *= 1 - 1.7 * dt; this.w.take(l, this.x + this.dir * 16, .8, 3); if (Math.random() < dt * Math.abs(v) * .08) this.w.puff(this.x + this.dir * 26, l.y - 5, 1, v * .3, -90); } yield* this.wait(.5, 'happy'); yield* this.wait(.7, 'shake'); }
  strike(b, v) { if (!this.w.balls.includes(b) || !b.on) return; b.vx += this.dir * v; this.w.puff(b.x, b.y, 6, this.dir * 60); }
  *batBall(b) { const w = this.w, has = () => w.balls.includes(b) && b.on; if (!has()) return; const l = w.ledges.get(b.on); if (!l) return; this.focus = b;
    if (!(yield* this.goTo({ l, x: this.freeSide(l, b.x, b.r + this.q * .62) }))) return; if (!has()) return; this.dir = Math.sign(b.x - this.x) || 1; yield* this.walk(() => b.x - this.dir * (b.r + this.q * .42), 62, 'creep', 8); yield* this.wait(rnd(.7, 1.2), 'wiggle'); if (!has() || !this.ledge()) return;
    const off = () => b.x - Math.sign(b.x - this.x || this.dir) * (b.r + this.q * .20) - l.x; if (!(yield* this.arc(off, 34, .26))) return; this.tilt = 0; this.rig.squash(4); this.strike(b, rnd(260, 420)); yield* this.wait(.2, 'land');
    for (let i = 0; i < 3 && has() && Math.random() < .75; i++) { yield* this.walk(() => b.x - Math.sign(b.x - this.x) * (b.r + this.q * .23), 420, null, 12); if (!has() || !this.ledge()) return; this.dir = Math.sign(b.x - this.x) || 1; this.setPose('bat', 0); yield* this.wait(.14); this.strike(b, rnd(170, 330)); yield* this.wait(.34); } yield* this.wait(.9, 'content'); }
  // Kardan adama sinsice yaklaşır, kafasını kapıp yere yuvarlanır, sonra bir şey olmamış gibi oturur
  *attack(man) { const w = this.w, l = this.ledge(), ok = () => w.stacks.includes(man) && man.on && man.balls.length > 2 && !(w.held && w.held.o === man); if (!l || man.on !== l.id) return; const topY = () => man.balls.reduce((a, r) => a + r * 1.72, 0) - man.balls[2] * .86; this.focus = { x: man.x, y: man.y - topY() };
    yield* this.goTo({ l, x: this.freeSide(l, man.x, this.q * 1.15) }); if (!ok() || !this.ledge()) return; this.dir = Math.sign(man.x - this.x) || 1; yield* this.walk(() => man.x - this.dir * this.q * .80, 46, 'creep', 5); yield* this.wait(1.35, 'wiggle'); if (!ok() || !this.ledge()) return;
    const d = this.dir, H = topY(), x0 = this.dx, x1 = man.dx - d * this.q * .16, x2 = clamp(man.dx + d * (man.balls[0] + this.q * .42), 24, l.w - 24), y1 = Math.max(10, H - this.q * .30); this.rig.squash(-7); this.setPose('leap'); let t = 0; while (t < .20) { t += yield; if (!this.ledge()) return; const k = Math.min(1, t / .20), e = 1 - (1 - k) * (1 - k); this.pk = k * .85; this.dx = x0 + (x1 - x0) * k; this.air = y1 * e; this.tilt = .75 * (1 - k); }
    if (ok()) { const h = w.behead(man); this.carry = h; man.wobv += d * 6; w.puff(man.x, man.y - H, 14, d * 90, -60); }
    this.setPose('hug'); t = 0; while (t < .30) { t += yield; if (!this.ledge()) return this.release(0); const k = Math.min(1, t / .30); this.dx = x1 + (x2 - x1) * k; this.air = y1 * (1 - k * k); this.tilt = -k * (1 - k) * 2; } this.air = 0; this.tilt = 0; this.rig.squash(8); w.puff(this.x, l.y - 6, 22, d * 60, -120, false, 120); this.focus = null;
    yield* this.wait(rnd(2.6, 3.6), 'hug', (q, dt) => { if (Math.random() < dt * 7) w.puff(this.x + rnd(-20, 20), l.y - 8, 1); }); this.release(d * rnd(60, 150)); yield* this.wait(.75, 'shake'); this.dir = -this.dir; yield* this.wait(1.3, 'sit'); yield* this.wait(1.4, 'content'); }
  carryPos() { const a = this.rig.joint(7), b = this.rig.joint(8), h = this.rig.joint(1); return [this.x + ((a[0] + b[0]) * .35 + h[0] * .3) * this.s, this.y - ((a[1] + b[1]) * .35 + h[1] * .3 + .10) * this.s]; }
  release(vx) { const c = this.carry; if (!c) return; this.carry = null; const [x, y] = this.carryPos(); this.w.balls.push({ x, y, r: c.r, rot: 0, seed: c.seed, items: c.items, vx, vy: -160, on: null, safe: true }); }
  // Sen kartopu yuvarlarken yanına gelir ve işi izler
  *supervise() { const w = this.w; let still = 0, last = null; while (still < 1.6) { const h = w.held, o = h && h.k === 'ball' ? h.o : null; if (o) { still = 0; last = o; } else still += yield; if (!last) return; this.focus = { x: last.x, y: last.y }; const u = w.ledgeUnder(clamp(last.x, 2, w.W - 2), last.y - 30, w.H); if (!u || u.l.segs.every(s => s[1] - s[0] < 130)) { yield; continue; }
      const gap = Math.max(last.r, 22) + this.q * .36, d = Math.abs(this.x - last.x); if (this.on !== u.l.id) { yield* this.goTo({ l: u.l, x: this.freeSide(u.l, last.x, gap) }); this.setPose('watch'); } else if (d > gap + 60 || d < gap - 26) { const l = u.l; yield* this.walk(this.freeSide(l, last.x, gap + 10), clamp(d * 1.6, 130, 460), null, 10); } else { this.setPose('watch'); this.dir = Math.sign(last.x - this.x) || 1; yield; } } }
  *approve() { if (this.on) { this.dir = Math.sign((this.focusX ?? this.x) - this.x) || this.dir; } yield* this.wait(1.1, 'content'); }

  *play(sp) { this.playT = 0; if (!(yield* this.goTo(sp))) return; let last; const n = this.mode === 'serbest' ? 5 : 3 + (Math.random() * 2 | 0);
    for (let i = 0; i < n && this.ledge(); i++) { const l = this.ledge(), h = this.w.hAt(l, this.x), ball = this.w.balls.find(b => b.on === l.id && Math.abs(b.x - this.x) < 500 && b.r > 8), man = this.w.stacks.find(s => s.on === l.id && s.balls.length > 2 && this.w.vis(l, s.x));
      const o = ['catchFlakes', 'stroll', 'act']; if (h > 4) o.push('pounce', 'pounce', 'dig', 'rollAbout'); if (l.w > 380 && h > 3) o.push('slideRun'); if (ball) o.push('ball', 'ball', 'ball'); if (man) { o.push('man'); if (this.attackOk && man.age > 14) o.push('attack', 'attack'); } let a = pickOf(o); if (a === last) a = pickOf(o); last = a;
      if (a === 'ball') yield* this.batBall(ball); else if (a === 'attack') yield* this.attack(man); else if (a === 'man') { yield* this.walk(this.freeSide(l, man.x, man.balls[0] + this.q * .27), 150); this.dir = Math.sign(man.x - this.x) || 1; yield* this.wait(2.6, 'content'); } else if (a === 'stroll') yield* this.walk(this.x + rnd(80, 210) * pickOf([-1, 1]), 125); else if (a === 'act') yield* this.act(); else yield* this[a](); this.focus = null; yield* this.wait(rnd(.5, 1.5), 'sit'); }
    if (this.idle > 28 || this.mode === 'serbest' && Math.random() < .3) yield* this.nap(); }
  *act() { const a = pickOf(['groom', 'scratch', 'yawn', 'stretch', 'loaf', 'look']); yield* this.wait({ groom: 3.4, scratch: 1.3, yawn: 1.65, stretch: 1.85, loaf: rnd(3, 6), look: 1.4 }[a], a); }
  *nap() { yield* this.wait(1.65, 'yawn'); for (let i = 0; i < 2; i++) { this.dir = -this.dir; yield* this.wait(.34, 'stand'); } yield* this.wait(.9, 'loaf'); this.setPose('sleep'); let t = 0; const i0 = this.idle; while (this.idle >= Math.min(i0, 1) || this.mode === 'serbest' && t < 25) t += yield; yield* this.wake(); }
  *wake() { this.zz = []; yield* this.wait(.45, 'loaf'); yield* this.wait(1.8, 'stretch'); }
  *home() { const c = this.cur; yield* this.hop(() => c.x + this.side * this.q * .30, () => Math.min(c.y + this.q * .24, this.w.groundY)); this.idle = 0; }
  *rest() { const sp = this.spotNear(this.cur.x, this.cur.y, true); this.away = true; if (sp) yield* this.goTo(sp); while (this.typing > 0) yield* this.wait(rnd(2, 4), pickOf(['sit', 'loaf', 'sit', 'groom'])); yield* this.wait(.8, 'sit'); this.away = false; }
  *dizzy() { yield* this.wait(.95, 'stagger'); this.rig.squash(4); yield* this.wait(2.1, 'flat'); yield* this.wait(.35, 'crouch'); yield* this.wait(.85, 'shake'); }
  *cheer(s) { const l = this.w.ledges.get(s.on); this.focus = { x: s.x, y: s.y - 60 }; if (l) { yield* this.goTo({ l, x: this.freeSide(l, s.x, s.balls[0] + this.q * .27) }); this.dir = Math.sign(s.x - this.x) || 1; } yield* this.wait(3, 'happy'); }
  *chase(b) { this.focus = b; yield* this.wait(.22, 'watch'); yield* this.batBall(b); }
  *fall() { this.setPose('fall'); let v = 0; const w = this.w; while (true) { const dt = yield, y0 = this.y; v = Math.min(1500, v + 2000 * dt); this.y += v * dt; const u = w.ledgeUnder(this.x, y0, this.y + 4); if (u || this.y >= w.groundY) { this.land(u ? u.l.id : 'ground'); break; } } yield* this.touch(v * .5); yield* this.wait(.8, 'shake'); yield* this.wait(1, 'sit'); }
  *tumble() { while (Math.abs(this.spinV) > 3.2) { const dt = yield; this.setPose('tuck'); this.spin += this.spinV * dt; this.spinV *= 1 - 1.5 * dt; } const to = Math.round(this.spin / TAU) * TAU; let k = 0; const s0 = this.spin; while (k < 1) { k += (yield) / .16; this.spin = s0 + (to - s0) * ease(k); } this.spin = 0; this.spinV = 0; this.rig.squash(5); yield* this.wait(.24, 'land'); }
  *clean() { const ls = [...this.w.ledges.values()].filter(l => l.segs.length).sort((a, b) => a.y - b.y).slice(-7);
    for (const l of ls) for (const [a, b] of l.segs) { if (b - a < 90 || !this.w.ledges.has(l.id)) continue; const flip = Math.abs(b - this.x) < Math.abs(a - this.x), A = flip ? b - 18 : a + 18, B = flip ? a + 18 : b - 18, dir = Math.sign(B - A); if (!(yield* this.goTo({ l, x: A }))) continue; this.dir = dir; yield* this.wait(.35, 'wiggle'); this.setPose('slide'); let v = 200;
      while (this.ledge() && (B - this.x) * dir > 6) { const dt = yield; v = Math.min(1150, v + 1500 * dt); this.dx += dir * v * dt; this.dir = dir; for (let k = -2; k < 4; k++) this.w.take(l, this.x + dir * k * 14, 40, 5); if (Math.random() < dt * 90) this.w.puff(this.x + dir * 34, l.y - 6, 2, dir * v * .45, -210, false, 70); for (const o of this.w.balls) if (o.on === l.id && Math.abs(o.x - this.x) < 40) o.vx = dir * v * 1.2; } }
    yield* this.wait(.8, 'shake'); yield* this.wait(1.4, 'happy'); }

  // --- ana döngü ---
  event(e) { const free = this.mode !== 'yanimda' && !(this.typing > 0); if (e.type === 'stack' || e.type === 'snowman') { if (!this.busy || this.watching) { this.watching = false; this.focusX = e.s.x; this.run(e.type === 'stack' ? this.approve() : free ? this.cheer(e.s) : this.wait(2.5, 'happy'), true); } return; } if (this.busy) return; if (e.type === 'land' && e.thrown && free) this.run(this.chase(e.b), true); }
  click() { if (this.busy || this.typing > 0 || this.on || this.script && this.pose !== 'groom' && this.pose !== 'loaf') return; const c = this.cur, dx = c.x - this.x, dy = this.y - c.y; if (Math.hypot(dx, dy) > this.q * .85) return; this.dir = dx < 0 ? -1 : 1; this.aim = [clamp(Math.abs(dx) / this.s / .82, .72, 1.12), clamp(dy / this.s, .16, .95)]; this.setPose('paw', 0); this.run(this.wait(.66)); }
  wheel(d) { if (this.busy || this.on || this.script && this.pose !== 'tuck' && this.pose !== 'land') return; this.spinV = clamp(this.spinV - Math.sign(d) * 5.5, -15, 15); if (Math.abs(this.spinV) > 3.2 && this.pose !== 'tuck') this.run(this.tumble()); }
  update(dt, cur) {
    const w = this.w; this.t += dt; this.pt += dt; this.cool -= dt; const px = this.x, py = this.y; this.cur = cur;
    if (cur.moved > .5) { this.idle = 0; this.recall += cur.moved; } else this.idle += dt; this.recall = Math.max(0, this.recall - dt * 260);
    // sallama: yalnızca aralıksız ve geniş ileri geri hareket sayılır; süre dolunca başı döner
    const sg = Math.sign(cur.dx); if (sg && sg !== this.lastS) { if (Math.abs(this.revd || 0) > 60) this.revT = this.t; this.revd = 0; this.lastS = sg; } this.revd = (this.revd || 0) + cur.dx; if (this.t - (this.revT ?? -9) < .40 && !w.held) this.shake += dt; else this.shake = Math.max(0, this.shake - dt * 2);
    if (this.shake > DIZZY_AFTER && !this.busy && !this.on) { this.shake = 0; this.revT = -9; this.run(this.dizzy(), true); }
    if (cur.typing) this.typing = 3.5; else this.typing -= dt; if (this.typing > 0 && cur.typing && !this.busy && !this.away && !this.on && this.mode !== 'serbest') this.run(this.rest());
    if (w.held && w.held.k === 'ball' && w.held.t > .3 && !this.busy && this.mode !== 'yanimda' && !(this.typing > 0)) { this.run(this.supervise(), true); this.watching = true; }
    if (this.on) { const l = this.ledge(); if (!l || !w.vis(l, l.x + this.dx)) { if (this.carry) this.release(0); this.leave(); this.away = false; this.air = 0; this.tilt = 0; this.run(this.fall(), true); } }
    if (this.script) { const r = this.script.next(dt); if (r.done) { this.stop(); this.watching = false; this.away = false; this.cool = this.mode === 'serbest' ? rnd(1, 4) : rnd(5, 12); } }
    const auto = this.mode === 'oyuncu'; if (this.on && auto && !this.busy && !this.away && this.recall > 900 && this.pose !== 'leap') { this.recall = 0; this.run(this.home()); }
    if (!this.script) {
      if (this.on && this.mode === 'yanimda') this.run(this.home());
      else if ((this.mode === 'serbest' || auto && this.idle > 5) && this.cool < 0 && !w.held) { const sp = this.mode === 'serbest' ? (s => s && { l: s.l, x: rnd(s.a, s.b) })(pickOf(this.spots())) : this.spotNear(cur.x, cur.y); if (sp) this.run(this.play(sp)); }
      else if (!this.on && this.mode !== 'serbest') this.follow(dt, cur); else if (this.on && this.recall > 500 && this.mode !== 'serbest') this.run(this.home()); else if (this.pose !== 'sleep') this.setPose('sit'); }
    else if (this.pose === 'tuck') this.chaseCursor(dt, cur);
    const l = this.ledge(); if (l) { this.x = l.x + this.dx; this.y = l.y - this.lift(l, this.x) - this.air; }
    this.x = clamp(this.x, 10, w.W - 10); this.y = clamp(this.y, 30, w.groundY + 2);
    // ivme: kafa, kulak, kuyruk ve atkı bunun arkasından savrulur
    const f = Math.min(1, dt * 16), ox = this.pvx, oy = this.pvy; this.pvx += ((this.x - px) / dt - this.pvx) * f; this.pvy += ((this.y - py) / dt - this.pvy) * f; const e = Math.min(1, dt * 14); this.ax += ((this.pvx - ox) / dt / this.s * this.dir - this.ax) * e; this.ay += (-(this.pvy - oy) / dt / this.s - this.ay) * e;
    const F = this.focus || (w.held ? w.held.o : null) || cur, headY = this.y - this.q * .33; let look = [clamp((F.x - this.x) / 210, -1, 1), clamp((headY - F.y) / 190, -1, 1)]; if (F === cur && this.idle > 4) { if ((this.gt = (this.gt || 0) - dt) < 0) { this.gt = rnd(1.2, 3.5); this.gl = Math.random() < .4 ? null : [rnd(-1, 1), rnd(-.3, .7)]; } if (this.gl) look = this.gl; }
    const wooz = clamp((this.shake - .9) / (DIZZY_AFTER - .9), 0, 1), cont = ['sit', 'sleep', 'stand', 'watch', 'content', 'loaf'].includes(this.pose);
    this.rig.update(dt, { clip: this.pose, t: cont ? this.t : this.pt, time: this.t, ph: this.phase, v: this.gv, k: this.pose === 'leap' ? this.pk : 0, aim: this.aim, dir: this.dir, look, accel: [clamp(this.ax, -60, 60), clamp(this.ay, -60, 60)], vx: clamp(this.pvx * this.dir / this.s, -9, 9), tilt: this.tilt + this.spin, full: this.pose === 'tuck' || this.spin !== 0, wooz }); this.snowOnHead = Math.max(0, (this.snowOnHead || 0) - dt);
    this.stars += ((this.rig.mode === 1 ? 1 : 0) - this.stars) * Math.min(1, dt * 6);
    if (this.pose === 'sleep' && this.pt > 1) { this.zt = (this.zt || 0) - dt; if (this.zt < 0) { this.zt = 1.5; this.zz.push({ t: 0, s: rnd(.8, 1.2) }); } } for (const z of this.zz) z.t += dt; this.zz = this.zz.filter(z => z.t < 2.4);
  }
  // İmlece yumuşakça yetişir: küçük kıpırtılarda yalnızca bakar, uzaklaşınca kalkıp koşar
  chaseCursor(dt, c) {
    const q = this.q, g = this.moving ? .02 : .14; if (this.x < c.x - q * g) this.side = -1; else if (this.x > c.x + q * g) this.side = 1; if (c.x < q * .4) this.side = 1; if (c.x > this.w.W - q * .4) this.side = -1;
    const tx = c.x + this.side * q * .32, ty = Math.min(c.y + q * .26, this.w.groundY), dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy); if (d > q * .20) this.moving = true; if (d < 3) this.moving = false; if (!this.moving) { this.vx *= Math.exp(-dt * 14); this.vy *= Math.exp(-dt * 14); } else { // kritik sönümlü takip
      const W = 7.5 + clamp(d / 260, 0, 1) * 4.5, ax = W * W * dx - 2 * W * this.vx, ay = W * W * dy - 2 * W * this.vy; this.vx += ax * dt; this.vy += ay * dt; } this.x += this.vx * dt; this.y += this.vy * dt; }
  follow(dt, c) {
    this.chaseCursor(dt, c); const v = Math.hypot(this.vx, this.vy); const asleep = this.pose === 'sleep' || this.pose === 'loaf' && this.pt > .5 && this.idle > 30;
    if (asleep && this.idle < .5) { this.zz = []; this.run(this.wait(.22, 'crouch')); return; }
    if (v > 34 && (this.moving || v > 90)) { if (Math.abs(this.vx) > 40) this.dir = Math.sign(this.vx); this.gait(v, dt); this.tilt += (clamp(-this.vy / 1300, -.55, .55) - this.tilt) * Math.min(1, dt * 10); this.w0 = v; }
    else { this.tilt *= Math.exp(-dt * 12); if ((this.w0 || 0) > 420) { this.rig.squash(2.5); } this.w0 = 0; if (Math.abs(c.x - this.x) > this.q * .08) this.dir = c.x < this.x ? -1 : 1; if (this.idle > 42) { if (this.pose !== 'sleep') this.run(this.nap()); } else if (this.idle > 9 && this.cool < 0 && this.mode === 'yanimda') { this.run(this.act()); } else if (this.idle > 1.1) this.setPose('sit'); else this.setPose('stand'); } }

  draw(g, gl, coat, dpr) {
    const q = this.q, x = this.x, y = this.y, l = this.ledge(), s = this.s, img = (gl.resize(Math.min(720, Math.round(q * dpr * 1.5))), gl.draw(this.rig, coat, this.t));
    if (!l && this.pose !== 'leap' && this.pose !== 'fall') { const k = this.pose === 'tuck' ? .8 : 1; g.fillStyle = 'rgba(25,35,60,.16)'; g.beginPath(); g.ellipse(x, y, q * .20 * k, q * .035, 0, 0, 6.3); g.fill(); }
    g.save(); if (l) { g.beginPath(); g.rect(x - q, 0, q * 2, l.y + 1); g.clip(); } // patiler pencerenin içine taşmasın
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(img, x - q / 2, y - q * (1 - FOOT / VIEW_UNITS), q, q);
    const P = v => { const p = this.rig.headPoint(v); return [x + p[0] * s, y - p[1] * s, p[2]]; }, noWh = ['roll', 'dive', 'hug', 'flat', 'tuck'].includes(this.pose) || this.spin;
    if (!noWh) { g.lineCap = 'round'; g.lineWidth = Math.max(.6, q / 260); for (const c of ['rgba(60,50,60,.30)', 'rgba(255,255,255,.85)']) { g.strokeStyle = c; for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const a = P([d * .23, -.125 - i * .03, .37]), b = P([d * (.60 - i * .04), -.05 - i * .075, .24]); if (a[2] < .15) continue; const o = c[5] === '6' ? .6 : 0; g.beginPath(); g.moveTo(a[0], a[1] + o); g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1.5 + o, b[0], b[1] + o); g.stroke(); } } }
    if (this.snowOnHead > 0) { const p = P([0, .36, .06]); g.globalAlpha = Math.min(1, this.snowOnHead * 4); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(p[0], p[1] - 1, q * .068, q * .034, 0, 0, 6.3); g.ellipse(p[0] - q * .02, p[1] - q * .018, q * .04, q * .03, 0, 0, 6.3); g.fill(); g.globalAlpha = 1; }
    if (this.carry) { const [cx, cy] = this.carryPos(); drawHead(g, cx, cy, this.carry.r, this.carry.items, this.dir * (.35 + Math.sin(this.pt * 9) * .08), this.carry.seed); }
    g.restore(); if (l && !(this.air > 4)) this.w.drawLedge(g, l, .42, x - q * .42, x + q * .42);
    if (this.stars > .05) { const top = P([0, 0, 0]); for (let i = 0; i < 5; i++) { const a = this.t * 4 + i * 1.257, X = top[0] + Math.cos(a) * q * .17, Y = top[1] - q * .19 + Math.sin(a) * q * .05; flake(g, X, Y, q * .026 * (1 + .25 * Math.sin(a)) * this.stars, a); } }
    const top = P([0, .62, 0]); for (const z of this.zz) { const k = z.t / 2.4; g.globalAlpha = Math.sin(k * Math.PI); g.font = `700 ${q * (.06 + k * .05) * z.s}px "Segoe UI",system-ui`; g.lineWidth = 3; g.strokeStyle = 'rgba(70,95,150,.75)'; g.fillStyle = '#fff'; const X = top[0] + q * .06 + Math.sin(z.t * 3) * 5, Y = top[1] + q * .05 - k * q * .24; g.strokeText('z', X, Y); g.fillText('z', X, Y); g.globalAlpha = 1; }
  }
}
function flake(g, x, y, r, a) { for (const [w, c] of [[r * .75, 'rgba(70,100,160,.55)'], [r * .36, '#fff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < 3; i++) { const b = a + i * 1.047; g.moveTo(x - Math.cos(b) * r, y - Math.sin(b) * r); g.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); } g.stroke(); } }
