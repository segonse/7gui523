var deckHelper = require("./deck");
var rules = require("./rules_7gui523");

var MAX_HAND_SIZE = 5;

function Game7Gui523(room, startInfo) {
    this.room = room;
    this.startInfo = startInfo || null;
    this.phase = "waiting";
    this.deck = [];
    this.turnIndex = 0;
    this.currentWinnerIndex = 0;
    this.currentGroup = null;
    this.currentPlayCards = [];
    this.trickCards = [];
    this.history = [];
    this.passedMap = {};
    this.lastAction = null;
    this.roundIndex = 1;
}

Game7Gui523.prototype.start = function() {
    this.phase = "playing";
    this.deck = deckHelper.createDeck();
    this.currentGroup = null;
    this.currentPlayCards = [];
    this.trickCards = [];
    this.history = [];
    this.passedMap = {};
    this.lastAction = null;
    this.roundIndex = 1;

    for (var i = 0; i < this.room.playerList.length; i++) {
        var player = this.room.playerList[i];
        player.handCards = [];
        player.score = 0;
        player.ready = false;
        player.lastAction = null;
    }

    for (var round = 0; round < MAX_HAND_SIZE; round++) {
        for (var seatIndex = 0; seatIndex < this.room.playerList.length; seatIndex++) {
            var target = this.room.playerList[seatIndex];
            target.handCards.push(this.deck.shift());
        }
    }

    for (var j = 0; j < this.room.playerList.length; j++) {
        this.room.playerList[j].handCards = deckHelper.sortCards(this.room.playerList[j].handCards);
    }

    this.turnIndex = this.getInitialTurnIndex();
    this.currentWinnerIndex = this.turnIndex;
    this.lastAction = {
        type: "round_start",
        seatIndex: this.turnIndex,
        startInfo: this.startInfo,
        message: "\u65b0\u7684\u4e00\u8f6e\u5f00\u59cb"
    };
    this.addHistoryItem(this.lastAction);
};

Game7Gui523.prototype.getInitialTurnIndex = function() {
    if (this.startInfo && typeof this.startInfo.leaderIndex === "number") {
        return this.startInfo.leaderIndex;
    }

    return 0;
};

Game7Gui523.prototype.getPlayerByName = function(playerName) {
    for (var i = 0; i < this.room.playerList.length; i++) {
        if (this.room.playerList[i].name === playerName) {
            return this.room.playerList[i];
        }
    }
    return null;
};

Game7Gui523.prototype.getPlayerSeatIndex = function(playerName) {
    for (var i = 0; i < this.room.playerList.length; i++) {
        if (this.room.playerList[i].name === playerName) {
            return i;
        }
    }
    return -1;
};

Game7Gui523.prototype.handlePlay = function(playerName, action) {
    if (this.phase !== "playing") {
        return {
            ok: false,
            error: "\u5f53\u524d\u724c\u5c40\u672a\u5f00\u59cb"
        };
    }

    var seatIndex = this.getPlayerSeatIndex(playerName);
    if (seatIndex === -1) {
        return {
            ok: false,
            error: "\u73a9\u5bb6\u4e0d\u5b58\u5728"
        };
    }

    if (seatIndex !== this.turnIndex) {
        return {
            ok: false,
            error: "\u8fd8\u6ca1\u6709\u8f6e\u5230\u4f60"
        };
    }

    var player = this.room.playerList[seatIndex];
    if (action.isPass) {
        return this.handlePass(player, seatIndex);
    }

    return this.handlePlayCards(player, seatIndex, action.pokerList || []);
};

Game7Gui523.prototype.handlePass = function(player, seatIndex) {
    if (!this.currentGroup) {
        return {
            ok: false,
            error: "\u65b0\u4e00\u8f6e\u9996\u51fa\u4e0d\u80fd\u8fc7"
        };
    }

    this.passedMap[seatIndex] = true;
    player.lastAction = "pass";
    this.lastAction = {
        type: "pass",
        seatIndex: seatIndex,
        message: player.name + " \u9009\u62e9\u4e86\u8fc7"
    };
    this.addHistoryItem(this.lastAction);

    if (this.haveAllOtherPlayersPassed()) {
        this.finishRound();
        return {
            ok: true
        };
    }

    this.turnIndex = this.findNextTurnIndex(seatIndex);
    return {
        ok: true
    };
};

Game7Gui523.prototype.handlePlayCards = function(player, seatIndex, rawCards) {
    var selectedCards = this.pickCardsFromHand(player.handCards, rawCards);
    if (!selectedCards.ok) {
        return selectedCards;
    }

    var sortedCards = deckHelper.sortCards(selectedCards.cards);
    var group = rules.getCardGroup(sortedCards);
    if (!group.ok) {
        return group;
    }

    var compareResult = rules.canBeat(group, this.currentGroup);
    if (!compareResult.ok) {
        return compareResult;
    }

    if (group.type === "killMatch") {
        this.removeCardsFromHand(player.handCards, sortedCards);
        player.handCards = deckHelper.sortCards(player.handCards);
        this.trickCards = this.trickCards.concat(sortedCards);
        this.finishByKillMatch(player, seatIndex, sortedCards);
        return {
            ok: true
        };
    }

    this.removeCardsFromHand(player.handCards, sortedCards);
    player.handCards = deckHelper.sortCards(player.handCards);
    player.lastAction = "play";

    this.currentGroup = group;
    this.currentPlayCards = sortedCards;
    this.currentWinnerIndex = seatIndex;
    this.trickCards = this.trickCards.concat(sortedCards);
    this.passedMap = {};
    this.lastAction = {
        type: "play",
        seatIndex: seatIndex,
        cards: sortedCards,
        groupType: group.type,
        message: player.name + " \u51fa\u724c"
    };
    this.addHistoryItem(this.lastAction);

    var nextTurnIndex = this.findNextTurnIndex(seatIndex);
    if (nextTurnIndex === -1) {
        this.finishRound();
        return {
            ok: true
        };
    }

    this.turnIndex = nextTurnIndex;
    return {
        ok: true
    };
};

Game7Gui523.prototype.finishByKillMatch = function(player, seatIndex, cards) {
    var remainingScore = this.calculateRemainingScore();
    player.score += remainingScore;
    this.phase = "finished";
    this.currentGroup = {
        type: "killMatch"
    };
    this.currentPlayCards = cards;
    this.currentWinnerIndex = seatIndex;
    this.turnIndex = seatIndex;
    this.lastAction = {
        type: "kill_match",
        seatIndex: seatIndex,
        cards: cards,
        scoreGain: remainingScore,
        message: player.name + " \u6253\u51fa\u53cc\u738b\u4e09\u4e03\uff0c\u76f4\u63a5\u6536\u4e0b\u5269\u4f59 " + remainingScore + " \u5206"
    };
    this.addHistoryItem(this.lastAction);
};

Game7Gui523.prototype.pickCardsFromHand = function(handCards, rawCards) {
    if (!rawCards || rawCards.length === 0) {
        return {
            ok: false,
            error: "\u8bf7\u9009\u62e9\u8981\u51fa\u7684\u724c"
        };
    }

    var handMap = {};
    for (var i = 0; i < handCards.length; i++) {
        handMap[handCards[i].name] = handCards[i];
    }

    var picked = [];
    for (var j = 0; j < rawCards.length; j++) {
        var cardName = rawCards[j].name || rawCards[j];
        if (!handMap[cardName]) {
            return {
                ok: false,
                error: "\u6240\u9009\u724c\u4e0d\u5728\u4f60\u7684\u624b\u724c\u4e2d"
            };
        }
        picked.push(handMap[cardName]);
        delete handMap[cardName];
    }

    return {
        ok: true,
        cards: picked
    };
};

Game7Gui523.prototype.removeCardsFromHand = function(handCards, selectedCards) {
    var selectedMap = {};
    for (var i = 0; i < selectedCards.length; i++) {
        selectedMap[selectedCards[i].name] = true;
    }

    for (var index = handCards.length - 1; index >= 0; index--) {
        if (selectedMap[handCards[index].name]) {
            handCards.splice(index, 1);
        }
    }
};

Game7Gui523.prototype.findNextTurnIndex = function(fromIndex) {
    for (var offset = 1; offset <= this.room.playerList.length; offset++) {
        var nextIndex = (fromIndex + offset) % this.room.playerList.length;
        var player = this.room.playerList[nextIndex];
        var hasCards = player.handCards.length > 0;
        var hasPassed = !!this.passedMap[nextIndex];
        if (hasCards && !hasPassed) {
            return nextIndex;
        }
    }
    return -1;
};

Game7Gui523.prototype.haveAllOtherPlayersPassed = function() {
    for (var i = 0; i < this.room.playerList.length; i++) {
        if (i === this.currentWinnerIndex) {
            continue;
        }

        var player = this.room.playerList[i];
        if (player.handCards.length === 0) {
            continue;
        }

        if (!this.passedMap[i]) {
            return false;
        }
    }
    return true;
};

Game7Gui523.prototype.finishRound = function() {
    var winner = this.room.playerList[this.currentWinnerIndex];

    if (winner.handCards.length === 0 && this.deck.length === 0) {
        var remainingScore = this.calculateRemainingScore();
        winner.score += remainingScore;
        this.phase = "finished";
        this.lastAction = {
            type: "game_end",
            seatIndex: this.currentWinnerIndex,
            scoreGain: remainingScore,
            message: winner.name + " \u624b\u724c\u51fa\u5b8c\u3001\u724c\u5e93\u5df2\u7a7a\u4e14\u65e0\u4eba\u538b\u4f4f\uff0c\u6536\u4e0b\u5269\u4f59 " + remainingScore + " \u5206"
        };
        this.addHistoryItem(this.lastAction);
        return;
    }

    var scoreGain = deckHelper.getCardsScore(this.trickCards);
    winner.score += scoreGain;

    this.lastAction = {
        type: "round_end",
        seatIndex: this.currentWinnerIndex,
        scoreGain: scoreGain,
        message: winner.name + " \u8d62\u4e0b\u672c\u8f6e\uff0c\u83b7\u5f97 " + scoreGain + " \u5206"
    };
    this.addHistoryItem(this.lastAction);

    this.refillHands(this.currentWinnerIndex);
    this.currentGroup = null;
    this.currentPlayCards = [];
    this.trickCards = [];
    this.passedMap = {};
    this.roundIndex++;

    if (this.isGameFinished()) {
        this.phase = "finished";
        return;
    }

    var nextLeaderIndex = this.findNextLeaderIndex(this.currentWinnerIndex);
    this.turnIndex = nextLeaderIndex;
    this.currentWinnerIndex = nextLeaderIndex;
};

Game7Gui523.prototype.refillHands = function(winnerIndex) {
    for (var offset = 0; offset < this.room.playerList.length; offset++) {
        var playerIndex = (winnerIndex + offset) % this.room.playerList.length;
        var player = this.room.playerList[playerIndex];
        while (player.handCards.length < MAX_HAND_SIZE && this.deck.length > 0) {
            player.handCards.push(this.deck.shift());
        }
        player.handCards = deckHelper.sortCards(player.handCards);
    }
};

Game7Gui523.prototype.findNextLeaderIndex = function(preferredIndex) {
    if (this.room.playerList[preferredIndex].handCards.length > 0) {
        return preferredIndex;
    }

    for (var offset = 1; offset <= this.room.playerList.length; offset++) {
        var nextIndex = (preferredIndex + offset) % this.room.playerList.length;
        if (this.room.playerList[nextIndex].handCards.length > 0) {
            return nextIndex;
        }
    }

    return preferredIndex;
};

Game7Gui523.prototype.isGameFinished = function() {
    if (this.phase === "finished") {
        return true;
    }

    if (this.deck.length > 0) {
        return false;
    }

    for (var i = 0; i < this.room.playerList.length; i++) {
        if (this.room.playerList[i].handCards.length > 0) {
            return false;
        }
    }

    return true;
};

Game7Gui523.prototype.calculateRemainingScore = function() {
    var collectedScore = 0;
    for (var i = 0; i < this.room.playerList.length; i++) {
        collectedScore += this.room.playerList[i].score;
    }
    return 100 - collectedScore;
};

Game7Gui523.prototype.addHistoryItem = function(action) {
    var item = {
        roundIndex: this.roundIndex,
        type: action.type,
        seatIndex: action.seatIndex,
        playerName: this.room.playerList[action.seatIndex] ? this.room.playerList[action.seatIndex].name : "",
        message: action.message || "",
        groupType: action.groupType || null,
        scoreGain: action.scoreGain || 0,
        cards: action.cards ? action.cards.map(function(card) {
            return {
                name: card.name,
                rank: card.rank,
                colourType: card.colourType,
                num: card.num,
                power: card.power,
                sortValue: card.sortValue,
                isJoker: !!card.isJoker
            };
        }) : []
    };

    this.history.push(item);
};

Game7Gui523.prototype.getResult = function() {
    var players = [];
    for (var i = 0; i < this.room.playerList.length; i++) {
        players.push({
            seatIndex: i,
            name: this.room.playerList[i].name,
            score: this.room.playerList[i].score
        });
    }

    players.sort(function(a, b) {
        if (b.score !== a.score) {
            return b.score - a.score;
        }
        return a.seatIndex - b.seatIndex;
    });

    var maxScore = players.length > 0 ? players[0].score : 0;
    var winners = [];
    for (var j = 0; j < players.length; j++) {
        if (players[j].score === maxScore) {
            winners.push(players[j].name);
        }
    }

    return {
        winners: winners,
        players: players
    };
};

Game7Gui523.prototype.getStateForPlayer = function(playerName) {
    var seatIndex = this.getPlayerSeatIndex(playerName);
    var statePlayers = [];
    for (var i = 0; i < this.room.playerList.length; i++) {
        var player = this.room.playerList[i];
        statePlayers.push({
            seatIndex: i,
            name: player.name,
            handCount: player.handCards.length,
            score: player.score,
            totalScore: player.totalScore || 0,
            isOwner: player.name === this.room.ownerName,
            isOnline: player.isOnline !== false
        });
    }

    return {
        roomNum: this.room.roomNum,
        phase: this.phase,
        seatIndex: seatIndex,
        turnIndex: this.turnIndex,
        currentWinnerIndex: this.currentWinnerIndex,
        deckCount: this.deck.length,
        handCards: seatIndex >= 0 ? deckHelper.sortCards(this.room.playerList[seatIndex].handCards) : [],
        players: statePlayers,
        currentPlay: this.currentPlayCards.length > 0 ? {
            seatIndex: this.currentWinnerIndex,
            cards: this.currentPlayCards,
            groupType: this.currentGroup ? this.currentGroup.type : null
        } : null,
        lastAction: this.lastAction,
        history: this.history.slice(),
        startInfo: this.startInfo,
        canPlay: this.phase === "playing" && this.turnIndex === seatIndex,
        canPass: this.phase === "playing" && this.turnIndex === seatIndex && !!this.currentGroup,
        result: this.phase === "finished" ? this.getResult() : null
    };
};

module.exports = Game7Gui523;
