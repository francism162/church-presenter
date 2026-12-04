const { contextBridge, ipcRenderer, webUtils } = require('electron');
contextBridge.exposeInMainWorld('api', {
  invoke: (ch, ...args) => ipcRenderer.invoke(ch, ...args),
  send: (ch, data) => ipcRenderer.send(ch, data),
  on: (ch, fn) => ipcRenderer.on(ch, (e, data) => fn(data)),
  pathForFile: (f) => webUtils.getPathForFile(f),
});
