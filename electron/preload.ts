import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('api', {
  min: () => ipcRenderer.send('win:min'),
  close: () => ipcRenderer.send('win:close'),
  toggleTop: () => ipcRenderer.send('win:toggleTop'),
  confirmClose: () => ipcRenderer.send('win:confirmClose'),
  minimizeToTray: () => ipcRenderer.send('win:minimizeToTray'),
  // 直接关闭前：把当前 config + history 发给主进程，主进程同步写文件后再退出（确保数据不丢）
  saveAndClose: (data: { config: unknown; history: unknown }) =>
    ipcRenderer.send('win:saveAndClose', data),
  // 启动时向主进程读取磁盘备份（localStorage 在退出时可能未及时落盘）
  loadBackup: (): Promise<{ config?: unknown; history?: unknown } | null> =>
    ipcRenderer.invoke('win:loadBackup'),
  // 清空数据后删除磁盘备份，避免下次启动又把旧数据补回来
  clearBackup: () => ipcRenderer.send('win:clearBackup'),
  onTopChange: (cb: (v: boolean) => void) =>
    ipcRenderer.on('win:topChanged', (_e, v: boolean) => cb(v)),
  onBeforeClose: (cb: () => void) =>
    ipcRenderer.on('win:beforeClose', () => cb()),
})
