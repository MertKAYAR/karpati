// Mac denemesi: KARPATI_TEST=mac LIVE_OUT=<klasör> electron .   Pencere okuma, girdi, katman ve çizimi yoklar.
const { app, BrowserWindow } = require('electron'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
module.exports = async ({ overlays, native, screen, openPanel, own, panel }) => {
  const out = process.env.LIVE_OUT || '.', wait = ms => new Promise(r => setTimeout(r, ms)), errs = []; let bad = 0; const ok = (n, v, x = '') => { console.log(v ? 'TAMAM' : 'HATA ', n, x); if (!v) bad++; };
  process.on('uncaughtException', e => errs.push(e.stack)); setTimeout(() => { console.log('HATA  süre doldu'); app.exit(2); }, 90000).unref();
  try {
    const wa = screen.getPrimaryDisplay().workArea, b = { x: wa.x + 200, y: wa.y + 260, width: 520, height: 300 }, w = new BrowserWindow({ ...b, title: 'deneme' }); w.loadURL('data:text/html,<body style="background:white">'); await wait(7000);
    const o = [...overlays.values()][0], id = +w.getMediaSourceId().split(':')[1], ws = native.windows(own(), process.pid), f = ws.find(q => q.id === id), js = s => o.win.webContents.executeJavaScript(s);
    ok('katman hazır', o?.ready); ok('katman görünür', o.win.isVisible()); ok('pencere okunuyor', !!f, JSON.stringify(ws)); ok('konum doğru', f && Math.abs(f.x - w.getBounds().x) < 3 && Math.abs(f.y - w.getBounds().y) < 3, JSON.stringify([f, w.getBounds()]));
    ok('kendi katmanımız listede değil', !ws.some(q => own().has(q.id))); ok('girdi okunuyor', typeof native.input(false).key === 'number', JSON.stringify(native.input(false)));
    const l = await js(`JSON.stringify([...__k.world.ledges.keys()])`); ok('kar pencereyi görüyor', l.includes(String(id)), l);
    const s0 = await js('({...__stat})'); await wait(3000); const s1 = await js('({...__stat})'); ok('kedi çiziliyor', s1.frames > s0.frames, ((s1.frames - s0.frames) / 3).toFixed(1) + ' fps');
    { const cg = require('koffi').load('/System/Library/Frameworks/CoreGraphics.framework/CoreGraphics'), vis = cg.func('bool CGCursorIsVisible()'); console.log('ses düzeyi', native.volume(), 'imleç gizli', native.cursorHidden(), 'sistem görünür diyor', vis()); if (process.env.CI) { ok('ok gizlendi', native.cursorHidden() && !vis()); const h = native.hideCursor; native.hideCursor = () => false; native.showCursor(); await wait(600); ok('ok geri geldi', vis()); native.hideCursor = h; await wait(300); } }
    fs.writeFileSync(path.join(out, 'katman.png'), (await o.win.webContents.capturePage()).toPNG()); openPanel(); for (let i = 0; i < 60 && !panel()?.isVisible(); i++) await wait(250); await wait(1500); ok('ayar penceresi açıldı', panel()?.isVisible()); fs.writeFileSync(path.join(out, 'ayarlar.png'), (await panel().webContents.capturePage()).toPNG());
    try { execFileSync('screencapture', ['-x', path.join(out, 'ekran.png')]); } catch (e) { console.log('ekran görüntüsü alınamadı', e.message); }
  } catch (e) { errs.push(e.stack); }
  ok('hata yok', !errs.length, errs.join('\n')); app.exit(bad ? 1 : 0); };
