# 我的工资在跳动 · My Salary Is Moving

游戏化桌面应用 —— 上班时实时看着工资跳动，摸鱼也算钱。

## 技术栈
- Electron 29 + React 18 + TypeScript
- Vite 5 + vite-plugin-electron
- zustand（状态 + 配置持久化）
- html-to-image（分享卡导出）

## 开发
```bash
npm install
npm run dev        # 启动 Vite + Electron 开发模式
```

## 构建
```bash
npm run build      # 产出 dist/ (renderer) + dist-electron/ (main/preload)
npm run typecheck  # 仅类型检查
```
构建后用 `electron .` 或打包工具（electron-builder）分发。

## 已实现功能
- 首页：工作状态 / 摸鱼中 / 加班中 三态，工资数字跳动动画
- 三按钮：开始今日工作 / 摸鱼一下 / 结束今日工作
- 设置页：时薪、加班时薪、标准工时、下班前 10/5 分钟提醒、货币、动画、摸鱼计入
- 今日明细弹窗：工作时长、摸鱼占比、薅钱喜报
- 下班前 10 分钟 / 5 分钟提醒弹窗
- 加班费=0 安慰弹窗
- 月度报告页 + 三套小红书分享卡（可导出 PNG）
