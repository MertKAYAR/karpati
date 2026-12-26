// kullanım: electron tools/shot.js <html[?q]> <çıktı.png> [gecikme ms] [genişlik] [yükseklik]
const { app, BrowserWindow } = require('electron'), path = require('path'), fs = require('fs');
const [f, out, d = 900, w = 1500, h = 1130] = process.argv.slice(2);
app.setPath('userData', path.join(require('os').tmpdir(), 'karpati-shot-' + process.pid));
app.whenReady().then(async () => {
  const b = new BrowserWindow({ width: +w, height: +h, useContentSize: true, show: false, webPreferences: { offscreen: true, backgroundThrottling: false } });
  b.webContents.on('console-message', e => console.log(e.message));
  const [p, q] = f.split('?'); await b.loadFile(path.resolve(p), q ? { search: q } : {});
  setTimeout(async () => { console.log(b.webContents.getTitle()); const ds = out.split(','); for (const o of ds) { fs.writeFileSync(o, (await b.webContents.capturePage()).toPNG()); if (ds.length > 1) await new Promise(r => setTimeout(r, +d)); } app.exit(); }, +d);
});
