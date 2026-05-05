var SUITS = {
    heitao: "heitao",
    hongxin: "hongxin",
    meihua: "meihua",
    fangzhuan: "fangzhuan",
    dawang: "dawang",
    xiaowang: "xiaowang"
};

var SUIT_SORT = {
    heitao: 4,
    hongxin: 3,
    meihua: 2,
    fangzhuan: 1,
    dawang: 5,
    xiaowang: 5
};

var RANK_POWER = {
    "4": 1,
    "6": 2,
    "8": 3,
    "9": 4,
    "10": 5,
    "J": 6,
    "Q": 7,
    "K": 8,
    "A": 9,
    "3": 10,
    "2": 11,
    "5": 12,
    "W": 13,
    "7": 14
};

function buildCard(suit, num) {
    var rank = getRankByNum(suit, num);
    var power = RANK_POWER[rank];
    return {
        colourType: suit,
        num: num,
        rank: rank,
        power: power,
        name: suit + "_" + num,
        value: power,
        sortValue: power * 10 + (SUIT_SORT[suit] || 0),
        isJoker: rank === "W"
    };
}

function getRankByNum(suit, num) {
    if (suit === SUITS.dawang || suit === SUITS.xiaowang) {
        return "W";
    }

    if (num === 1) {
        return "A";
    }

    if (num >= 2 && num <= 10) {
        return String(num);
    }

    if (num === 11) {
        return "J";
    }

    if (num === 12) {
        return "Q";
    }

    if (num === 13) {
        return "K";
    }

    return String(num);
}

function createDeck() {
    var cards = [];
    cards.push(buildCard(SUITS.dawang, 0));
    cards.push(buildCard(SUITS.xiaowang, 0));

    var normalSuits = [
        SUITS.heitao,
        SUITS.hongxin,
        SUITS.meihua,
        SUITS.fangzhuan
    ];

    for (var i = 0; i < normalSuits.length; i++) {
        for (var num = 1; num <= 13; num++) {
            cards.push(buildCard(normalSuits[i], num));
        }
    }

    return shuffle(cards);
}

function shuffle(cards) {
    var list = cards.slice();
    for (var i = list.length - 1; i >= 0; i--) {
        var randomIndex = Math.floor(Math.random() * (i + 1));
        var itemAtIndex = list[randomIndex];
        list[randomIndex] = list[i];
        list[i] = itemAtIndex;
    }
    return list;
}

function sortCards(cards) {
    return cards.slice().sort(function(a, b) {
        if (b.power !== a.power) {
            return b.power - a.power;
        }
        if (b.sortValue !== a.sortValue) {
            return b.sortValue - a.sortValue;
        }
        return a.name.localeCompare(b.name);
    });
}

function getCardScore(card) {
    if (card.rank === "5") {
        return 5;
    }
    if (card.rank === "10" || card.rank === "K") {
        return 10;
    }
    return 0;
}

function getCardsScore(cards) {
    var total = 0;
    for (var i = 0; i < cards.length; i++) {
        total += getCardScore(cards[i]);
    }
    return total;
}

module.exports = {
    SUITS: SUITS,
    createDeck: createDeck,
    sortCards: sortCards,
    getCardsScore: getCardsScore
};
