const { contextBridge, ipcRenderer: r } = require('electron');
const on = ch => f => r.on(ch, (_, v) => f(v));
contextBridge.exposeInMainWorld('karpati', { onGeometry: on('geometry'), onSettings: on('settings'), onWindows: on('windows'), onInput: on('input'), onCommand: on('command'), setHot: v => r.send('hot', !!v), ready: () => r.send('ready'), set: p => r.send('set', p), command: c => r.send('command', c), quit: () => r.send('quit') });
