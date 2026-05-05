# 7鬼523 无 Nginx screen 简化部署

这份文档适合先快速把网页/PWA 测试版跑到云服务器上。方案是不使用 Nginx，直接打开两个 `screen` 会话：

- 前端静态服务：玩家访问 `http://服务器公网IP:56382/`
- 游戏服务端：Socket.IO 服务运行在 `http://服务器公网IP:56383/`

注意：这种方式更简单，但 `56383` 服务端口也会暴露在公网。当前用于朋友测试没有问题，后续如果要长期开放，建议再切回 Nginx 或其他反向代理。

## 1. 上传项目

把整个项目目录上传到服务器，例如：

```bash
/opt/7gui523
```

确认服务器上存在这些文件：

```text
/opt/7gui523/package.json
/opt/7gui523/server/server.js
/opt/7gui523/server/static_server.js
/opt/7gui523/build/web-mobile/web-mobile/index.html
```

如果你的构建产物不是双层 `web-mobile/web-mobile`，也没关系，静态服务会按顺序自动查找：

```text
build/web-mobile/web-mobile
build/web-mobile
build/web-desktop
```

## 2. 安装运行环境

Ubuntu/Debian 示例：

```bash
sudo apt update
sudo apt install -y nodejs npm screen
cd /opt/7gui523
npm install --production
```

检查 Node 版本：

```bash
node -v
npm -v
```

## 3. 启动游戏服务端

创建第一个 `screen`：

```bash
screen -S 7gui523-server
```

在这个 `screen` 里面执行：

```bash
cd /opt/7gui523
PORT=56383 npm run start:server
```

看到类似输出即可：

```text
7gui523 server listening on *:56383
```

按 `Ctrl+A`，再按 `D`，可以把这个窗口挂到后台。

## 4. 启动前端静态服务

创建第二个 `screen`：

```bash
screen -S 7gui523-frontend
```

在这个 `screen` 里面执行：

```bash
cd /opt/7gui523
FRONT_PORT=56382 npm run start:frontend
```

看到类似输出即可：

```text
7gui523 frontend listening on *:56382
serving /opt/7gui523/build/web-mobile/web-mobile
```

按 `Ctrl+A`，再按 `D`，可以把这个窗口挂到后台。

## 5. 检查服务

查看所有 `screen`：

```bash
screen -ls
```

检查服务端：

```bash
curl http://127.0.0.1:56383/health
```

期望返回：

```json
{"ok":true}
```

检查前端：

```bash
curl http://127.0.0.1:56382/health
```

期望返回类似：

```json
{"ok":true,"staticDir":"/opt/7gui523/build/web-mobile/web-mobile"}
```

## 6. 玩家访问

手机或电脑浏览器打开：

```text
http://服务器公网IP:56382/
```

测试流程：

1. 玩家 A 创建房间。
2. 玩家 B、玩家 C 输入房号加入。
3. 加入玩家点击准备。
4. 房主点击开始。

## 7. 回到 screen 窗口

回到服务端窗口：

```bash
screen -r 7gui523-server
```

回到前端窗口：

```bash
screen -r 7gui523-frontend
```

回到窗口后，如果想退出但保留运行，按：

```text
Ctrl+A，然后按 D
```

## 8. 停止服务

进入对应 `screen` 后按 `Ctrl+C` 停止服务，再输入：

```bash
exit
```

如果需要强制关闭某个 `screen`：

```bash
screen -S 7gui523-server -X quit
screen -S 7gui523-frontend -X quit
```

## 9. 更新部署

如果只改了服务端代码：

```bash
screen -r 7gui523-server
Ctrl+C
PORT=56383 npm run start:server
```

如果重新构建了 Cocos 前端：

1. 在本机重新构建 Web Mobile。
2. 上传覆盖服务器上的项目目录。
3. 重启前端静态服务。

```bash
screen -r 7gui523-frontend
Ctrl+C
FRONT_PORT=56382 npm run start:frontend
```

如果前端连接不上服务端，优先确认云服务器安全组已经开放 TCP `56382` 和 TCP `56383`。
