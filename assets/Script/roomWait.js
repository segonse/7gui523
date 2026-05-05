cc.Class({
    extends: cc.Component,

    properties: {
       roomNumLabel: {
           default: null,
           type: cc.Label
       },
       playerListLabel: {
           default: null,
           type: cc.Label
       }
    },

    onLoad: function () {
        this.boundRoomNum = 0;
        this.readyButtonNode = null;
        this.readyButtonLabel = null;
        this.lobbyPanelNode = null;
        this.lobbyTitleLabel = null;
        this.lobbyHintLabel = null;
        this.currentRoom = null;
        this.normalizeSceneLabels();
        this.ensureLobbyPanel();
        this.ensureReadyButton();
        this.applyResponsiveLayout();

        var self = this;
        var roomNumLabel = this.roomNumLabel;
        var playerListLabel = this.playerListLabel;
        cc.view.setResizeCallback(function(){
            self.applyResponsiveLayout();
        });

        Grobal.bindSocket("playError", function(msg){
            alert(msg);
        });

        Grobal.bindSocket("createRoom", function(msg){
            var room = Grobal.applyEnterPayload(msg);
            Grobal.roomNum = room.roomNum;
            bindRoomEvents(room.roomNum);
            updateRoom(room);
        });

        Grobal.bindSocket("joinRoom", function(msg){
            if (/^\d+$/.test(String(msg))) {
                Grobal.roomIndex = Number(msg);
                return;
            }

            var room = Grobal.applyEnterPayload(msg);
            bindRoomEvents(room.roomNum);
            updateRoom(room);
        });

        if (Grobal.roomNum) {
            bindRoomEvents(Grobal.roomNum);
        }

        if (Grobal.roomWaitType === "create") {
            Grobal.socket.emit("createRoom", Grobal.buildAuthPayload(Grobal.playerName, 0));
        }

        if (Grobal.roomWaitType === "join") {
            Grobal.socket.emit("joinRoom", Grobal.buildAuthPayload(Grobal.playerName, Grobal.roomNum));
        }

        if (Grobal.roomWaitType === "reconnect" && Grobal.roomSummary) {
            updateRoom(Grobal.roomSummary);
        }

        if (Grobal.roomWaitType === "return" && Grobal.roomSummary) {
            updateRoom(Grobal.roomSummary);
        }

        function bindRoomEvents(roomNum) {
            if (!roomNum || self.boundRoomNum === roomNum) {
                return;
            }

            self.boundRoomNum = roomNum;
            Grobal.bindSocket(roomNum + "joinRoom", function(msg){
                updateRoom(JSON.parse(msg));
            });

            Grobal.bindSocket(roomNum + "gameStart", function(){
                cc.director.loadScene("playing");
            });
        }

        function updateRoom(room){
            if (!cc.isValid(roomNumLabel) || !cc.isValid(playerListLabel)) {
                return;
            }

            if (!Grobal.roomNum) {
                Grobal.roomNum = room.roomNum;
            }

            bindRoomEvents(room.roomNum);
            self.currentRoom = room;
            roomNumLabel.string = "\u623f\u53f7 " + String(room.roomNum);
            playerListLabel.string = self.buildPlayerListText(room);
            self.updateActionButton(room);
        }
    },

    buildPlayerListText: function(room) {
        var playerList = room.playerList || [];
        var text = "";
        for (var i = 0; i < playerList.length; i++) {
            var player = playerList[i];
            var readyText = player.isOwner ? "\u623f\u4e3b" : (player.ready ? "\u5df2\u51c6\u5907" : "\u672a\u51c6\u5907");
            var onlineText = player.isOnline ? "" : " / \u79bb\u7ebf";
            text += (i + 1) + ". " + player.name + "    " + readyText + onlineText + "    \u603b\u5206 " + (player.totalScore || 0);
            if (i !== playerList.length - 1) {
                text += "\n";
            }
        }
        if (text === "") {
            text = "\u7b49\u5f85\u73a9\u5bb6\u52a0\u5165...";
        }
        return text;
    },

    normalizeSceneLabels: function() {
        this.detachLabelFromLegacyGroup(this.roomNumLabel);
        this.detachLabelFromLegacyGroup(this.playerListLabel);
    },

    detachLabelFromLegacyGroup: function(label) {
        if (!label || !label.node || label.node.parent === this.node) {
            return;
        }

        var legacyParent = label.node.parent;
        label.node.removeFromParent(false);
        this.node.addChild(label.node);
        label.node.active = true;
        label.node.setAnchorPoint(0.5, 0.5);
        if (legacyParent) {
            legacyParent.active = false;
        }
    },

    updateActionButton: function(room) {
        this.ensureReadyButton();
        var playerList = room.playerList || [];
        var currentPlayer = null;
        for (var i = 0; i < playerList.length; i++) {
            if (playerList[i].name === Grobal.playerName) {
                currentPlayer = playerList[i];
                break;
            }
        }

        var isOwner = currentPlayer && currentPlayer.isOwner;
        var isReady = currentPlayer && currentPlayer.ready;
        this.readyButtonNode.active = !!currentPlayer;
        var canClick = false;
        if (isOwner) {
            canClick = !!room.canStart;
            this.readyButtonLabel.string = canClick ? "\u5f00\u59cb" : "\u7b49\u5f85\u51c6\u5907";
        } else {
            canClick = !isReady;
            this.readyButtonLabel.string = isReady ? "\u5df2\u51c6\u5907\uff0c\u7b49\u623f\u4e3b\u5f00\u59cb" : "\u51c6\u5907";
        }
        this.readyButtonNode.getComponent(cc.Button).interactable = canClick;
        if (this.lobbyHintLabel) {
            var readyCount = 0;
            var needReadyCount = 0;
            for (var j = 0; j < playerList.length; j++) {
                if (!playerList[j].isOwner) {
                    needReadyCount++;
                }
                if (!playerList[j].isOwner && playerList[j].ready) {
                    readyCount++;
                }
            }
            this.lobbyHintLabel.string = playerList.length < 2 ?
                "\u81f3\u5c11 2 \u4eba\u624d\u80fd\u5f00\u59cb\uff0c\u628a\u623f\u53f7\u53d1\u7ed9\u670b\u53cb" :
                readyCount + "/" + needReadyCount + " \u5df2\u51c6\u5907\uff0c\u623f\u4e3b\u70b9\u51fb\u5f00\u59cb\u540e\u5f00\u5c40";
        }
        this.drawReadyButton({
            ready: !!isReady,
            owner: !!isOwner,
            disabled: !canClick
        });
    },

    ensureLobbyPanel: function() {
        if (this.lobbyPanelNode && cc.isValid(this.lobbyPanelNode)) {
            return;
        }

        var panel = new cc.Node("lobby panel");
        panel.addComponent(cc.Graphics);
        panel.zIndex = 1;
        this.node.addChild(panel);

        var titleNode = new cc.Node("lobby title");
        var titleLabel = titleNode.addComponent(cc.Label);
        titleLabel.string = "\u51c6\u5907\u4e0e\u603b\u5206";
        titleLabel.fontSize = 26;
        titleLabel.lineHeight = 32;
        titleNode.color = cc.color(248, 244, 232);
        titleNode.zIndex = 3;
        this.node.addChild(titleNode);

        var hintNode = new cc.Node("lobby hint");
        var hintLabel = hintNode.addComponent(cc.Label);
        hintLabel.string = "\u81f3\u5c11 2 \u4eba\u624d\u80fd\u5f00\u59cb";
        hintLabel.fontSize = 19;
        hintLabel.lineHeight = 24;
        hintLabel.horizontalAlign = cc.Label.HorizontalAlign.CENTER;
        hintLabel.overflow = cc.Label.Overflow.SHRINK;
        hintNode.color = cc.color(198, 217, 220);
        hintNode.zIndex = 3;
        this.node.addChild(hintNode);

        this.lobbyPanelNode = panel;
        this.lobbyTitleLabel = titleLabel;
        this.lobbyHintLabel = hintLabel;
    },

    drawLobbyPanel: function(width, height) {
        this.ensureLobbyPanel();
        var panelWidth = Math.min(width * 0.86, 560);
        var panelHeight = Math.min(height * 0.58, 420);
        var graphics = this.lobbyPanelNode.getComponent(cc.Graphics);
        graphics.clear();
        graphics.fillColor = cc.color(18, 34, 41, 238);
        graphics.rect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight);
        graphics.fill();
        graphics.strokeColor = cc.color(60, 190, 200, 150);
        graphics.lineWidth = 2;
        graphics.rect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight);
        graphics.stroke();
        this.lobbyPanelNode.setContentSize(panelWidth, panelHeight);
    },

    ensureReadyButton: function() {
        if (this.readyButtonNode && cc.isValid(this.readyButtonNode)) {
            return;
        }

        var node = new cc.Node("ready button");
        node.setContentSize(240, 56);
        node.addComponent(cc.Button);
        node.addComponent(cc.Graphics);

        var labelNode = new cc.Node("label");
        var label = labelNode.addComponent(cc.Label);
        label.string = "\u51c6\u5907";
        label.fontSize = 24;
        label.lineHeight = 30;
        label.overflow = cc.Label.Overflow.SHRINK;
        label.horizontalAlign = cc.Label.HorizontalAlign.CENTER;
        labelNode.setContentSize(220, 40);
        labelNode.color = cc.color(20, 30, 34);
        node.addChild(labelNode);

        node.on("click", this.readyCallback, this);
        node.zIndex = 4;
        this.node.addChild(node);
        this.readyButtonNode = node;
        this.readyButtonLabel = label;
        this.drawReadyButton(false);
        this.applyResponsiveLayout();
    },

    drawReadyButton: function(options) {
        if (!this.readyButtonNode) {
            return;
        }

        options = options || {};
        var graphics = this.readyButtonNode.getComponent(cc.Graphics);
        graphics.clear();
        graphics.fillColor = options.disabled ? cc.color(111, 128, 133) :
            (options.owner ? cc.color(255, 210, 94) : cc.color(32, 199, 217));
        graphics.rect(-120, -28, 240, 56);
        graphics.fill();
    },

    readyCallback: function() {
        if (!Grobal.roomNum) {
            alert("\u623f\u95f4\u5c1a\u672a\u521b\u5efa\u6210\u529f");
            return;
        }

        var isOwner = false;
        if (this.currentRoom && this.currentRoom.playerList) {
            for (var i = 0; i < this.currentRoom.playerList.length; i++) {
                var player = this.currentRoom.playerList[i];
                if (player.name === Grobal.playerName) {
                    isOwner = !!player.isOwner;
                    break;
                }
            }
        }

        Grobal.socket.emit(isOwner ? "startGame" : "ready", Grobal.playerName + "," + Grobal.roomNum);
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

        this.drawLobbyPanel(width, height);
        var panelCenterY = isPortrait ? height * 0.03 : height * 0.01;
        this.lobbyPanelNode.setPosition(0, panelCenterY);

        var roomY = panelCenterY + (isPortrait ? 150 : 126);
        if (this.lobbyTitleLabel && this.lobbyTitleLabel.node) {
            this.lobbyTitleLabel.node.setPosition(0, roomY + 54);
        }

        if (this.roomNumLabel && this.roomNumLabel.node) {
            this.roomNumLabel.node.setPosition(0, roomY);
            this.roomNumLabel.node.zIndex = 3;
            this.roomNumLabel.node.color = cc.color(255, 235, 162);
            this.roomNumLabel.fontSize = isPortrait ? 40 : 36;
            this.roomNumLabel.lineHeight = isPortrait ? 46 : 42;
        }

        if (this.playerListLabel && this.playerListLabel.node) {
            this.playerListLabel.node.setPosition(0, panelCenterY + (isPortrait ? 20 : 10));
            this.playerListLabel.node.setContentSize(Math.min(width * 0.76, 500), isPortrait ? 210 : 150);
            this.playerListLabel.node.zIndex = 3;
            this.playerListLabel.node.color = cc.color(238, 247, 248);
            this.playerListLabel.fontSize = 22;
            this.playerListLabel.lineHeight = 31;
            this.playerListLabel.overflow = cc.Label.Overflow.RESIZE_HEIGHT;
        }

        if (this.lobbyHintLabel && this.lobbyHintLabel.node) {
            this.lobbyHintLabel.node.setPosition(0, panelCenterY - (isPortrait ? 118 : 98));
            this.lobbyHintLabel.node.setContentSize(Math.min(width * 0.76, 500), 54);
        }

        if (this.readyButtonNode && cc.isValid(this.readyButtonNode)) {
            this.readyButtonNode.setPosition(0, panelCenterY - (isPortrait ? 190 : 155));
        }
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

    onDestroy: function () {
        Grobal.unbindSocket("createRoom");
        Grobal.unbindSocket("joinRoom");
        Grobal.unbindSocket("playError");

        if (this.boundRoomNum) {
            Grobal.unbindSocket(this.boundRoomNum + "joinRoom");
            Grobal.unbindSocket(this.boundRoomNum + "gameStart");
        }
    }
});
