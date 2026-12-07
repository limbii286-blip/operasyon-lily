import { PHYSICS } from './constants.js';
import { rectsOverlap } from './physics.js';

/**
 * Odalardaki etkileşimli varlık sınıfları.
 */
export class BaseEntity {
  constructor(type, x, y, w, h, props = {}) {
    this.type = type;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    Object.assign(this, props);
  }

  update(_dt, _context) {}
}

export class Pouf extends BaseEntity {
  constructor(x, y, w = 58, h = 50, props = {}) {
    super('pouf', x, y, w, h, { solid: true, pushable: true, ...props });
  }

  /**
   * Pufu yatayda iter; katı duvarlara/tezgahlara ve dünya sınırlarına çarpmasını engeller.
   * @param {number} dx
   * @param {Array<{ x: number, y: number, w: number, h: number, oneWay?: boolean }>} platforms
   * @param {number} worldWidth
   * @returns {number}
   */
  tryPush(dx, platforms, worldWidth) {
    if (dx === 0) return 0;
    const prevX = this.x;
    this.x += dx;

    if (this.x < 0) {
      this.x = 0;
    } else if (this.x + this.w > worldWidth) {
      this.x = worldWidth - this.w;
    }

    for (const p of platforms) {
      if (p.oneWay) continue;
      if (!rectsOverlap(this, p)) continue;
      if (dx > 0) {
        this.x = p.x - this.w;
      } else {
        this.x = p.x + p.w;
      }
    }

    return this.x - prevX;
  }
}

export class RobotVacuum extends BaseEntity {
  constructor(x, y, w = 62, h = 22, props = {}) {
    super('robot_vacuum', x, y, w, h, {
      minX: x - 100,
      maxX: x + 100,
      speed: 95,
      dir: 1,
      stunTimer: 0,
      dizzyPhase: 0,
      ...props,
    });
  }

  /**
   * @param {number} dt
   * @param {{ poufs?: Array<Pouf> }} [context]
   */
  update(dt, context = {}) {
    if (this.stunTimer > 0) {
      this.stunTimer = Math.max(0, this.stunTimer - dt);
      this.dizzyPhase += dt * 7;
      return;
    }

    const prevX = this.x;
    this.x += this.speed * this.dir * dt;

    if (this.x <= this.minX) {
      this.x = this.minX;
      this.dir = 1;
    } else if (this.x + this.w >= this.maxX) {
      this.x = this.maxX - this.w;
      this.dir = -1;
    }

    const poufs = context.poufs || [];
    for (const pouf of poufs) {
      if (rectsOverlap(this, pouf)) {
        this.x = prevX;
        this.dir *= -1;
        break;
      }
    }
  }

  /**
   * @param {number} duration
   */
  stun(duration) {
    this.stunTimer = Math.max(this.stunTimer, duration);
  }
}

export class BouncyCouch extends BaseEntity {
  constructor(x, y, w = 136, h = 48, props = {}) {
    super('bouncy_couch', x, y, w, h, {
      solid: true,
      bounceAnim: 0,
      ...props,
    });
  }

  triggerBounce() {
    this.bounceAnim = 1;
  }

  update(dt) {
    if (this.bounceAnim > 0) {
      this.bounceAnim = Math.max(0, this.bounceAnim - dt * 4.5);
    }
  }
}

export class FallingPillow extends BaseEntity {
  constructor(x, y, w = 60, h = 34, props = {}) {
    super('falling_pillow', x, y, w, h, {
      solid: true,
      fallen: false,
      falling: false,
      shakeTimer: 0,
      vy: 0,
      targetY: 432,
      justLanded: false,
      ...props,
    });
  }

  triggerDrop() {
    if (this.fallen || this.falling || this.shakeTimer > 0) return false;
    this.shakeTimer = 0.25;
    return true;
  }

  /**
   * Yere düştükten sonra basamak olarak hafifçe itilebilir.
   */
  tryPush(dx, platforms, worldWidth) {
    if (!this.fallen || dx === 0) return 0;
    const prevX = this.x;
    this.x += dx;

    if (this.x < 0) {
      this.x = 0;
    } else if (this.x + this.w > worldWidth) {
      this.x = worldWidth - this.w;
    }

    for (const p of platforms) {
      if (p.oneWay) continue;
      if (!rectsOverlap(this, p)) continue;
      if (dx > 0) {
        this.x = p.x - this.w;
      } else {
        this.x = p.x + p.w;
      }
    }

    return this.x - prevX;
  }

  update(dt) {
    this.justLanded = false;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) {
        this.falling = true;
        this.vy = 60;
      }
      return;
    }

    if (this.falling) {
      this.vy = Math.min(PHYSICS.maxFallSpeed, this.vy + PHYSICS.gravity * 0.85 * dt);
      this.y += this.vy * dt;
      if (this.y >= this.targetY) {
        this.y = this.targetY;
        this.vy = 0;
        this.falling = false;
        this.fallen = true;
        this.justLanded = true;
      }
    }
  }
}

export class CreakyFloor extends BaseEntity {
  constructor(x, y, w = 68, h = 10, props = {}) {
    super('creaky_floor', x, y, w, h, { triggered: false, ...props });
  }
}

export class GrumpyCat extends BaseEntity {
  constructor(x, y, w = 56, h = 36, props = {}) {
    super('grumpy_cat', x, y, w, h, {
      awake: false,
      wakeAnim: 0,
      sleepPhase: 0,
      ...props,
    });
  }

  wakeUp() {
    this.awake = true;
    this.wakeAnim = 1;
  }

  update(dt) {
    this.sleepPhase += dt * 2.4;
    if (this.wakeAnim > 0) {
      this.wakeAnim = Math.max(0, this.wakeAnim - dt * 2.5);
    }
  }
}

export class Bed extends BaseEntity {
  constructor(x, y, w = 98, h = 38, props = {}) {
    super('bed', x, y, w, h, props);
  }
}

export class TargetLoot extends BaseEntity {
  constructor(x, y, w = 44, h = 40, props = {}) {
    super('target_loot', x, y, w, h, {
      kind: 'cookie',
      collected: false,
      bobPhase: 0,
      ...props,
    });
  }

  update(dt) {
    this.bobPhase += dt * 3;
  }
}

export class BonusLoot extends BaseEntity {
  constructor(x, y, w = 34, h = 36, props = {}) {
    super('bonus_loot', x, y, w, h, {
      kind: 'sock',
      collected: false,
      bobPhase: 1.2,
      ...props,
    });
  }

  update(dt) {
    this.bobPhase += dt * 3.2;
  }
}

/**
 * Bölüm tanımındaki varlık nesnesini uygun sınıfa dönüştürür.
 * @param {object} def
 * @returns {BaseEntity}
 */
export function createEntityFromDef(def) {
  switch (def.type) {
    case 'pouf':
      return new Pouf(def.x, def.y, def.w, def.h, def);
    case 'robot_vacuum':
      return new RobotVacuum(def.x, def.y, def.w, def.h, def);
    case 'bouncy_couch':
      return new BouncyCouch(def.x, def.y, def.w, def.h, def);
    case 'falling_pillow':
      return new FallingPillow(def.x, def.y, def.w, def.h, def);
    case 'creaky_floor':
      return new CreakyFloor(def.x, def.y, def.w, def.h, def);
    case 'grumpy_cat':
      return new GrumpyCat(def.x, def.y, def.w, def.h, def);
    default:
      return new BaseEntity(def.type, def.x, def.y, def.w, def.h, def);
  }
}
