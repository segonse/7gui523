const POSITION_UP = 1;
const POSITION_DOWN = 2;

cc.Class({
    extends: cc.Component,

    properties: {
        pokerPrefab: {
            default: null,
            type: cc.Prefab
        },
        backPrefab: {
            default: null,
            type: cc.Prefab
        },
        _pokerSpriteList: null,
        _touchStart: null,
        _touchMove: null,
        _isPointerDown: false,
        _isDragSelecting: false,
        _lastCardTapTime: 0,
        _lastPokerList: null,
        _lastPokerSpriteFrameMap: null
    },

    onLoad: function () {
        this.node.on(cc.Node.EventType.TOUCH_START, this.startCallback, this);
        this.node.on(cc.Node.EventType.TOUCH_END, this.endCallback, this);
        this.node.on(cc.Node.EventType.TOUCH_MOVE, this.moveCallback, this);
        this.node.on(cc.Node.EventType.TOUCH_CANCEL, this.cancelPointerCallback, this);

        this.node.on(cc.Node.EventType.MOUSE_DOWN, this.startCallback, this);
        this.node.on(cc.Node.EventType.MOUSE_UP, this.endCallback, this);
        this.node.on(cc.Node.EventType.MOUSE_MOVE, this.moveCallback, this);
        this.node.on(cc.Node.EventType.MOUSE_LEAVE, this.cancelPointerCallback, this);
    },

    displayPokers: function(pokerList, pokerSpriteFrameMap){
        this.node.removeAllChildren();
        this._pokerSpriteList = [];
        this._isPointerDown = false;
        this._isDragSelecting = false;
        this._lastPokerList = pokerList.slice();
        this._lastPokerSpriteFrameMap = pokerSpriteFrameMap;

        var layout = this._getHandLayout(pokerList.length);
        for (var i = 0; i < pokerList.length; i++) {
            var poker = pokerList[i];
            var pokerSprite = cc.instantiate(this.pokerPrefab);
            pokerSprite.getComponent(cc.Sprite).spriteFrame = pokerSpriteFrameMap[poker.name];
            pokerSprite.status = POSITION_DOWN;
            pokerSprite.poker = poker;
            pokerSprite.isChiose = false;

            this.node.addChild(pokerSprite);
            pokerSprite.setScale(layout.scale, layout.scale);
            pokerSprite.setPosition(layout.startX + i * layout.spacing, layout.y);
            this._bindPokerTap(pokerSprite);
            this._pokerSpriteList.push(pokerSprite);
        }

        Grobal.allPokers = pokerList.slice();
    },

    refreshLayout: function(){
        if (!this._pokerSpriteList || this._pokerSpriteList.length === 0) {
            return;
        }

        var layout = this._getHandLayout(this._pokerSpriteList.length);
        for (var i = 0; i < this._pokerSpriteList.length; i++) {
            var pokerSprite = this._pokerSpriteList[i];
            var y = layout.y;
            if (pokerSprite.status === POSITION_UP) {
                y += layout.selectedOffset;
            }

            pokerSprite.setScale(layout.scale, layout.scale);
            pokerSprite.setPosition(layout.startX + i * layout.spacing, y);
        }
    },

    pokerAllDown: function(){
        for (var i = 0; i < this._pokerSpriteList.length; i++) {
            var pokerSprite = this._pokerSpriteList[i];
            if (pokerSprite.status === POSITION_UP) {
                pokerSprite.y -= this._getSelectedOffset();
            }

            pokerSprite.status = POSITION_DOWN;
            pokerSprite.isChiose = false;
            pokerSprite.opacity = 255;
        }

        Grobal.selectPokers.splice(0, Grobal.selectPokers.length);
    },

    _getCardForTouch: function(touch){
        for (var i = this._pokerSpriteList.length - 1; i >= 0; i--) {
            var pokerSprite = this._pokerSpriteList[i];
            var box = pokerSprite.getBoundingBox();
            if (this._rectContainsPoint(box, touch)) {
                pokerSprite.isChiose = true;
                pokerSprite.opacity = 185;
                return;
            }
        }
    },

    _checkSelectCardReserve: function(touchBegan, touchMoved) {
        var p1 = touchBegan.x < touchMoved.x ? touchBegan : touchMoved;

        if (p1 === touchMoved) {
            for (var i = 0; i < this._pokerSpriteList.length; i++) {
                var sprite = this._pokerSpriteList[i];
                if (p1.x - sprite.x > -25) {
                    sprite.opacity = 255;
                    sprite.isChiose = false;
                }
            }
            return;
        }

        var width = Math.abs(touchBegan.x - touchMoved.x);
        var height = Math.abs(touchBegan.y - touchMoved.y) > 5 ? Math.abs(touchBegan.y - touchMoved.y) : 5;
        var rect = cc.rect(p1.x, p1.y, width, height);

        for (var j = 0; j < this._pokerSpriteList.length; j++) {
            if (!this._rectIntersectsRect(this._pokerSpriteList[j].getBoundingBox(), rect)) {
                this._pokerSpriteList[j].isChiose = false;
                this._pokerSpriteList[j].opacity = 255;
            }
        }
    },

    startCallback: function(event){
        var point = this._getEventLocation(event);
        if (!point) {
            return;
        }

        this._isPointerDown = true;
        this._touchStart = this.node.convertToNodeSpaceAR(point);
        this._getCardForTouch(this._touchStart);
    },

    moveCallback: function(event){
        if (!this._isPointerDown) {
            return;
        }

        var point = this._getEventLocation(event);
        if (!point) {
            return;
        }

        this._touchMove = this.node.convertToNodeSpaceAR(point);
        if (this._touchStart && this._getPointDistance(this._touchStart, this._touchMove) > 8) {
            this._isDragSelecting = true;
        }
        this._getCardForTouch(this._touchMove);
        this._checkSelectCardReserve(this._touchStart, this._touchMove);
    },

    endCallback: function(){
        if (!this._isPointerDown) {
            return;
        }

        if (!this._isDragSelecting) {
            this._clearChoosingFlags();
            this._isPointerDown = false;
            return;
        }

        this._isPointerDown = false;
        this._isDragSelecting = false;
        for (var i = 0; i < this._pokerSpriteList.length; i++) {
            var pokerSprite = this._pokerSpriteList[i];
            if (!pokerSprite.isChiose) {
                continue;
            }

            pokerSprite.isChiose = false;
            pokerSprite.opacity = 255;
            this._togglePokerSprite(pokerSprite);
        }
    },

    cancelPointerCallback: function() {
        this._isPointerDown = false;
        this._isDragSelecting = false;
        this._clearChoosingFlags();
    },

    cardTapCallback: function(event) {
        if (event && event.stopPropagation) {
            event.stopPropagation();
        }

        var currentTime = new Date().valueOf();
        if (currentTime - this._lastCardTapTime < 80) {
            return;
        }
        this._lastCardTapTime = currentTime;

        var pokerSprite = event && event.currentTarget ? event.currentTarget : null;
        if (!pokerSprite || !pokerSprite.poker) {
            return;
        }

        this._isPointerDown = false;
        this._isDragSelecting = false;
        this._clearChoosingFlags();
        this._togglePokerSprite(pokerSprite);
    },

    _bindPokerTap: function(pokerSprite) {
        pokerSprite.on(cc.Node.EventType.TOUCH_END, this.cardTapCallback, this);
        pokerSprite.on(cc.Node.EventType.MOUSE_UP, this.cardTapCallback, this);
    },

    _togglePokerSprite: function(pokerSprite) {
        if (pokerSprite.status === POSITION_UP) {
            pokerSprite.status = POSITION_DOWN;
            pokerSprite.y -= this._getSelectedOffset();
            this._removeSelectedPoker(pokerSprite.poker.name);
            return;
        }

        pokerSprite.status = POSITION_UP;
        pokerSprite.y += this._getSelectedOffset();
        Grobal.selectPokers.push(pokerSprite.poker);
    },

    _getHandLayout: function(cardCount) {
        var width = this.node.width || cc.winSize.width || 960;
        var height = this.node.height || 190;
        var cardWidth = this.pokerPrefab && this.pokerPrefab.data ? this.pokerPrefab.data.width : 105;
        var cardHeight = this.pokerPrefab && this.pokerPrefab.data ? this.pokerPrefab.data.height : 150;
        var sidePadding = Math.max(22, Math.min(54, width * 0.06));
        var maxUsableWidth = Math.max(120, width - sidePadding * 2);
        var spacing = cardCount > 1 ? Math.min(34, maxUsableWidth / (cardCount - 1)) : 0;
        var scaleByHeight = Math.min(0.82, Math.max(0.48, (height - 34) / cardHeight));
        var scaleByWidth = Math.min(0.82, Math.max(0.48, maxUsableWidth / (cardWidth + spacing * Math.max(cardCount - 1, 0))));
        var scale = Math.min(scaleByHeight, scaleByWidth);
        var totalWidth = cardWidth * scale + spacing * Math.max(cardCount - 1, 0);

        return {
            scale: scale,
            spacing: spacing,
            startX: (width - totalWidth) / 2 + cardWidth * scale / 2,
            y: Math.max(56, height * 0.48),
            selectedOffset: Math.max(18, 24 * scale)
        };
    },

    _getSelectedOffset: function() {
        return this._getHandLayout(this._pokerSpriteList ? this._pokerSpriteList.length : 0).selectedOffset;
    },

    _getPointDistance: function(p1, p2) {
        var dx = p1.x - p2.x;
        var dy = p1.y - p2.y;
        return Math.sqrt(dx * dx + dy * dy);
    },

    _rectContainsPoint: function(rect, point) {
        if (rect && rect.contains) {
            return rect.contains(point);
        }

        return point.x >= rect.x && point.x <= rect.x + rect.width &&
            point.y >= rect.y && point.y <= rect.y + rect.height;
    },

    _rectIntersectsRect: function(rectA, rectB) {
        if (rectA && rectA.intersects) {
            return rectA.intersects(rectB);
        }

        return !(rectA.x + rectA.width < rectB.x ||
            rectB.x + rectB.width < rectA.x ||
            rectA.y + rectA.height < rectB.y ||
            rectB.y + rectB.height < rectA.y);
    },

    _clearChoosingFlags: function() {
        if (!this._pokerSpriteList) {
            return;
        }

        for (var i = 0; i < this._pokerSpriteList.length; i++) {
            this._pokerSpriteList[i].isChiose = false;
            this._pokerSpriteList[i].opacity = 255;
        }
    },

    _removeSelectedPoker: function(cardName) {
        for (var i = Grobal.selectPokers.length - 1; i >= 0; i--) {
            if (Grobal.selectPokers[i].name === cardName) {
                Grobal.selectPokers.splice(i, 1);
                return;
            }
        }
    },

    _getEventLocation: function(event) {
        if (!event) {
            return null;
        }

        if (event.getTouches) {
            var touches = event.getTouches();
            if (touches && touches.length > 0) {
                return touches[0].getLocation();
            }
        }

        if (event.getLocation) {
            return event.getLocation();
        }

        return null;
    }
});
