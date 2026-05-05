cc.Class({
    extends: cc.Component,

    properties: {
        playerNameBox: {
            default: null,
            type: cc.EditBox
        },
        createButton: {
            default: null,
            type: cc.Button
        },
        joinButton: {
            default: null,
            type: cc.Button
        }
    },

    onLoad: function () {
        this.applyResponsiveLayout();
        var self = this;
        cc.view.setResizeCallback(function(){
            self.applyResponsiveLayout();
        });

        Grobal.ensureSocket();
        Grobal.bindSocket("hello", function(msg){
            console.log("server connected", msg);
        });
        Grobal.bindSocket("playError", function(msg){
            alert(msg);
        });
        Grobal.bindSocket("reconnectRoom", function(msg){
            self.handleReconnectResult(msg);
        });

        this.createButton.node.on("click", this.createCallback, this);
        this.joinButton.node.on("click", this.joinCallback, this);
        this.tryAutoReconnect();
    },

    applyResponsiveLayout: function() {
        var canvas = this.node.getComponent(cc.Canvas);
        this.configureResponsiveView(canvas);
        var size = cc.winSize || cc.size(960, 640);
        var width = size.width;
        var height = size.height;
        var isPortrait = height > width;

        if (canvas && canvas.node) {
            canvas.node.setContentSize(width, height);
        }

        var background = this.node.getChildByName("background");
        if (background) {
            background.setContentSize(width, height);
            background.setPosition(0, 0);
        }

        var logo = this.node.getChildByName("cocos");
        if (logo) {
            logo.setPosition(0, isPortrait ? height * 0.2 : height * 0.18);
            logo.setScale(isPortrait ? 0.92 : 1);
        }

        if (this.playerNameBox && this.playerNameBox.node) {
            this.playerNameBox.node.active = false;
        }

        var buttonWidth = Math.min(width * 0.78, 260);
        var centerY = isPortrait ? -height * 0.16 : -height * 0.2;
        this.layoutButton(this.createButton, 0, centerY + 34, buttonWidth, 56);
        this.layoutButton(this.joinButton, 0, centerY - 38, buttonWidth, 56);
    },

    configureResponsiveView: function(canvas) {
        if (!cc.view || !cc.view.getFrameSize) {
            return;
        }

        var frameSize = cc.view.getFrameSize();
        var isPortrait = frameSize.height > frameSize.width;
        var designHeight = isPortrait ? 960 : 640;
        var designWidth = Math.max(360, Math.round(designHeight * frameSize.width / frameSize.height));
        cc.view.setDesignResolutionSize(designWidth, designHeight, cc.ResolutionPolicy.SHOW_ALL);

        if (canvas) {
            canvas.designResolution = cc.size(designWidth, designHeight);
            canvas.fitWidth = false;
            canvas.fitHeight = false;
        }
    },

    layoutButton: function(button, x, y, width, height) {
        if (!button || !button.node) {
            return;
        }

        button.node.setPosition(x, y);
        button.node.setContentSize(width, height);
        var label = button.node.getComponentInChildren(cc.Label);
        if (label) {
            label.fontSize = 24;
            label.lineHeight = 28;
        }
    },

    createCallback: function () {
        var self = this;
        this.showRoomDialog({
            title: "\u521b\u5efa\u623f\u95f4",
            needRoomNum: false,
            onConfirm: function(values) {
                self.enterRoom("create", values.playerName, 0);
            }
        });
    },

    joinCallback: function () {
        var self = this;
        this.showRoomDialog({
            title: "\u52a0\u5165\u623f\u95f4",
            needRoomNum: true,
            onConfirm: function(values) {
                self.enterRoom("join", values.playerName, Number(values.roomNum));
            }
        });
    },

    enterRoom: function(type, playerName, roomNum) {
        Grobal.playerName = playerName;
        Grobal.playerToken = null;
        Grobal.resetGameCache();
        Grobal.roomWaitType = type;
        Grobal.roomNum = roomNum || 0;
        cc.director.loadScene("roomWait");
    },

    tryAutoReconnect: function() {
        var identity = Grobal.loadIdentity();
        if (!identity) {
            return;
        }

        Grobal.socket.emit("reconnectRoom", Grobal.buildAuthPayload(identity.playerName, identity.roomNum));
    },

    handleReconnectResult: function(msg) {
        var payload = typeof msg === "string" ? JSON.parse(msg) : msg;
        if (!payload.ok) {
            Grobal.clearIdentity();
            return;
        }

        var room = Grobal.applyEnterPayload(payload);
        Grobal.roomWaitType = "reconnect";
        if (room.status === "playing") {
            cc.director.loadScene("playing");
            return;
        }

        cc.director.loadScene("roomWait");
    },

    showRoomDialog: function(options) {
        if (typeof document === "undefined") {
            this.showPromptFallback(options);
            return;
        }

        this.ensureDialogStyle();
        var oldDialog = document.getElementById("game-room-dialog");
        if (oldDialog) {
            oldDialog.parentNode.removeChild(oldDialog);
        }

        var mask = document.createElement("div");
        mask.id = "game-room-dialog";
        mask.className = "game-dialog-mask";

        var panel = document.createElement("div");
        panel.className = "game-dialog-panel";

        var title = document.createElement("div");
        title.className = "game-dialog-title";
        title.textContent = options.title;
        panel.appendChild(title);

        var nameInput = this.createDialogInput("\u6635\u79f0", "text", "playerName");
        panel.appendChild(nameInput.wrap);

        var roomInput = null;
        if (options.needRoomNum) {
            roomInput = this.createDialogInput("6 \u4f4d\u623f\u95f4\u53f7", "tel", "roomNum");
            roomInput.input.maxLength = 6;
            panel.appendChild(roomInput.wrap);
        }

        var error = document.createElement("div");
        error.className = "game-dialog-error";
        panel.appendChild(error);

        var actions = document.createElement("div");
        actions.className = "game-dialog-actions";

        var cancelButton = document.createElement("button");
        cancelButton.type = "button";
        cancelButton.textContent = "\u53d6\u6d88";

        var confirmButton = document.createElement("button");
        confirmButton.type = "button";
        confirmButton.className = "primary";
        confirmButton.textContent = "\u786e\u5b9a";

        actions.appendChild(cancelButton);
        actions.appendChild(confirmButton);
        panel.appendChild(actions);
        mask.appendChild(panel);
        document.body.appendChild(mask);

        var close = function() {
            if (mask.parentNode) {
                mask.parentNode.removeChild(mask);
            }
        };

        var confirm = function() {
            var playerName = String(nameInput.input.value || "").trim();
            var roomNum = roomInput ? String(roomInput.input.value || "").trim() : "";
            if (!playerName) {
                error.textContent = "\u8bf7\u8f93\u5165\u6635\u79f0";
                return;
            }
            if (options.needRoomNum && !/^\d{6}$/.test(roomNum)) {
                error.textContent = "\u623f\u95f4\u53f7\u9700\u8981\u662f 6 \u4f4d\u6570\u5b57";
                return;
            }

            close();
            options.onConfirm({
                playerName: playerName,
                roomNum: roomNum
            });
        };

        cancelButton.onclick = close;
        confirmButton.onclick = confirm;
        mask.onclick = function(event) {
            if (event.target === mask) {
                close();
            }
        };
        panel.onkeydown = function(event) {
            if (event.key === "Enter") {
                confirm();
            }
        };
        nameInput.input.focus();
    },

    createDialogInput: function(labelText, type, name) {
        var wrap = document.createElement("label");
        wrap.className = "game-dialog-field";

        var label = document.createElement("span");
        label.textContent = labelText;

        var input = document.createElement("input");
        input.name = name;
        input.type = type;
        input.autocomplete = "off";

        wrap.appendChild(label);
        wrap.appendChild(input);

        return {
            wrap: wrap,
            input: input
        };
    },

    ensureDialogStyle: function() {
        if (document.getElementById("game-room-dialog-style")) {
            return;
        }

        var style = document.createElement("style");
        style.id = "game-room-dialog-style";
        style.textContent = [
            ".game-dialog-mask{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;}",
            ".game-dialog-panel{width:min(340px,100%);background:#17242b;color:#f4f0e8;border:1px solid rgba(255,255,255,.18);box-shadow:0 18px 50px rgba(0,0,0,.38);padding:22px 20px 18px;font-family:Arial,'Microsoft YaHei',sans-serif;}",
            ".game-dialog-title{font-size:22px;font-weight:700;margin-bottom:18px;text-align:center;}",
            ".game-dialog-field{display:block;margin-bottom:14px;font-size:14px;color:#c9d3d7;}",
            ".game-dialog-field span{display:block;margin-bottom:7px;}",
            ".game-dialog-field input{width:100%;height:42px;border:1px solid rgba(255,255,255,.24);background:#0d171c;color:#fff;font-size:18px;padding:0 10px;box-sizing:border-box;outline:none;}",
            ".game-dialog-error{min-height:22px;color:#ffcf6e;font-size:14px;line-height:22px;}",
            ".game-dialog-actions{display:flex;gap:12px;margin-top:8px;}",
            ".game-dialog-actions button{flex:1;height:44px;border:0;background:#d8dde0;color:#111;font-size:17px;}",
            ".game-dialog-actions button.primary{background:#20c7d9;color:#061014;font-weight:700;}"
        ].join("");
        document.head.appendChild(style);
    },

    showPromptFallback: function(options) {
        var playerName = window.prompt("\u8bf7\u8f93\u5165\u6635\u79f0");
        if (playerName === null || !String(playerName).trim()) {
            return;
        }

        var roomNum = "";
        if (options.needRoomNum) {
            roomNum = window.prompt("\u8bf7\u8f93\u5165 6 \u4f4d\u623f\u95f4\u53f7");
            if (roomNum === null || !/^\d{6}$/.test(String(roomNum).trim())) {
                alert("\u623f\u95f4\u53f7\u9700\u8981\u662f 6 \u4f4d\u6570\u5b57");
                return;
            }
        }

        options.onConfirm({
            playerName: String(playerName).trim(),
            roomNum: String(roomNum).trim()
        });
    }
});
