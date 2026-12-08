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
    super('pouf', x, y, w, h, {
      solid: true,
      pushable: true,
      vy: 0,
      justLanded: false,
      ...props,
    });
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

  /**
   * Puf yüksek bir raftan itildiğinde yerçekimiyle aşağı düşer.
   * @param {number} dt
   * @param {{ platforms?: Array<object> }} [context]
   */
  update(dt, context = {}) {
    this.justLanded = false;
    const platforms = context.platforms || [];
    if (platforms.length === 0) return;

    const prevBottom = this.y + this.h;
    const wasFalling = this.vy > 80;
    this.vy = Math.min(PHYSICS.maxFallSpeed, this.vy + PHYSICS.gravity * dt);
    this.y += this.vy * dt;

    for (const p of platforms) {
      if (p === this) continue;
      if (!rectsOverlap(this, p)) continue;
      if (p.oneWay) {
        if (this.vy >= 0 && prevBottom <= p.y + 10) {
          this.y = p.y - this.h;
          this.vy = 0;
          if (wasFalling) this.justLanded = true;
        }
      } else if (this.vy >= 0) {
        this.y = p.y - this.h;
        this.vy = 0;
        if (wasFalling) this.justLanded = true;
      }
    }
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
      if (!rectsOverlap(this, pouf)) continue;
      if (this.dir > 0) {
        this.x = Math.max(this.minX, pouf.x - this.w - 1);
      } else {
        this.x = Math.min(this.maxX - this.w, pouf.x + pouf.w + 1);
      }
      if (rectsOverlap(this, pouf)) {
        this.x = prevX;
      }
      this.dir *= -1;
      break;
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
      homeX: x,
      homeY: y,
      awake: false,
      attackState: 'sleep', // sleep | startled | pouncing | landed
      startleTimer: 0,
      pounceProgress: 0,
      pounceStartX: x,
      pounceStartY: y,
      facing: -1,
      justHitLily: false,
      postHitTimer: 0,
      attackFinished: false,
      wakeAnim: 0,
      sleepPhase: 0,
      ...props,
    });
  }

  resetToSleep() {
    this.x = this.homeX;
    this.y = this.homeY;
    this.awake = false;
    this.attackState = 'sleep';
    this.startleTimer = 0;
    this.pounceProgress = 0;
    this.justHitLily = false;
    this.postHitTimer = 0;
    this.attackFinished = false;
    this.wakeAnim = 0;
  }

  wakeUp(targetX = this.x) {
    if (this.awake) return;
    this.awake = true;
    this.attackState = 'startled';
    this.startleTimer = 1.15;
    this.pounceProgress = 0;
    this.pounceStartX = this.x;
    this.pounceStartY = this.y;
    this.facing = targetX < this.x ? -1 : 1;
    this.postHitTimer = 0;
    this.attackFinished = false;
    this.wakeAnim = 1;
  }

  update(dt, context = {}) {
    this.justHitLily = false;
    this.attackFinished = false;
    this.sleepPhase += dt * 2.4;
    if (this.wakeAnim > 0) {
      this.wakeAnim = Math.max(0, this.wakeAnim - dt * 2.5);
    }

    if (this.attackState === 'startled') {
      this.startleTimer = Math.max(0, this.startleTimer - dt);
      if (this.startleTimer === 0) {
        this.attackState = 'pouncing';
        this.pounceProgress = 0;
      }
      return;
    }

    if (this.attackState === 'pouncing' && context.lily) {
      this.pounceProgress = Math.min(1, this.pounceProgress + dt / 0.85);
      const targetX = context.lily.x;
      const targetY = context.lily.y - 6;
      const arc = -Math.sin(this.pounceProgress * Math.PI) * 110;
      this.x =
        this.pounceStartX + (targetX - this.pounceStartX) * this.pounceProgress;
      this.y =
        this.pounceStartY +
        (targetY - this.pounceStartY) * this.pounceProgress +
        arc;
      this.facing = targetX < this.pounceStartX ? -1 : 1;

      if (this.pounceProgress >= 1) {
        if (context.lilyInBed) {
          this.resetToSleep();
        } else {
          this.attackState = 'landed';
          this.justHitLily = true;
          this.postHitTimer = 0.65;
        }
      }
      return;
    }

    if (this.attackState === 'landed' && this.postHitTimer > 0) {
      this.postHitTimer = Math.max(0, this.postHitTimer - dt);
      if (this.postHitTimer === 0) {
        this.attackFinished = true;
      }
    }
  }
}

export class PressurePad extends BaseEntity {
  constructor(x, y, w = 72, h = 10, props = {}) {
    super('pressure_pad', x, y, w, h, {
      linkId: props.linkId || 'gate-1',
      pressed: false,
      wasPressed: false,
      ...props,
    });
  }

  /**
   * @param {Array<{ x: number, y: number, w: number, h: number }>} actors
   */
  checkPressed(actors) {
    this.wasPressed = this.pressed;
    const zone = {
      x: this.x + 4,
      y: this.y - 6,
      w: Math.max(8, this.w - 8),
      h: this.h + 6,
    };
    this.pressed = actors.some((a) => rectsOverlap(zone, a));
    return this.pressed && !this.wasPressed;
  }
}

export class Gate extends BaseEntity {
  constructor(x, y, w = 22, h = 126, props = {}) {
    super('gate', x, y, w, h, {
      linkId: props.linkId || 'gate-1',
      closedY: y,
      openOffset: props.openOffset ?? h - 8,
      openProgress: 0,
      isOpen: false,
      ...props,
    });
  }

  update(dt, context = {}) {
    const pads = context.pads || [];
    const active = pads.some((p) => p.linkId === this.linkId && p.pressed);
    this.isOpen = active;
    const target = active ? 1 : 0;
    this.openProgress += (target - this.openProgress) * Math.min(1, dt * 8);
    this.y = this.closedY - this.openOffset * this.openProgress;
  }
}

export class MovingPlatform extends BaseEntity {
  constructor(x, y, w = 110, h = 18, props = {}) {
    super('moving_platform', x, y, w, h, {
      startX: props.startX ?? x,
      startY: props.startY ?? y,
      endX: props.endX ?? x + 120,
      endY: props.endY ?? y,
      speed: props.speed ?? 0.7,
      phase: props.phase ?? 0,
      oneWay: true,
      dx: 0,
      dy: 0,
      ...props,
    });
    if (this.speed > 5) {
      this.speed = Math.min(0.9, Math.max(0.55, this.speed / 145));
    }
  }

  update(dt) {
    const prevX = this.x;
    const prevY = this.y;
    this.phase += dt * this.speed * Math.PI;
    const t = (Math.sin(this.phase - Math.PI / 2) + 1) * 0.5;
    this.x = this.startX + (this.endX - this.startX) * t;
    this.y = this.startY + (this.endY - this.startY) * t;
    this.dx = this.x - prevX;
    this.dy = this.y - prevY;
  }
}

export class TimedSwitch extends BaseEntity {
  constructor(x, y, w = 44, h = 14, props = {}) {
    super('timed_switch', x, y, w, h, {
      linkId: props.linkId || 'timed-1',
      duration: props.duration ?? 5.5,
      timer: 0,
      pressed: false,
      ...props,
    });
  }

  activate() {
    const newlyActivated = this.timer <= 0;
    this.timer = this.duration;
    this.pressed = true;
    return newlyActivated;
  }

  update(dt) {
    if (this.timer > 0) {
      this.timer = Math.max(0, this.timer - dt);
      this.pressed = this.timer > 0;
    } else {
      this.pressed = false;
    }
  }
}

export class CrumbleShelf extends BaseEntity {
  constructor(x, y, w = 84, h = 18, props = {}) {
    super('crumble_shelf', x, y, w, h, {
      oneWay: true,
      state: 'solid', // solid | shaking | gone
      timer: 0,
      shakeDuration: props.shakeDuration ?? 0.45,
      respawnDuration: props.respawnDuration ?? 2.4,
      ...props,
    });
  }

  triggerStep() {
    if (this.state !== 'solid') return false;
    this.state = 'shaking';
    this.timer = this.shakeDuration;
    return true;
  }

  update(dt) {
    if (this.state === 'shaking') {
      this.timer = Math.max(0, this.timer - dt);
      if (this.timer === 0) {
        this.state = 'gone';
        this.timer = this.respawnDuration;
      }
    } else if (this.state === 'gone') {
      this.timer = Math.max(0, this.timer - dt);
      if (this.timer === 0) {
        this.state = 'solid';
      }
    }
  }
}

export class Bed extends BaseEntity {
  constructor(x, y, w = 98, h = 38, props = {}) {
    super('bed', x, y, w, h, props);
  }
}

export class DadFeeder extends BaseEntity {
  constructor(x, y, w = 150, h = 122, props = {}) {
    super('dad_feeder', x, y, w, h, {
      sneakInterval: props.sneakInterval ?? 5.2,
      snackDuration: props.snackDuration ?? 5.5,
      snackKind: props.snackKind ?? 'cheese',
      timer: props.firstDelay ?? 2.2,
      mood: 'idle', // idle | sneak | innocent
      sneakTimer: 0,
      feedingMoment: 0,
      droppedSnack: null,
      justDroppedSnack: false,
      ...props,
    });
  }

  update(dt, context = {}) {
    this.justDroppedSnack = false;

    if (this.feedingMoment > 0) {
      this.feedingMoment = Math.max(0, this.feedingMoment - dt);
      this.mood = 'sneak';
      this.droppedSnack = null;
      return;
    }

    if (context.sudeActive) {
      this.mood = 'innocent';
      this.droppedSnack = null;
      return;
    }

    if (this.sneakTimer > 0) {
      this.sneakTimer = Math.max(0, this.sneakTimer - dt);
      if (this.sneakTimer === 0) {
        this.mood = 'idle';
      }
    } else {
      this.mood = 'idle';
    }

    if (this.droppedSnack) {
      this.droppedSnack.timer -= dt;
      if (this.droppedSnack.timer <= 0) {
        this.droppedSnack = null;
      }
      return;
    }

    this.timer -= dt;
    if (this.timer <= 0) {
      this.mood = 'sneak';
      this.sneakTimer = 2.2;
      this.droppedSnack = {
        x: this.x - 32,
        y: 440,
        w: 26,
        h: 24,
        kind: this.snackKind,
        timer: this.snackDuration,
        bobPhase: 0,
      };
    this.justDroppedSnack = true;
      this.timer = this.sneakInterval;
    }
  }
}

export class SeyhanGuard extends BaseEntity {
  constructor(x, y, w = 58, h = 126, props = {}) {
    super('seyhan_guard', x, y, w, h, {
      cookDuration: props.cookDuration ?? 3.4,
      warnDuration: props.warnDuration ?? 0.9,
      watchDuration: props.watchDuration ?? 2.2,
      visionRange: props.visionRange ?? 225,
      facing: props.facing ?? -1,
      state: 'cooking', // cooking | warning | watching
      timer: props.firstDelay ?? 2.8,
      spottedLily: false,
      ...props,
    });
  }

  alertNow() {
    if (this.state === 'cooking') {
      this.state = 'warning';
      this.timer = 0.55;
    }
  }

  update(dt, context = {}) {
    this.spottedLily = false;
    this.timer -= dt;

    if (this.timer <= 0) {
      if (this.state === 'cooking') {
        this.state = 'warning';
        this.timer = this.warnDuration;
      } else if (this.state === 'warning') {
        this.state = 'watching';
        this.timer = this.watchDuration;
      } else {
        this.state = 'cooking';
        this.timer = this.cookDuration;
      }
    }

    if (this.state !== 'watching' || !context.lily || context.lilyInBed) {
      return;
    }

    const lily = context.lily;
    const lilyBottom = lily.y + lily.h;
    if (lilyBottom <= 358) return; // Üst raflardayken Seyhan'ın görüş alanı üstünde güvende

    const seyhanCx = this.x + this.w / 2;
    const lilyCx = lily.x + lily.w / 2;
    const inFront =
      this.facing === -1
        ? lilyCx <= seyhanCx && lilyCx >= seyhanCx - this.visionRange
        : lilyCx >= seyhanCx && lilyCx <= seyhanCx + this.visionRange;
    if (!inFront) return;

    // Puf veya katı tezgah arkasında gizlenme kontrolü
    const minX = Math.min(lilyCx, seyhanCx);
    const maxX = Math.max(lilyCx, seyhanCx);
    const covers = context.covers || [];
    for (const cover of covers) {
      const coverCx = cover.x + cover.w / 2;
      if (coverCx > minX && coverCx < maxX && cover.y < lilyBottom - 10) {
        return; // Saklandı!
      }
    }

    this.spottedLily = true;
  }
}

export class FrontDoor extends BaseEntity {
  constructor(x, y, w = 68, h = 122, props = {}) {
    super('front_door', x, y, w, h, {
      interval: props.interval ?? 8.2,
      ringDuration: props.ringDuration ?? 4.0,
      pullStrength: props.pullStrength ?? 215,
      timer: props.firstDelay ?? 3.5,
      ringing: false,
      ringTimer: 0,
      ringPhase: 0,
      justStartedRinging: false,
      ...props,
    });
  }

  update(dt) {
    this.justStartedRinging = false;
    if (this.ringing) {
      this.ringTimer -= dt;
      this.ringPhase += dt;
      if (this.ringTimer <= 0) {
        this.ringing = false;
        this.ringTimer = 0;
        this.timer = this.interval;
      }
    } else {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.ringing = true;
        this.ringTimer = this.ringDuration;
        this.ringPhase = 0;
        this.justStartedRinging = true;
      }
    }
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
    case 'pressure_pad':
      return new PressurePad(def.x, def.y, def.w, def.h, def);
    case 'gate':
      return new Gate(def.x, def.y, def.w, def.h, def);
    case 'moving_platform':
      return new MovingPlatform(
        def.startX ?? def.x,
        def.startY ?? def.y,
        def.w,
        def.h,
        def,
      );
    case 'timed_switch':
      return new TimedSwitch(def.x, def.y, def.w, def.h, def);
    case 'crumble_shelf':
      return new CrumbleShelf(def.x, def.y, def.w, def.h, def);
    case 'front_door': {
      const doorW = 78;
      const doorH = 166;
      const origW = def.w ?? 68;
      const centerX = def.x + origW / 2;
      const clampedX = Math.max(8, Math.min(952 - doorW, Math.round(centerX - doorW / 2)));
      const doorY = 466 - doorH;
      return new FrontDoor(clampedX, doorY, doorW, doorH, {
        ...def,
        x: clampedX,
        y: doorY,
        w: doorW,
        h: doorH,
      });
    }
    case 'dad_feeder':
      return new DadFeeder(def.x, def.y, def.w ?? 150, def.h ?? 122, def);
    case 'seyhan_guard':
      return new SeyhanGuard(def.x, def.y, def.w ?? 58, def.h ?? 126, def);
    default:
      return new BaseEntity(def.type, def.x, def.y, def.w, def.h, def);
  }
}
