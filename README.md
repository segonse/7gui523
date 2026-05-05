# 7gui523

基于 `Cocos Creator 1.3 + Node.js + socket.io` 的三人联机卡牌原型。

当前目标是先跑通网页 / PWA 方向的联机测试，不走微信发布链路。

## 当前规则口径

规则草案见：

- [docs/7gui523-规则草案-v1.md](D:/self-yanjiu/7gui523/docs/7gui523-规则草案-v1.md)

当前实现重点包括：

- 不比较花色
- 大小王同权
- 不支持顺子
- 不支持三带对、四带一
- 同点数扩张压制：`单 < 对 < 三 < 四 < 双王`
- 任意四张相同点数大于双王
- `双王 + 三个 7` 触发“杀死比赛”

## 目录说明

- `assets/`：Cocos 客户端资源和脚本
- `server/`：Node.js 服务端
- `docs/`：规则和方案文档
- `upstream-cocos-doudizhu/`：上游参考仓库副本

## 环境要求

- Node.js 18+
- npm
- Cocos Creator 1.3

## 启动服务端

在项目根目录执行：

```powershell
cd D:\self-yanjiu\7gui523
npm install --cache .npm-cache
node server\server.js
```

启动成功后会看到：

```text
7gui523 server listening on *:3000
```

也可以打开下面的地址做健康检查：

[http://你的电脑IP:3000/health](http://你的电脑IP:3000/health)

如果返回：

```json
{"ok":true}
```

说明服务端运行正常。

## 启动客户端

### 在 Cocos Creator 中打开工程

用 `Cocos Creator 1.3` 打开项目根目录：

- `D:\self-yanjiu\7gui523`

### 本地预览

可以直接在 Creator 里运行预览，用浏览器打开网页版本测试。

### 构建网页版本

建议先构建为 `Web Mobile`：

1. 在 Creator 中打开构建面板
2. 选择 `Web Mobile`
3. 构建后启动静态文件服务
4. 用手机浏览器访问构建产物所在地址

## 联机测试方式

### 最简单的方式

- 服务端运行在你的电脑上
- 客户端网页也从你的电脑提供
- 三台手机和电脑在同一局域网下

### 客户端连接地址

客户端连接逻辑写在：

- [assets/Script/grobal.js](D:/self-yanjiu/7gui523/assets/Script/grobal.js)

规则是：

- 优先连接当前网页所在主机的 `3000` 端口
- 如果拿不到页面地址，则默认连接 `localhost:3000`

所以网页测试时，最稳妥的方式是：

- 手机浏览器访问 `http://你的电脑局域网IP:网页端口`
- 服务端同时运行在 `http://你的电脑局域网IP:3000`

## 如何加入游戏

### 创建房间

第一个玩家：

1. 打开游戏网页
2. 输入昵称
3. 点击“创建”
4. 进入等待页，等待其他玩家加入

### 加入房间

第二和第三个玩家：

1. 打开游戏网页
2. 输入昵称
3. 点击“加入”
4. 在弹出的输入框中填写房号
5. 进入等待页

当前版本已经改为“房号直输加入”，不再依赖房间列表页。

相关脚本：

- [assets/Script/main.js](D:/self-yanjiu/7gui523/assets/Script/main.js)
- [assets/Script/roomWait.js](D:/self-yanjiu/7gui523/assets/Script/roomWait.js)

### 开始对局

- 房间满 3 人后会自动进入对局页
- 对局页加载后客户端会自动发送准备消息

## 局内操作

- 单击卡牌：选择或取消选择
- 拖动跨选：一次选择多张
- 双击空白区域：取消全部已选卡牌
- 点击“出牌”：提交选中的牌
- 点击“过”：本轮放弃压牌

相关脚本：

- [assets/Script/playing.js](D:/self-yanjiu/7gui523/assets/Script/playing.js)
- [assets/Script/MyNodeScript.js](D:/self-yanjiu/7gui523/assets/Script/MyNodeScript.js)

## 当前已实现

- 房间创建
- 房号加入
- 三人等待开局
- 发牌
- 出牌 / 过牌
- 收分
- 四张压双王
- 双王三七直接结束比赛
- 基础结算

## 当前未完成

- 真机三端完整联调
- 正式结算面板
- 断线重连闭环
- 更完整的错误提示
- 更好的移动端布局

## 建议的测试顺序

1. 启动服务端
2. 在 Cocos 中构建 `Web Mobile`
3. 用一台电脑和三部手机在同一局域网访问网页
4. 创建房间
5. 另外两人输入房号加入
6. 测试以下规则：
   - 单张 / 对子 / 三张 / 四张 / 双王
   - 四张压双王
   - 双王三七直接结束
   - 收分是否正确

## 备注

当前版本更适合作为内部联机原型。  
如果后面要迁到微信小游戏，建议等网页联机版稳定后再做引擎升级和平台迁移。
