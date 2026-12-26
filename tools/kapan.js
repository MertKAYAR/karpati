// Kapanma denemesi: KARPATI_TEST=kapan electron .   Katman pencereleri yok edilirken ve çıkarken hata çıkmamalı.
const { app } = require('electron'); let err = 0;
process.on('uncaughtException', e => { err++; if (err < 3) console.log('HATA', e.message, (e.stack.split('\n')[1] || '').trim()); });
module.exports = async ({ overlays, openPanel, panel }) => { const wait = ms => new Promise(r => setTimeout(r, ms)); await wait(2500);
  const first = [...overlays.values()], n = first.length; for (const o of first) o.win.destroy(); await wait(2500);
  const again = [...overlays.values()].filter(o => !o.win.isDestroyed() && o.ready).length; console.log('katman yok edildi, yeniden açılan:', again + '/' + n, 'hata:', err);
  const c = [...overlays.values()].find(o => !o.win.isDestroyed()); if (c) { c.win.webContents.forcefullyCrashRenderer(); await wait(2500); console.log('çizim süreci çöktü, yeniden açılan:', [...overlays.values()].filter(o => !o.win.isDestroyed() && !o.win.webContents.isCrashed() && o.ready).length + '/' + n, 'hata:', err); }
  openPanel(); await wait(900); panel()?.close(); await wait(300); console.log('ayar penceresi kapandı, hata:', err);
  app.on('will-quit', e => { if (app.__w) return; e.preventDefault(); app.__w = 1; setTimeout(() => { console.log('çıkış, toplam hata:', err); app.exit(err ? 1 : 0); }, 600); }); app.quit(); };
