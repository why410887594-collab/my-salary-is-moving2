# GitHub Actions 自动打包 · 使用指南

> 一键产出 **Mac dmg** + **Win Setup.exe**，下载丢网盘即可。

---

## 前置条件

1. 有一个 **GitHub 账号**
2. 在 GitHub 上**新建一个仓库**（Private 或 Public 都行）
   - 名字随意，如 `my-salary-is-moving`
   - 不要勾选 README、.gitignore 等初始化选项
3. 本地代码已经 git commit 完成（已完成 ✅）

---

## 操作步骤（只需做一次）

### 第一步：关联远程仓库

```bash
cd /Users/one/WorkBuddy/2026-07-16-03-41-22/salary-app
# 把下面的地址换成你自己的仓库地址
git remote add origin https://github.com/你的用户名/仓库名.git
```

### 第二步：推送代码

```bash
git push -u origin main
```

推送成功后，去 GitHub 仓库页面 → **Actions** 标签 → 你会看到 workflow 已经在跑了。

### 第三步：打 tag 发布正式版（可选）

```bash
git tag v1.0.0
git push origin v1.0.0
```

打 tag 后，CI 会自动：
1. 构建 Mac dmg + Win Setup.exe
2. 创建 **GitHub Release**
3. 把安装包上传到 Release 页面

直接在 Release 页面下载即可。

---

## 以后每次更新代码

```bash
git add -A
git commit -m "fix: xxx"
git push origin main          # 出包到 Artifacts（临时下载）
# 或者打 tag 发正式版：
git tag v1.0.1
git push origin v1.0.1       # 出包到 Release（长期可下载）
```

---

## 产物说明

| 平台 | 文件名 | 说明 |
|------|--------|------|
| 🍎 Mac | `我的工资在跳动-1.0.0-universal.dmg` | 通用版，M芯片+Intel 通吃 |
| 🪟 Win 安装版 | `我的工资在跳动-Setup-1.0.0.exe` | nsis 正式安装包 |
| 🪟 Win 免安装 | `我的工资在跳动-1.0.0-portable.exe` | 解压即用 |

---

## 常见问题

### Q: Actions 报错怎么办？
A: 打开报错的 workflow run → 点进去看哪一步失败 → 大概率是依赖安装问题，检查 `package-lock.json` 是否已入库。

### Q: 不想用 CI 怎么办？
A: 在你自己 Mac 上跑 `npm run dist:mac` 出 dmg；在自己 Windows 上跑 `npm run dist:win` 出 exe。

### Q: 想改版本号？
A: 改 `package.json` 的 `"version": "1.0.0"`，然后 commit + push/tag 即可。
