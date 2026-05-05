window.Grobal = {
    playerName: null,
    socket: null,
    roomWaitType: "create",
    roomNum: 0,
    roomIndex: -1,
    playerToken: null,
    allPokers: [],
    selectPokers: [],
    gameState: null,
    roomSummary: null,
    socketHandlers: {},
    serverUrl: null,
    identityStorageKey: "7gui523.identity.v1",

    ensureSocket: function() {
        if (this.socket) {
            return this.socket;
        }

        var host = "localhost";
        var protocol = "http://";
        var port = "";
        if (typeof window !== "undefined" && window.location) {
            host = window.location.hostname || host;
            protocol = window.location.protocol === "https:" ? "https://" : "http://";
            port = window.location.port || "";
        }

        this.serverUrl = port && port !== "80" && port !== "443" && port !== "56383" ?
            protocol + host + ":56383" :
            protocol + host;
        this.socket = io.connect(this.serverUrl);
        var self = this;
        this.socket.on("connect", function() {
            if (self.playerName && self.playerToken && self.roomNum) {
                self.socket.emit("reconnectRoom", self.buildAuthPayload());
            }
        });
        return this.socket;
    },

    bindSocket: function(eventName, handler) {
        if (!this.socket) {
            return;
        }

        this.unbindSocket(eventName);

        this.socketHandlers[eventName] = handler;
        this.socket.on(eventName, handler);
    },

    unbindSocket: function(eventName) {
        if (!this.socket) {
            return;
        }

        var oldHandler = this.socketHandlers[eventName];
        if (!oldHandler) {
            return;
        }

        if (this.socket.off) {
            this.socket.off(eventName, oldHandler);
        } else if (this.socket.removeListener) {
            this.socket.removeListener(eventName, oldHandler);
        }

        delete this.socketHandlers[eventName];
    },

    resetSelectPokers: function() {
        this.selectPokers.splice(0, this.selectPokers.length);
    },

    resetGameCache: function() {
        this.roomNum = 0;
        this.roomIndex = -1;
        this.allPokers = [];
        this.selectPokers = [];
        this.gameState = null;
        this.roomSummary = null;
    },

    buildAuthPayload: function(playerName, roomNum) {
        return JSON.stringify({
            playerName: playerName || this.playerName,
            roomNum: roomNum || this.roomNum,
            playerToken: this.playerToken || ""
        });
    },

    applyEnterPayload: function(msg) {
        var payload = typeof msg === "string" ? JSON.parse(msg) : msg;
        if (payload.identity) {
            this.saveIdentity(payload.identity);
        }
        if (typeof payload.seatIndex === "number") {
            this.roomIndex = payload.seatIndex;
        }
        if (payload.room) {
            if (payload.room.roomNum) {
                this.roomNum = payload.room.roomNum;
            }
            this.roomSummary = payload.room;
            return payload.room;
        }
        this.roomSummary = payload;
        return payload;
    },

    saveIdentity: function(identity) {
        if (!identity) {
            return;
        }

        this.playerName = identity.playerName || this.playerName;
        this.playerToken = identity.playerToken || this.playerToken;
        this.roomNum = identity.roomNum || this.roomNum;
        if (typeof identity.seatIndex === "number") {
            this.roomIndex = identity.seatIndex;
        }

        if (typeof window === "undefined" || !window.localStorage || !this.playerName || !this.playerToken || !this.roomNum) {
            return;
        }

        window.localStorage.setItem(this.identityStorageKey, JSON.stringify({
            playerName: this.playerName,
            playerToken: this.playerToken,
            roomNum: this.roomNum
        }));
    },

    loadIdentity: function() {
        if (typeof window === "undefined" || !window.localStorage) {
            return null;
        }

        var raw = window.localStorage.getItem(this.identityStorageKey);
        if (!raw) {
            return null;
        }

        try {
            var identity = JSON.parse(raw);
            if (!identity.playerName || !identity.playerToken || !identity.roomNum) {
                return null;
            }

            this.playerName = identity.playerName;
            this.playerToken = identity.playerToken;
            this.roomNum = Number(identity.roomNum);
            return identity;
        } catch (err) {
            return null;
        }
    },

    clearIdentity: function() {
        this.playerToken = null;
        if (typeof window !== "undefined" && window.localStorage) {
            window.localStorage.removeItem(this.identityStorageKey);
        }
    }
};
