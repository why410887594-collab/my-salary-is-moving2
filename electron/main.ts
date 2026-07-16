import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage } from 'electron'
import { join } from 'path'
import { writeFileSync, readFileSync, existsSync, unlinkSync } from 'fs'
import zlib from 'zlib'

let win: BrowserWindow | null = null
let tray: Tray | null = null
// 用户选择「直接关闭」或托盘「退出」时置 true，close 拦截器放行真正退出
let isQuiting = false

// 磁盘备份路径：localStorage 在 Electron 退出时可能未及时落盘，
// 因此「直接关闭」时由主进程同步写一份 JSON 到 userData，启动再从这里补回。
function backupPath(): string {
  return join(app.getPath('userData'), 'salary-backup.json')
}

// 运行时生成一张金色方形托盘图标（避免依赖外部图片资源）
function makeGoldIcon(size = 32): Electron.NativeImage {
  const rgba = Buffer.alloc(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    rgba[i * 4 + 0] = 0xe8 // R
    rgba[i * 4 + 1] = 0xc2 // G
    rgba[i * 4 + 2] = 0x68 // B
    rgba[i * 4 + 3] = 255 // A
  }
  // 拼装 PNG（IHDR + IDAT + IEND），手工计算 CRC32
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // 位深
  ihdr[9] = 6 // 颜色类型 RGBA
  const raw = Buffer.alloc(size * (size * 4 + 1))
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0 // filter type 0
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4)
  }
  const idat = zlib.deflateSync(raw)
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4)
    len.writeUInt32BE(data.length, 0)
    const typeBuf = Buffer.from(type, 'ascii')
    const body = Buffer.concat([typeBuf, data])
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(body) >>> 0, 0)
    return Buffer.concat([len, typeBuf, data, crc])
  }
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ])
  try {
    return nativeImage.createFromBuffer(png)
  } catch {
    // 兜底：1x1 透明图，保证不崩
    return nativeImage.createFromDataURL(
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
    )
  }
}

function crc32(buf: Buffer): number {
  let c = ~0
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
    }
  }
  return ~c >>> 0
}

function showWindow() {
  if (!win) {
    createWindow()
    return
  }
  if (win.isMinimized()) win.restore()
  win.show()
  win.focus()
  if (process.platform === 'darwin') app.dock.show()
}

function createTray() {
  tray = new Tray(makeGoldIcon(32))
  tray.setToolTip('我的工资在跳动')
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: '显示窗口', click: () => showWindow() },
      { type: 'separator' },
      {
        label: '退出',
        click: () => {
          isQuiting = true
          app.quit()
        },
      },
    ])
  )
  // 点击托盘图标直接恢复窗口
  tray.on('click', () => showWindow())
}

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 820,
    minWidth: 980,
    minHeight: 680,
    frame: false,
    transparent: false,
    backgroundColor: '#14100D',
    resizable: true,
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  // macOS 隐藏红绿灯（此 API 仅 macOS 可用）
  if (process.platform === 'darwin') {
    win.setWindowButtonVisibility(false)
  }

  // 拦截关闭：交给渲染进程弹确认框；isQuiting 时放行真正退出
  win.on('close', (e) => {
    if (isQuiting) return
    e.preventDefault()
    win?.webContents.send('win:beforeClose')
  })
  win.on('closed', () => {
    win = null
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL)
  } else {
    win.loadFile(join(__dirname, '../dist/index.html'))
  }
}

app.whenReady().then(() => {
  createWindow()
  createTray()
})

// 真正退出前标记，绕过 close 拦截
app.on('before-quit', () => {
  isQuiting = true
})

app.on('window-all-closed', () => {
  // macOS 默认不退出；isQuiting（托盘退出/直接关闭）时退出
  if (isQuiting || process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  showWindow()
})

// ---- 窗口控制 IPC ----
ipcMain.on('win:min', () => win?.minimize())
ipcMain.on('win:close', () => {
  win?.webContents.send('win:beforeClose')
})
ipcMain.on('win:toggleTop', () => {
  if (!win) return
  const next = !win.isAlwaysOnTop()
  win.setAlwaysOnTop(next)
  win.webContents.send('win:topChanged', next)
})
// 用户确认后真正关闭/退出
ipcMain.on('win:confirmClose', () => {
  isQuiting = true
  win?.removeAllListeners('close')
  win?.close()
})
// 直接关闭前：主进程同步写盘后再退出（保证 localStorage 未来得及落盘时数据不丢）
ipcMain.on('win:saveAndClose', (_e, data: { config: unknown; history: unknown }) => {
  try {
    writeFileSync(backupPath(), JSON.stringify(data), 'utf-8')
  } catch (err) {
    console.error('[saveAndClose] 写备份失败:', err)
  }
  isQuiting = true
  win?.removeAllListeners('close')
  win?.close()
})
// 启动时为渲染进程提供磁盘备份（若有）
ipcMain.handle('win:loadBackup', () => {
  try {
    if (existsSync(backupPath())) {
      return JSON.parse(readFileSync(backupPath(), 'utf-8'))
    }
  } catch (err) {
    console.error('[loadBackup] 读备份失败:', err)
  }
  return null
})
// 清空数据后删除磁盘备份
ipcMain.on('win:clearBackup', () => {
  try {
    if (existsSync(backupPath())) unlinkSync(backupPath())
  } catch (err) {
    console.error('[clearBackup] 删除备份失败:', err)
  }
})
// 用户选择后台运行 → 隐藏到托盘（不退出），macOS 同时隐藏 dock 图标
ipcMain.on('win:minimizeToTray', () => {
  win?.hide()
  if (process.platform === 'darwin') app.dock.hide()
})
