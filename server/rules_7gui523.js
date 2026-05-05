function getGroupTypeWeight(type) {
    var typeWeights = {
        single: 1,
        pair: 2,
        triple: 3,
        doubleKing: 4,
        quad: 5,
        killMatch: 6
    };
    return typeWeights[type] || 0;
}

function isBombGroup(group) {
    return !!group && (
        group.type === "triple" ||
        group.type === "doubleKing" ||
        group.type === "quad" ||
        group.type === "killMatch"
    );
}

function getBombLevel(group) {
    if (!group) {
        return 0;
    }
    if (group.type === "triple") {
        return 1;
    }
    if (group.type === "doubleKing") {
        return 2;
    }
    if (group.type === "quad") {
        return 3;
    }
    if (group.type === "killMatch") {
        return 4;
    }
    return 0;
}

function getCardGroup(cards) {
    if (!cards || cards.length === 0) {
        return {
            ok: false,
            error: "\u8bf7\u9009\u62e9\u8981\u51fa\u7684\u724c"
        };
    }

    var rankMap = {};
    var uniqueRanks = [];
    for (var i = 0; i < cards.length; i++) {
        var card = cards[i];
        if (!rankMap[card.rank]) {
            rankMap[card.rank] = 0;
            uniqueRanks.push(card.rank);
        }
        rankMap[card.rank]++;
    }

    if (cards.length === 1) {
        return {
            ok: true,
            type: "single",
            count: 1,
            chainWeight: 1,
            rank: cards[0].rank,
            mainPower: cards[0].power
        };
    }

    if (cards.length === 2) {
        if (cards[0].isJoker && cards[1].isJoker) {
            return {
                ok: true,
                type: "doubleKing",
                count: 2,
                chainWeight: 4,
                rank: "W",
                mainPower: 999
            };
        }

        if (uniqueRanks.length === 1) {
            return {
                ok: true,
                type: "pair",
                count: 2,
                chainWeight: 2,
                rank: cards[0].rank,
                mainPower: cards[0].power
            };
        }

        return {
            ok: false,
            error: "\u5f53\u524d\u53ea\u652f\u6301\u5bf9\u5b50\u548c\u53cc\u738b"
        };
    }

    if (cards.length === 5) {
        var sevenCount = rankMap["7"] || 0;
        var kingCount = rankMap["W"] || 0;
        if (sevenCount === 3 && kingCount === 2 && uniqueRanks.length === 2) {
            return {
                ok: true,
                type: "killMatch",
                count: 5,
                chainWeight: 6,
                rank: "KILL",
                mainPower: 1000
            };
        }
    }

    if (cards.length === 3 && uniqueRanks.length === 1) {
        return {
            ok: true,
            type: "triple",
            count: 3,
            chainWeight: 3,
            rank: cards[0].rank,
            mainPower: cards[0].power
        };
    }

    if (cards.length === 4 && uniqueRanks.length === 1) {
        return {
            ok: true,
            type: "quad",
            count: 4,
            chainWeight: 4,
            rank: cards[0].rank,
            mainPower: cards[0].power
        };
    }

    return {
        ok: false,
        error: "\u5f53\u524d\u724c\u578b\u4e0d\u5408\u6cd5\uff0c\u53ea\u652f\u6301\u5355\u5f20\u3001\u5bf9\u5b50\u3001\u4e09\u5f20\u3001\u56db\u5f20\u3001\u53cc\u738b"
    };
}

function canBeat(targetGroup, currentGroup) {
    if (!currentGroup) {
        return {
            ok: true
        };
    }

    if (targetGroup.type === "killMatch") {
        if (currentGroup.type === "killMatch") {
            return {
                ok: false,
                error: "\u6740\u6b7b\u6bd4\u8d5b\u4e0d\u80fd\u518d\u88ab\u538b\u4f4f"
            };
        }
        return {
            ok: true
        };
    }

    var targetIsBomb = isBombGroup(targetGroup);
    var currentIsBomb = isBombGroup(currentGroup);
    if (targetIsBomb || currentIsBomb) {
        if (!targetIsBomb) {
            return {
                ok: false,
                error: "\u5f53\u524d\u9700\u8981\u7528\u70b8\u5f39\u624d\u80fd\u538b\u4f4f"
            };
        }

        if (!currentIsBomb) {
            return {
                ok: true
            };
        }

        var targetBombLevel = getBombLevel(targetGroup);
        var currentBombLevel = getBombLevel(currentGroup);
        if (targetBombLevel > currentBombLevel) {
            return {
                ok: true
            };
        }
        if (targetBombLevel < currentBombLevel) {
            return {
                ok: false,
                error: "\u70b8\u5f39\u7ea7\u522b\u4e0d\u591f"
            };
        }

        if (targetGroup.type === currentGroup.type && targetGroup.mainPower >= currentGroup.mainPower) {
            return {
                ok: true
            };
        }

        return {
            ok: false,
            error: "\u540c\u7ea7\u70b8\u5f39\u9700\u8981\u70b9\u6570\u4e0d\u5c0f\u4e8e\u5f53\u524d\u724c"
        };
    }

    if (targetGroup.type === currentGroup.type) {
        if (targetGroup.mainPower >= currentGroup.mainPower) {
            return {
                ok: true
            };
        }
        return {
            ok: false,
            error: "\u540c\u724c\u578b\u5fc5\u987b\u70b9\u6570\u4e0d\u5c0f\u4e8e\u5f53\u524d\u724c"
        };
    }

    if (targetGroup.rank === currentGroup.rank &&
        getGroupTypeWeight(targetGroup.type) > getGroupTypeWeight(currentGroup.type)) {
        return {
            ok: true
        };
    }

    return {
        ok: false,
        error: "\u5f53\u524d\u53ea\u80fd\u7528\u70b9\u6570\u4e0d\u5c0f\u4e8e\u5f53\u524d\u724c\u7684\u540c\u724c\u578b\u3001\u540c\u70b9\u6570\u6269\u5f20\u538b\u5236\u3001\u70b8\u5f39\uff0c\u6216\u6740\u6b7b\u6bd4\u8d5b"
    };
}

function findLowestCardPower(cards) {
    var minPower = Infinity;
    for (var i = 0; i < cards.length; i++) {
        if (cards[i].power < minPower) {
            minPower = cards[i].power;
        }
    }
    return minPower;
}

module.exports = {
    getCardGroup: getCardGroup,
    canBeat: canBeat,
    findLowestCardPower: findLowestCardPower,
    isBombGroup: isBombGroup
};
