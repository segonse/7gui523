# 部署交接说明

请部署机器人优先阅读：

```text
deploy/README-screen简化部署.md
```

端口约定：

- 玩家访问端口：`56382`
- Node 游戏服务端端口：`56383`
- 玩家访问地址：`http://服务器公网IP:56382/`

当前首选部署方式：

- 不使用 Nginx。
- 用 `screen -S 7gui523-server` 持久运行 `PORT=56383 npm run start:server`。
- 用 `screen -S 7gui523-frontend` 持久运行 `FRONT_PORT=56382 npm run start:frontend`。
- 前端由 `server/static_server.js` 托管 Cocos Web 构建产物。
- 浏览器页面会从 `56382` 直连 `56383` 的 Socket.IO 服务。

可选进阶部署方式：

- 如果后续希望只暴露一个公网端口，可以再阅读 `deploy/README-部署到无域名云服务器.md`，用 Nginx 反向代理 `/socket.io/`。

重要：如果项目里没有下面任意一个文件，说明还没生成 Cocos 前端构建产物：

```text
build/web-mobile/web-mobile/index.html
build/web-mobile/index.html
build/web-desktop/index.html
```

请先用 Cocos Creator 2.4.15 构建：

```text
项目 -> 构建发布 -> 发布平台 Web Mobile -> 构建
```

部署相关文件：

```text
deploy/README-screen简化部署.md
deploy/nginx-ip.conf
deploy/ecosystem.config.js
deploy/check-deploy.sh
deploy/README-部署到无域名云服务器.md
```
