# 7鬼523 无域名云服务器部署文档

本文档给服务器上的部署机器人使用。目标是在没有域名的情况下，通过公网 IP 和你已开放的端口访问游戏。

- 玩家访问端口：`56382`
- Node 游戏服务端端口：`56383`
- 玩家访问地址：`http://服务器公网IP:56382/`
- Nginx 托管 Cocos 前端，并把 `/socket.io/` 反向代理到 `127.0.0.1:56383`

## 1. 项目组成

项目需要部署两部分：

- `server/`：Node.js + Socket.IO 游戏服务端
- Cocos Web 构建产物：通常是 `build/web-mobile/` 或 `build/web-desktop/`

部署相关文件：

```text
deploy/nginx-ip.conf
deploy/ecosystem.config.js
deploy/check-deploy.sh
```

## 2. 先生成 Cocos 前端构建产物

在本机用 Cocos Creator 2.4.15 打开项目根目录。

在顶部菜单选择：

```text
项目 -> 构建发布
```

打开构建发布面板后：

- 发布平台选择：`Web Mobile`
- 构建目录保持默认即可
- 点击：`构建`

构建完成后，确认存在：

```text
build/web-mobile/index.html
```

如果你选择的是 `Web Desktop`，则确认：

```text
build/web-desktop/index.html
```

## 3. 上传到服务器

把整个项目目录上传到服务器，例如：

```bash
/opt/7gui523
```

服务器上应至少存在：

```text
/opt/7gui523/package.json
/opt/7gui523/server/server.js
/opt/7gui523/build/web-mobile/index.html
/opt/7gui523/deploy/nginx-ip.conf
/opt/7gui523/deploy/ecosystem.config.js
```

## 4. 安装运行环境

Ubuntu/Debian 示例：

```bash
sudo apt update
sudo apt install -y nodejs npm nginx rsync
sudo npm install -g pm2
```

安装项目依赖：

```bash
cd /opt/7gui523
npm install --production
```

## 5. 启动 Node 服务端

服务端端口已配置为 `56383`。

```bash
cd /opt/7gui523
pm2 start deploy/ecosystem.config.js
pm2 save
pm2 startup
```

检查服务端：

```bash
curl http://127.0.0.1:56383/health
```

期望返回：

```json
{"ok":true}
```

## 6. 部署 Cocos 前端静态文件

创建 Web 目录：

```bash
sudo mkdir -p /var/www/7gui523
```

如果构建的是 `Web Mobile`：

```bash
sudo rsync -av --delete /opt/7gui523/build/web-mobile/ /var/www/7gui523/
```

如果构建的是 `Web Desktop`：

```bash
sudo rsync -av --delete /opt/7gui523/build/web-desktop/ /var/www/7gui523/
```

## 7. 配置 Nginx

复制配置：

```bash
sudo cp /opt/7gui523/deploy/nginx-ip.conf /etc/nginx/sites-available/7gui523
sudo ln -sf /etc/nginx/sites-available/7gui523 /etc/nginx/sites-enabled/7gui523
```

如果默认站点不需要，可以移除：

```bash
sudo rm -f /etc/nginx/sites-enabled/default
```

检查并重载：

```bash
sudo nginx -t
sudo systemctl reload nginx
```

## 8. 云服务器安全策略

你已经开放：

- TCP `56382`：玩家访问前端和 Socket.IO 反代
- TCP `56383`：Node 服务端端口

推荐实际玩家只访问 `56382`：

```text
http://服务器公网IP:56382/
```

`56383` 可以保留给调试，例如：

```text
http://服务器公网IP:56383/health
```

如果后续想更安全，可以只对公网开放 `56382`，让 `56383` 仅本机访问。

## 9. 访问测试

手机浏览器打开：

```text
http://服务器公网IP:56382/
```

测试流程：

1. 玩家 A 创建房间
2. 玩家 B 输入房号加入
3. 加入玩家准备
4. 房主开始

## 10. 常见排查命令

检查 Node 服务：

```bash
pm2 status
pm2 logs 7gui523-server
curl http://127.0.0.1:56383/health
```

检查 Nginx：

```bash
sudo nginx -t
sudo systemctl status nginx
sudo tail -n 100 /var/log/nginx/error.log
```

检查前端文件：

```bash
ls -lah /var/www/7gui523
```

## 11. 客户端连接说明

当前 `assets/Script/grobal.js` 已适配：

- 本地 Cocos 预览，例如 `http://本机IP:7456`：连接 `http://本机IP:56383`
- 服务器部署，例如 `http://服务器公网IP:56382/`：连接同源 `http://服务器公网IP:56382/socket.io/`，由 Nginx 反代到 `127.0.0.1:56383`

因此服务器部署时不需要再改前端代码。

## 12. 更新部署

只改服务端：

```bash
cd /opt/7gui523
pm2 restart 7gui523-server
```

改了 Cocos 前端：

1. 本机重新构建 `Web Mobile`
2. 上传覆盖服务器项目
3. 重新同步静态文件

```bash
sudo rsync -av --delete /opt/7gui523/build/web-mobile/ /var/www/7gui523/
sudo systemctl reload nginx
```
