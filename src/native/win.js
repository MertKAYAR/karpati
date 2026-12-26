// Windows: pencere konumları, fare tuşu, tekerlek ve "yazıyor mu" bilgisi.
// Hangi tuşa basıldığı hiçbir zaman okunmaz; yalnızca son girdinin zamanına bakılır.
const koffi = require('koffi');
const u = koffi.load('user32.dll'), d = koffi.load('dwmapi.dll'), k = koffi.load('kernel32.dll');
const RECT = koffi.struct('RECT', { l: 'int32', t: 'int32', r: 'int32', b: 'int32' });
const LII = koffi.struct('LASTINPUTINFO', { cb: 'uint32', t: 'uint32' });
const RID = koffi.struct('RAWINPUTDEVICE', { page: 'uint16', usage: 'uint16', flags: 'uint32', hwnd: 'int64' });
const f = {
  top: u.func('int64 GetTopWindow(int64 h)'), next: u.func('int64 GetWindow(int64 h, uint32 c)'), vis: u.func('bool IsWindowVisible(int64 h)'), icon: u.func('bool IsIconic(int64 h)'),
  ex: u.func('int64 GetWindowLongPtrW(int64 h, int i)'), cls: u.func('int GetClassNameW(int64 h, _Out_ uint16 *s, int n)'), fg: u.func('int64 GetForegroundWindow()'), pid: u.func('uint32 GetWindowThreadProcessId(int64 h, _Out_ uint32 *p)'),
  attrR: d.func('long DwmGetWindowAttribute(int64 h, uint32 a, _Out_ RECT *r, uint32 n)'), attrI: d.func('__stdcall', 'DwmGetWindowAttribute', 'long', ['int64', 'uint32', koffi.out(koffi.pointer('uint32')), 'uint32']),
  key: u.func('int16 GetAsyncKeyState(int v)'), last: u.func('bool GetLastInputInfo(_Inout_ LASTINPUTINFO *p)'), reg: u.func('bool RegisterRawInputDevices(RAWINPUTDEVICE *d, uint32 n, uint32 s)'),
  raw: u.func('uint32 GetRawInputData(int64 h, uint32 c, _Out_ uint8 *b, _Inout_ uint32 *n, uint32 hs)'),
};
const SKIP = new Set(['Progman', 'WorkerW', 'Shell_TrayWnd', 'Shell_SecondaryTrayWnd', 'Windows.UI.Core.CoreWindow', 'XamlExplorerHostIslandWindow', 'TaskListThumbnailWnd', 'ForegroundStaging', 'tooltips_class32', 'NotifyIconOverflowWindow', 'TopLevelWindowForOverflowXamlIsland']);
const clsCache = new Map(); const buf = new Uint16Array(128);
function className(h) { let c = clsCache.get(h); if (c === undefined) { const n = f.cls(h, buf, 128); c = String.fromCharCode(...buf.subarray(0, n)); if (clsCache.size > 2000) clsCache.clear(); clsCache.set(h, c); } return c; }
exports.physical = true;
// Önden arkaya, fiziksel piksel
exports.windows = own => {
  const out = []; let h = f.top(0), n = 0; const r = {}, c = [0];
  while (h && n++ < 1500) { const w = h; h = f.next(h, 2);
    if (!f.vis(w) || f.icon(w) || own.has(Number(w))) continue; const ex = Number(f.ex(w, -20)); if (ex & 0x80 && !(ex & 0x40000) || (ex & 0x20 && ex & 0x80000)) continue;
    if (f.attrI(w, 14, c, 4) === 0 && c[0]) continue; if (SKIP.has(className(w))) continue; if (f.attrR(w, 9, r, 16) !== 0) continue;
    const W = r.r - r.l, H = r.b - r.t; if (W < 160 || H < 90) continue; out.push({ id: Number(w), x: r.l, y: r.t, w: W, h: H }); }
  return out;
};
exports.foreground = () => { const h = f.fg(); if (!h) return null; return { id: Number(h), shell: SKIP.has(className(h)) }; };
let wheel = 0, rawAt = 0, lastT = 0, was = false, lastMouse = 0; const li = { cb: 8, t: 0 };
exports.hook = win => { // yalnızca fare için ham girdi: tekerlek
  const hwnd = win.getNativeWindowHandle().readBigInt64LE(0), b = Buffer.alloc(64), n = [64];
  win.hookWindowMessage(0x00FF, (w, l) => { rawAt = Date.now(); n[0] = 64; if (f.raw(l.readBigInt64LE(0), 0x10000003, b, n, 24) > 100) return; if (b.readUInt32LE(0) === 0 && b.readUInt16LE(28) & 0x400) wheel += b.readInt16LE(30); });
  return f.reg([{ page: 1, usage: 2, flags: 0x100, hwnd }], 1, koffi.sizeof(RID));
};
exports.input = moved => { const now = Date.now(), dn = (f.key(1) & 0x8000) !== 0, clicks = dn && !was ? 1 : 0; was = dn; if (moved || dn || wheel) lastMouse = now;
  f.last(li); const fresh = li.t !== lastT; lastT = li.t; const typing = fresh && now - lastMouse > 250 && now - rawAt > 250; const w = wheel; wheel = 0; return { down: dn, clicks, wheel: -w, key: typing ? 1 : 0 }; };
