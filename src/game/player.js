import { PHYSICS } from './constants.js';
import { moveAndCollide } from './physics.js';

/**
 * Lily karakter sınıfı.
 * Hareket, zıplama (coyote time + jump buffer), puf itme, havlama,
 * squash-and-stretch ve animasyon durumunu yönetir.
 */
export class Lily {
  /**
   * @param {number} x
   * @param {number} y
   */
  constructor(x = 80, y = 420) {
    this.w = 48;
    this.h = 40;
    this.outfit = 'gingham'; // 'gingham' | 'natural'
    this.reset(x, y);
  }

  /**
   * @param {number} x
   * @param {number} y
   */
  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // 1: sağ, -1: sol
    this.onGround = false;
    this.isPushing = false;
    this.animState = 'idle'; // idle | run | jump | fall | push | bark | sleep
    this.animTime = 0;
    this.blinkTimer = 0;
    this.scaleX = 1;
    this.scaleY = 1;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.barkCooldown = 0;
    this.barkTimer = 0;
    this.knockbackTimer = 0;
    this.zoomiesTimer = 0;
    this.justJumped = false;
    this.justLanded = false;
    this.justBarked = false;
    this.landImpactVy = 0;
  }

  /**
   * @param {number} dt
   * @param {{ left: boolean, right: boolean, jump: boolean, jumpPressed: boolean, barkPressed: boolean }} input
   * @param {Array<{ x: number, y: number, w: number, h: number, oneWay?: boolean }>} platforms
   * @param {{ width: number, height: number }} worldBounds
   * @param {Array<import('./entities.js').Pouf>} [pushables]
   */
  update(
    dt,
    input,
    platforms,
    worldBounds,
    pushables = [],
    pushBlockers = platforms,
    externalPullVx = 0,
  ) {
    this.animTime += dt;
    this.blinkTimer += dt;
    this.justJumped = false;
    this.justLanded = false;
    this.justBarked = false;
    this.isPushing = false;

    if (this.barkCooldown > 0) {
      this.barkCooldown = Math.max(0, this.barkCooldown - dt);
    }
    if (this.barkTimer > 0) {
      this.barkTimer = Math.max(0, this.barkTimer - dt);
    }
    if (this.knockbackTimer > 0) {
      this.knockbackTimer = Math.max(0, this.knockbackTimer - dt);
    }
    if (this.zoomiesTimer > 0) {
      this.zoomiesTimer = Math.max(0, this.zoomiesTimer - dt);
    }

    // Havlama tetikleme
    if (input.barkPressed && this.barkCooldown <= 0) {
      this.barkCooldown = PHYSICS.barkCooldown;
      this.barkTimer = 0.42;
      this.justBarked = true;
      this.scaleX = 1.12;
      this.scaleY = 0.9;
    }

    // Yatay hareket
    const moveDir =
      this.knockbackTimer > 0
        ? 0
        : (input.right ? 1 : 0) - (input.left ? 1 : 0);

    // Zemin üstündeyken yanına dayandığı pufu itme kontrolü
    if (this.onGround && moveDir !== 0) {
      for (const pouf of pushables) {
        const verticalOverlap =
          this.y + this.h > pouf.y + 6 && this.y < pouf.y + pouf.h - 2;
        if (!verticalOverlap) continue;

        const touchingLeft =
          moveDir > 0 &&
          Math.abs(this.x + this.w - pouf.x) <= 6;
        const touchingRight =
          moveDir < 0 &&
          Math.abs(this.x - (pouf.x + pouf.w)) <= 6;

        if (touchingLeft || touchingRight) {
          this.isPushing = true;
          pouf.tryPush(
            moveDir * PHYSICS.pushSpeed * dt,
            pushBlockers,
            worldBounds.width,
          );
        }
      }
    }

    const baseMove =
      this.zoomiesTimer > 0 ? PHYSICS.moveSpeed * 1.32 : PHYSICS.moveSpeed;
    const maxSpeed = this.isPushing ? PHYSICS.pushSpeed : baseMove;
    if (moveDir !== 0) {
      this.facing = moveDir;
      const pull = this.isPushing
        ? externalPullVx * 0.55
        : this.onGround
          ? externalPullVx
          : externalPullVx * 0.85;
      const targetVx = moveDir * maxSpeed + pull;
      const accel = this.onGround ? 18 : 11;
      this.vx += (targetVx - this.vx) * Math.min(1, accel * dt);
    } else if (this.knockbackTimer <= 0) {
      if (externalPullVx !== 0) {
        this.facing = Math.sign(externalPullVx);
        const accel = this.onGround ? 12 : 7;
        this.vx += (externalPullVx - this.vx) * Math.min(1, accel * dt);
      } else {
        const friction = this.onGround ? PHYSICS.groundFriction : PHYSICS.airFriction;
        this.vx *= Math.pow(friction, dt * 60);
        if (Math.abs(this.vx) < 4) this.vx = 0;
      }
    }

    // Coyote time ve jump buffer
    if (this.onGround) {
      this.coyoteTimer = 0.1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (input.jumpPressed) {
      this.jumpBufferTimer = 0.12;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = PHYSICS.jumpVelocity;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.justJumped = true;
      this.scaleX = 0.84;
      this.scaleY = 1.22;
    }

    // Değişken zıplama yüksekliği
    if (!input.jump && this.vy < -220) {
      this.vy *= Math.pow(0.84, dt * 60);
    }

    // Yerçekimi
    this.vy = Math.min(PHYSICS.maxFallSpeed, this.vy + PHYSICS.gravity * dt);

    // Platform + puf üstünde durabilme için birleşik katılar
    const allSolids = pushables.length > 0 ? [...platforms, ...pushables] : platforms;
    const wasOnGround = this.onGround;
    const preLandVy = this.vy;
    const result = moveAndCollide(this, allSolids, dt, worldBounds);
    this.onGround = result.onGround;

    if (!wasOnGround && this.onGround) {
      this.justLanded = true;
      this.landImpactVy = preLandVy;
      const squash = Math.min(0.24, Math.max(0.1, preLandVy / 2800));
      this.scaleX = 1 + squash;
      this.scaleY = 1 - squash;
    }

    // Squash-and-stretch yumuşak dönüş
    const settle = 1 - Math.exp(-14 * dt);
    this.scaleX += (1 - this.scaleX) * settle;
    this.scaleY += (1 - this.scaleY) * settle;

    // Animasyon durumu
    if (this.barkTimer > 0) {
      this.animState = 'bark';
    } else if (!this.onGround) {
      this.animState = this.vy < 0 ? 'jump' : 'fall';
    } else if (this.isPushing) {
      this.animState = 'push';
    } else if (Math.abs(this.vx) > 22) {
      this.animState = 'run';
    } else {
      this.animState = 'idle';
    }
  }
}
