/**
 * NEON SERPENT - Cyberpunk Snake Game
 * A polished, portfolio-quality Snake game with neon aesthetics
 * Features: Multiple game modes and snake skins
 */

// === Game Modes ===
const GameModes = {
    CLASSIC: 'classic',
    SPEED: 'speed',
    WALLS: 'walls',
    INFINITE: 'infinite'
};

// === Snake Skins ===
const SnakeSkins = {
    NEON: 'neon',
    PLASMA: 'plasma',
    MATRIX: 'matrix',
    FIRE: 'fire',
    RAINBOW: 'rainbow'
};

// Skin color configurations
const SkinConfig = {
    neon: {
        headColor: '#00ffff',
        headGlow: '#00ffff',
        bodyHueStart: 180,
        bodyHueEnd: 140,
        saturation: 100,
        lightness: 50
    },
    plasma: {
        headColor: '#ff00ff',
        headGlow: '#ff00ff',
        bodyHueStart: 300,
        bodyHueEnd: 260,
        saturation: 100,
        lightness: 50
    },
    matrix: {
        headColor: '#00ff00',
        headGlow: '#00ff00',
        bodyHueStart: 120,
        bodyHueEnd: 100,
        saturation: 100,
        lightness: 45
    },
    fire: {
        headColor: '#ff6600',
        headGlow: '#ff4400',
        bodyHueStart: 30,
        bodyHueEnd: 0,
        saturation: 100,
        lightness: 50
    },
    rainbow: {
        headColor: '#ffffff',
        headGlow: '#ff00ff',
        bodyHueStart: 0,
        bodyHueEnd: 300,
        saturation: 100,
        lightness: 55,
        isRainbow: true
    }
};

// === Audio System ===
class AudioManager {
    constructor() {
        this.audioContext = null;
        this.enabled = true;
        this.initialized = false;
    }

    init() {
        if (this.initialized) return;
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.initialized = true;
        } catch (e) {
            this.enabled = false;
        }
    }

    playTone(frequency, duration, type = 'square', volume = 0.1) {
        if (!this.enabled || !this.audioContext) return;

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.frequency.value = frequency;
        oscillator.type = type;

        gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
    }

    playEat() {
        this.playTone(523.25, 0.1, 'sine', 0.15);
        setTimeout(() => this.playTone(659.25, 0.1, 'sine', 0.12), 50);
        setTimeout(() => this.playTone(783.99, 0.15, 'sine', 0.1), 100);
    }

    playGameOver() {
        this.playTone(392, 0.2, 'sawtooth', 0.1);
        setTimeout(() => this.playTone(349.23, 0.2, 'sawtooth', 0.08), 150);
        setTimeout(() => this.playTone(311.13, 0.3, 'sawtooth', 0.06), 300);
        setTimeout(() => this.playTone(261.63, 0.5, 'sawtooth', 0.05), 450);
    }

    playLevelUp() {
        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((freq, i) => {
            setTimeout(() => this.playTone(freq, 0.15, 'sine', 0.12), i * 80);
        });
    }

    playMove() {
        this.playTone(180, 0.03, 'sine', 0.02);
    }

    playPause() {
        this.playTone(440, 0.1, 'triangle', 0.08);
    }
}

// === Particle System ===
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.vx = (Math.random() - 0.5) * 8;
        this.vy = (Math.random() - 0.5) * 8;
        this.life = 1;
        this.decay = 0.02 + Math.random() * 0.02;
        this.size = 3 + Math.random() * 4;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life -= this.decay;
        this.vx *= 0.98;
        this.vy *= 0.98;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * this.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    isDead() {
        return this.life <= 0;
    }
}

class ParticleSystem {
    constructor() {
        this.particles = [];
    }

    emit(x, y, color, count = 15) {
        for (let i = 0; i < count; i++) {
            this.particles.push(new Particle(x, y, color));
        }
    }

    update() {
        this.particles = this.particles.filter(p => {
            p.update();
            return !p.isDead();
        });
    }

    draw(ctx) {
        this.particles.forEach(p => p.draw(ctx));
    }

    clear() {
        this.particles = [];
    }
}

// === Wall Generator for Walls Mode ===
class WallManager {
    constructor(gridSize) {
        this.gridSize = gridSize;
        this.walls = [];
    }

    generate(snakeBody, foodPos) {
        this.walls = [];
        const occupied = new Set([
            ...snakeBody.map(s => `${s.x},${s.y}`),
            `${foodPos.x},${foodPos.y}`
        ]);

        // Add safe zone around snake head
        const head = snakeBody[0];
        for (let dx = -2; dx <= 2; dx++) {
            for (let dy = -2; dy <= 2; dy++) {
                occupied.add(`${head.x + dx},${head.y + dy}`);
            }
        }

        // Generate wall patterns
        const patterns = [
            this.generateCornerWalls.bind(this),
            this.generateCenterCross.bind(this),
            this.generateRandomBlocks.bind(this)
        ];

        const pattern = patterns[Math.floor(Math.random() * patterns.length)];
        const potentialWalls = pattern();

        // Only add walls that aren't occupied
        this.walls = potentialWalls.filter(w => !occupied.has(`${w.x},${w.y}`));
    }

    generateCornerWalls() {
        const walls = [];
        const offset = 3;
        const length = 4;

        // Top-left
        for (let i = 0; i < length; i++) {
            walls.push({ x: offset + i, y: offset });
            walls.push({ x: offset, y: offset + i });
        }

        // Top-right
        for (let i = 0; i < length; i++) {
            walls.push({ x: this.gridSize - offset - 1 - i, y: offset });
            walls.push({ x: this.gridSize - offset - 1, y: offset + i });
        }

        // Bottom-left
        for (let i = 0; i < length; i++) {
            walls.push({ x: offset + i, y: this.gridSize - offset - 1 });
            walls.push({ x: offset, y: this.gridSize - offset - 1 - i });
        }

        // Bottom-right
        for (let i = 0; i < length; i++) {
            walls.push({ x: this.gridSize - offset - 1 - i, y: this.gridSize - offset - 1 });
            walls.push({ x: this.gridSize - offset - 1, y: this.gridSize - offset - 1 - i });
        }

        return walls;
    }

    generateCenterCross() {
        const walls = [];
        const center = Math.floor(this.gridSize / 2);
        const armLength = 3;
        const gap = 2;

        // Horizontal arms
        for (let i = gap; i < gap + armLength; i++) {
            walls.push({ x: center - i, y: center });
            walls.push({ x: center + i, y: center });
        }

        // Vertical arms
        for (let i = gap; i < gap + armLength; i++) {
            walls.push({ x: center, y: center - i });
            walls.push({ x: center, y: center + i });
        }

        return walls;
    }

    generateRandomBlocks() {
        const walls = [];
        const blockCount = 4;
        const blockSize = 2;

        for (let b = 0; b < blockCount; b++) {
            const bx = 3 + Math.floor(Math.random() * (this.gridSize - 6));
            const by = 3 + Math.floor(Math.random() * (this.gridSize - 6));

            for (let i = 0; i < blockSize; i++) {
                for (let j = 0; j < blockSize; j++) {
                    walls.push({ x: bx + i, y: by + j });
                }
            }
        }

        return walls;
    }

    checkCollision(x, y) {
        return this.walls.some(w => w.x === x && w.y === y);
    }

    isOccupied(x, y) {
        return this.checkCollision(x, y);
    }

    draw(ctx, cellSize) {
        this.walls.forEach(wall => {
            const x = wall.x * cellSize;
            const y = wall.y * cellSize;
            const padding = 1;
            const size = cellSize - padding * 2;

            ctx.save();
            ctx.shadowColor = '#ff3366';
            ctx.shadowBlur = 8;
            ctx.fillStyle = '#ff3366';

            ctx.beginPath();
            ctx.rect(x + padding, y + padding, size, size);
            ctx.fill();

            // Inner pattern
            ctx.shadowBlur = 0;
            ctx.strokeStyle = 'rgba(255, 100, 100, 0.5)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x + padding, y + padding);
            ctx.lineTo(x + padding + size, y + padding + size);
            ctx.moveTo(x + padding + size, y + padding);
            ctx.lineTo(x + padding, y + padding + size);
            ctx.stroke();

            ctx.restore();
        });
    }
}

// === Food Item ===
class Food {
    constructor(gridSize, cellSize) {
        this.gridSize = gridSize;
        this.cellSize = cellSize;
        this.x = 0;
        this.y = 0;
        this.pulsePhase = 0;
    }

    respawn(snakeBody, wallManager = null) {
        const occupied = new Set(snakeBody.map(seg => `${seg.x},${seg.y}`));

        if (wallManager) {
            wallManager.walls.forEach(w => occupied.add(`${w.x},${w.y}`));
        }

        let attempts = 0;
        do {
            this.x = Math.floor(Math.random() * this.gridSize);
            this.y = Math.floor(Math.random() * this.gridSize);
            attempts++;
        } while (occupied.has(`${this.x},${this.y}`) && attempts < 1000);

        this.pulsePhase = 0;
    }

    update(deltaTime) {
        this.pulsePhase += deltaTime * 0.005;
    }

    draw(ctx) {
        const centerX = this.x * this.cellSize + this.cellSize / 2;
        const centerY = this.y * this.cellSize + this.cellSize / 2;
        const baseRadius = this.cellSize / 3;
        const pulse = Math.sin(this.pulsePhase) * 0.15 + 1;
        const radius = baseRadius * pulse;

        // Outer glow
        const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius * 2.5);
        gradient.addColorStop(0, 'rgba(255, 0, 255, 0.4)');
        gradient.addColorStop(0.5, 'rgba(255, 0, 255, 0.1)');
        gradient.addColorStop(1, 'rgba(255, 0, 255, 0)');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius * 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Core
        ctx.save();
        ctx.shadowColor = '#ff00ff';
        ctx.shadowBlur = 20;
        ctx.fillStyle = '#ff00ff';
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.fill();

        // Inner highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.beginPath();
        ctx.arc(centerX - radius * 0.3, centerY - radius * 0.3, radius * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    getPixelPosition() {
        return {
            x: this.x * this.cellSize + this.cellSize / 2,
            y: this.y * this.cellSize + this.cellSize / 2
        };
    }
}

// === Snake ===
class Snake {
    constructor(gridSize, cellSize) {
        this.gridSize = gridSize;
        this.cellSize = cellSize;
        this.skin = SnakeSkins.NEON;
        this.animationTime = 0;
        this.reset();
    }

    reset() {
        const startX = Math.floor(this.gridSize / 2);
        const startY = Math.floor(this.gridSize / 2);

        this.body = [
            { x: startX, y: startY },
            { x: startX - 1, y: startY },
            { x: startX - 2, y: startY }
        ];

        this.direction = { x: 1, y: 0 };
        this.nextDirection = { x: 1, y: 0 };
        this.growing = false;
    }

    setSkin(skin) {
        this.skin = skin;
    }

    setDirection(x, y) {
        if (this.direction.x + x === 0 && this.direction.y + y === 0) {
            return;
        }
        this.nextDirection = { x, y };
    }

    update(wrapAround = false) {
        this.direction = { ...this.nextDirection };
        this.animationTime += 0.1;

        const head = this.body[0];
        let newX = head.x + this.direction.x;
        let newY = head.y + this.direction.y;

        // Handle wrap-around for infinite mode
        if (wrapAround) {
            if (newX < 0) newX = this.gridSize - 1;
            if (newX >= this.gridSize) newX = 0;
            if (newY < 0) newY = this.gridSize - 1;
            if (newY >= this.gridSize) newY = 0;
        }

        const newHead = { x: newX, y: newY };
        this.body.unshift(newHead);

        if (!this.growing) {
            this.body.pop();
        } else {
            this.growing = false;
        }
    }

    grow() {
        this.growing = true;
    }

    checkWallCollision() {
        const head = this.body[0];
        return head.x < 0 || head.x >= this.gridSize ||
               head.y < 0 || head.y >= this.gridSize;
    }

    checkSelfCollision() {
        const head = this.body[0];
        for (let i = 1; i < this.body.length; i++) {
            if (head.x === this.body[i].x && head.y === this.body[i].y) {
                return true;
            }
        }
        return false;
    }

    checkFoodCollision(food) {
        const head = this.body[0];
        return head.x === food.x && head.y === food.y;
    }

    draw(ctx) {
        const config = SkinConfig[this.skin];

        this.body.forEach((segment, index) => {
            const x = segment.x * this.cellSize;
            const y = segment.y * this.cellSize;
            const padding = 2;
            const size = this.cellSize - padding * 2;
            const progress = index / (this.body.length - 1 || 1);

            ctx.save();

            if (index === 0) {
                this.drawHead(ctx, x, y, size, padding, config);
            } else {
                this.drawBodySegment(ctx, x, y, size, padding, progress, index, config);
            }

            ctx.restore();
        });
    }

    drawHead(ctx, x, y, size, padding, config) {
        ctx.shadowColor = config.headGlow;
        ctx.shadowBlur = 15;
        ctx.fillStyle = config.headColor;

        this.drawRoundedRect(ctx, x + padding, y + padding, size, size, 6);
        ctx.fill();

        // Eyes
        this.drawEyes(ctx, this.body[0], size, padding);
    }

    drawBodySegment(ctx, x, y, size, padding, progress, index, config) {
        let hue, saturation, lightness;

        if (config.isRainbow) {
            // Rainbow: cycle through colors based on segment index and time
            hue = (config.bodyHueStart + index * 25 + this.animationTime * 50) % 360;
            saturation = config.saturation;
            lightness = config.lightness - progress * 10;
        } else {
            // Standard gradient from head to tail
            hue = config.bodyHueStart + (config.bodyHueEnd - config.bodyHueStart) * progress;
            saturation = config.saturation;
            lightness = config.lightness - progress * 15;
        }

        const color = `hsl(${hue}, ${saturation}%, ${lightness}%)`;

        ctx.shadowColor = color;
        ctx.shadowBlur = 8;
        ctx.fillStyle = color;

        const radius = 4 - progress * 2;
        this.drawRoundedRect(ctx, x + padding, y + padding, size, size, Math.max(2, radius));
        ctx.fill();

        // Inner highlight
        ctx.fillStyle = `hsla(${hue}, ${saturation}%, ${lightness + 20}%, ${0.3 - progress * 0.2})`;
        this.drawRoundedRect(ctx, x + padding + 2, y + padding + 2, size - 4, size - 4, Math.max(1, radius - 1));
        ctx.fill();

        // Special effects for certain skins
        if (this.skin === SnakeSkins.MATRIX && index % 2 === 0) {
            this.drawMatrixOverlay(ctx, x + padding, y + padding, size);
        }
    }

    drawMatrixOverlay(ctx, x, y, size) {
        ctx.fillStyle = 'rgba(0, 255, 0, 0.3)';
        ctx.font = `${size * 0.5}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const char = Math.random() > 0.5 ? '1' : '0';
        ctx.fillText(char, x + size / 2, y + size / 2);
    }

    drawRoundedRect(ctx, x, y, width, height, radius) {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }

    drawEyes(ctx, head, size, padding) {
        const x = head.x * this.cellSize;
        const y = head.y * this.cellSize;
        const eyeSize = 4;
        const eyeOffset = size * 0.25;

        let eye1X, eye1Y, eye2X, eye2Y;

        if (this.direction.x === 1) {
            eye1X = x + size - eyeOffset;
            eye1Y = y + padding + eyeOffset;
            eye2X = x + size - eyeOffset;
            eye2Y = y + size - eyeOffset;
        } else if (this.direction.x === -1) {
            eye1X = x + padding + eyeOffset;
            eye1Y = y + padding + eyeOffset;
            eye2X = x + padding + eyeOffset;
            eye2Y = y + size - eyeOffset;
        } else if (this.direction.y === 1) {
            eye1X = x + padding + eyeOffset;
            eye1Y = y + size - eyeOffset;
            eye2X = x + size - eyeOffset;
            eye2Y = y + size - eyeOffset;
        } else {
            eye1X = x + padding + eyeOffset;
            eye1Y = y + padding + eyeOffset;
            eye2X = x + size - eyeOffset;
            eye2Y = y + padding + eyeOffset;
        }

        ctx.fillStyle = '#000';
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(eye1X, eye1Y, eyeSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(eye2X, eye2Y, eyeSize, 0, Math.PI * 2);
        ctx.fill();

        // Eye shine
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(eye1X + 1, eye1Y - 1, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(eye2X + 1, eye2Y - 1, 1.5, 0, Math.PI * 2);
        ctx.fill();
    }

    getHeadPixelPosition() {
        const head = this.body[0];
        return {
            x: head.x * this.cellSize + this.cellSize / 2,
            y: head.y * this.cellSize + this.cellSize / 2
        };
    }
}

// === Game States ===
const GameState = {
    START: 'start',
    PLAYING: 'playing',
    PAUSED: 'paused',
    GAME_OVER: 'gameover'
};

// === Main Game Class ===
class Game {
    constructor() {
        // Canvas setup
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');

        // Game settings
        this.gridSize = 20;
        this.cellSize = 25;
        this.canvasSize = this.gridSize * this.cellSize;

        this.canvas.width = this.canvasSize;
        this.canvas.height = this.canvasSize;

        // Game objects
        this.snake = new Snake(this.gridSize, this.cellSize);
        this.food = new Food(this.gridSize, this.cellSize);
        this.particles = new ParticleSystem();
        this.audio = new AudioManager();
        this.wallManager = new WallManager(this.gridSize);

        // Game state
        this.state = GameState.START;
        this.score = 0;
        this.level = 1;
        this.highScore = this.loadHighScore();

        // Game mode and skin
        this.gameMode = GameModes.CLASSIC;
        this.snakeSkin = SnakeSkins.NEON;

        // Difficulty settings
        this.difficulty = 'normal';
        this.baseSpeed = {
            easy: 150,
            normal: 120,
            hard: 80
        };

        // Mode-specific speed multipliers
        this.speedMultiplier = {
            classic: 1,
            speed: 0.8,
            walls: 1,
            infinite: 1
        };

        // Timing
        this.lastUpdate = 0;
        this.moveInterval = this.baseSpeed[this.difficulty];
        this.timeSinceMove = 0;

        // Animation
        this.animationId = null;
        this.lastTime = 0;

        // Initialize
        this.setupEventListeners();
        this.updateUI();
        this.render();
    }

    setupEventListeners() {
        // Keyboard controls
        document.addEventListener('keydown', (e) => this.handleKeydown(e));

        // Button controls
        document.getElementById('start-btn').addEventListener('click', () => this.startGame());
        document.getElementById('resume-btn').addEventListener('click', () => this.togglePause());
        document.getElementById('quit-btn').addEventListener('click', () => this.quitToMenu());
        document.getElementById('restart-btn').addEventListener('click', () => this.startGame());
        document.getElementById('menu-btn').addEventListener('click', () => this.quitToMenu());

        // Difficulty buttons
        document.querySelectorAll('.diff-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.setDifficulty(e.target.dataset.difficulty));
        });

        // Game mode buttons
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.setGameMode(e.target.closest('.mode-btn').dataset.mode));
        });

        // Skin buttons
        document.querySelectorAll('.skin-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.setSnakeSkin(e.target.closest('.skin-btn').dataset.skin));
        });

        // Touch controls for mobile
        this.setupTouchControls();
    }

    setupTouchControls() {
        let touchStartX = 0;
        let touchStartY = 0;

        this.canvas.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
            e.preventDefault();
        }, { passive: false });

        this.canvas.addEventListener('touchend', (e) => {
            if (this.state !== GameState.PLAYING) return;

            const touchEndX = e.changedTouches[0].clientX;
            const touchEndY = e.changedTouches[0].clientY;

            const dx = touchEndX - touchStartX;
            const dy = touchEndY - touchStartY;
            const minSwipe = 30;

            if (Math.abs(dx) > Math.abs(dy)) {
                if (Math.abs(dx) > minSwipe) {
                    this.snake.setDirection(dx > 0 ? 1 : -1, 0);
                }
            } else {
                if (Math.abs(dy) > minSwipe) {
                    this.snake.setDirection(0, dy > 0 ? 1 : -1);
                }
            }
            e.preventDefault();
        }, { passive: false });
    }

    handleKeydown(e) {
        const key = e.key.toLowerCase();

        // Menu navigation
        if (this.state === GameState.START) {
            if (key === 'enter' || key === ' ') {
                e.preventDefault();
                this.startGame();
            }
            return;
        }

        // Game over navigation
        if (this.state === GameState.GAME_OVER) {
            if (key === 'enter' || key === ' ') {
                e.preventDefault();
                this.startGame();
            }
            return;
        }

        // Pause toggle
        if (key === 'p' || key === ' ' || key === 'escape') {
            e.preventDefault();
            this.togglePause();
            return;
        }

        // Movement controls (only when playing)
        if (this.state !== GameState.PLAYING) return;

        const directions = {
            'arrowup': { x: 0, y: -1 },
            'arrowdown': { x: 0, y: 1 },
            'arrowleft': { x: -1, y: 0 },
            'arrowright': { x: 1, y: 0 },
            'w': { x: 0, y: -1 },
            's': { x: 0, y: 1 },
            'a': { x: -1, y: 0 },
            'd': { x: 1, y: 0 }
        };

        if (directions[key]) {
            e.preventDefault();
            const dir = directions[key];
            this.snake.setDirection(dir.x, dir.y);
        }
    }

    setDifficulty(diff) {
        this.difficulty = diff;
        document.querySelectorAll('.diff-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.difficulty === diff);
        });
    }

    setGameMode(mode) {
        this.gameMode = mode;
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === mode);
        });
    }

    setSnakeSkin(skin) {
        this.snakeSkin = skin;
        this.snake.setSkin(skin);
        document.querySelectorAll('.skin-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.skin === skin);
        });
    }

    startGame() {
        this.audio.init();
        this.state = GameState.PLAYING;
        this.score = 0;
        this.level = 1;

        // Calculate initial speed based on mode
        const baseInterval = this.baseSpeed[this.difficulty];
        this.moveInterval = baseInterval * this.speedMultiplier[this.gameMode];
        this.timeSinceMove = 0;

        // Reset game objects
        this.snake.reset();
        this.snake.setSkin(this.snakeSkin);
        this.food.respawn(this.snake.body);
        this.particles.clear();
        this.wallManager.walls = [];

        // Generate walls for walls mode
        if (this.gameMode === GameModes.WALLS) {
            this.wallManager.generate(this.snake.body, this.food);
            // Respawn food to ensure it's not on a wall
            this.food.respawn(this.snake.body, this.wallManager);
        }

        // Update mode indicator
        const modeNames = {
            classic: 'CLASSIC',
            speed: 'SPEED',
            walls: 'WALLS',
            infinite: 'NO WALLS'
        };
        document.getElementById('mode-indicator').textContent = modeNames[this.gameMode];

        this.showScreen('game-screen');
        this.updateUI();

        // Start game loop
        this.lastTime = performance.now();
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        this.gameLoop(this.lastTime);
    }

    togglePause() {
        if (this.state === GameState.PLAYING) {
            this.state = GameState.PAUSED;
            document.getElementById('pause-overlay').classList.remove('hidden');
            this.audio.playPause();
        } else if (this.state === GameState.PAUSED) {
            this.state = GameState.PLAYING;
            document.getElementById('pause-overlay').classList.add('hidden');
            this.lastTime = performance.now();
            this.audio.playPause();
            this.gameLoop(this.lastTime);
        }
    }

    quitToMenu() {
        this.state = GameState.START;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        document.getElementById('pause-overlay').classList.add('hidden');
        this.showScreen('start-screen');
        this.updateUI();
    }

    gameLoop(currentTime) {
        if (this.state !== GameState.PLAYING) return;

        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;

        this.timeSinceMove += deltaTime;

        // Update food animation
        this.food.update(deltaTime);

        // Update particles
        this.particles.update();

        // Game logic update
        if (this.timeSinceMove >= this.moveInterval) {
            this.timeSinceMove = 0;
            this.update();
        }

        // Render
        this.render();

        // Continue loop
        this.animationId = requestAnimationFrame((t) => this.gameLoop(t));
    }

    update() {
        // Update snake with wrap-around for infinite mode
        const wrapAround = this.gameMode === GameModes.INFINITE;
        this.snake.update(wrapAround);

        // Check food collision
        if (this.snake.checkFoodCollision(this.food)) {
            this.snake.grow();
            this.score += 10 * this.level;
            this.audio.playEat();

            // Spawn particles at food location
            const foodPos = this.food.getPixelPosition();
            const skinColor = SkinConfig[this.snakeSkin].headColor;
            this.particles.emit(foodPos.x, foodPos.y, skinColor, 20);

            // Respawn food
            if (this.gameMode === GameModes.WALLS) {
                this.food.respawn(this.snake.body, this.wallManager);
            } else {
                this.food.respawn(this.snake.body);
            }

            // Level up logic
            const newLevel = Math.floor(this.score / 50) + 1;
            if (newLevel > this.level) {
                this.level = newLevel;
                this.updateSpeedForLevel();
                this.audio.playLevelUp();

                // Regenerate walls on level up for walls mode
                if (this.gameMode === GameModes.WALLS) {
                    this.wallManager.generate(this.snake.body, this.food);
                    this.food.respawn(this.snake.body, this.wallManager);
                }
            }

            this.updateUI();
        }

        // Check collisions based on game mode
        let collision = false;

        // Self collision always applies
        if (this.snake.checkSelfCollision()) {
            collision = true;
        }

        // Wall collision (not in infinite mode)
        if (this.gameMode !== GameModes.INFINITE && this.snake.checkWallCollision()) {
            collision = true;
        }

        // Obstacle collision (walls mode only)
        if (this.gameMode === GameModes.WALLS) {
            const head = this.snake.body[0];
            if (this.wallManager.checkCollision(head.x, head.y)) {
                collision = true;
            }
        }

        if (collision) {
            this.gameOver();
        }
    }

    updateSpeedForLevel() {
        const baseInterval = this.baseSpeed[this.difficulty];

        if (this.gameMode === GameModes.SPEED) {
            // Speed mode: more aggressive speed increase
            this.moveInterval = Math.max(30, baseInterval * 0.8 - (this.level - 1) * 12);
        } else {
            // Other modes: gradual increase
            this.moveInterval = Math.max(50, baseInterval - (this.level - 1) * 8);
        }
    }

    gameOver() {
        this.state = GameState.GAME_OVER;
        this.audio.playGameOver();

        // Emit particles at collision
        const headPos = this.snake.getHeadPixelPosition();
        this.particles.emit(headPos.x, headPos.y, '#ff3366', 30);

        // Check high score
        const isNewHighScore = this.score > this.highScore;
        if (isNewHighScore) {
            this.highScore = this.score;
            this.saveHighScore();
        }

        // Update game over screen
        document.getElementById('final-score').textContent = this.score;
        document.getElementById('final-length').textContent = this.snake.body.length;
        document.getElementById('final-level').textContent = this.level;

        const modeNames = {
            classic: 'CLASSIC',
            speed: 'SPEED',
            walls: 'WALLS',
            infinite: 'NO WALLS'
        };
        document.getElementById('final-mode').textContent = modeNames[this.gameMode];

        const newRecordEl = document.getElementById('new-high-score');
        newRecordEl.classList.toggle('hidden', !isNewHighScore);

        // Delay showing game over screen for effect
        setTimeout(() => {
            this.showScreen('gameover-screen');
            this.updateUI();
        }, 500);
    }

    render() {
        // Clear canvas
        this.ctx.fillStyle = '#0a0a1a';
        this.ctx.fillRect(0, 0, this.canvasSize, this.canvasSize);

        // Draw grid
        this.drawGrid();

        // Draw walls (for walls mode)
        if (this.gameMode === GameModes.WALLS) {
            this.wallManager.draw(this.ctx, this.cellSize);
        }

        // Draw food
        this.food.draw(this.ctx);

        // Draw snake
        this.snake.draw(this.ctx);

        // Draw particles
        this.particles.draw(this.ctx);

        // Draw border glow (different for infinite mode)
        this.drawBorderGlow();
    }

    drawGrid() {
        this.ctx.strokeStyle = 'rgba(0, 255, 255, 0.06)';
        this.ctx.lineWidth = 1;

        for (let i = 0; i <= this.gridSize; i++) {
            const pos = i * this.cellSize;

            // Vertical lines
            this.ctx.beginPath();
            this.ctx.moveTo(pos, 0);
            this.ctx.lineTo(pos, this.canvasSize);
            this.ctx.stroke();

            // Horizontal lines
            this.ctx.beginPath();
            this.ctx.moveTo(0, pos);
            this.ctx.lineTo(this.canvasSize, pos);
            this.ctx.stroke();
        }
    }

    drawBorderGlow() {
        let gradient;

        if (this.gameMode === GameModes.INFINITE) {
            // Dashed border for infinite mode to indicate wrap-around
            gradient = this.ctx.createLinearGradient(0, 0, this.canvasSize, 0);
            gradient.addColorStop(0, 'rgba(0, 255, 136, 0.3)');
            gradient.addColorStop(0.5, 'rgba(0, 255, 255, 0.3)');
            gradient.addColorStop(1, 'rgba(0, 255, 136, 0.3)');

            this.ctx.strokeStyle = gradient;
            this.ctx.lineWidth = 2;
            this.ctx.setLineDash([10, 5]);
            this.ctx.shadowColor = '#00ff88';
            this.ctx.shadowBlur = 10;
            this.ctx.strokeRect(1, 1, this.canvasSize - 2, this.canvasSize - 2);
            this.ctx.setLineDash([]);
        } else if (this.gameMode === GameModes.WALLS) {
            // Red-tinted border for walls mode
            gradient = this.ctx.createLinearGradient(0, 0, this.canvasSize, 0);
            gradient.addColorStop(0, 'rgba(255, 51, 102, 0.3)');
            gradient.addColorStop(0.5, 'rgba(255, 0, 255, 0.3)');
            gradient.addColorStop(1, 'rgba(255, 51, 102, 0.3)');

            this.ctx.strokeStyle = gradient;
            this.ctx.lineWidth = 2;
            this.ctx.shadowColor = '#ff3366';
            this.ctx.shadowBlur = 10;
            this.ctx.strokeRect(1, 1, this.canvasSize - 2, this.canvasSize - 2);
        } else {
            // Standard border
            gradient = this.ctx.createLinearGradient(0, 0, this.canvasSize, 0);
            gradient.addColorStop(0, 'rgba(0, 255, 255, 0.3)');
            gradient.addColorStop(0.5, 'rgba(255, 0, 255, 0.3)');
            gradient.addColorStop(1, 'rgba(0, 255, 255, 0.3)');

            this.ctx.strokeStyle = gradient;
            this.ctx.lineWidth = 2;
            this.ctx.shadowColor = '#00ffff';
            this.ctx.shadowBlur = 10;
            this.ctx.strokeRect(1, 1, this.canvasSize - 2, this.canvasSize - 2);
        }

        this.ctx.shadowBlur = 0;
    }

    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        document.getElementById(screenId).classList.add('active');
    }

    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('level').textContent = `LEVEL ${this.level}`;
        document.getElementById('high-score-start').textContent = this.highScore;
        document.getElementById('high-score-game').textContent = this.highScore;
    }

    loadHighScore() {
        try {
            return parseInt(localStorage.getItem('neonSerpentHighScore')) || 0;
        } catch {
            return 0;
        }
    }

    saveHighScore() {
        try {
            localStorage.setItem('neonSerpentHighScore', this.highScore.toString());
        } catch {
            // localStorage not available
        }
    }
}

// === Initialize Game ===
document.addEventListener('DOMContentLoaded', () => {
    new Game();
});
