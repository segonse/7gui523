#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="${1:-/opt/7gui523}"
WEB_DIR="${2:-/var/www/7gui523}"

echo "== 检查项目目录 =="
test -f "$PROJECT_DIR/package.json"
test -f "$PROJECT_DIR/server/server.js"
echo "项目目录 OK: $PROJECT_DIR"

echo "== 检查前端构建产物 =="
if [ ! -f "$PROJECT_DIR/build/web-mobile/index.html" ] && [ ! -f "$PROJECT_DIR/build/web-desktop/index.html" ]; then
    echo "未找到 Cocos Web 构建产物。请先在 Cocos Creator 里构建 Web Mobile 或 Web Desktop。"
    exit 1
fi
echo "Cocos 构建产物 OK"

echo "== 检查 Web 目录 =="
test -f "$WEB_DIR/index.html"
echo "Web 目录 OK: $WEB_DIR"

echo "== 检查 Node 服务 =="
curl -fsS http://127.0.0.1:56383/health
echo
echo "Node 服务 OK"

echo "== 检查 Nginx 配置 =="
nginx -t
echo "Nginx 配置 OK"

echo "== 全部检查完成 =="
