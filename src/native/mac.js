// macOS: pencere konumları CGWindowList ile, girdi sayaçları CGEventSource ile okunur.
// Ses düzeyi CoreAudio'dan okunur; değişince hayvan ses çıkarır.
// Pencere başlığı ya da tuş içeriği okunmadığı için ekran kaydı/erişilebilirlik izni istenmez.
const koffi = require('koffi');
const cg = koffi.load('/System/Library/Frameworks/CoreGraphics.framework/CoreGraphics'), cf = koffi.load('/System/Library/Frameworks/CoreFoundation.framework/CoreFoundation');
koffi.struct('CGRect', { x: 'double', y: 'double', w: 'double', h: 'double' });
const f = {
  list: cg.func('void *CGWindowListCopyWindowInfo(uint32 o, uint32 r)'), rect: cg.func('bool CGRectMakeWithDictionaryRepresentation(void *d, _Out_ CGRect *r)'), cnt: cg.func('uint32 CGEventSourceCounterForEventType(int32 s, uint32 t)'), btn: cg.func('bool CGEventSourceButtonState(int32 s, uint32 b)'),
  n: cf.func('long CFArrayGetCount(void *a)'), at: cf.func('void *CFArrayGetValueAtIndex(void *a, long i)'), get: cf.func('void *CFDictionaryGetValue(void *d, void *k)'), num: cf.func('bool CFNumberGetValue(void *n, long t, _Out_ double *v)'), str: cf.func('void *CFStringCreateWithCString(void *a, const char *s, uint32 e)'), rel: cf.func('void CFRelease(void *o)'),
};
const K = {}; for (const k of ['Bounds', 'Layer', 'Number', 'Alpha', 'OwnerPID']) K[k] = f.str(null, 'kCGWindow' + k, 0x08000100);
const num = (d, k) => { const v = f.get(d, k), o = [0]; if (v) f.num(v, 13, o); return o[0]; };
exports.physical = false;
exports.windows = (own, pid) => { const a = f.list(1 | 16, 0), out = []; if (!a) return out; const n = f.n(a);
  for (let i = 0; i < n; i++) { const d = f.at(a, i); if (num(d, K.Layer) !== 0 || num(d, K.Alpha) < .1) continue; const id = num(d, K.Number); if (own.has(id)) continue; const r = {}, b = f.get(d, K.Bounds); if (!b || !f.rect(b, r) || r.w < 160 || r.h < 90) continue; out.push({ id, x: r.x, y: r.y, w: r.w, h: r.h }); }
  f.rel(a); return out; };
exports.foreground = () => null;
exports.hook = () => true;
// İmleci arka plandaki uygulamadan gizlemek özel bir pencere sunucusu ayarı ister. Uygulama kapanınca macOS imleci kendisi geri getirir.
let hidden = false, cid = 0; const H = (() => { try { const c = { conn: cg.func('int CGSMainConnectionID()'), prop: cg.func('int CGSSetConnectionProperty(int a, int b, void *k, void *v)'), hide: cg.func('int CGDisplayHideCursor(uint32 d)'), show: cg.func('int CGDisplayShowCursor(uint32 d)'), main: cg.func('uint32 CGMainDisplayID()'), tru: koffi.decode(cf.symbol('kCFBooleanTrue', 'void *'), 'void *') }; cid = c.conn(); c.prop(cid, cid, f.str(null, 'SetsCursorInBackground', 0x08000100), c.tru); return c; } catch (e) { console.log('imleç gizlenemiyor:', e.message); return null; } })();
exports.showCursor = () => { if (hidden) H.show(H.main()); hidden = false; return true; };
exports.hideCursor = () => { if (!H) return false; if (!hidden) H.hide(H.main()); hidden = true; return true; };
exports.cursorHidden = () => hidden; exports.covered = () => false;
let was = false, was2 = [false, false], volN = 0, volV = null; const vol = volume();
function volume() { try { const ca = koffi.load('/System/Library/Frameworks/CoreAudio.framework/CoreAudio'), c4 = s => Buffer.from(s).readUInt32BE(0); koffi.struct('AOPA', { s: 'uint32', c: 'uint32', e: 'uint32' }); const g = ca.func('int32 AudioObjectGetPropertyData(uint32 o, AOPA *a, uint32 qs, void *q, _Inout_ uint32 *n, _Out_ uint8 *d)'), b = Buffer.alloc(8), rd = (o, s, c, e = 0) => { const n = [4]; return g(o, { s: c4(s), c: c4(c), e }, 0, null, n, b) === 0; };
  return () => { if (!rd(1, 'dOut', 'glob')) return null; const d = b.readUInt32LE(0); let v = null; for (const [s, e] of [['vmvc', 0], ['volm', 0], ['volm', 1]]) if (rd(d, s, 'outp', e)) { v = b.readFloatLE(0); break; } const m = rd(d, 'mute', 'outp') ? b.readUInt32LE(0) : 0; return v === null ? null : m ? 0 : v; }; } catch (e) { console.log('ses düzeyi okunamıyor:', e.message); return () => null; } }
exports.volume = vol; const S = 1, c0 = { k: 0, w: 0 };
exports.input = () => { let b = -1, ve = 0; [1, 2].forEach((v, i) => { const d = f.btn(S, v); if (d && !was2[i]) b = i + 1; was2[i] = d; }); if (volN++ % 14 === 0) { const v = vol(); if (v !== null && volV !== null && Math.abs(v - volV) > .004) ve = v > volV ? 1 : -1; if (v !== null) volV = v; } const dn = f.btn(S, 0); if (dn && !was) b = 0; const k = f.cnt(S, 10), w = f.cnt(S, 22), o = { down: dn, clicks: b >= 0 ? 1 : 0, b, vol: ve, wheel: c0.w && w !== c0.w ? 1 : 0, key: c0.k && k !== c0.k ? 1 : 0 }; was = dn; c0.k = k; c0.w = w; return o; };
