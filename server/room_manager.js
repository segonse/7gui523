var Game7Gui523 = require("./game_7gui523");

function RoomManager(io) {
    this.io = io;
    this.rooms = {};
    this.playerRoomMap = {};
    this.playerSocketMap = {};
}

RoomManager.MIN_PLAYERS = 2;
RoomManager.MAX_PLAYERS = 10;

RoomManager.prototype.createRoom = function(playerName, socket, playerToken) {
    var validation = this.validatePlayerName(playerName);
    if (!validation.ok) {
        return validation;
    }

    var roomNum = this.getCreateRoomNum(playerName);
    if (this.rooms[roomNum]) {
        return {
            ok: false,
            error: "\u4e13\u5c5e\u623f\u95f4\u53f7\u5df2\u88ab\u5360\u7528"
        };
    }
    var room = {
        roomNum: roomNum,
        ownerName: playerName,
        status: "waiting",
        playerList: [],
        readyCount: 0,
        game: null,
        lastResult: null,
        lastStartInfo: null
    };

    this.rooms[roomNum] = room;
    var player = this.addPlayerToRoom(room, playerName, socket, playerToken);
    return {
        ok: true,
        room: room,
        player: player
    };
};

RoomManager.prototype.listRooms = function() {
    var roomArray = [];
    for (var roomNum in this.rooms) {
        if (!Object.prototype.hasOwnProperty.call(this.rooms, roomNum)) {
            continue;
        }

        var room = this.rooms[roomNum];
        if (room.status === "waiting") {
            roomArray.push(this.buildRoomSummary(room));
        }
    }

    roomArray.sort(function(a, b) {
        return a.roomNum - b.roomNum;
    });
    return roomArray;
};

RoomManager.prototype.joinRoom = function(playerName, roomNum, socket, playerToken) {
    var validation = this.validatePlayerName(playerName);
    if (!validation.ok) {
        return validation;
    }

    var room = this.rooms[roomNum];
    if (!room) {
        return {
            ok: false,
            error: "\u623f\u95f4\u4e0d\u5b58\u5728"
        };
    }

    if (room.status !== "waiting") {
        return {
            ok: false,
            error: "\u724c\u5c40\u6b63\u5728\u8fdb\u884c\uff0c\u65e0\u6cd5\u52a0\u5165"
        };
    }

    if (room.playerList.length >= RoomManager.MAX_PLAYERS) {
        return {
            ok: false,
            error: "\u623f\u95f4\u5df2\u6ee1\uff0c\u6700\u591a\u652f\u6301 " + RoomManager.MAX_PLAYERS + " \u4eba"
        };
    }

    var player = this.addPlayerToRoom(room, playerName, socket, playerToken);
    return {
        ok: true,
        room: room,
        player: player,
        seatIndex: room.playerList.length - 1
    };
};

RoomManager.prototype.validatePlayerName = function(playerName) {
    if (!playerName || !String(playerName).trim()) {
        return {
            ok: false,
            error: "\u8bf7\u8f93\u5165\u6635\u79f0"
        };
    }

    if (this.playerRoomMap[playerName]) {
        return {
            ok: false,
            error: "\u8be5\u6635\u79f0\u5df2\u5728\u623f\u95f4\u4e2d\u4f7f\u7528"
        };
    }

    return {
        ok: true
    };
};

RoomManager.prototype.generateRoomNum = function() {
    for (var i = 0; i < 1000; i++) {
        var roomNum = Math.floor(100000 + Math.random() * 900000);
        if (!this.rooms[roomNum]) {
            return roomNum;
        }
    }

    throw new Error("failed to generate room number");
};

RoomManager.prototype.getCreateRoomNum = function(playerName) {
    if (String(playerName || "").trim().toLowerCase() === "sg") {
        return 985211;
    }

    return this.generateRoomNum();
};

RoomManager.prototype.addPlayerToRoom = function(room, playerName, socket, playerToken) {
    var player = {
        name: playerName,
        index: room.playerList.length,
        handCards: [],
        score: 0,
        totalScore: 0,
        ready: false,
        isOnline: true,
        socketId: socket.id,
        token: playerToken || this.generatePlayerToken()
    };

    room.playerList.push(player);
    this.playerRoomMap[playerName] = room.roomNum;
    this.playerSocketMap[playerName] = socket.id;
    socket.join(this.getRoomChannel(room.roomNum));
    return player;
};

RoomManager.prototype.generatePlayerToken = function() {
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
};

RoomManager.prototype.buildPlayerIdentity = function(room, player) {
    return {
        roomNum: room.roomNum,
        playerName: player.name,
        playerToken: player.token,
        seatIndex: player.index,
        status: room.status
    };
};

RoomManager.prototype.reconnectRoom = function(playerName, roomNum, playerToken, socket) {
    var room = this.rooms[roomNum];
    if (!room) {
        return {
            ok: false,
            error: "\u623f\u95f4\u5df2\u4e0d\u5b58\u5728"
        };
    }

    var player = this.getPlayer(room, playerName);
    if (!player || !player.token || player.token !== playerToken) {
        return {
            ok: false,
            error: "\u91cd\u8fde\u8eab\u4efd\u5df2\u5931\u6548"
        };
    }

    player.isOnline = true;
    player.socketId = socket.id;
    this.playerRoomMap[playerName] = room.roomNum;
    this.playerSocketMap[playerName] = socket.id;
    socket.join(this.getRoomChannel(room.roomNum));

    return {
        ok: true,
        room: room,
        player: player,
        seatIndex: player.index
    };
};

RoomManager.prototype.markReady = function(playerName) {
    var room = this.getRoomByPlayer(playerName);
    if (!room) {
        return {
            ok: false,
            error: "\u623f\u95f4\u4e0d\u5b58\u5728"
        };
    }

    if (room.status !== "waiting") {
        return {
            ok: false,
            error: "\u724c\u5c40\u6b63\u5728\u8fdb\u884c\u4e2d"
        };
    }

    var player = this.getPlayer(room, playerName);
    if (!player) {
        return {
            ok: false,
            error: "\u73a9\u5bb6\u4e0d\u5b58\u5728"
        };
    }

    if (room.ownerName === playerName) {
        return {
            ok: false,
            error: "\u623f\u4e3b\u4e0d\u9700\u8981\u51c6\u5907\uff0c\u8bf7\u70b9\u51fb\u5f00\u59cb"
        };
    }

    if (!player.ready) {
        player.ready = true;
        room.readyCount = this.countReadyPlayers(room);
    }

    return {
        ok: true,
        room: room,
        started: false
    };
};

RoomManager.prototype.startGame = function(playerName) {
    var room = this.getRoomByPlayer(playerName);
    if (!room) {
        return {
            ok: false,
            error: "\u623f\u95f4\u4e0d\u5b58\u5728"
        };
    }

    if (room.status !== "waiting") {
        return {
            ok: false,
            error: "\u724c\u5c40\u5df2\u7ecf\u5f00\u59cb"
        };
    }

    if (room.ownerName !== playerName) {
        return {
            ok: false,
            error: "\u53ea\u6709\u623f\u4e3b\u53ef\u4ee5\u5f00\u59cb\u724c\u5c40"
        };
    }

    if (!this.canStartRoom(room)) {
        return {
            ok: false,
            error: this.getStartBlockReason(room, playerName)
        };
    }

    this.startRoomGame(room);
    return {
        ok: true,
        room: room,
        started: true
    };
};

RoomManager.prototype.canStartRoom = function(room) {
    if (room.status !== "waiting" || room.playerList.length < RoomManager.MIN_PLAYERS) {
        return false;
    }

    for (var i = 0; i < room.playerList.length; i++) {
        if (room.playerList[i].isOnline === false) {
            return false;
        }

        if (room.playerList[i].name !== room.ownerName && !room.playerList[i].ready) {
            return false;
        }
    }

    return true;
};

RoomManager.prototype.getStartBlockReason = function(room, starterName) {
    if (room.playerList.length < RoomManager.MIN_PLAYERS) {
        return "\u81f3\u5c11\u9700\u8981 " + RoomManager.MIN_PLAYERS + " \u4eba\u624d\u80fd\u5f00\u59cb";
    }

    for (var i = 0; i < room.playerList.length; i++) {
        var player = room.playerList[i];
        if (player.isOnline === false && player.name !== starterName) {
            return player.name + " \u5df2\u79bb\u7ebf\uff0c\u6682\u65f6\u4e0d\u80fd\u5f00\u59cb";
        }
        if (player.name !== room.ownerName && !player.ready) {
            return "\u8fd8\u6709\u73a9\u5bb6\u672a\u51c6\u5907";
        }
    }

    return "\u6682\u65f6\u4e0d\u80fd\u5f00\u59cb";
};

RoomManager.prototype.startRoomGame = function(room) {
    var startInfo = this.resolveStartInfo(room);
    room.status = "playing";
    room.readyCount = 0;
    room.lastStartInfo = startInfo;
    room.game = new Game7Gui523(room, startInfo);
    room.game.start();
};

RoomManager.prototype.resolveStartInfo = function(room) {
    var candidates = [];
    var reason = "first_game";

    if (room.lastResult && room.lastResult.players && room.lastResult.players.length > 0) {
        reason = "previous_winner";
        var maxScore = room.lastResult.players[0].score;
        for (var i = 0; i < room.lastResult.players.length; i++) {
            if (room.lastResult.players[i].score === maxScore) {
                var currentIndex = this.getPlayerIndexByName(room, room.lastResult.players[i].name);
                if (currentIndex !== -1) {
                    candidates.push(currentIndex);
                }
            }
        }
    } else {
        for (var j = 0; j < room.playerList.length; j++) {
            candidates.push(j);
        }
    }

    if (candidates.length === 1) {
        return {
            leaderIndex: candidates[0],
            reason: reason,
            diceLog: []
        };
    }

    if (candidates.length === 0) {
        for (var k = 0; k < room.playerList.length; k++) {
            candidates.push(k);
        }
    }

    var diceResult = this.rollDiceUntilSingleWinner(room, candidates);
    diceResult.reason = reason === "first_game" ? "first_game_dice" : "score_tie_dice";
    return diceResult;
};

RoomManager.prototype.rollDiceUntilSingleWinner = function(room, candidates) {
    var activeCandidates = candidates.slice();
    var diceLog = [];

    while (activeCandidates.length > 1) {
        var round = [];
        var maxRoll = 0;
        for (var i = 0; i < activeCandidates.length; i++) {
            var seatIndex = activeCandidates[i];
            var roll = Math.floor(Math.random() * 6) + 1;
            round.push({
                seatIndex: seatIndex,
                name: room.playerList[seatIndex] ? room.playerList[seatIndex].name : "",
                roll: roll
            });
            if (roll > maxRoll) {
                maxRoll = roll;
            }
        }

        diceLog.push(round);
        var nextCandidates = [];
        for (var j = 0; j < round.length; j++) {
            if (round[j].roll === maxRoll) {
                nextCandidates.push(round[j].seatIndex);
            }
        }
        activeCandidates = nextCandidates;
    }

    return {
        leaderIndex: activeCandidates[0],
        diceLog: diceLog
    };
};

RoomManager.prototype.handlePlay = function(playerName, action) {
    var room = this.getRoomByPlayer(playerName);
    if (!room || !room.game) {
        return {
            ok: false,
            error: "\u5f53\u524d\u6ca1\u6709\u6b63\u5728\u8fdb\u884c\u7684\u724c\u5c40"
        };
    }

    return room.game.handlePlay(playerName, action);
};

RoomManager.prototype.getRoomByPlayer = function(playerName) {
    var roomNum = this.playerRoomMap[playerName];
    if (!roomNum) {
        return null;
    }
    return this.rooms[roomNum] || null;
};

RoomManager.prototype.getPlayer = function(room, playerName) {
    for (var i = 0; i < room.playerList.length; i++) {
        if (room.playerList[i].name === playerName) {
            return room.playerList[i];
        }
    }
    return null;
};

RoomManager.prototype.getPlayerIndexByName = function(room, playerName) {
    for (var i = 0; i < room.playerList.length; i++) {
        if (room.playerList[i].name === playerName) {
            return i;
        }
    }
    return -1;
};

RoomManager.prototype.buildRoomSummary = function(room) {
    return {
        roomNum: room.roomNum,
        status: room.status,
        ownerName: room.ownerName,
        minPlayers: RoomManager.MIN_PLAYERS,
        maxPlayers: RoomManager.MAX_PLAYERS,
        canStart: this.canStartRoom(room),
        playerList: room.playerList.map(function(player) {
            return {
                name: player.name,
                index: player.index,
                isOwner: player.name === room.ownerName,
                ready: !!player.ready,
                score: player.score || 0,
                totalScore: player.totalScore || 0,
                isOnline: player.isOnline !== false
            };
        }),
        lastStartInfo: room.lastStartInfo
    };
};

RoomManager.prototype.syncRoomSummary = function(room) {
    this.io.to(this.getRoomChannel(room.roomNum)).emit(
        room.roomNum + "joinRoom",
        JSON.stringify(this.buildRoomSummary(room))
    );
};

RoomManager.prototype.syncGameState = function(room) {
    if (!room.game) {
        return;
    }

    for (var i = 0; i < room.playerList.length; i++) {
        var player = room.playerList[i];
        if (!player.socketId) {
            continue;
        }

        var socket = this.io.sockets.connected[player.socketId];
        if (!socket) {
            continue;
        }

        socket.emit(
            player.name + "state",
            JSON.stringify(room.game.getStateForPlayer(player.name))
        );
    }

    if (room.game && room.game.phase === "finished") {
        var result = room.game.getResult();
        this.commitGameResult(room, result);
        room.lastResult = result;
        room.status = "waiting";
        room.readyCount = 0;
        for (var j = 0; j < room.playerList.length; j++) {
            room.playerList[j].ready = false;
            room.playerList[j].handCards = [];
            room.playerList[j].score = 0;
        }
        room.game = null;
        result.room = this.buildRoomSummary(room);

        this.io.to(this.getRoomChannel(room.roomNum)).emit(
            room.roomNum + "gameOver",
            JSON.stringify(result)
        );

        this.syncRoomSummary(room);
    }
};

RoomManager.prototype.commitGameResult = function(room, result) {
    var scoreMap = {};
    for (var i = 0; i < result.players.length; i++) {
        scoreMap[result.players[i].name] = result.players[i].score;
    }

    for (var j = 0; j < room.playerList.length; j++) {
        var player = room.playerList[j];
        player.totalScore = (player.totalScore || 0) + (scoreMap[player.name] || 0);
    }

    for (var k = 0; k < result.players.length; k++) {
        var resultPlayer = this.getPlayer(room, result.players[k].name);
        result.players[k].totalScore = resultPlayer ? resultPlayer.totalScore || 0 : 0;
    }
};

RoomManager.prototype.leaveRoom = function(playerName) {
    var room = this.getRoomByPlayer(playerName);
    if (!room) {
        return {
            ok: false,
            error: "\u623f\u95f4\u4e0d\u5b58\u5728"
        };
    }

    var roomNum = room.roomNum;
    if (room.ownerName === playerName) {
        var dissolvedSummary = this.buildRoomSummary(room);
        return {
            ok: true,
            action: "dissolved",
            roomNum: roomNum,
            room: room,
            roomSummary: dissolvedSummary,
            message: "\u623f\u4e3b\u5df2\u9000\u51fa\uff0c\u623f\u95f4\u5df2\u89e3\u6563"
        };
    }

    var aborted = room.status === "playing";
    if (aborted) {
        this.abortCurrentGame(room);
    }

    this.removePlayerFromRoom(room, playerName);
    this.resetSeatIndex(room);
    room.readyCount = this.countReadyPlayers(room);

    return {
        ok: true,
        action: "left",
        roomNum: roomNum,
        room: room,
        roomSummary: this.buildRoomSummary(room),
        aborted: aborted,
        playerName: playerName,
        message: aborted ?
            "\u6709\u73a9\u5bb6\u9000\u51fa\uff0c\u5f53\u524d\u8fd9\u5c40\u5df2\u4f5c\u5e9f" :
            playerName + " \u5df2\u9000\u51fa\u623f\u95f4"
    };
};

RoomManager.prototype.abortCurrentGame = function(room) {
    room.status = "waiting";
    room.readyCount = 0;
    room.game = null;
    room.lastStartInfo = null;
    for (var i = 0; i < room.playerList.length; i++) {
        room.playerList[i].ready = false;
        room.playerList[i].handCards = [];
        room.playerList[i].score = 0;
        room.playerList[i].lastAction = null;
    }
};

RoomManager.prototype.destroyRoom = function(room) {
    for (var i = 0; i < room.playerList.length; i++) {
        var socket = this.io.sockets.connected[room.playerList[i].socketId];
        if (socket) {
            socket.leave(this.getRoomChannel(room.roomNum));
        }
        delete this.playerRoomMap[room.playerList[i].name];
        delete this.playerSocketMap[room.playerList[i].name];
    }
    delete this.rooms[room.roomNum];
};

RoomManager.prototype.handleDisconnect = function(socket) {
    for (var playerName in this.playerSocketMap) {
        if (!Object.prototype.hasOwnProperty.call(this.playerSocketMap, playerName)) {
            continue;
        }

        if (this.playerSocketMap[playerName] !== socket.id) {
            continue;
        }

        var room = this.getRoomByPlayer(playerName);
        if (!room) {
            delete this.playerSocketMap[playerName];
            return;
        }

        var player = this.getPlayer(room, playerName);
        if (player) {
            if (this.playerSocketMap[playerName] !== socket.id) {
                return;
            }
            player.isOnline = false;
            player.socketId = null;
        }

        if (room.status === "waiting") {
            this.syncRoomSummary(room);
        } else {
            this.syncGameState(room);
        }

        delete this.playerSocketMap[playerName];
        return;
    }
};

RoomManager.prototype.removePlayerFromRoom = function(room, playerName) {
    for (var i = room.playerList.length - 1; i >= 0; i--) {
        if (room.playerList[i].name === playerName) {
            var socket = this.io.sockets.connected[room.playerList[i].socketId];
            if (socket) {
                socket.leave(this.getRoomChannel(room.roomNum));
            }
            room.playerList.splice(i, 1);
            break;
        }
    }
    delete this.playerRoomMap[playerName];
    delete this.playerSocketMap[playerName];
};

RoomManager.prototype.resetSeatIndex = function(room) {
    for (var i = 0; i < room.playerList.length; i++) {
        room.playerList[i].index = i;
    }
};

RoomManager.prototype.countReadyPlayers = function(room) {
    var count = 0;
    for (var i = 0; i < room.playerList.length; i++) {
        if (room.playerList[i].ready) {
            count++;
        }
    }
    return count;
};

RoomManager.prototype.getRoomChannel = function(roomNum) {
    return "room:" + roomNum;
};

module.exports = RoomManager;
