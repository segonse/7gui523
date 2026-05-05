var express = require("express");
var fs = require("fs");
var path = require("path");

var app = express();
var port = Number(process.env.FRONT_PORT || 56382);
var rootDir = path.resolve(__dirname, "..");
var candidateDirs = [
    process.env.FRONT_DIR,
    path.join(rootDir, "build", "web-mobile", "web-mobile"),
    path.join(rootDir, "build", "web-mobile"),
    path.join(rootDir, "build", "web-desktop")
].filter(Boolean);

var staticDir = null;
for (var i = 0; i < candidateDirs.length; i++) {
    var dir = path.resolve(candidateDirs[i]);
    if (fs.existsSync(path.join(dir, "index.html"))) {
        staticDir = dir;
        break;
    }
}

if (!staticDir) {
    console.error("没有找到 Cocos 构建产物，请先构建 Web Mobile。");
    console.error("已检查目录：");
    for (var j = 0; j < candidateDirs.length; j++) {
        console.error(" - " + path.resolve(candidateDirs[j]));
    }
    process.exit(1);
}

app.get("/socket.io/socket.io.js", function(req, res) {
    res.sendFile(path.join(rootDir, "node_modules", "socket.io-client", "dist", "socket.io.js"));
});

function sendIndex(req, res) {
    var indexPath = path.join(staticDir, "index.html");
    fs.readFile(indexPath, "utf8", function(err, html) {
        if (err) {
            res.status(500).send("读取前端首页失败");
            return;
        }

        if (html.indexOf("/socket.io/socket.io.js") === -1) {
            html = html.replace(
                /<script\s+src=["']src\/settings\.[^"']+\.js["'][^>]*><\/script>/,
                '<script src="/socket.io/socket.io.js" charset="utf-8"></script>\n$&'
            );
        }

        res.type("html").send(html);
    });
}

app.get("/", sendIndex);
app.use(express.static(staticDir));

app.get("/health", function(req, res) {
    res.json({
        ok: true,
        staticDir: staticDir
    });
});

app.get("*", function(req, res) {
    sendIndex(req, res);
});

app.listen(port, "0.0.0.0", function() {
    console.log("7gui523 frontend listening on *:" + port);
    console.log("serving " + staticDir);
});
