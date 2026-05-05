cc.Class({
    extends: cc.Component,

    properties: {
        poker: {
           default: null,
           type: cc.Prefab
        },
        myNode: {
            default: null,
            type: cc.Node
        },
        displayNode: {
            default: null,
            type: cc.Node
        },
        playButton: {
            default: null,
            type: cc.Button
        },
        passButton: {
            default: null,
            type: cc.Button
        },
        readyButton: {
            default: null,
            type: cc.Button
        },
        buqiangButton: {
            default: null,
            type: cc.Button
        },
        qiangButton: {
            default: null,
            type: cc.Button
        },
        dizhuNode: {
            default: null,
            type: cc.Node
        },
        leftHandPokerNode: {
            default: null,
            type: cc.Node
        },
        leftDisplayNode: {
            default: null,
            type: cc.Node
        },
        rightHandPokerNode: {
            default: null,
            type: cc.Node
        },
        rightDisplayNode: {
            default: null,
            type: cc.Node
        },
        backPrefab: {
            default: null,
            type: cc.Prefab
        },
        clickTimeArray: null,
        pokerSpriteFrameMap: null
    },

    onLoad: function () {
        this.pokerSpriteFrameMap = {};
        this.clickTimeArray = [];
        this.scoreLabel = null;
        this.statusLabel = null;
        this.deckInfoNode = null;
        this.deckInfoLabel = null;
        this.historyButtonNode = null;
        this.historyButtonLabel = null;
        this.leaveButtonNode = null;
        this.leaveButtonLabel = null;
        this.currentHistoryMode = "image";
        this.historyCardImageMap = {};
        this.ensureTopHud();
        this.ensureHistoryButton();
        this.ensureDeckInfo();
        this.ensureLeaveButton();
        this.applyResponsiveLayout();

        var self = this;
        cc.view.setResizeCallback(function(){
            self.applyResponsiveLayout();
            if (self.myNode && cc.isValid(self.myNode)) {
                var myNodeScript = self.myNode.getComponent("MyNodeScript");
                if (myNodeScript && myNodeScript.refreshLayout) {
                    myNodeScript.refreshLayout();
                }
            }
        });

        this.playButton.node.on(cc.Node.EventType.TOUCH_START, this.playBCallBack, this);
        this.node.on(cc.Node.EventType.TOUCH_START, this.nodeDoubleClickCallBack, this);
        this.passButton.node.on(cc.Node.EventType.TOUCH_START, this.passCallBack, this);
        this.readyButton.node.on(cc.Node.EventType.TOUCH_START, this.readyCallBack, this);

        this.playButton.node.active = false;
        this.passButton.node.active = false;
        this.readyButton.node.active = false;
        this.buqiangButton.node.active = false;
        this.qiangButton.node.active = false;
        if (this.dizhuNode) {
            this.dizhuNode.active = false;
        }

        cc.loader.loadRes("imgs/poker", cc.SpriteAtlas, function (err, assets) {
            if (err) {
                alert("牌面资源加载失败");
                return;
            }

            var sflist = assets.getSpriteFrames();
            for(var i = 0; i < sflist.length; i++){
                var sf = sflist[i];
                self.pokerSpriteFrameMap[sf._name] = sf;
            }
            self.prepareHistoryCardImages(sflist);

            self.init();
        });
    },

    applyResponsiveLayout: function() {
        var canvas = this.node.getComponent(cc.Canvas);
        this.configureResponsiveView(canvas);
        var size = cc.winSize || cc.size(960, 640);
        var width = size.width;
        var height = size.height;
        var isPortrait = height > width;
        var bottom = -height / 2;
        var top = height / 2;

        if (canvas && canvas.node) {
            canvas.node.setContentSize(width, height);
        }

        var background = this.node.getChildByName("background");
        if (background) {
            background.setContentSize(width, height);
            background.setPosition(0, 0);
        }

        var handHeight = isPortrait ? Math.min(250, Math.max(190, height * 0.28)) : Math.min(210, Math.max(170, height * 0.31));
        if (this.myNode) {
            this.myNode.setAnchorPoint(0, 0);
            this.myNode.setContentSize(width, handHeight);
            this.myNode.setPosition(-width / 2, bottom);
        }

        var buttonY = bottom + handHeight + (isPortrait ? 34 : 28);
        var buttonGap = isPortrait ? 118 : 126;
        this.layoutButton(this.passButton, -buttonGap / 2, buttonY);
        this.layoutButton(this.playButton, buttonGap / 2, buttonY);
        this.layoutButton(this.readyButton, 0, buttonY);
        this.layoutButton(this.buqiangButton, -buttonGap / 2, buttonY);
        this.layoutButton(this.qiangButton, buttonGap / 2, buttonY);

        if (this.displayNode) {
            this.displayNode.setPosition(0, isPortrait ? -height * 0.05 : -height * 0.08);
        }

        var sideY = isPortrait ? Math.min(top - 180, height * 0.22) : Math.min(top - 145, height * 0.2);
        var sideX = Math.max(135, width * 0.32);
        var leftNode = this.leftHandPokerNode ? this.leftHandPokerNode.parent : null;
        var rightNode = this.rightHandPokerNode ? this.rightHandPokerNode.parent : null;
        if (leftNode) {
            leftNode.setPosition(-sideX, sideY);
            leftNode.setScale(isPortrait ? 0.82 : 1);
        }
        if (rightNode) {
            rightNode.setPosition(sideX, sideY);
            rightNode.setScale(isPortrait ? 0.82 : 1);
        }

        if (this.scoreLabel && cc.isValid(this.scoreLabel.node)) {
            this.scoreLabel.node.setPosition(-width / 2 + (isPortrait ? 18 : 24), top - (isPortrait ? 48 : 36));
            this.scoreLabel.node.setContentSize(Math.min(width * 0.52, isPortrait ? 250 : 360), isPortrait ? 92 : 62);
        }

        if (this.statusLabel && cc.isValid(this.statusLabel.node)) {
            this.statusLabel.node.setPosition(0, top - (isPortrait ? 118 : 82));
            this.statusLabel.node.setContentSize(Math.min(width * 0.78, 620), isPortrait ? 62 : 44);
        }

        var rightBaseX = width / 2 - (isPortrait ? 44 : 50);
        var hudY = top - (isPortrait ? 50 : 38);
        if (this.leaveButtonNode && cc.isValid(this.leaveButtonNode)) {
            this.leaveButtonNode.setPosition(rightBaseX, hudY);
        }

        if (this.historyButtonNode && cc.isValid(this.historyButtonNode)) {
            this.historyButtonNode.setPosition(rightBaseX - (isPortrait ? 62 : 72), hudY);
        }

        if (this.deckInfoNode && cc.isValid(this.deckInfoNode)) {
            this.deckInfoNode.setPosition(rightBaseX - (isPortrait ? 124 : 148), hudY);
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

    layoutButton: function(button, x, y) {
        if (!button || !button.node) {
            return;
        }

        button.node.setPosition(x, y);
        button.node.setContentSize(112, 48);
        var label = button.node.getComponentInChildren(cc.Label);
        if (label) {
            label.fontSize = 24;
            label.lineHeight = 28;
        }
    },

    ensureTopHud: function() {
        this.ensureScoreLabel();
        this.ensureStatusLabel();
    },

    ensureScoreLabel: function() {
        if (this.scoreLabel && cc.isValid(this.scoreLabel.node)) {
            return;
        }

        var node = new cc.Node("score label");
        var label = node.addComponent(cc.Label);
        label.string = "";
        label.fontSize = 18;
        label.lineHeight = 24;
        label.horizontalAlign = cc.Label.HorizontalAlign.LEFT;
        label.verticalAlign = cc.Label.VerticalAlign.TOP;
        label.overflow = cc.Label.Overflow.SHRINK;
        node.setAnchorPoint(0, 0.5);
        node.color = cc.color(255, 242, 185);
        node.zIndex = 5;
        this.node.addChild(node);
        this.scoreLabel = label;
    },

    ensureStatusLabel: function() {
        if (this.statusLabel && cc.isValid(this.statusLabel.node)) {
            return;
        }

        var node = new cc.Node("player status label");
        var label = node.addComponent(cc.Label);
        label.string = "";
        label.fontSize = 18;
        label.lineHeight = 24;
        label.horizontalAlign = cc.Label.HorizontalAlign.CENTER;
        label.verticalAlign = cc.Label.VerticalAlign.TOP;
        label.overflow = cc.Label.Overflow.SHRINK;
        node.color = cc.color(245, 245, 245);
        this.node.addChild(node);
        this.statusLabel = label;
    },

    ensureDeckInfo: function() {
        if (this.deckInfoNode && cc.isValid(this.deckInfoNode)) {
            return;
        }

        var node = new cc.Node("deck info");
        node.setContentSize(52, 66);
        node.zIndex = 5;
        node.addComponent(cc.Graphics);

        var labelNode = new cc.Node("label");
        var label = labelNode.addComponent(cc.Label);
        label.string = "54/54";
        label.fontSize = 15;
        label.lineHeight = 18;
        label.horizontalAlign = cc.Label.HorizontalAlign.CENTER;
        labelNode.setPosition(0, -34);
        labelNode.setContentSize(60, 20);
        labelNode.color = cc.color(238, 247, 248);
        node.addChild(labelNode);

        this.node.addChild(node);
        this.deckInfoNode = node;
        this.deckInfoLabel = label;
        this.drawDeckInfo();
    },

    drawDeckInfo: function() {
        if (!this.deckInfoNode) {
            return;
        }

        var graphics = this.deckInfoNode.getComponent(cc.Graphics);
        graphics.clear();
        graphics.fillColor = cc.color(24, 48, 58, 238);
        graphics.rect(-17, -12, 34, 42);
        graphics.fill();
        graphics.strokeColor = cc.color(255, 236, 170, 220);
        graphics.lineWidth = 2;
        graphics.rect(-17, -12, 34, 42);
        graphics.stroke();
        graphics.fillColor = cc.color(255, 236, 170, 210);
        graphics.rect(-9, 15, 18, 4);
        graphics.fill();
    },

    ensureHistoryButton: function() {
        if (this.historyButtonNode && cc.isValid(this.historyButtonNode)) {
            return;
        }

        var node = new cc.Node("history button");
        node.setContentSize(54, 66);
        node.zIndex = 5;
        node.addComponent(cc.Button);
        node.addComponent(cc.Graphics);

        var labelNode = new cc.Node("label");
        var label = labelNode.addComponent(cc.Label);
        label.string = "\u5386\u53f2";
        label.fontSize = 15;
        label.lineHeight = 18;
        label.horizontalAlign = cc.Label.HorizontalAlign.CENTER;
        labelNode.setContentSize(54, 20);
        labelNode.setPosition(0, -34);
        labelNode.color = cc.color(255, 242, 185);
        node.addChild(labelNode);

        node.on("click", this.showHistoryCallback, this);
        this.node.addChild(node);
        this.historyButtonNode = node;
        this.historyButtonLabel = label;
        this.drawHistoryButton();
    },

    drawHistoryButton: function() {
        if (!this.historyButtonNode) {
            return;
        }

        var graphics = this.historyButtonNode.getComponent(cc.Graphics);
        graphics.clear();
        graphics.strokeColor = cc.color(255, 236, 170, 220);
        graphics.lineWidth = 2;
        graphics.rect(-15, -12, 30, 35);
        graphics.stroke();
        graphics.strokeColor = cc.color(255, 236, 170, 150);
        graphics.moveTo(-9, 12);
        graphics.lineTo(9, 12);
        graphics.moveTo(-9, 3);
        graphics.lineTo(9, 3);
        graphics.moveTo(-9, -6);
        graphics.lineTo(4, -6);
        graphics.stroke();
    },

    ensureLeaveButton: function() {
        if (this.leaveButtonNode && cc.isValid(this.leaveButtonNode)) {
            return;
        }

        var node = new cc.Node("leave room button");
        node.setContentSize(58, 48);
        node.zIndex = 6;
        node.addComponent(cc.Button);
        node.addComponent(cc.Graphics);

        var labelNode = new cc.Node("label");
        var label = labelNode.addComponent(cc.Label);
        label.string = "\u9000\u51fa";
        label.fontSize = 17;
        label.lineHeight = 20;
        label.horizontalAlign = cc.Label.HorizontalAlign.CENTER;
        labelNode.setContentSize(54, 22);
        labelNode.color = cc.color(255, 238, 210);
        node.addChild(labelNode);

        node.on("click", this.leaveRoomCallback, this);
        this.node.addChild(node);
        this.leaveButtonNode = node;
        this.leaveButtonLabel = label;
        this.drawLeaveButton();
    },

    drawLeaveButton: function() {
        if (!this.leaveButtonNode) {
            return;
        }

        var graphics = this.leaveButtonNode.getComponent(cc.Graphics);
        graphics.clear();
        graphics.fillColor = cc.color(112, 44, 37, 235);
        graphics.rect(-29, -21, 58, 42);
        graphics.fill();
        graphics.strokeColor = cc.color(255, 190, 150, 180);
        graphics.lineWidth = 1;
        graphics.rect(-28, -20, 56, 40);
        graphics.stroke();
    },

    prepareHistoryCardImages: function(spriteFrames) {
        this.historyCardImageMap = {};
        if (typeof document === "undefined" || !spriteFrames || !spriteFrames.length) {
            return;
        }

        for (var i = 0; i < spriteFrames.length; i++) {
            var spriteFrame = spriteFrames[i];
            var imageData = this.extractSpriteFrameImage(spriteFrame);
            if (imageData) {
                this.historyCardImageMap[spriteFrame._name] = imageData;
            }
        }
    },

    extractSpriteFrameImage: function(spriteFrame) {
        if (!spriteFrame || !spriteFrame._texture || !spriteFrame._rect) {
            return null;
        }

        var texture = spriteFrame._texture;
        var element = texture._htmlElement || null;
        var source = texture.nativeUrl || texture.url || texture._nativeUrl || texture._url;
        if (!source && texture._htmlElement) {
            source = texture._htmlElement.src || texture._htmlElement.currentSrc || "";
        }
        if (source && typeof source !== "string") {
            source = source.src || source.currentSrc || "";
        }
        if (!source) {
            return null;
        }

        var rect = spriteFrame._rect;
        var rotated = !!spriteFrame._rotated;
        return {
            source: source,
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
            rotated: rotated,
            element: element
        };
    },

    init: function() {
        var self = this;

        Grobal.bindSocket("playError", function(msg){
            alert(msg);
        });

        Grobal.bindSocket(Grobal.playerName + "state", function(msg){
            self.applyState(JSON.parse(msg));
        });

        Grobal.bindSocket(Grobal.roomNum + "gameOver", function(msg){
            self.handleGameOver(JSON.parse(msg));
        });

        Grobal.bindSocket(Grobal.roomNum + "gameAborted", function(msg){
            self.handleGameAborted(JSON.parse(msg));
        });

        Grobal.bindSocket(Grobal.roomNum + "roomDissolved", function(msg){
            self.handleRoomDissolved(JSON.parse(msg));
        });

        Grobal.bindSocket("leaveRoom", function(msg){
            self.handleLeaveRoom(JSON.parse(msg));
        });

        Grobal.socket.emit("syncState", Grobal.playerName);
    },

    applyState: function(state) {
        Grobal.gameState = state;
        Grobal.roomIndex = state.seatIndex;
        Grobal.allPokers = state.handCards.slice();
        Grobal.allPokers.sort(function(a, b){
            return b.sortValue - a.sortValue;
        });

        var myNodeScript = this.myNode.getComponent("MyNodeScript");
        myNodeScript.displayPokers(Grobal.allPokers, this.pokerSpriteFrameMap);
        Grobal.resetSelectPokers();
        this.applyResponsiveLayout();
        if (myNodeScript.refreshLayout) {
            myNodeScript.refreshLayout();
        }

        this.updatePlayerCounts(state);
        this.updateScoreLabel(state);
        this.updateStatusLabel(state);
        this.updateDeckInfo(state);
        this.renderTableState(state);

        this.playButton.node.active = !!state.canPlay;
        this.passButton.node.active = !!state.canPass;
        this.readyButton.node.active = state.phase === "finished";
    },

    updatePlayerCounts: function(state) {
        var myIndex = state.seatIndex;
        var playerCount = state.players.length;
        if (playerCount <= 1) {
            this.displayBackPokers(this.leftHandPokerNode, 0);
            this.displayBackPokers(this.rightHandPokerNode, 0);
            return;
        }

        if (playerCount === 2) {
            var opponent = state.players[(myIndex + 1) % playerCount];
            this.displayBackPokers(this.leftHandPokerNode, 0);
            this.displayBackPokers(this.rightHandPokerNode, opponent ? opponent.handCount : 0);
            return;
        }

        var leftPlayer = state.players[(myIndex + playerCount - 1) % playerCount];
        var rightPlayer = state.players[(myIndex + 1) % playerCount];
        this.displayBackPokers(this.leftHandPokerNode, leftPlayer ? leftPlayer.handCount : 0);
        this.displayBackPokers(this.rightHandPokerNode, rightPlayer ? rightPlayer.handCount : 0);
    },

    updateStatusLabel: function(state) {
        this.ensureStatusLabel();
        var currentPlayer = state.players[state.turnIndex];
        var winnerPlayer = state.players[state.currentWinnerIndex];
        var parts = [];
        if (currentPlayer) {
            parts.push("\u8f6e\u5230 " + currentPlayer.name);
        }
        if (winnerPlayer && state.currentPlay) {
            parts.push("\u5f53\u524d " + winnerPlayer.name + " \u9886\u5148");
        }
        var leaderText = "";
        if (state.lastAction && state.lastAction.startInfo && state.lastAction.startInfo.diceLog && state.lastAction.startInfo.diceLog.length > 0) {
            leaderText = "\n" + this.formatDiceLog(state.lastAction.startInfo.diceLog);
        }

        this.statusLabel.string = parts.join("   ") + leaderText;
    },

    updateScoreLabel: function(state) {
        this.ensureScoreLabel();
        var lines = ["\u672c\u5c40\u79ef\u5206"];
        for (var i = 0; i < state.players.length; i++) {
            var player = state.players[i];
            var prefix = player.seatIndex === state.seatIndex ? "\u6211 " : "";
            lines.push(prefix + player.name + "  " + player.score + "\u5206");
        }
        this.scoreLabel.string = lines.join("\n");
    },

    updateDeckInfo: function(state) {
        this.ensureDeckInfo();
        this.deckInfoLabel.string = (typeof state.deckCount === "number" ? state.deckCount : 0) + "/54";
    },

    formatDiceLog: function(diceLog) {
        var lastRound = diceLog[diceLog.length - 1] || [];
        var parts = [];
        for (var i = 0; i < lastRound.length; i++) {
            parts.push(lastRound[i].name + ":" + lastRound[i].roll);
        }
        return "\u9ab0\u5b50 " + parts.join("  ");
    },

    showHistoryCallback: function() {
        var history = Grobal.gameState && Grobal.gameState.history ? Grobal.gameState.history : [];
        if (!history.length) {
            alert("\u6682\u65e0\u51fa\u724c\u5386\u53f2");
            return;
        }

        this.showHistoryPanel(history);
    },

    showHistoryPanel: function(history) {
        if (typeof document === "undefined") {
            alert(this.formatHistoryText(history));
            return;
        }

        this.ensureHistoryPanelStyle();
        var oldPanel = document.getElementById("game-history-panel");
        if (oldPanel) {
            oldPanel.parentNode.removeChild(oldPanel);
        }

        var mask = document.createElement("div");
        mask.id = "game-history-panel";
        mask.className = "game-history-mask";

        var panel = document.createElement("div");
        panel.className = "game-history-panel";

        var header = document.createElement("div");
        header.className = "game-history-header";
        var title = document.createElement("div");
        title.className = "game-history-title";
        title.textContent = "\u51fa\u724c\u5386\u53f2";
        var closeButton = document.createElement("button");
        closeButton.type = "button";
        closeButton.textContent = "\u5173\u95ed";
        header.appendChild(title);
        header.appendChild(closeButton);
        panel.appendChild(header);

        var tabs = document.createElement("div");
        tabs.className = "game-history-tabs";
        var imageTab = document.createElement("button");
        imageTab.type = "button";
        imageTab.textContent = "\u56fe\u7247";
        var textTab = document.createElement("button");
        textTab.type = "button";
        textTab.textContent = "\u6587\u5b57";
        tabs.appendChild(imageTab);
        tabs.appendChild(textTab);
        panel.appendChild(tabs);

        var body = document.createElement("div");
        body.className = "game-history-body";
        panel.appendChild(body);
        mask.appendChild(panel);
        document.body.appendChild(mask);

        var self = this;
        var close = function() {
            if (mask.parentNode) {
                mask.parentNode.removeChild(mask);
            }
        };
        var render = function(mode) {
            self.currentHistoryMode = mode;
            imageTab.className = mode === "image" ? "active" : "";
            textTab.className = mode === "text" ? "active" : "";
            body.innerHTML = "";
            if (mode === "text") {
                var pre = document.createElement("pre");
                pre.textContent = self.formatHistoryText(history);
                body.appendChild(pre);
                return;
            }
            self.renderHistoryImageMode(body, history);
        };

        closeButton.onclick = close;
        mask.onclick = function(event) {
            if (event.target === mask) {
                close();
            }
        };
        imageTab.onclick = function() {
            render("image");
        };
        textTab.onclick = function() {
            render("text");
        };
        render(this.currentHistoryMode || "image");
    },

    renderHistoryImageMode: function(body, history) {
        var rounds = this.buildHistoryRounds(history);
        for (var i = 0; i < rounds.length; i++) {
            var round = rounds[i];
            var row = document.createElement("div");
            row.className = "game-history-row";

            var meta = document.createElement("div");
            meta.className = "game-history-meta";
            meta.textContent = "\u7b2c" + round.roundIndex + "\u8f6e  \u5df2\u51fa " + round.cards.length + " \u5f20  \u5206\u724c " + round.score + " \u5206";
            row.appendChild(meta);

            var cardsWrap = document.createElement("div");
            cardsWrap.className = "game-history-cards";
            if (round.cards && round.cards.length) {
                for (var j = 0; j < round.cards.length; j++) {
                    cardsWrap.appendChild(this.createHistoryCardElement(round.cards[j]));
                }
            }
            else {
                var empty = document.createElement("span");
                empty.className = "game-history-empty";
                empty.textContent = "\u672c\u8f6e\u8fd8\u6ca1\u6709\u51fa\u724c";
                cardsWrap.appendChild(empty);
            }
            row.appendChild(cardsWrap);
            body.appendChild(row);
        }
    },

    buildHistoryRounds: function(history) {
        var roundMap = {};
        var rounds = [];
        for (var i = 0; i < history.length; i++) {
            var item = history[i];
            var roundIndex = item.roundIndex || 1;
            if (!roundMap[roundIndex]) {
                roundMap[roundIndex] = {
                    roundIndex: roundIndex,
                    cards: [],
                    score: 0
                };
                rounds.push(roundMap[roundIndex]);
            }

            if ((item.type === "play" || item.type === "kill_match") && item.cards && item.cards.length) {
                for (var j = 0; j < item.cards.length; j++) {
                    roundMap[roundIndex].cards.push(item.cards[j]);
                    roundMap[roundIndex].score += this.getCardScore(item.cards[j]);
                }
            }
        }

        rounds.sort(function(a, b) {
            return a.roundIndex - b.roundIndex;
        });
        for (var k = 0; k < rounds.length; k++) {
            rounds[k].cards = this.sortHistoryCards(rounds[k].cards);
        }
        return rounds;
    },

    sortHistoryCards: function(cards) {
        return cards.slice().sort(function(a, b) {
            var bValue = typeof b.sortValue === "number" ? b.sortValue : 0;
            var aValue = typeof a.sortValue === "number" ? a.sortValue : 0;
            if (bValue !== aValue) {
                return bValue - aValue;
            }
            return String(a.name || "").localeCompare(String(b.name || ""));
        });
    },

    getCardScore: function(card) {
        if (!card) {
            return 0;
        }
        if (card.rank === "5") {
            return 5;
        }
        if (card.rank === "10" || card.rank === "K") {
            return 10;
        }
        return 0;
    },

    getHistoryActionText: function(item) {
        if (item.type === "play") {
            return item.playerName + " \u51fa\u724c";
        }
        if (item.type === "kill_match") {
            return item.playerName + " \u6740\u6b7b\u6bd4\u8d5b";
        }
        if (item.type === "pass") {
            return item.playerName + " \u8fc7";
        }
        if (item.type === "round_end") {
            return item.playerName + " \u6536\u5206 +" + item.scoreGain;
        }
        if (item.type === "game_end") {
            return item.playerName + " \u6536\u5c3e +" + item.scoreGain;
        }
        if (item.type === "round_start") {
            return item.playerName + " \u5148\u51fa";
        }
        return item.message || "";
    },

    createHistoryCardElement: function(card) {
        var imageElement = this.createHistoryCardImageElement(card);
        if (imageElement) {
            return imageElement;
        }

        var el = document.createElement("span");
        el.className = "game-history-card";
        var suit = this.getCardSuitText(card);
        var rank = card.isJoker || card.rank === "W" ? "\u738b" : card.rank;
        if (suit === "\u7ea2" || suit === "\u65b9") {
            el.className += " red";
        }
        el.innerHTML = "<b>" + rank + "</b><em>" + suit + "</em>";
        return el;
    },

    createHistoryCardImageElement: function(card) {
        if (!card || !this.historyCardImageMap) {
            return null;
        }

        var imageData = this.historyCardImageMap[card.name] || this.historyCardImageMap[card.name + ".jpg"];
        if (!imageData || !imageData.source) {
            return null;
        }

        var wrap = document.createElement("span");
        wrap.className = "game-history-card-image";
        var inner = document.createElement("span");
        inner.className = "game-history-card-image-inner";
        inner.style.backgroundImage = "url('" + imageData.source + "')";
        inner.style.backgroundPosition = "-" + imageData.x + "px -" + imageData.y + "px";
        inner.style.width = imageData.width + "px";
        inner.style.height = imageData.height + "px";
        inner.style.transform = imageData.rotated ? "rotate(90deg) scale(0.38)" : "scale(0.38)";
        if (imageData.rotated) {
            inner.style.transformOrigin = "0 0";
            inner.style.left = "40px";
        }
        wrap.appendChild(inner);
        return wrap;
    },

    getCardSuitText: function(card) {
        if (card.isJoker || card.rank === "W") {
            return "\u9b3c";
        }

        var suitMap = {
            heitao: "\u9ed1",
            hongxin: "\u7ea2",
            meihua: "\u6885",
            fangzhuan: "\u65b9"
        };
        return suitMap[card.colourType] || "";
    },

    ensureHistoryPanelStyle: function() {
        if (document.getElementById("game-history-panel-style")) {
            return;
        }

        var style = document.createElement("style");
        style.id = "game-history-panel-style";
        style.textContent = [
            ".game-history-mask{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.58);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;font-family:Arial,'Microsoft YaHei',sans-serif;}",
            ".game-history-panel{width:min(760px,100%);max-height:min(82vh,720px);background:#122128;color:#f7f1df;border:1px solid rgba(255,236,170,.32);box-shadow:0 24px 70px rgba(0,0,0,.48);display:flex;flex-direction:column;}",
            ".game-history-header{display:flex;align-items:center;justify-content:space-between;padding:16px 16px 10px;border-bottom:1px solid rgba(255,255,255,.08);}",
            ".game-history-title{font-size:22px;font-weight:700;letter-spacing:.08em;}",
            ".game-history-header button,.game-history-tabs button{border:0;background:#263d47;color:#f7f1df;height:34px;padding:0 14px;font-size:15px;}",
            ".game-history-tabs{display:flex;gap:8px;padding:12px 16px 6px;}",
            ".game-history-tabs button.active{background:#f4cc62;color:#121a1f;font-weight:700;}",
            ".game-history-body{overflow:auto;padding:8px 16px 18px;}",
            ".game-history-row{padding:12px 0;border-bottom:1px solid rgba(255,255,255,.08);}",
            ".game-history-meta{font-size:14px;color:#b8ccd1;margin-bottom:9px;letter-spacing:.03em;}",
            ".game-history-cards{display:flex;gap:5px;row-gap:8px;flex-wrap:wrap;align-items:center;}",
            ".game-history-card-image{width:40px;height:57px;position:relative;display:inline-block;overflow:hidden;border-radius:4px;box-shadow:0 5px 12px rgba(0,0,0,.28);background:#f9f4e6;}",
            ".game-history-card-image-inner{position:absolute;left:0;top:0;display:block;transform-origin:0 0;background-repeat:no-repeat;}",
            ".game-history-card{width:38px;height:52px;background:#f9f4e6;color:#18232a;border-radius:5px;box-shadow:0 5px 14px rgba(0,0,0,.25);display:inline-flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;}",
            ".game-history-card.red{color:#c3352b;}",
            ".game-history-card b{font-size:17px;margin-bottom:5px;}",
            ".game-history-card em{font-size:12px;font-style:normal;}",
            ".game-history-empty{color:#f4cc62;font-size:17px;}",
            ".game-history-body pre{white-space:pre-wrap;margin:0;font-size:15px;line-height:1.75;color:#edf4f2;}"
        ].join("");
        document.head.appendChild(style);
    },

    formatHistoryText: function(history) {
        var lines = ["\u672c\u5c40\u5386\u53f2"];
        for (var i = 0; i < history.length; i++) {
            var item = history[i];
            var prefix = "\u7b2c" + item.roundIndex + "\u8f6e ";
            if (item.type === "play" || item.type === "kill_match") {
                lines.push(prefix + item.playerName + ": " + this.formatCards(item.cards));
                continue;
            }
            if (item.type === "pass") {
                lines.push(prefix + item.playerName + ": \u8fc7");
                continue;
            }
            if (item.type === "round_end") {
                lines.push(prefix + item.playerName + ": \u6536\u5206 +" + item.scoreGain);
                continue;
            }
            if (item.type === "game_end") {
                lines.push(prefix + item.playerName + ": \u6536\u5c3e +" + item.scoreGain);
                continue;
            }
            if (item.type === "round_start") {
                lines.push(prefix + item.playerName + ": \u5148\u51fa");
            }
        }
        return lines.join("\n");
    },

    formatCards: function(cards) {
        if (!cards || !cards.length) {
            return "";
        }

        var result = [];
        for (var i = 0; i < cards.length; i++) {
            result.push(this.formatCard(cards[i]));
        }
        return result.join(" ");
    },

    formatCard: function(card) {
        if (card.isJoker || card.rank === "W") {
            return "\u738b";
        }

        var suitMap = {
            heitao: "\u9ed1",
            hongxin: "\u7ea2",
            meihua: "\u6885",
            fangzhuan: "\u65b9"
        };
        return (suitMap[card.colourType] || "") + card.rank;
    },

    renderTableState: function(state) {
        this.displayNode.removeAllChildren();
        this.leftDisplayNode.removeAllChildren();
        this.rightDisplayNode.removeAllChildren();

        if (state.currentPlay) {
            this.renderPlayAtSeat(state.currentPlay.seatIndex, state.currentPlay.cards);
            return;
        }

        if (state.lastAction && state.lastAction.type === "pass") {
            this.renderPassAtSeat(state.lastAction.seatIndex);
            return;
        }

        if (state.lastAction && state.lastAction.type === "round_end") {
            this.renderRoundEndAtSeat(state.lastAction.seatIndex, state.lastAction.scoreGain);
        }
    },

    renderPlayAtSeat: function(seatIndex, cards) {
        var targetNode = this.getDisplayNodeBySeat(seatIndex);
        this.displayPokers(cards, targetNode);
    },

    renderPassAtSeat: function(seatIndex) {
        this.addLabel(this.getDisplayNodeBySeat(seatIndex), "过");
    },

    renderRoundEndAtSeat: function(seatIndex, scoreGain) {
        this.addLabel(this.getDisplayNodeBySeat(seatIndex), "收分 +" + scoreGain);
    },

    getDisplayNodeBySeat: function(seatIndex) {
        var myIndex = Grobal.roomIndex;
        var playerCount = Grobal.gameState && Grobal.gameState.players ? Grobal.gameState.players.length : 3;
        if (seatIndex === myIndex) {
            return this.displayNode;
        }
        if (playerCount === 2) {
            return this.rightDisplayNode;
        }
        if (seatIndex === (myIndex + playerCount - 1) % playerCount) {
            return this.leftDisplayNode;
        }
        return this.rightDisplayNode;
    },

    playBCallBack: function() {
        if (Grobal.selectPokers.length === 0) {
            alert("请选择要出的牌");
            return;
        }

        Grobal.socket.emit("play", JSON.stringify({
            playerName: Grobal.playerName,
            pokerList: Grobal.selectPokers,
            isPass: false
        }));
    },

    passCallBack: function() {
        Grobal.socket.emit("play", JSON.stringify({
            playerName: Grobal.playerName,
            pokerList: [],
            isPass: true
        }));
    },

    readyCallBack: function() {
        cc.director.loadScene("roomWait");
    },

    nodeDoubleClickCallBack: function(event){
        var target = event && event.target;
        var canClearByDoubleClick = false;
        if (target === this.node) {
            canClearByDoubleClick = true;
        }
        else if (target && target.name === "background") {
            canClearByDoubleClick = true;
        }

        if (!canClearByDoubleClick) {
            this.clickTimeArray.splice(0, this.clickTimeArray.length);
            return;
        }

        var currentTime = new Date().valueOf();
        var preClickTime = this.clickTimeArray.pop();
        if(preClickTime){
            if(currentTime - preClickTime < 200){
                this.myNode.getComponent("MyNodeScript").pokerAllDown();
            }
            else{
                this.clickTimeArray.push(currentTime);
            }
        }
        else{
            this.clickTimeArray.push(currentTime);
        }
    },

    handleGameOver: function(result) {
        var textList = [];
        for (var i = 0; i < result.players.length; i++) {
            textList.push(result.players[i].name + " 本局:" + result.players[i].score + " 总分:" + (result.players[i].totalScore || 0));
        }
        if (result.room) {
            Grobal.roomSummary = result.room;
        }
        alert("本局结束\n" + textList.join("\n"));
        this.playButton.node.active = false;
        this.passButton.node.active = false;
        this.readyButton.node.active = false;
        Grobal.roomWaitType = "return";
        cc.director.loadScene("roomWait");
    },

    handleGameAborted: function(result) {
        if (result.roomSummary) {
            Grobal.roomSummary = result.roomSummary;
        }
        alert(result.message || "当前这局已作废");
        Grobal.roomWaitType = "return";
        cc.director.loadScene("roomWait");
    },

    handleRoomDissolved: function(result) {
        alert(result.message || "房间已解散");
        this.returnToMainScene(true);
    },

    handleLeaveRoom: function(result) {
        if (result.action === "dissolved" || result.action === "left") {
            this.returnToMainScene(true);
        }
    },

    leaveRoomCallback: function() {
        var isOwner = false;
        var state = Grobal.gameState;
        if (state && state.players) {
            for (var i = 0; i < state.players.length; i++) {
                if (state.players[i].name === Grobal.playerName) {
                    isOwner = !!state.players[i].isOwner;
                    break;
                }
            }
        }

        var message = isOwner ?
            "你是房主，退出会直接解散房间，确定吗？" :
            "退出会作废当前这一局，并回到准备阶段，确定吗？";
        if (typeof window !== "undefined" && window.confirm && !window.confirm(message)) {
            return;
        }

        Grobal.socket.emit("leaveRoom", Grobal.playerName + "," + Grobal.roomNum);
    },

    returnToMainScene: function(clearIdentity) {
        if (clearIdentity) {
            Grobal.clearIdentity();
            Grobal.resetGameCache();
        }
        cc.director.loadScene("main");
    },

    displayPokers: function(pokerList, pnode){
        pnode.removeAllChildren();

        var startx = pokerList.length / 2;
        for(var i = 0; i < pokerList.length; i++){
            var poker = pokerList[i];
            var pokerSprite = cc.instantiate(this.poker);
            pokerSprite.getComponent(cc.Sprite).spriteFrame = this.pokerSpriteFrameMap[poker.name];
            pokerSprite.setScale(0.8, 0.8);
            pnode.addChild(pokerSprite);
            pokerSprite.setPosition((-startx) * 18 + i * 18, 0);
        }
    },

    displayBackPokers: function(handPokerNode, num){
        handPokerNode.removeAllChildren();
        if (!num) {
            return;
        }

        for(var i = 0; i < num; i++){
            var back = cc.instantiate(this.backPrefab);
            handPokerNode.addChild(back);
            back.setPosition(0, i * (-10));

            if(i === num - 1){
                this.addLabel(handPokerNode, String(num), (i + 1) * (-11) - back.height / 2);
            }
        }
    },

    addLabel: function(displayNode, string, y){
        var labelNode = new cc.Node("msg label");
        var label = labelNode.addComponent(cc.Label);
        label.string = string || "过";
        if(y){
            labelNode.y = y;
        }
        displayNode.addChild(labelNode);
    },

    onDestroy: function() {
        Grobal.unbindSocket("playError");
        Grobal.unbindSocket(Grobal.playerName + "state");
        Grobal.unbindSocket(Grobal.roomNum + "gameOver");
        Grobal.unbindSocket(Grobal.roomNum + "gameAborted");
        Grobal.unbindSocket(Grobal.roomNum + "roomDissolved");
        Grobal.unbindSocket("leaveRoom");
    }
});
