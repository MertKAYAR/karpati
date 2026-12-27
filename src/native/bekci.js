// Windows: Karpati beklenmedik biçimde kapanırsa kullanıcının imlecini geri getirir.
// Ana süreçle arasındaki boru kapanınca çalışır ve çıkar.
const n = require('./win'); let done = false; const end = () => { if (done) return; done = true; n.showCursor(); process.exit(0); };
process.stdin.on('end', end); process.stdin.on('close', end); process.stdin.on('error', end); process.stdin.resume();
