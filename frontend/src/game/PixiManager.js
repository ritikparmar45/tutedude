import * as PIXI from 'pixi.js';

class PixiManager {
  constructor(container, userId, username, avatarColor) {
    this.container = container;
    this.userId = userId;
    this.username = username;
    this.avatarColor = avatarColor;
    this.socketId = null;
    
    this.app = new PIXI.Application();
    this.players = {};
    this.keys = {};
    this.speed = 4;
    this.socket = null;
    this.initialized = false;
    this.destroyed = false;

    // Bind event handlers for removal
    this.onKeyDown = (e) => (this.keys[e.key] = true);
    this.onKeyUp = (e) => (this.keys[e.key] = false);
    this.onAddPlayer = (e) => {
      const user = e.detail;
      if (user.userId !== this.userId) {
        this.addPlayer(user.socketId, user.username, user.avatarColor, user.position.x, user.position.y);
      } else {
        this.socketId = user.socketId;
        if (this.players['local']) {
          this.players[this.socketId] = this.players['local'];
          delete this.players['local'];
        }
      }
    };
    this.onUpdatePlayer = (e) => {
      const { socketId, position } = e.detail;
      if (socketId !== this.socketId) {
        this.updatePlayerPosition(socketId, position.x, position.y);
      }
    };
    this.onRemovePlayer = (e) => {
      const { socketId } = e.detail;
      this.removePlayer(socketId);
    };
  }

  async init() {
    try {
      await this.app.init({
        resizeTo: this.container,
        antialias: true,
        backgroundColor: 0x0f172a,
      });

      if (this.destroyed) {
        this.app.destroy(true, { children: true, texture: true });
        return;
      }

      this.container.appendChild(this.app.canvas);

      this.setupListeners();
      this.app.ticker.add(this.update.bind(this));
      this.initialized = true;
    } catch (error) {
      console.error('PixiJS Init Error:', error);
    }
  }

  setupListeners() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('pixi:addPlayer', this.onAddPlayer);
    window.addEventListener('pixi:updatePlayer', this.onUpdatePlayer);
    window.addEventListener('pixi:removePlayer', this.onRemovePlayer);
  }

  setSocket(socket) {
    this.socket = socket;
    if (socket.id) this.socketId = socket.id;
  }

  addPlayer(id, username, color, x, y, isLocal = false) {
    if (!this.initialized || this.destroyed) return;

    const container = new PIXI.Container();
    container.x = x;
    container.y = y;

    // Avatar Circle
    const circle = new PIXI.Graphics();
    const colorHex = parseInt(color.replace('#', '0x'));
    
    circle.circle(0, 0, 20);
    circle.fill(colorHex);

    // Pulse Effect (only for local user)
    if (isLocal) {
      const pulse = new PIXI.Graphics();
      pulse.circle(0, 0, 25);
      pulse.stroke({ width: 2, color: 0x38bdf8, alpha: 0.5 });
      container.addChild(pulse);
      this.pulseGraphic = pulse;
    }

    // Name Label
    const style = new PIXI.TextStyle({
      fontFamily: 'Inter',
      fontSize: 14,
      fill: isLocal ? 0x38bdf8 : 0xffffff,
      align: 'center',
    });
    const text = new PIXI.Text({ text: username, style });
    text.anchor.set(0.5);
    text.y = -40;

    container.addChild(circle);
    container.addChild(text);
    this.app.stage.addChild(container);

    const lookupId = isLocal ? 'local' : id;
    this.players[lookupId] = { container, circle, text, isLocal };
  }

  removePlayer(id) {
    if (this.players[id] && this.app.stage) {
      this.app.stage.removeChild(this.players[id].container);
      delete this.players[id];
    }
  }

  updatePlayerPosition(id, x, y) {
    const player = this.players[id];
    if (player && !player.isLocal) {
      player.container.x = x;
      player.container.y = y;
    }
  }

  update(delta) {
    if (!this.initialized || this.destroyed) return;

    const lookupId = this.socketId || 'local';
    const localPlayer = this.players[lookupId];
    if (!localPlayer) return;

    let moved = false;
    const pos = localPlayer.container;
    const frameDelta = delta.deltaTime;

    if (this.keys['ArrowUp'] || this.keys['w'] || this.keys['W']) {
      pos.y -= this.speed * frameDelta;
      moved = true;
    }
    if (this.keys['ArrowDown'] || this.keys['s'] || this.keys['S']) {
      pos.y += this.speed * frameDelta;
      moved = true;
    }
    if (this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A']) {
      pos.x -= this.speed * frameDelta;
      moved = true;
    }
    if (this.keys['ArrowRight'] || this.keys['d'] || this.keys['D']) {
      pos.x += this.speed * frameDelta;
      moved = true;
    }

    pos.x = Math.max(20, Math.min(pos.x, 2000));
    pos.y = Math.max(20, Math.min(pos.y, 2000));

    if (this.pulseGraphic) {
      this.pulseGraphic.scale.x = 1 + Math.sin(Date.now() / 400) * 0.15;
      this.pulseGraphic.scale.y = 1 + Math.sin(Date.now() / 400) * 0.15;
      this.pulseGraphic.alpha = 0.5 + Math.sin(Date.now() / 400) * 0.2;
    }

    if (moved && this.socket) {
      this.socket.emit('updatePosition', { x: pos.x, y: pos.y });
    }
  }

  destroy() {
    this.destroyed = true;
    
    // Cleanup listeners
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pixi:addPlayer', this.onAddPlayer);
    window.removeEventListener('pixi:updatePlayer', this.onUpdatePlayer);
    window.removeEventListener('pixi:removePlayer', this.onRemovePlayer);

    if (this.initialized) {
      try {
        this.app.destroy(true, { children: true, texture: true });
      } catch (e) {
        console.warn('Error destroying PixiJS app:', e);
      }
    }
  }
}

export default PixiManager;
