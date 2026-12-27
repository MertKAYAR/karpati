// Uygulama dışında (tarayıcıda) denemek için sahte masaüstü.
const q = new URLSearchParams(location.search); const cb = {};
document.body.style.background = 'linear-gradient(#26365f,#7f95c0 70%,#b9c7e2)';
const wins = [{ id: 1, x: 620, y: 300, w: 560, h: 330 }, { id: 2, x: 140, y: 420, w: 620, h: 300 }];
for (const w of wins) { const d = document.createElement('div'); d.style.cssText = `position:fixed;left:${w.x}px;top:${w.y}px;width:${w.w}px;height:${w.h}px;background:${w.id == 1 ? '#fdfdfd' : '#23262e'};border-radius:8px;box-shadow:0 10px 40px #0005`; document.body.prepend(d); }
const tb = document.createElement('div'); tb.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:48px;background:#1d2230'; document.body.prepend(tb);
const S = { cat: true, coat: q.get('coat') || 'zencefil', size: q.get('size') || 'orta', mode: q.get('mode') || 'oyuncu', snow: 'orta', pile: 1, front: false, play: true, attack: true, outline: true, scarf: q.get('atki') !== '0', fps: 60 };
export const bridge = { manual: q.has('manual'), onGeometry: f => cb.g = f, onSettings: f => cb.s = f, onWindows: f => cb.w = f, onInput: f => cb.i = f, onCommand: f => cb.c = f, setHot() {}, ready() { cb.g({ groundY: innerHeight - 48 }); cb.s(S); cb.w(wins); cb.i({ x: 700, y: 200, here: true }); addEventListener('pointermove', e => cb.i({ x: e.clientX, y: e.clientY, here: true })); addEventListener('pointerdown', e => cb.i({ x: e.clientX, y: e.clientY, here: true, clicks: 1 })); addEventListener('wheel', e => cb.i({ x: e.clientX, y: e.clientY, here: true, wheel: e.deltaY })); } };
window.__cb = cb;
