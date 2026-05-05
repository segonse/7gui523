var express = require("express");
var http = require("http");
var socketIo = require("socket.io");
var RoomManager = require("./room_manager");

var app = express();
var server = http.createServer(app);
var io = socketIo(server);
var roomManager = new RoomManager(io);
var port = Number(process.env.PORT || 56383);

function parseMessage(msg) {
    if (typeof msg === "object" && msg !== null) {
        return msg;
    }

    var text = String(msg || "");
    if (text.charAt(0) === "{") {
        try {
            return JSON.parse(text);
        } catch (err) {
            return {};
        }
    }

    return {
        raw: text
    };
}

function parseCreateMessage(msg) {
    var payload = parseMessage(msg);
    return {
        playerName: String(payload.playerName || payload.raw || "").trim(),
        playerToken: String(payload.playerToken || "").trim()
    };
}

function parseJoinMessage(msg) {
    var payload = parseMessage(msg);
    if (payload.raw) {
        var raw = payload.raw.split(",");
        return {
            playerName: String(raw[0] || "").trim(),
            roomNum: Number(raw[1]),
            playerToken: ""
        };
    }

    return {
        playerName: String(payload.playerName || "").trim(),
        roomNum: Number(payload.roomNum),
        playerToken: String(payload.playerToken || "").trim()
    };
}

function buildEnterPayload(result) {
    return {
        room: roomManager.buildRoomSummary(result.room),
        identity: roomManager.buildPlayerIdentity(result.room, result.player),
        seatIndex: result.seatIndex
    };
}

app.get("/health", function(req, res) {
    res.json({
        ok: true
    });
});

io.on("connection", function(socket) {
    var currentPlayerName = "";

    socket.emit("hello", Date.now());

    socket.on("disconnect", function() {
        roomManager.handleDisconnect(socket);
    });

    socket.on("createRoom", function(msg) {
        var payload = parseCreateMessage(msg);
        currentPlayerName = payload.playerName;
        var result = roomManager.createRoom(currentPlayerName, socket, payload.playerToken);
        if (!result.ok) {
            socket.emit("playError", result.error);
            return;
        }

        socket.emit("createRoom", JSON.stringify(buildEnterPayload(result)));
        roomManager.syncRoomSummary(result.room);
    });

    socket.on("roomList", function() {
        socket.emit("roomList", JSON.stringify(roomManager.listRooms()));
    });

    socket.on("joinRoom", function(msg) {
        var payload = parseJoinMessage(msg);
        var playerName = payload.playerName;
        var roomNum = payload.roomNum;
        currentPlayerName = playerName;

        var result = roomManager.joinRoom(playerName, roomNum, socket, payload.playerToken);
        if (!result.ok) {
            socket.emit("playError", result.error);
            return;
        }

        socket.emit("joinRoom", JSON.stringify(buildEnterPayload(result)));
        roomManager.syncRoomSummary(result.room);
    });

    socket.on("reconnectRoom", function(msg) {
        var payload = parseJoinMessage(msg);
        var result = roomManager.reconnectRoom(payload.playerName, payload.roomNum, payload.playerToken, socket);
        if (!result.ok) {
            socket.emit("reconnectRoom", JSON.stringify({
                ok: false,
                error: result.error
            }));
            return;
        }

        currentPlayerName = payload.playerName;
        socket.emit("reconnectRoom", JSON.stringify({
            ok: true,
            room: roomManager.buildRoomSummary(result.room),
            identity: roomManager.buildPlayerIdentity(result.room, result.player),
            seatIndex: result.seatIndex
        }));
        roomManager.syncRoomSummary(result.room);

        if (result.room.status === "playing") {
            roomManager.syncGameState(result.room);
        }
    });

    socket.on("ready", function(msg) {
        var raw = String(msg || "").split(",");
        var playerName = String(raw[0] || "").trim();
        var result = roomManager.markReady(playerName);
        if (!result.ok) {
            socket.emit("playError", result.error);
            return;
        }

        roomManager.syncRoomSummary(result.room);
    });

    socket.on("startGame", function(msg) {
        var playerName = String(msg || "").split(",")[0].trim();
        var result = roomManager.startGame(playerName);
        if (!result.ok) {
            socket.emit("playError", result.error);
            return;
        }

        io.to(roomManager.getRoomChannel(result.room.roomNum)).emit(
            result.room.roomNum + "gameStart",
            JSON.stringify(roomManager.buildRoomSummary(result.room))
        );
        roomManager.syncGameState(result.room);
    });

    socket.on("syncState", function(msg) {
        var playerName = String(msg || "").trim();
        var room = roomManager.getRoomByPlayer(playerName);
        if (room) {
            roomManager.syncGameState(room);
        }
    });

    socket.on("play", function(msg) {
        var action = JSON.parse(msg);
        var result = roomManager.handlePlay(action.playerName, action);
        if (!result.ok) {
            socket.emit("playError", result.error);
            return;
        }

        var room = roomManager.getRoomByPlayer(action.playerName);
        if (room) {
            roomManager.syncGameState(room);
        }
    });

    socket.on("leaveRoom", function(msg) {
        var playerName = String(msg || "").split(",")[0].trim();
        var beforeRoom = roomManager.getRoomByPlayer(playerName);
        var roomNum = beforeRoom ? beforeRoom.roomNum : 0;
        var result = roomManager.leaveRoom(playerName);
        if (!result.ok) {
            socket.emit("playError", result.error);
            return;
        }

        var affectedRoom = result.room;
        delete result.room;

        if (result.action === "dissolved") {
            io.to(roomManager.getRoomChannel(roomNum)).emit(
                roomNum + "roomDissolved",
                JSON.stringify(result)
            );
            socket.emit("leaveRoom", JSON.stringify(result));
            if (affectedRoom) {
                roomManager.destroyRoom(affectedRoom);
            }
            return;
        }

        if (result.aborted) {
            io.to(roomManager.getRoomChannel(roomNum)).emit(
                roomNum + "gameAborted",
                JSON.stringify(result)
            );
        }
        if (affectedRoom) {
            roomManager.syncRoomSummary(affectedRoom);
        }
        socket.emit("leaveRoom", JSON.stringify(result));
    });
});

server.listen(port, function() {
    console.log("7gui523 server listening on *:" + port);
});
