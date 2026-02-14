// ============================================
// Cosmic Dash - Game Engine (Pure JS, no React)
// ============================================

// --- Constants ---
const GRAVITY = 0.6;
const JUMP_FORCE = -13;
const DOUBLE_JUMP_FORCE = -11;
const GROUND_Y_RATIO = 0.75; // ground at 75% of canvas height
const PLAYER_WIDTH = 40;
const PLAYER_HEIGHT = 50;
const SLIDE_HEIGHT = 25;
const COIN_SIZE = 20;
const POWERUP_SIZE = 28;
const STAR_COUNT = 80;

// --- Difficulty Presets ---
const DIFFICULTY = {
    easy: {
        label: '초급',
        baseSpeed: 3.5,
        minObstacleGap: 380,     // wider gap between obstacles
        obstacleGapRandom: 200,  // extra random gap
        speedIncrease: 0.3,      // speed increase per 500 distance
        speedIncreaseInterval: 800, // distance units between speed bumps
        maxSpeedMultiplier: 1.8, // cap on speed
        powerUpInterval: 350,    // faster power-up spawns
        powerUpRandom: 200,
        obstacleTypes: ['spike', 'block'],  // no flying obstacles
        flyingChance: 0,
        hitboxShrinkMultiplier: 1.3,  // extra generous hitboxes
    },
    medium: {
        label: '중급',
        baseSpeed: 5,
        minObstacleGap: 300,
        obstacleGapRandom: 150,
        speedIncrease: 0.5,
        speedIncreaseInterval: 500,
        maxSpeedMultiplier: 2.5,
        powerUpInterval: 500,
        powerUpRandom: 300,
        obstacleTypes: ['spike', 'block', 'flying'],
        flyingChance: 0.25,
        hitboxShrinkMultiplier: 1.0,
    },
    hard: {
        label: '고급',
        baseSpeed: 6.5,
        minObstacleGap: 220,
        obstacleGapRandom: 100,
        speedIncrease: 0.7,
        speedIncreaseInterval: 400,
        maxSpeedMultiplier: 3.5,
        powerUpInterval: 700,
        powerUpRandom: 500,
        obstacleTypes: ['spike', 'block', 'flying'],
        flyingChance: 0.35,
        hitboxShrinkMultiplier: 0.8,  // tighter hitboxes for experts
    },
};

// --- Particle class ---
class Particle {
    constructor(x, y, color, speedX, speedY, life) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.speedX = speedX;
        this.speedY = speedY;
        this.life = life;
        this.maxLife = life;
        this.size = Math.random() * 4 + 2;
    }
    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        this.life--;
    }
    draw(ctx) {
        const alpha = this.life / this.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}

// --- Star (background) ---
class Star {
    constructor(canvasW, canvasH) {
        this.x = Math.random() * canvasW;
        this.y = Math.random() * canvasH;
        this.size = Math.random() * 2 + 0.5;
        this.speed = Math.random() * 0.5 + 0.2;
        this.brightness = Math.random();
        this.canvasW = canvasW;
        this.canvasH = canvasH;
    }
    update(gameSpeed) {
        this.x -= this.speed * gameSpeed;
        if (this.x < 0) {
            this.x = this.canvasW;
            this.y = Math.random() * this.canvasH;
        }
        this.brightness = 0.3 + Math.sin(Date.now() * 0.003 + this.x) * 0.3;
    }
    draw(ctx) {
        ctx.globalAlpha = this.brightness;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}

// --- Player ---
class Player {
    constructor(groundY) {
        this.x = 80;
        this.width = PLAYER_WIDTH;
        this.height = PLAYER_HEIGHT;
        this.groundY = groundY;
        this.y = groundY - this.height;
        this.vy = 0;
        this.isJumping = false;
        this.canDoubleJump = true;
        this.isSliding = false;
        this.slideTimer = 0;
        this.frame = 0;
        this.frameTimer = 0;
        // power-up states
        this.hasShield = false;
        this.hasMagnet = false;
        this.magnetTimer = 0;
        this.isInvincible = false;
        this.invincibleTimer = 0;
        this.boostTimer = 0;
    }

    jump() {
        if (!this.isJumping) {
            this.vy = JUMP_FORCE;
            this.isJumping = true;
            this.canDoubleJump = true;
            this.isSliding = false;
            return 'jump';
        } else if (this.canDoubleJump) {
            this.vy = DOUBLE_JUMP_FORCE;
            this.canDoubleJump = false;
            return 'doubleJump';
        }
        return null;
    }

    slide() {
        if (!this.isJumping) {
            this.isSliding = true;
            this.slideTimer = 30; // frames
            return 'slide';
        }
        return null;
    }

    update() {
        // gravity
        this.vy += GRAVITY;
        this.y += this.vy;

        // ground check
        const currentHeight = this.isSliding ? SLIDE_HEIGHT : PLAYER_HEIGHT;
        if (this.y + currentHeight >= this.groundY) {
            this.y = this.groundY - currentHeight;
            this.vy = 0;
            this.isJumping = false;
            this.canDoubleJump = true;
        }

        // slide timer
        if (this.isSliding) {
            this.slideTimer--;
            if (this.slideTimer <= 0) this.isSliding = false;
        }

        // animation
        this.frameTimer++;
        if (this.frameTimer > 6) {
            this.frame = (this.frame + 1) % 4;
            this.frameTimer = 0;
        }

        // power-up timers
        if (this.magnetTimer > 0) { this.magnetTimer--; if (this.magnetTimer <= 0) this.hasMagnet = false; }
        if (this.invincibleTimer > 0) { this.invincibleTimer--; if (this.invincibleTimer <= 0) this.isInvincible = false; }
        if (this.boostTimer > 0) this.boostTimer--;
    }

    getHitbox(shrinkMult = 1.0) {
        // Generously shrink hitbox so near-misses feel fair
        const insetX = Math.round(8 * shrinkMult);  // sides
        const insetTop = Math.round(12 * shrinkMult);  // head area
        const insetBot = Math.round(6 * shrinkMult);   // feet
        if (this.isSliding) {
            const h = SLIDE_HEIGHT;
            const w = PLAYER_WIDTH + 10;
            const baseY = this.groundY - h;
            return {
                x: this.x + insetX,
                y: baseY + 4,
                width: w - insetX * 2,
                height: h - 8,
            };
        }
        return {
            x: this.x + insetX,
            y: this.y + insetTop,
            width: PLAYER_WIDTH - insetX * 2,
            height: PLAYER_HEIGHT - insetTop - insetBot,
        };
    }

    draw(ctx) {
        const hb = this.getHitbox();
        ctx.save();

        // invincible glow
        if (this.isInvincible) {
            ctx.shadowColor = '#00ffff';
            ctx.shadowBlur = 20;
        }
        // shield glow
        if (this.hasShield) {
            ctx.strokeStyle = 'rgba(0, 255, 200, 0.6)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(hb.x + hb.width / 2, hb.y + hb.height / 2, Math.max(hb.width, hb.height) * 0.7, 0, Math.PI * 2);
            ctx.stroke();
        }

        // body
        const bodyGrad = ctx.createLinearGradient(hb.x, hb.y, hb.x, hb.y + hb.height);
        bodyGrad.addColorStop(0, '#ff6b9d');
        bodyGrad.addColorStop(1, '#c44569');
        ctx.fillStyle = bodyGrad;

        if (this.isSliding) {
            // sliding capsule
            const r = hb.height / 2;
            ctx.beginPath();
            ctx.moveTo(hb.x + r, hb.y);
            ctx.lineTo(hb.x + hb.width - r, hb.y);
            ctx.arc(hb.x + hb.width - r, hb.y + r, r, -Math.PI / 2, Math.PI / 2);
            ctx.lineTo(hb.x + r, hb.y + hb.height);
            ctx.arc(hb.x + r, hb.y + r, r, Math.PI / 2, -Math.PI / 2);
            ctx.fill();
        } else {
            // standing body
            ctx.beginPath();
            ctx.roundRect(hb.x, hb.y + 15, hb.width, hb.height - 15, 6);
            ctx.fill();

            // helmet (head)
            const headGrad = ctx.createRadialGradient(
                hb.x + hb.width / 2, hb.y + 12, 2,
                hb.x + hb.width / 2, hb.y + 12, 16
            );
            headGrad.addColorStop(0, '#a8e6cf');
            headGrad.addColorStop(1, '#3dc1d3');
            ctx.fillStyle = headGrad;
            ctx.beginPath();
            ctx.arc(hb.x + hb.width / 2, hb.y + 12, 16, 0, Math.PI * 2);
            ctx.fill();

            // visor
            ctx.fillStyle = '#0d0d2b';
            ctx.beginPath();
            ctx.ellipse(hb.x + hb.width / 2 + 4, hb.y + 14, 8, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#00ffff';
            ctx.beginPath();
            ctx.arc(hb.x + hb.width / 2 + 6, hb.y + 12, 2, 0, Math.PI * 2);
            ctx.fill();

            // legs (animation)
            ctx.fillStyle = '#ff6b9d';
            const legOffset = Math.sin(this.frame * Math.PI / 2) * 5;
            ctx.fillRect(hb.x + 8, hb.y + hb.height - 2, 8, 6 + legOffset);
            ctx.fillRect(hb.x + hb.width - 16, hb.y + hb.height - 2, 8, 6 - legOffset);

            // jetpack
            ctx.fillStyle = '#f9ca24';
            ctx.fillRect(hb.x - 6, hb.y + 20, 8, 18);
            // jetpack flame
            if (this.isJumping) {
                const flameH = 8 + Math.random() * 12;
                const flameGrad = ctx.createLinearGradient(hb.x - 4, hb.y + 38, hb.x - 4, hb.y + 38 + flameH);
                flameGrad.addColorStop(0, '#f9ca24');
                flameGrad.addColorStop(0.5, '#ff6348');
                flameGrad.addColorStop(1, 'rgba(255,99,72,0)');
                ctx.fillStyle = flameGrad;
                ctx.beginPath();
                ctx.moveTo(hb.x - 6, hb.y + 38);
                ctx.lineTo(hb.x + 2, hb.y + 38);
                ctx.lineTo(hb.x - 2, hb.y + 38 + flameH);
                ctx.closePath();
                ctx.fill();
            }
        }

        ctx.restore();
    }
}

// --- Obstacle ---
class Obstacle {
    constructor(x, groundY, type, canvasH) {
        this.x = x;
        this.type = type; // 'spike', 'block', 'flying'
        this.passed = false;

        switch (type) {
            case 'spike':
                this.width = 25;
                this.height = 35;
                this.y = groundY - this.height;
                break;
            case 'block':
                this.width = 40;
                this.height = 40;
                this.y = groundY - this.height;
                break;
            case 'flying':
                this.width = 50;
                this.height = 25;
                this.y = groundY - 90 - Math.random() * 30;
                break;
            default:
                this.width = 30;
                this.height = 40;
                this.y = groundY - this.height;
        }
    }

    update(speed) {
        this.x -= speed;
    }

    draw(ctx) {
        ctx.save();
        switch (this.type) {
            case 'spike':
                // neon triangle
                ctx.fillStyle = '#ff3838';
                ctx.shadowColor = '#ff3838';
                ctx.shadowBlur = 10;
                ctx.beginPath();
                ctx.moveTo(this.x + this.width / 2, this.y);
                ctx.lineTo(this.x + this.width, this.y + this.height);
                ctx.lineTo(this.x, this.y + this.height);
                ctx.closePath();
                ctx.fill();
                break;
            case 'block':
                const grad = ctx.createLinearGradient(this.x, this.y, this.x, this.y + this.height);
                grad.addColorStop(0, '#6c5ce7');
                grad.addColorStop(1, '#a29bfe');
                ctx.fillStyle = grad;
                ctx.shadowColor = '#6c5ce7';
                ctx.shadowBlur = 8;
                ctx.beginPath();
                ctx.roundRect(this.x, this.y, this.width, this.height, 4);
                ctx.fill();
                // circle detail
                ctx.strokeStyle = 'rgba(255,255,255,0.3)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(this.x + this.width / 2, this.y + this.height / 2, 10, 0, Math.PI * 2);
                ctx.stroke();
                break;
            case 'flying':
                ctx.fillStyle = '#e84393';
                ctx.shadowColor = '#e84393';
                ctx.shadowBlur = 8;
                // UFO shape
                ctx.beginPath();
                ctx.ellipse(this.x + this.width / 2, this.y + this.height / 2, this.width / 2, this.height / 3, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fd79a8';
                ctx.beginPath();
                ctx.ellipse(this.x + this.width / 2, this.y + this.height / 2 - 5, this.width / 4, this.height / 4, 0, 0, Math.PI * 2);
                ctx.fill();
                break;
        }
        ctx.restore();
    }

    getHitbox(shrinkMult = 1.0) {
        // Type-specific hitbox shrinking for fair collision
        let shrinkX, shrinkY;
        switch (this.type) {
            case 'spike':
                // Triangle shape: AABB has lots of empty corners
                // Shrink heavily to match the visible triangle core
                shrinkX = Math.round(this.width * 0.3 * shrinkMult);
                shrinkY = Math.round(this.height * 0.25 * shrinkMult);
                return {
                    x: this.x + shrinkX,
                    y: this.y + shrinkY,
                    width: this.width - shrinkX * 2,
                    height: this.height - shrinkY,  // only shrink top (pointy part)
                };
            case 'flying':
                // UFO ellipse: shrink to inner body
                shrinkX = Math.round(this.width * 0.15 * shrinkMult);
                shrinkY = Math.round(this.height * 0.2 * shrinkMult);
                return {
                    x: this.x + shrinkX,
                    y: this.y + shrinkY,
                    width: this.width - shrinkX * 2,
                    height: this.height - shrinkY * 2,
                };
            default: // block
                shrinkX = Math.round(6 * shrinkMult);
                shrinkY = Math.round(6 * shrinkMult);
                return {
                    x: this.x + shrinkX,
                    y: this.y + shrinkY,
                    width: this.width - shrinkX * 2,
                    height: this.height - shrinkY * 2,
                };
        }
    }
}

// --- Coin ---
class Coin {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = COIN_SIZE;
        this.collected = false;
        this.angle = Math.random() * Math.PI * 2;
    }
    update(speed) {
        this.x -= speed;
        this.angle += 0.08;
    }
    draw(ctx) {
        if (this.collected) return;
        ctx.save();
        ctx.shadowColor = '#f9ca24';
        ctx.shadowBlur = 12;
        const scale = 0.7 + Math.sin(this.angle) * 0.3;
        ctx.fillStyle = '#f9ca24';
        ctx.beginPath();
        // star shape
        const cx = this.x;
        const cy = this.y;
        const spikes = 5;
        const outerR = this.size / 2;
        const innerR = outerR * 0.4;
        for (let i = 0; i < spikes * 2; i++) {
            const r = i % 2 === 0 ? outerR * scale : innerR * scale;
            const a = (Math.PI / spikes) * i - Math.PI / 2;
            if (i === 0) ctx.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
            else ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
}

// --- PowerUp ---
class PowerUp {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type; // 'shield', 'magnet', 'boost'
        this.size = POWERUP_SIZE;
        this.collected = false;
        this.angle = 0;
    }
    update(speed) {
        this.x -= speed;
        this.angle += 0.05;
        this.y += Math.sin(this.angle) * 0.5;
    }
    draw(ctx) {
        if (this.collected) return;
        ctx.save();
        const colors = { shield: '#00cec9', magnet: '#e17055', boost: '#00ff7f' };
        const icons = { shield: '🛡️', magnet: '🧲', boost: '⚡' };
        ctx.shadowColor = colors[this.type];
        ctx.shadowBlur = 15;
        ctx.fillStyle = colors[this.type];
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.font = '16px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(icons[this.type], this.x, this.y);
        ctx.restore();
    }
}


// ========== MAIN ENGINE ==========
export default class GameEngine {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width;
        this.height = canvas.height;
        this.groundY = Math.floor(this.height * GROUND_Y_RATIO);

        // difficulty
        this.difficulty = 'medium'; // 'easy' | 'medium' | 'hard'
        this.diffConfig = DIFFICULTY.medium;

        // state
        this.state = 'menu'; // 'menu' | 'playing' | 'gameover'
        this.score = 0;
        this.distance = 0;
        this.coins = 0;
        this.highScore = 0;
        this.gameSpeed = this.diffConfig.baseSpeed;
        this.baseSpeed = this.diffConfig.baseSpeed;

        // objects
        this.player = new Player(this.groundY);
        this.obstacles = [];
        this.coinItems = [];
        this.powerUps = [];
        this.particles = [];
        this.stars = [];

        // timers
        this.obstacleTimer = 0;
        this.coinTimer = 0;
        this.powerUpTimer = 0;
        this.frameCount = 0;

        // parallax ground
        this.groundOffset = 0;

        // callbacks (set by React components)
        this.onScoreChange = null;
        this.onStateChange = null;
        this.onCoinsChange = null;

        // load highscore per difficulty
        this._loadHighScore();

        this._initStars();
    }

    _loadHighScore() {
        try {
            this.highScore = parseInt(localStorage.getItem(`cosmicDash_${this.difficulty}`) || '0');
        } catch (e) { this.highScore = 0; }
    }

    _saveHighScore() {
        try {
            localStorage.setItem(`cosmicDash_${this.difficulty}`, String(this.highScore));
        } catch (e) { }
    }

    setDifficulty(level) {
        if (!DIFFICULTY[level]) return;
        this.difficulty = level;
        this.diffConfig = DIFFICULTY[level];
        this.baseSpeed = this.diffConfig.baseSpeed;
        this.gameSpeed = this.baseSpeed;
        this._loadHighScore();
    }

    _initStars() {
        this.stars = [];
        for (let i = 0; i < STAR_COUNT; i++) {
            this.stars.push(new Star(this.width, this.height));
        }
    }

    resize(w, h) {
        this.width = w;
        this.height = h;
        this.groundY = Math.floor(h * GROUND_Y_RATIO);
        this.player.groundY = this.groundY;
        if (!this.player.isJumping) {
            this.player.y = this.groundY - (this.player.isSliding ? SLIDE_HEIGHT : PLAYER_HEIGHT);
        }
        this._initStars();
    }

    start() {
        this.state = 'playing';
        this.score = 0;
        this.distance = 0;
        this.coins = 0;
        this.baseSpeed = this.diffConfig.baseSpeed;
        this.gameSpeed = this.baseSpeed;
        this.obstacles = [];
        this.coinItems = [];
        this.powerUps = [];
        this.particles = [];
        this.obstacleTimer = 0;
        this.coinTimer = 0;
        this.powerUpTimer = 0;
        this.frameCount = 0;

        this.player = new Player(this.groundY);
        this._loadHighScore();

        if (this.onStateChange) this.onStateChange('playing');
        if (this.onScoreChange) this.onScoreChange(0);
        if (this.onCoinsChange) this.onCoinsChange(0);
    }

    handleInput(action) {
        if (this.state === 'menu') {
            this.start();
            return;
        }
        if (this.state === 'gameover') {
            this.start();
            return;
        }
        if (this.state === 'playing') {
            if (action === 'jump') {
                const result = this.player.jump();
                if (result) {
                    this._spawnJumpParticles();
                }
            } else if (action === 'slide') {
                this.player.slide();
            }
        }
    }

    update() {
        if (this.state !== 'playing') return;

        this.frameCount++;
        const dc = this.diffConfig;

        // speed increase over time (capped by difficulty)
        const speedBumps = Math.floor(this.distance / dc.speedIncreaseInterval);
        this.gameSpeed = Math.min(
            this.baseSpeed + speedBumps * dc.speedIncrease,
            this.baseSpeed * dc.maxSpeedMultiplier
        );
        if (this.player.boostTimer > 0) this.gameSpeed *= 1.5;

        // player
        this.player.update();

        // stars
        this.stars.forEach(s => s.update(this.gameSpeed / this.baseSpeed));

        // ground offset
        this.groundOffset = (this.groundOffset + this.gameSpeed) % 40;

        // distance / score
        this.distance += this.gameSpeed;
        this.score = Math.floor(this.distance / 10);
        if (this.onScoreChange) this.onScoreChange(this.score);

        // spawn obstacles (gap controlled by difficulty)
        this.obstacleTimer += this.gameSpeed;
        if (this.obstacleTimer > dc.minObstacleGap + Math.random() * dc.obstacleGapRandom) {
            // pick obstacle type based on difficulty
            let type;
            if (Math.random() < dc.flyingChance && dc.obstacleTypes.includes('flying')) {
                type = 'flying';
            } else {
                const groundTypes = dc.obstacleTypes.filter(t => t !== 'flying');
                type = groundTypes[Math.floor(Math.random() * groundTypes.length)];
            }
            this.obstacles.push(new Obstacle(this.width + 50, this.groundY, type, this.height));
            this.obstacleTimer = 0;
        }

        // spawn coins
        this.coinTimer += this.gameSpeed;
        if (this.coinTimer > 180 + Math.random() * 120) {
            const count = Math.floor(Math.random() * 3) + 1;
            for (let i = 0; i < count; i++) {
                this.coinItems.push(new Coin(
                    this.width + 50 + i * 30,
                    this.groundY - 50 - Math.random() * 80
                ));
            }
            this.coinTimer = 0;
        }

        // spawn powerups (frequency controlled by difficulty)
        this.powerUpTimer++;
        if (this.powerUpTimer > dc.powerUpInterval + Math.random() * dc.powerUpRandom) {
            const types = ['shield', 'magnet', 'boost'];
            const type = types[Math.floor(Math.random() * types.length)];
            this.powerUps.push(new PowerUp(
                this.width + 50,
                this.groundY - 60 - Math.random() * 40,
                type
            ));
            this.powerUpTimer = 0;
        }

        // update obstacles
        this.obstacles.forEach(o => o.update(this.gameSpeed));
        this.obstacles = this.obstacles.filter(o => o.x + o.width > -50);

        // update coins
        this.coinItems.forEach(c => c.update(this.gameSpeed));
        this.coinItems = this.coinItems.filter(c => !c.collected && c.x + c.size > -50);

        // update powerups
        this.powerUps.forEach(p => p.update(this.gameSpeed));
        this.powerUps = this.powerUps.filter(p => !p.collected && p.x + p.size > -50);

        // update particles
        this.particles.forEach(p => p.update());
        this.particles = this.particles.filter(p => p.life > 0);

        // collision: obstacles (hitboxes use difficulty shrink multiplier)
        const shrinkMult = dc.hitboxShrinkMultiplier;
        const phb = this.player.getHitbox(shrinkMult);
        for (const obs of this.obstacles) {
            const ohb = obs.getHitbox(shrinkMult);
            if (this._collides(phb, ohb)) {
                if (this.player.isInvincible) {
                    this._spawnExplosion(obs.x + obs.width / 2, obs.y + obs.height / 2, '#00ffff');
                    obs.x = -999;
                    continue;
                }
                if (this.player.hasShield) {
                    this.player.hasShield = false;
                    this._spawnExplosion(obs.x + obs.width / 2, obs.y + obs.height / 2, '#00cec9');
                    obs.x = -999;
                    continue;
                }
                this._gameOver();
                return;
            }
        }

        // collision: coins (+ magnet effect)
        for (const coin of this.coinItems) {
            if (coin.collected) continue;
            // magnet pull
            if (this.player.hasMagnet) {
                const dx = this.player.x - coin.x;
                const dy = (this.player.y + PLAYER_HEIGHT / 2) - coin.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 150) {
                    coin.x += dx * 0.1;
                    coin.y += dy * 0.1;
                }
            }
            if (this._collidesCircle(phb, coin.x, coin.y, coin.size / 2)) {
                coin.collected = true;
                this.coins++;
                if (this.onCoinsChange) this.onCoinsChange(this.coins);
                this._spawnExplosion(coin.x, coin.y, '#f9ca24');
            }
        }

        // collision: powerups
        for (const pu of this.powerUps) {
            if (pu.collected) continue;
            if (this._collidesCircle(phb, pu.x, pu.y, pu.size / 2)) {
                pu.collected = true;
                this._activatePowerUp(pu.type);
                this._spawnExplosion(pu.x, pu.y, '#00ff7f');
            }
        }
    }

    draw() {
        const ctx = this.ctx;
        const w = this.width;
        const h = this.height;

        // background gradient
        const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, '#0a0a23');
        bgGrad.addColorStop(0.5, '#1a1a3e');
        bgGrad.addColorStop(1, '#2d1b69');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        // stars
        this.stars.forEach(s => s.draw(ctx));

        // distant planet
        ctx.save();
        ctx.globalAlpha = 0.15;
        const planetGrad = ctx.createRadialGradient(w * 0.8, h * 0.2, 10, w * 0.8, h * 0.2, 60);
        planetGrad.addColorStop(0, '#e84393');
        planetGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = planetGrad;
        ctx.beginPath();
        ctx.arc(w * 0.8, h * 0.2, 60, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // ground
        ctx.save();
        // ground glow line
        const glowGrad = ctx.createLinearGradient(0, this.groundY - 2, 0, this.groundY + 4);
        glowGrad.addColorStop(0, '#00ffff');
        glowGrad.addColorStop(1, 'rgba(0,255,255,0)');
        ctx.fillStyle = glowGrad;
        ctx.fillRect(0, this.groundY - 2, w, 6);

        // ground surface
        ctx.fillStyle = 'rgba(10, 10, 35, 0.9)';
        ctx.fillRect(0, this.groundY + 4, w, h - this.groundY);

        // ground grid lines
        ctx.strokeStyle = 'rgba(0,255,255,0.15)';
        ctx.lineWidth = 1;
        for (let gx = -this.groundOffset; gx < w; gx += 40) {
            ctx.beginPath();
            ctx.moveTo(gx, this.groundY + 4);
            ctx.lineTo(gx, h);
            ctx.stroke();
        }
        for (let gy = this.groundY + 20; gy < h; gy += 20) {
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.lineTo(w, gy);
            ctx.stroke();
        }
        ctx.restore();

        // obstacles
        this.obstacles.forEach(o => o.draw(ctx));

        // coins
        this.coinItems.forEach(c => c.draw(ctx));

        // powerups
        this.powerUps.forEach(p => p.draw(ctx));

        // particles
        this.particles.forEach(p => p.draw(ctx));

        // player
        this.player.draw(ctx);

        // running trail particles
        if (this.state === 'playing' && !this.player.isJumping) {
            if (this.frameCount % 3 === 0) {
                this.particles.push(new Particle(
                    this.player.x + 5,
                    this.player.getHitbox().y + this.player.getHitbox().height,
                    'rgba(0,255,255,0.6)',
                    -Math.random() * 2 - 1,
                    -Math.random() * 1,
                    15 + Math.random() * 10
                ));
            }
        }
    }

    // --- Helpers ---
    _collides(a, b) {
        return a.x < b.x + b.width && a.x + a.width > b.x &&
            a.y < b.y + b.height && a.y + a.height > b.y;
    }

    _collidesCircle(rect, cx, cy, r) {
        const nearX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
        const nearY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));
        const dx = cx - nearX;
        const dy = cy - nearY;
        return (dx * dx + dy * dy) < (r * r);
    }

    _activatePowerUp(type) {
        switch (type) {
            case 'shield':
                this.player.hasShield = true;
                break;
            case 'magnet':
                this.player.hasMagnet = true;
                this.player.magnetTimer = 300; // ~5 seconds
                break;
            case 'boost':
                this.player.isInvincible = true;
                this.player.invincibleTimer = 180; // ~3 seconds
                this.player.boostTimer = 180;
                break;
        }
    }

    _spawnJumpParticles() {
        for (let i = 0; i < 6; i++) {
            this.particles.push(new Particle(
                this.player.x + PLAYER_WIDTH / 2,
                this.player.y + PLAYER_HEIGHT,
                '#00ffff',
                (Math.random() - 0.5) * 4,
                Math.random() * 2 + 1,
                20 + Math.random() * 15
            ));
        }
    }

    _spawnExplosion(x, y, color) {
        for (let i = 0; i < 12; i++) {
            const angle = (Math.PI * 2 / 12) * i;
            const speed = Math.random() * 3 + 1;
            this.particles.push(new Particle(
                x, y, color,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed,
                25 + Math.random() * 15
            ));
        }
    }

    _gameOver() {
        this.state = 'gameover';
        if (this.score > this.highScore) {
            this.highScore = this.score;
            this._saveHighScore();
        }
        // explosion particles on player
        this._spawnExplosion(this.player.x + PLAYER_WIDTH / 2, this.player.y + PLAYER_HEIGHT / 2, '#ff3838');
        if (this.onStateChange) this.onStateChange('gameover');
    }
}
