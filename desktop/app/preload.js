const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktopApp', {
  isDesktop: true,
  getInfo: () => ipcRenderer.invoke('info'),
  toggleFullscreen: () => ipcRenderer.invoke('fullscreen'),
  quitApp: () => ipcRenderer.invoke('quit'),
  loadSettings: () => ipcRenderer.invoke('load'),
  saveSettings: (s) => ipcRenderer.invoke('save', s),
  net: {
    host: (hello) => ipcRenderer.invoke('net-host', hello),
    join: (code, hello) => ipcRenderer.invoke('net-join', code, hello),
    leave: () => ipcRenderer.invoke('net-leave'),
    copy: (t) => ipcRenderer.invoke('net-copy', t),
    send: (m, to) => ipcRenderer.send('net-send', m, to),
    onEvent: (cb) => ipcRenderer.on('net', (_e, v) => cb(v)),
  },
  onFullscreenChanged: (cb) => {
    const f = (_e, on) => cb(on);
    ipcRenderer.on('fullscreen', f);
    return () => ipcRenderer.removeListener('fullscreen', f);
  },
});
