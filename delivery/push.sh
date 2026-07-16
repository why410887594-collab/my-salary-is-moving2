#!/bin/bash
# 《我的工资在跳动》一键推送到 GitHub 并打 tag 触发自动打包
# 用法（在 salary-app 目录下运行）：
#   bash delivery/push.sh <仓库地址> <GitHub令牌>
# 例：
#   bash delivery/push.sh https://github.com/你的用户名/my-salary-is-moving.git ghp_xxxxxxxxxxxx
set -e

REPO="$1"
TOKEN="$2"

if [ -z "$REPO" ] || [ -z "$TOKEN" ]; then
  echo "❌ 用法: bash delivery/push.sh https://github.com/用户名/仓库.git ghp_你的令牌"
  exit 1
fi

cd "$(dirname "$0")/.."

# 清掉可能存在的旧 remote，避免冲突
git remote remove origin 2>/dev/null || true

# 用令牌临时建 remote（推完立刻清掉，不在本地留痕迹）
git remote add origin "https://${TOKEN}@${REPO#https://}"

echo "▶ 推送代码到 GitHub ..."
git push -u origin main

echo "▶ 打 tag v1.0.0 触发 Release 打包 ..."
git tag v1.0.0 2>/dev/null || echo "(tag 已存在，跳过)"
git push origin v1.0.0

# 把 remote 改回不带令牌的干净地址
git remote set-url origin "$REPO"

echo ""
echo "✅ 推送完成！去 GitHub 仓库页面 → Releases 标签下载安装包："
echo "   - 我的工资在跳动-1.0.0-universal.dmg   (Mac)"
echo "   - 我的工资在跳动-Setup-1.0.0.exe        (Win 安装版)"
echo "   - 我的工资在跳动-1.0.0-portable.exe     (Win 免安装版)"
echo ""
echo "⚠️ 安全提醒：下载完安装包后，请回 GitHub 删除这次创建的 Personal Access Token"
