const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mathkadeLocal', {
  chat: (req) => ipcRenderer.invoke('local-llm:chat', req),
  models: (req) => ipcRenderer.invoke('local-llm:models', req),
});
