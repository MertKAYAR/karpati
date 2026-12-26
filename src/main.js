const { app, BrowserWindow, Tray, Menu, screen, ipcMain, nativeImage, powerMonitor } = require('electron'), path = require('path'), fs = require('fs');
const mac = process.platform === 'darwin', native = require(mac ? './native/mac' : './native/win');
const TEST = process.env.KARPATI_TEST && !app.isPackaged; if (TEST) app.setPath('userData', path.join(require('os').tmpdir(), 'karpati-test'));
if (!app.requestSingleInstanceLock()) app.quit();
if (mac) app.dock?.hide(); else app.setAppUserModelId('app.karpati');
const DEF = { cat: true, coat: 'zencefil', size: 'orta', mode: 'oyuncu', snow: 'orta', pile: 1, front: false, play: true, attack: true, login: false, first: true }, file = () => path.join(app.getPath('userData'), 'ayarlar.json');
let S = { ...DEF }, overlays = new Map(), tray, panel, paused = false, timer, tick = 0, prev = { x: 0, y: 0 }, typ = [], typing = 0, quitting = false, revive;
const pre = path.join(__dirname, 'preload.js');
const load = () => { try { S = { ...DEF, ...JSON.parse(fs.readFileSync(file(), 'utf8')) }; } catch {} }, save = () => { try { fs.writeFileSync(file(), JSON.stringify(S, null, 1)); } catch (e) { console.error(e); } };
const area = d => mac ? d.bounds : d.workArea; // Windows'ta katman görev çubuğunun üstünü örtmez
const fps = () => powerMonitor.isOnBatteryPower() ? 30 : 60;
// Kapanmış ya da çökmüş katmana dokunmak hata verir; pencerelerle yalnızca bu listeden konuşulur.
const live = () => [...overlays.values()].filter(o => !o.win.isDestroyed() && !o.win.webContents.isDestroyed() && !o.win.webContents.isCrashed());
const pushS = () => { for (const o of live()) o.win.webContents.send('settings', { ...S, fps: fps() }); if (panel && !panel.isDestroyed()) panel.webContents.send('settings', S); };
function geometry(o) { if (!live().includes(o)) return; const d = o.d; o.win.webContents.send('geometry', { groundY: d.workArea.y + d.workArea.height - area(d).y }); }
function makeOverlay(d) {
  const b = area(d), win = new BrowserWindow({ x: b.x, y: b.y, width: b.width, height: b.height, transparent: true, frame: false, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false, skipTaskbar: true, hasShadow: false, focusable: false, show: false, enableLargerThanScreen: true, roundedCorners: false, title: 'Karpati', type: mac ? 'panel' : 'toolbar', webPreferences: { preload: pre, backgroundThrottling: false } });
  win.setAlwaysOnTop(true, 'screen-saver'); win.setIgnoreMouseEvents(true); if (mac) win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false, skipTransformProcessType: true });
  const o = { win, d, ready: false, hot: false, hidden: false, sig: '' }; overlays.set(d.id, o);
  win.webContents.on('render-process-gone', () => { if (!quitting && !win.isDestroyed()) win.destroy(); });
  win.on('closed', () => { if (overlays.get(d.id) === o) overlays.delete(d.id); if (!quitting) { clearTimeout(revive); revive = setTimeout(() => !quitting && layout(), 700); } });
  win.loadFile(path.join(__dirname, 'overlay/index.html')); return o; }
function layout() { const ds = screen.getAllDisplays(), ids = new Set(ds.map(d => d.id)); for (const [id, o] of overlays) if (!ids.has(id)) { overlays.delete(id); if (!o.win.isDestroyed()) o.win.destroy(); }
  for (const d of ds) { const o = overlays.get(d.id); if (!o) { makeOverlay(d); continue; } o.d = d; o.sig = ''; o.win.setBounds(area(d)); if (o.ready) geometry(o); } }
const own = () => { const s = new Set(); for (const o of live()) { const h = o.win.getNativeWindowHandle(); s.add(mac ? +o.win.getMediaSourceId().split(':')[1] : Number(h.readBigInt64LE(0))); } return s; };
let ownIds = new Set();
function loop() {
  if (paused || quitting) return; tick++; const os = live(); const c = screen.getCursorScreenPoint(), moved = c.x !== prev.x || c.y !== prev.y; prev = c; const i = native.input(moved), now = Date.now();
  if (i.key) typ.push(now); typ = typ.filter(t => now - t < 1500); if (typ.length >= 3) typing = now; const isT = now - typing < 400;
  for (const o of os) { if (!o.ready || o.hidden) continue; const b = area(o.d), D = o.d.bounds, here = c.x >= D.x && c.x < D.x + D.width && c.y >= D.y && c.y < D.y + D.height; o.win.webContents.send('input', { x: c.x - b.x, y: c.y - b.y, here, clicks: i.clicks, wheel: i.wheel, typing: isT }); }
  if (tick % (i.down ? 1 : 6) === 0) scan(os); if (tick % 180 === 0) for (const o of os) if (!o.hidden) o.win.moveTop(); }
function scan(os) {
  let ws = native.windows(ownIds, process.pid); const fg = native.foreground(); if (native.physical) ws = ws.map(w => ({ ...w, ph: w, ...(r => ({ x: r.x, y: r.y, w: r.width, h: r.height }))(screen.screenToDipRect(null, { x: w.x, y: w.y, width: w.w, height: w.h })) }));
  for (const o of os) { if (!o.ready) continue; const b = o.d.bounds, A = area(o.d); const l = []; let full = false, first = true;
    for (const w of ws) { if (w.x >= b.x + b.width || w.x + w.w <= b.x || w.y >= b.y + b.height || w.y + w.h <= b.y) continue; const f = w.x <= b.x + 1 && w.y <= b.y + 1 && w.x + w.w >= b.x + b.width - 1 && w.y + w.h >= b.y + b.height - 1; if (f && first && (!fg || !fg.shell)) full = true; first = false; l.push({ id: w.id, x: Math.round(w.x - A.x), y: Math.round(w.y - A.y), w: Math.round(w.w), h: Math.round(w.h) }); }
    if (full !== o.hidden) { o.hidden = full; full ? o.win.hide() : o.win.showInactive(); } // tam ekran oyun ve videoda gizlen
    const sig = JSON.stringify(l); if (sig !== o.sig) { o.sig = sig; o.win.webContents.send('windows', l); } } }
function command(c) { const p = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()); for (const o of live()) if (c === 'melt' || o.d.id === p.id) o.win.webContents.send('command', c); }
function setPaused(v) { paused = v; for (const o of live()) { v ? o.win.hide() : o.win.showInactive(); o.hidden = false; } menu(); }
function set(p) { const k = Object.keys(p).filter(k => k in DEF && typeof p[k] === typeof DEF[k]); for (const x of k) S[x] = p[x]; if (k.includes('login') && app.isPackaged) app.setLoginItemSettings({ openAtLogin: S.login }); save(); pushS(); menu(); }
function menu() { tray.setContextMenu(Menu.buildFromTemplate([{ label: 'Ayarlar', click: openPanel }, { type: 'separator' }, { label: 'Kediyi çağır', click: () => command('call'), enabled: !paused && S.cat }, { label: 'Karı kediye temizlet', click: () => command('clean'), enabled: !paused && S.cat }, { label: 'Bütün karı erit', click: () => command('melt'), enabled: !paused }, { type: 'separator' }, { label: paused ? 'Devam et' : 'Duraklat', click: () => setPaused(!paused) }, { label: 'Çıkış', click: () => app.quit() }])); }
function openPanel() { if (mac) app.focus({ steal: true }); if (panel) { panel.show(); panel.focus(); return; } panel = new BrowserWindow({ width: 760, height: 630, useContentSize: true, resizable: false, maximizable: false, fullscreenable: false, title: 'Karpati', autoHideMenuBar: true, backgroundColor: '#dfe8f3', show: false, icon: path.join(__dirname, '../assets/icon.png'), webPreferences: { preload: pre } }); panel.loadFile(path.join(__dirname, 'panel/index.html')); panel.once('ready-to-show', () => panel?.show()); panel.on('closed', () => panel = null); }
ipcMain.on('ready', e => { for (const o of live()) if (o.win.webContents === e.sender) { o.ready = true; geometry(o); e.sender.send('settings', { ...S, fps: fps() }); ownIds = own(); o.sig = ''; if (!paused) o.win.showInactive(); if (!mac) { if (!native.hook(o.win)) console.error('ham fare girdisi açılamadı'); } return; } e.sender.send('settings', S); });
ipcMain.on('hot', (e, v) => { for (const o of live()) if (o.win.webContents === e.sender) o.win.setIgnoreMouseEvents(!v); });
ipcMain.on('set', (e, p) => p && typeof p === 'object' && set(p)); ipcMain.on('command', (e, c) => ['clean', 'melt', 'call'].includes(c) && command(c)); ipcMain.on('quit', () => app.quit());
app.on('before-quit', () => { quitting = true; clearInterval(timer); clearTimeout(revive); }); app.on('second-instance', openPanel); app.on('window-all-closed', () => {});
app.whenReady().then(() => { load(); const img = nativeImage.createFromPath(path.join(__dirname, mac ? '../assets/trayTemplate.png' : '../assets/tray.png')); if (mac) img.setTemplateImage(true); tray = new Tray(img); tray.setToolTip('Karpati'); tray.on('click', () => { if (!mac) openPanel(); }); menu(); layout();
  for (const e of ['display-added', 'display-removed', 'display-metrics-changed']) screen.on(e, layout); powerMonitor.on('on-battery', pushS); powerMonitor.on('on-ac', pushS); timer = setInterval(loop, 16); if (S.first && !TEST) { S.first = false; save(); openPanel(); } if (TEST) require({ kapan: '../tools/kapan.js', mac: '../tools/mac.js' }[process.env.KARPATI_TEST] || '../tools/live.js')({ overlays, native, screen, openPanel, own: () => ownIds, panel: () => panel }); });
