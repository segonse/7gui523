cc.Class({
    extends: cc.Component,

    properties: {
       layout: {
           default: null,
           type: cc.Layout
       },
       roomPrefab: {
           default: null,
           type: cc.Prefab
       }
    },

    onLoad: function () {
        var roomPrefab = this.roomPrefab;
        var layout = this.layout;
        layout.node.removeAllChildren();

        Grobal.bindSocket("roomList", function(msg){
            layout.node.removeAllChildren();
            var roomList = JSON.parse(msg);

            for(var i = 0; i < roomList.length; i++){
                var room = roomList[i];
                var roomNum = room.roomNum;
                var playerNameListStr = "";

                var playerList = room.playerList;
                for(var j = 0; j < playerList.length; j++){
                    playerNameListStr += playerList[j].name;
                    if (j !== playerList.length - 1) {
                        playerNameListStr += ",";
                    }
                }

                var roomPrefabScript = cc.instantiate(roomPrefab).getComponent("roomPrefab");
                roomPrefabScript.label.string = "房间:" + roomNum + " (" + playerNameListStr + ")";
                roomPrefabScript.roomNum = roomNum;
                roomPrefabScript.enableButton(playerList.length < (room.maxPlayers || 10));
                layout.node.addChild(roomPrefabScript.node);
            }
        });

        Grobal.socket.emit("roomList", Grobal.playerName);
    }
});
