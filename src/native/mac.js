// macOS: pencere konumları CGWindowList ile, girdi sayaçları CGEventSource ile okunur.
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
let was = false; const S = 1, c0 = { k: 0, w: 0 };
exports.input = () => { const dn = f.btn(S, 0), k = f.cnt(S, 10), w = f.cnt(S, 22), o = { down: dn, clicks: dn && !was ? 1 : 0, wheel: c0.w && w !== c0.w ? 1 : 0, key: c0.k && k !== c0.k ? 1 : 0 }; was = dn; c0.k = k; c0.w = w; return o; };
