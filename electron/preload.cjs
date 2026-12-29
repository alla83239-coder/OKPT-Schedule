const { contextBridge, ipcRenderer } = require('electron');

// Only narrow, purpose-built storage methods are exposed to the bundled app.
// No filesystem, shell, arbitrary IPC, or Node.js APIs are exposed to page code.
contextBridge.exposeInMainWorld('okptDesktop', {
  isDesktop: true,
  localMode: true,
  storage: {
    read: () => ipcRenderer.invoke('okpt-local-store:read'),
    write: (value) => ipcRenderer.invoke('okpt-local-store:write', value),
    exportBackup: (passphrase) => ipcRenderer.invoke('okpt-local-store:backup-export', passphrase),
    importBackup: (passphrase) => ipcRenderer.invoke('okpt-local-store:backup-import', passphrase)
  }
});
