import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import electron from 'vite-plugin-electron'

// WEB_ONLY=1 时跳过 Electron 外壳，纯 Vite 跑 renderer，
// 方便在没有桌面 GUI / 没装 Electron 二进制的环境里用浏览器测试 UI 与逻辑。
const withElectron = !process.env.WEB_ONLY

export default defineConfig({
  plugins: [
    react(),
    ...(withElectron
      ? [
          electron([
            {
              entry: 'electron/main.ts',
              vite: {
                build: {
                  outDir: 'dist-electron',
                },
              },
            },
            {
              entry: 'electron/preload.ts',
              onstart(options) {
                options.reload()
              },
              vite: {
                build: {
                  outDir: 'dist-electron',
                },
              },
            },
          ]),
        ]
      : []),
  ],
  build: {
    outDir: 'dist',
  },
})
