import { CatGL, COATS } from './catgl.js'; import { World } from './world.js'; import { Brain } from './brain.js'; import { openWardrobe, closeWardrobe, wardrobeOpen } from './wardrobe.js';
const cv = document.getElementById('c'), g = cv.getContext('2d'), world = new World(), brain = new Brain(world), gl = new CatGL(300);
const K = window.karpati || (await import('./demo.js')).bridge;
let S = {}, dpr = 1, cur = { x: 400, y: 400, vx: 0, vy: 0, sp: 0, dx: 0, dy: 0, moved: 0, here: false, typing: false }, raw = { x: 400, y: 400 }, hot = false, dot = false, geo = null, wasHere = false, lastWin = 0, wardrobeFor = null;
const SIZES = { kucuk: 150, orta: 195, buyuk: 260 }, SNOW = { az: .45, orta: 1, cok: 2.1, kapali: 0 };
function resize() { dpr = window.devicePixelRatio || 1; cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr); world.resize(innerWidth, innerHeight, geo ? geo.groundY : innerHeight); }
K.onGeometry(d => { geo = d; resize(); }); addEventListener('resize', resize);
K.onSettings(s => { S = s; brain.q = SIZES[s.size] || 195; brain.mode = s.mode; brain.attackOk = s.attack !== false; brain.outline = s.outline !== false; brain.scarf = s.scarf !== false; brain.dog = !!COATS[s.coat]?.dog; world.o.snow = SNOW[s.snow] ?? 1; world.o.pile = SNOW[s.snow] === 0 ? 0 : s.pile; world.o.front = s.front; });
K.onWindows(w => { const n = performance.now(); world.setWindows(w, Math.max(.012, Math.min(.3, (n - lastWin) / 1000))); lastWin = n; });
K.onInput(i => { raw = i; if (i.here && !wasHere) { cur.x = i.x; cur.y = i.y; brain.stop(); brain.leave(); brain.x = i.x + 60; brain.y = i.y + 40; } wasHere = i.here; cur.here = i.here; cur.down = !!i.down; dot = !!i.dot; if (i.here && S.cat) { if (i.clicks && !wardrobeOpen(i.x, i.y)) brain.click(i.b || 0, i.x, i.y); if (i.vol) brain.volume(i.vol); if (i.wheel) brain.wheel(i.wheel); } cur.typing = !!i.typing; });
K.onCommand(c => { if (c === 'clean') brain.run(brain.clean(), true); if (c === 'melt') { world.stacks = []; world.balls = []; for (const l of world.ledges.values()) l.h.fill(0); closeWardrobe(); } if (c === 'call') { brain.stop(); brain.recall = 0; brain.run(brain.home()); } });
const setHot = v => { if (v !== hot) { hot = v; K.setHot(v); document.body.style.cursor = v ? 'grab' : 'default'; } };
addEventListener('pointerdown', e => { if (e.target !== cv) return; raw.x = e.clientX; raw.y = e.clientY; if (wardrobeOpen()) closeWardrobe(); if (e.button === 0 && world.grab(e.clientX, e.clientY)) { cur.x = e.clientX; cur.y = e.clientY; try { cv.setPointerCapture(e.pointerId); } catch {} document.body.style.cursor = 'grabbing'; } });
addEventListener('pointermove', e => { if (world.held) { raw.x = e.clientX; raw.y = e.clientY; } });
const up = () => { const h = world.drop(); if (!h) return; document.body.style.cursor = 'grab'; if (h.k === 'stack' && h.moved < 5) { wardrobeFor = h.o; openWardrobe(h.o, world); } }; addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', up);
let last = performance.now(), slow = 0; const stat = window.__stat = { frames: 0, ms: 0 };
export function step(dt) { const nx = raw.x, ny = raw.y; cur.dx = cur.here ? nx - cur.x : 0; cur.dy = cur.here ? ny - cur.y : 0; cur.moved = Math.hypot(cur.dx, cur.dy); cur.vx = cur.dx / dt; cur.vy = cur.dy / dt; cur.sp = cur.sp * .6 + Math.hypot(cur.vx, cur.vy) * .4; cur.x = cur.here ? nx : cur.x; cur.y = cur.here ? ny : cur.y;
  world.update(dt, cur); for (const e of world.events.splice(0)) if (S.cat) brain.event(e); if (S.cat && cur.here) brain.update(dt, cur);
  setHot(cur.here && S.play !== false && (!!world.held || wardrobeOpen(cur.x, cur.y) || !!world.pick(cur.x, cur.y))); }
export function paint() { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); world.draw(g); if (S.cat && cur.here) brain.draw(g, gl, S.coat, dpr); world.drawFront(g); if (dot && cur.here && !hot) drawDot(raw.x, raw.y); }
// Okun yerine geçen nokta: ortası tam tıklanan yer
function drawDot(x, y) { const r = Math.max(4, brain.q * .026) * (cur.down ? .8 : 1); g.beginPath(); g.arc(x, y, r + 2, 0, 7); g.fillStyle = '#fff'; g.shadowColor = 'rgba(20,30,60,.45)'; g.shadowBlur = 4 * dpr; g.fill(); g.shadowBlur = 0; g.shadowColor = 'transparent'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#1b2036'; g.fill(); }
function frame(n) { requestAnimationFrame(frame); const el = n - last; if (el < 1000 / (S.fps || 60) - 3) return; last = n; const a = performance.now(); step(Math.min(.05, Math.max(.004, el / 1000))); paint(); stat.frames++; stat.ms += performance.now() - a; }
window.__k = { world, brain, cur, step, paint }; K.ready(); if (!K.manual) requestAnimationFrame(frame);
