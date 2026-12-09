import { AssetManager } from './assets.js';
import { AudioManager } from './audio.js';
import {
  FIXED_DT,
  GAME_STATES,
  PHYSICS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './constants.js';
import {
  Bed,
  BonusLoot,
  BouncyCouch,
  CreakyFloor,
  CrumbleShelf,
  DadFeeder,
  FallingPillow,
  FrontDoor,
  Gate,
  GrumpyCat,
  MovingPlatform,
  Pouf,
  PressurePad,
  RobotVacuum,
  SeyhanGuard,
  TargetLoot,
  TimedSwitch,
  createEntityFromDef,
} from './entities.js';
import { InputManager } from './input.js';
import { LEVELS } from './levels.js';
import { rectsOverlap } from './physics.js';
import { Lily } from './player.js';
import { Renderer } from './renderer.js';
import { StorageManager } from './storage.js';
import { UIManager } from './ui.js';

const OUTFIT_STORAGE_KEY = 'operasyon_lily_outfit';

/**
 * Ana oyun yöneticisi: sabit adımlı güncelleme ve 60 FPS çizim döngüsü.
 */
export class Game {
  /**
   * @param {{ canvas: HTMLCanvasElement, uiLayer: HTMLElement, touchControls: HTMLElement }} elements
   */
  constructor({ canvas, uiLayer, touchControls }) {
    this.assets = new AssetManager();
    this.audio = new AudioManager();
    this.storage = new StorageManager();
    this.input = new InputManager({
      onInteraction: () => this.audio.unlock(),
    });
    this.renderer = new Renderer(canvas, this.assets);
    this.ui = new UIManager(uiLayer, touchControls, this.input, {
      onPlay: () => this.startLevel(this.getNextPlayableLevelIndex()),
      onOpenLevelSelect: () => this.showLevelSelect(),
      onOpenMenu: () => this.showMenu(),
      onRetry: () => this.startLevel(this.currentLevelIndex),
      onNextLevel: () => this.nextLevel(),
      onSelectLevel: (idx) => this.startLevel(idx),
      onToggleMute: () => {
        this.audio.unlock();
        const muted = this.audio.toggleMute();
        this.ui.setMuted(muted);
        if (this.state === GAME_STATES.MENU) {
          this.ui.updateMenuToggles({ muted, outfit: this.lily.outfit });
        }
      },
      onToggleOutfit: () => {
        this.toggleOutfit();
        if (this.state === GAME_STATES.MENU) {
          this.ui.updateMenuToggles({ muted: this.audio.muted, outfit: this.lily.outfit });
        }
      },
    });

    this.state = GAME_STATES.MENU;
    this.worldBounds = { width: WORLD_WIDTH, height: WORLD_HEIGHT };
    this.currentLevelIndex = 0;
    this.level = LEVELS[0];
    this.lily = new Lily(this.level.spawn.x, this.level.spawn.y);
    this.lily.outfit = this.#loadOutfit();

    this.platforms = [];
    this.entities = [];
    this.bed = null;
    this.target = null;
    this.bonus = null;

    this.particles = [];
    this.barkWaves = [];
    this.runDustTimer = 0;
    this.pushSoundTimer = 0;
    this.pantSoundTimer = 0;
    this.lastTickSec = null;
    this.levelTimer = 0;
    this.maxLevelTime = Math.round(this.level.parTime * 1.6);
    this.escapeTimer = 0;
    this.sudeX = WORLD_WIDTH + 40;
    this.ekoAttacking = false;
    this.ekoHitFreeze = false;
    this.barkCount = 0;
    this.sudeCaughtHold = false;
    this.caughtModalDelay = 0;
    this.caughtCutsceneDuration = 2.8;
    this.pendingLosePayload = null;
    this.activeCatcher = this.#pickCatcher(this.level);
    this.sudeInvestigating = false;
    this.sudeReturning = false;
    this.sudeArrivalReason = null;
    this.doorVisitor = null;
    this.escapeChaseFromDoor = false;
    this.sudeFacing = -1;
    this.sudeWaitingUnderLily = false;
    this.seyhanPursuit = null;
    this.pendingLoseReason = '';

    this.elapsed = 0;
    this.accumulator = 0;
    this.lastTime = 0;
    this.rafId = null;
  }

  async start() {
    window.addEventListener('resize', this.#onResize);
    window.addEventListener('orientationchange', this.#onOrientationChange);
    window.addEventListener('load', this.#onResize);
    window.visualViewport?.addEventListener('resize', this.#onResize);
    this.input.attach();
    this.ui.init(LEVELS.length, this.audio.muted);
    this.loadLevel(0, false);
    this.showMenu();
    await this.assets.loadAll();

    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.#loop);
  }

  destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    window.removeEventListener('resize', this.#onResize);
    window.removeEventListener('orientationchange', this.#onOrientationChange);
    window.removeEventListener('load', this.#onResize);
    window.visualViewport?.removeEventListener('resize', this.#onResize);
    this.input.detach();
  }

  showMenu() {
    this.state = GAME_STATES.MENU;
    this.ui.hideResult();
    this.ui.setHudVisible(false);
    this.ui.setTouchControlsVisible(false);
    const progress = this.storage.loadProgress();
    const totalBones = LEVELS.reduce(
      (sum, lvl) => sum + (progress.levels[lvl.id]?.bones || 0),
      0,
    );
    this.ui.showMenu({
      totalBones,
      maxBones: LEVELS.length * 3,
      muted: this.audio.muted,
      outfit: this.lily.outfit,
    });
  }

  showLevelSelect() {
    this.state = GAME_STATES.LEVEL_SELECT;
    this.ui.hideResult();
    this.ui.setHudVisible(false);
    this.ui.setTouchControlsVisible(false);
    const progress = this.storage.loadProgress();
    this.ui.showLevelSelect({
      levels: LEVELS,
      progress,
      unlocked: LEVELS.map((_, i) => this.isLevelUnlocked(i, progress)),
    });
  }

  #isUnlockAllMode() {
    if (typeof window === 'undefined' || !window.location?.search) return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('unlock') === '1' || params.get('test') === '1';
  }

  isLevelUnlocked(index, progress = this.storage.loadProgress()) {
    if (index <= 0) return true;
    if (index >= LEVELS.length) return false;
    if (this.#isUnlockAllMode()) return true;
    const prevEarned = (progress.levels[LEVELS[index - 1].id]?.bones || 0) >= 1;
    const selfEarned = (progress.levels[LEVELS[index].id]?.bones || 0) >= 1;
    return prevEarned || selfEarned;
  }

  getNextPlayableLevelIndex(progress = this.storage.loadProgress()) {
    let lastUnlocked = 0;
    for (let i = 0; i < LEVELS.length; i++) {
      if (!this.isLevelUnlocked(i, progress)) break;
      lastUnlocked = i;
      if ((progress.levels[LEVELS[i].id]?.bones || 0) < 1) {
        return i;
      }
    }
    return lastUnlocked;
  }

  toggleOutfit() {
    this.lily.outfit = this.lily.outfit === 'gingham' ? 'natural' : 'gingham';
    try {
      localStorage.setItem(OUTFIT_STORAGE_KEY, this.lily.outfit);
    } catch {
      // Sessizce yoksay
    }
  }

  startLevel(index) {
    if (!this.isLevelUnlocked(index)) return;
    this.ui.hideScreens();
    this.loadLevel(index, true);
  }

  nextLevel() {
    const nextIdx = (this.currentLevelIndex + 1) % LEVELS.length;
    this.startLevel(nextIdx);
  }

  /**
   * @param {number} index
   * @param {boolean} [startPlaying]
   */
  loadLevel(index, startPlaying = true) {
    this.currentLevelIndex = index;
    const def = LEVELS[index] || LEVELS[0];
    this.level = def;

    this.platforms = def.platforms.map((p) => ({ ...p }));
    this.entities = def.entities.map((e) => createEntityFromDef(e));
    this.bed = new Bed(def.bed.x, def.bed.y, def.bed.w, def.bed.h);
    this.target = new TargetLoot(
      def.target.x,
      def.target.y,
      def.target.w,
      def.target.h,
      { kind: def.target.kind, label: def.target.label },
    );
    this.bonus = def.bonus
      ? new BonusLoot(def.bonus.x, def.bonus.y, def.bonus.w, def.bonus.h, {
          kind: def.bonus.kind,
          label: def.bonus.label,
        })
      : null;

    this.lily.reset(def.spawn.x, def.spawn.y);
    this.particles = [];
    this.barkWaves = [];
    this.runDustTimer = 0;
    this.pushSoundTimer = 0;
    this.pantSoundTimer = 0.15;
    this.lastTickSec = null;
    this.levelTimer = 0;
    this.maxLevelTime = def.maxTime ?? Math.round(def.parTime * 1.6);
    this.escapeTimer = def.escapeTime;
    this.sudeX = WORLD_WIDTH + 40;
    this.ekoAttacking = false;
    this.ekoHitFreeze = false;
    this.barkCount = 0;
    this.sudeCaughtHold = false;
    this.caughtModalDelay = 0;
    this.caughtCutsceneDuration = 2.8;
    this.pendingLosePayload = null;
    this.activeCatcher = this.#pickCatcher(this.level);
    this.sudeInvestigating = false;
    this.sudeReturning = false;
    this.sudeArrivalReason = null;
    this.doorVisitor = null;
    this.escapeChaseFromDoor = false;
    this.sudeFacing = -1;
    this.sudeWaitingUnderLily = false;
    this.seyhanPursuit = null;
    this.pendingLoseReason = '';
    this.ui.hideResult();
    if (startPlaying) {
      this.state = GAME_STATES.PLAYING;
      this.ui.setHudVisible(true);
      this.ui.setTouchControlsVisible(true);
    }
    this.#syncHud();
  }

  #onResize = () => {
    this.renderer.resize();
  };

  #onOrientationChange = () => {
    this.renderer.resize();
    setTimeout(() => this.renderer.resize(), 150);
  };

  /**
   * @param {number} now
   */
  #loop = (now) => {
    const frameDt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;
    this.accumulator += frameDt;

    while (this.accumulator >= FIXED_DT) {
      this.#update(FIXED_DT);
      this.accumulator -= FIXED_DT;
      this.input.endFrame();
    }

    this.renderer.render({
      state: this.state,
      elapsed: this.elapsed,
      roomTheme: this.level.roomTheme,
      escapeTimer: this.escapeTimer,
      escapeDuration: this.level.escapeTime,
      sudeX: this.sudeX,
      sudeFacing: this.sudeFacing,
      sudeWaitingUnderLily: this.sudeWaitingUnderLily,
      sudeInvestigating: this.sudeInvestigating,
      sudeReturning: this.sudeReturning,
      sudeArrivalReason: this.sudeArrivalReason,
      doorVisitor: this.doorVisitor,
      seyhanPursuit: this.seyhanPursuit,
      sudeCaughtHold: this.sudeCaughtHold,
      caughtElapsed: this.sudeCaughtHold
        ? Math.max(0, (this.caughtCutsceneDuration || 2.8) - this.caughtModalDelay)
        : 0,
      activeCatcher: this.activeCatcher,
      lily: this.lily,
      platforms: this.platforms,
      entities: this.entities,
      bed: this.bed,
      target: this.target,
      bonus: this.bonus,
      particles: this.particles,
      barkWaves: this.barkWaves,
    });

    this.rafId = requestAnimationFrame(this.#loop);
  };

  #isPortraitBlocked() {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(orientation: portrait) and (pointer: coarse)').matches;
  }

  /**
   * @param {number} dt
   */
  #update(dt) {
    this.elapsed += dt;
    if (this.#isPortraitBlocked()) {
      return;
    }

    if (
      this.input.state.resetPressed &&
      (this.state === GAME_STATES.PLAYING ||
        this.state === GAME_STATES.ESCAPE ||
        this.state === GAME_STATES.CAUGHT)
    ) {
      this.startLevel(this.currentLevelIndex);
      return;
    }

    if (this.state === GAME_STATES.MENU || this.state === GAME_STATES.LEVEL_SELECT) {
      this.lily.animState = 'idle';
      this.lily.animTime += dt;
      this.lily.blinkTimer += dt;
      return;
    }

    if (this.state === GAME_STATES.WON) {
      this.lily.animTime += dt;
      this.lily.blinkTimer += dt;
      this.#updateEffects(dt);
      return;
    }

    if (this.state !== GAME_STATES.PLAYING && this.state !== GAME_STATES.ESCAPE) {
      if (this.state === GAME_STATES.CAUGHT && this.caughtModalDelay > 0) {
        this.caughtModalDelay -= dt;
        if (this.caughtModalDelay <= 0 && this.pendingLosePayload) {
          const payload = this.pendingLosePayload;
          this.pendingLosePayload = null;
          this.ui.showResult(payload);
        }
      }
      for (const entity of this.entities) {
        if (entity instanceof GrumpyCat) entity.update(dt, { lily: this.lily });
      }
      this.#updateEffects(dt);
      return;
    }

    if (this.ekoHitFreeze) {
      this.lily.animTime += dt;
      this.lily.blinkTimer += dt;
      for (const entity of this.entities) {
        if (!(entity instanceof GrumpyCat)) continue;
        entity.update(dt, { lily: this.lily, lilyInBed: false });
        if (entity.attackFinished) {
          this.ekoAttacking = false;
          this.ekoHitFreeze = false;
          this.#loseLevel(this.pendingLoseReason, 'Yandın!', { bySude: false });
          return;
        }
      }
      this.#updateEffects(dt);
      return;
    }

    if (this.seyhanPursuit) {
      this.lily.vx = 0;
      this.lily.animTime += dt;
      this.lily.blinkTimer += dt;
      this.lily.animState = 'sad';
      if (!this.lily.onGround) {
        this.lily.vy = Math.min(PHYSICS.maxFallSpeed, this.lily.vy + PHYSICS.gravity * dt);
        this.lily.y = Math.min(466 - this.lily.h, this.lily.y + this.lily.vy * dt);
        if (this.lily.y + this.lily.h >= 466) {
          this.lily.vy = 0;
          this.lily.onGround = true;
        }
      }
      const lilyCx = this.lily.x + this.lily.w / 2;
      const dx = lilyCx - this.seyhanPursuit.x;
      if (Math.abs(dx) <= 38) {
        this.sudeX = this.seyhanPursuit.x;
        const reason = this.seyhanPursuit.reason;
        this.seyhanPursuit = null;
        this.#loseLevel(reason, 'Yandın!', { bySude: true });
        return;
      }
      this.seyhanPursuit.facing = Math.sign(dx) || -1;
      this.seyhanPursuit.x += this.seyhanPursuit.facing * Math.min(Math.abs(dx), 250 * dt);
      this.#updateEffects(dt);
      this.#syncHud();
      return;
    }

    this.levelTimer += dt;

    const pushables = this.entities.filter(
      (e) => e instanceof Pouf || (e instanceof FallingPillow && e.fallen),
    );
    const couches = this.entities.filter((e) => e instanceof BouncyCouch);
    const movingPlatforms = this.entities.filter(
      (e) => e instanceof MovingPlatform,
    );
    const crumbleShelves = this.entities.filter(
      (e) => e instanceof CrumbleShelf,
    );
    const pads = this.entities.filter((e) => e instanceof PressurePad);
    const timedSwitches = this.entities.filter(
      (e) => e instanceof TimedSwitch,
    );
    const gates = this.entities.filter((e) => e instanceof Gate);

    // Kırılgan rafları güncelle
    for (const shelf of crumbleShelves) {
      shelf.update(dt);
    }

    // Hareketli platformları güncelle ve Lily üstündeyse taşı
    for (const mp of movingPlatforms) {
      const wasStanding =
        this.lily.onGround &&
        this.lily.x + this.lily.w > mp.x + 4 &&
        this.lily.x < mp.x + mp.w - 4 &&
        Math.abs(this.lily.y + this.lily.h - mp.y) <= 6;
      mp.update(dt);
      if (wasStanding) {
        this.lily.x = Math.max(
          0,
          Math.min(this.worldBounds.width - this.lily.w, this.lily.x + mp.dx),
        );
        this.lily.y += mp.dy;
      }
    }

    // Basınç düğmelerini, zamanlı düğmeleri ve kapıları güncelle
    const padActors = [this.lily, ...pushables];
    for (const pad of pads) {
      if (pad.checkPressed(padActors)) {
        this.audio.play('switch');
        this.#spawnSparkles(pad.x + pad.w / 2, pad.y, 6, '#f4d37e');
      }
    }
    for (const sw of timedSwitches) {
      sw.update(dt);
      if (rectsOverlap(this.lily, sw) && sw.activate()) {
        this.audio.play('switch');
        this.#spawnSparkles(sw.x + sw.w / 2, sw.y, 7, '#f4d37e');
      }
    }
    const allSwitches = [...pads, ...timedSwitches];
    for (const gate of gates) {
      gate.update(dt, { pads: allSwitches });
    }

    const activeGates = gates.filter((g) => g.openProgress < 0.85);
    const activeCrumbles = crumbleShelves.filter((s) => s.state !== 'gone');
    const vacuums = this.entities.filter((e) => e instanceof RobotVacuum);
    const solidPlatforms = [
      ...this.platforms,
      ...couches,
      ...movingPlatforms,
      ...activeCrumbles,
      ...activeGates,
    ];
    const pushBlockers = [...solidPlatforms, ...vacuums];

    const frontDoors = this.entities.filter((e) => e instanceof FrontDoor);
    let doorPullVx = 0;
    let ringingDoor = null;
    for (const door of frontDoors) {
      door.update(dt);
      if (door.justStartedRinging) {
        ringingDoor = door;
        this.audio.play('doorbell');
        this.#spawnSparkles(door.x + door.w / 2, door.y + 30, 8, '#f4d37e');
      }
      if (door.ringing) {
        const dx = door.x + door.w / 2 - (this.lily.x + this.lily.w / 2);
        if (Math.abs(dx) > 16) {
          doorPullVx += Math.sign(dx) * door.pullStrength;
        }
      }
    }

    const preVy = this.lily.vy;
    this.lily.update(
      dt,
      this.input.state,
      solidPlatforms,
      this.worldBounds,
      pushables,
      pushBlockers,
      doorPullVx,
    );

    // Yatağının içindeyken duruyorsa kıvrılıp yatar; hareket/zıplama/havlama/kapı zili gelince hemen kalkar
    if (
      this.bed &&
      this.lily.onGround &&
      Math.abs(this.lily.vx) < 8 &&
      doorPullVx === 0 &&
      !this.input.state.left &&
      !this.input.state.right &&
      !this.input.state.jump &&
      this.lily.barkTimer <= 0 &&
      !this.lily.isPushing &&
      rectsOverlap(this.lily, this.bed)
    ) {
      this.lily.animState = 'sleep';
    }

    // Kırılgan raf üstüne basıldığında titreşip düşme tetiklemesi
    if (this.lily.onGround) {
      for (const shelf of activeCrumbles) {
        const onShelf =
          this.lily.x + this.lily.w > shelf.x + 4 &&
          this.lily.x < shelf.x + shelf.w - 4 &&
          Math.abs(this.lily.y + this.lily.h - shelf.y) <= 6;
        if (onShelf && shelf.triggerStep()) {
          this.audio.play('creak');
        }
      }
    }

    // Yaylı koltuk minderi sıçrama kontrolü
    for (const couch of couches) {
      const horizOverlap =
        this.lily.x + this.lily.w > couch.x + 6 &&
        this.lily.x < couch.x + couch.w - 6;
      const landedOnCouch =
        this.lily.onGround &&
        preVy >= 0 &&
        horizOverlap &&
        Math.abs(this.lily.y + this.lily.h - couch.y) <= 6;

      if (landedOnCouch) {
        this.lily.vy = PHYSICS.bounceVelocity;
        this.lily.onGround = false;
        this.lily.justLanded = false;
        this.lily.scaleX = 0.78;
        this.lily.scaleY = 1.28;
        couch.triggerBounce();
        this.audio.play('bounce');
        this.#spawnDust(this.lily.x + this.lily.w / 2, couch.y, 6);
      }
    }

    // Parçacık & havlama tepkileri
    if (this.lily.justJumped) {
      this.#spawnDust(this.lily.x + this.lily.w / 2, this.lily.y + this.lily.h, 5);
      this.audio.play('jump');
    }
    if (this.lily.justLanded) {
      this.#spawnDust(this.lily.x + this.lily.w / 2, this.lily.y + this.lily.h, 7);
      this.audio.play('land');
    }
    if (this.lily.onGround && Math.abs(this.lily.vx) > 90) {
      this.runDustTimer -= dt;
      if (this.runDustTimer <= 0) {
        this.runDustTimer = 0.14;
        this.#spawnDust(
          this.lily.x + this.lily.w / 2 - this.lily.facing * 12,
          this.lily.y + this.lily.h,
          2,
        );
      }
    }

    if (this.lily.onGround && Math.abs(this.lily.vx) > 85 && this.lily.barkTimer <= 0 && !this.lily.isPushing) {
      this.pantSoundTimer -= dt;
      if (this.pantSoundTimer <= 0) {
        this.pantSoundTimer = 0.42 + Math.random() * 0.08;
        this.audio.play('pant');
      }
    } else {
      this.pantSoundTimer = Math.max(this.pantSoundTimer, 0.22);
    }

    if (this.lily.isPushing && Math.abs(this.lily.vx) > 25) {
      this.pushSoundTimer -= dt;
      if (this.pushSoundTimer <= 0) {
        this.pushSoundTimer = 0.24;
        this.audio.play('push');
      }
    }

    if (this.lily.justBarked) {
      this.audio.play('bark');
      this.#handleBark();
    }

    const inBed =
      Boolean(this.bed) &&
      this.lily.onGround &&
      rectsOverlap(this.lily, this.bed);

    // Varlık güncellemeleri (Eko uyanmışsa Lily serbestçe kaçmaya devam eder!)
    for (const entity of this.entities) {
      if (
        entity instanceof MovingPlatform ||
        entity instanceof Gate ||
        entity instanceof CrumbleShelf ||
        entity instanceof TimedSwitch ||
        entity instanceof FrontDoor
      ) {
        continue;
      }
      const covers = [
        ...pushables,
        ...this.platforms.filter((p) => p.kind === 'counter'),
      ];
      entity.update(dt, {
        poufs: [...pushables, ...activeGates],
        platforms: solidPlatforms,
        covers,
        lily: this.lily,
        lilyInBed: inBed,
        sudeActive: this.state === GAME_STATES.ESCAPE || this.sudeInvestigating,
      });
      if (entity instanceof SeyhanGuard && entity.spottedLily) {
        entity.hiddenForChase = true;
        this.activeCatcher = 'seyhan';
        this.doorVisitor = null;
        this.sudeInvestigating = false;
        this.lily.vx = 0;
        this.lily.animState = 'sad';
        const seyhanCx = entity.x + entity.w / 2;
        const lilyCx = this.lily.x + this.lily.w / 2;
        this.seyhanPursuit = {
          x: seyhanCx,
          facing: lilyCx < seyhanCx ? -1 : 1,
          reason: "Seyhan seni mutfakta yakaladı! 'Mutfaktan çık Lily!'",
        };
        this.audio.play('bark');
        return;
      }
      if (entity instanceof DadFeeder) {
        if (entity.justDroppedSnack && entity.droppedSnack) {
          this.audio.play('switch');
          this.#spawnSparkles(
            entity.droppedSnack.x + entity.droppedSnack.w / 2,
            entity.droppedSnack.y + entity.droppedSnack.h / 2,
            8,
            '#f4d37e',
          );
        }
        if (entity.droppedSnack && rectsOverlap(this.lily, entity.droppedSnack)) {
          entity.droppedSnack = null;
          entity.feedingMoment = 0.9;
          this.lily.zoomiesTimer = 2.6;
          this.audio.play('pickup');
          this.#spawnSparkles(
            this.lily.x + this.lily.w / 2,
            this.lily.y + this.lily.h / 2,
            12,
            '#f2a7b3',
          );
        } else if (
          entity.feedingMoment > 0 &&
          (Math.abs(this.lily.x + this.lily.w / 2 - (entity.x + entity.w / 2)) > 135 ||
            this.lily.y + this.lily.h < 410)
        ) {
          entity.feedingMoment = 0;
        }
      }
      if (entity instanceof Pouf && entity.justLanded) {
        this.audio.play('pillowDrop');
        this.#spawnDust(entity.x + entity.w / 2, entity.y + entity.h, 8);
      }
      if (entity instanceof FallingPillow && entity.justLanded) {
        this.audio.play('pillowDrop');
        this.#spawnDust(entity.x + entity.w / 2, entity.y + entity.h, 8);
      }
      if (entity instanceof GrumpyCat && entity.justHitLily) {
        this.ekoHitFreeze = true;
        this.lily.vx = 0;
        this.#spawnDust(this.lily.x + this.lily.w / 2, this.lily.y + this.lily.h, 10);
        this.#spawnSparkles(
          this.lily.x + this.lily.w / 2,
          this.lily.y + this.lily.h / 2,
          10,
          '#d9534f',
        );
        return;
      }
    }

    // Eko, Lily yatağa kaçtığı için tekrar uykuya döndüyse bir sonraki hatada yeniden uyanabilsin
    if (
      this.ekoAttacking &&
      !this.entities.some((e) => e instanceof GrumpyCat && e.awake)
    ) {
      this.ekoAttacking = false;
      this.pendingLoseReason = '';
      for (const entity of this.entities) {
        if (entity instanceof CreakyFloor) {
          entity.triggered = false;
        }
      }
    }
    this.target?.update(dt);
    this.bonus?.update(dt);

    // Gıcırdayan parke -> huysuz kedi uyanma kontrolü
    if (this.lily.onGround) {
      for (const entity of this.entities) {
        if (!(entity instanceof CreakyFloor)) continue;
        const footOverlap =
          this.lily.x + this.lily.w - 8 > entity.x &&
          this.lily.x + 8 < entity.x + entity.w &&
          Math.abs(this.lily.y + this.lily.h - 466) <= 8;

        if (footOverlap) {
          entity.triggered = true;
          this.audio.play('creak');
          this.#triggerEkoAttack(
            "Gıcırdayan parke Eko'yu uyandırdı ve üstüne atladı!",
          );
        }
      }
    }

    // Robot süpürge çarpışması (sersemlememişse Lily'yi hafifçe iter)
    for (const entity of this.entities) {
      if (!(entity instanceof RobotVacuum) || entity.stunTimer > 0) continue;
      if (rectsOverlap(this.lily, entity) && this.lily.knockbackTimer <= 0) {
        const lilyCenter = this.lily.x + this.lily.w / 2;
        const vacCenter = entity.x + entity.w / 2;
        const pushDir = lilyCenter < vacCenter ? -1 : 1;
        this.lily.vx = pushDir * 240;
        this.lily.vy = -210;
        this.lily.knockbackTimer = 0.22;
        this.#spawnSparkles(lilyCenter, this.lily.y + this.lily.h / 2, 5, '#eb9475');
      }
    }

    // Gizli bonus ganimet kontrolü
    if (this.bonus && !this.bonus.collected && rectsOverlap(this.lily, this.bonus)) {
      this.bonus.collected = true;
      this.audio.play('pickup');
      this.#spawnSparkles(
        this.bonus.x + this.bonus.w / 2,
        this.bonus.y + this.bonus.h / 2,
        12,
        '#f4d37e',
      );
    }

    // Kapı zili ziyaretçisi (kapıya bakma ve Lily'yi görürse kovalama)
    if (this.state === GAME_STATES.PLAYING) {
      const doorCovers = [
        ...pushables,
        ...this.entities.filter((e) => e instanceof BouncyCouch),
        ...this.platforms.filter((p) => p.kind === 'counter'),
      ];
      this.#updateDoorVisitor(dt, inBed, doorCovers, ringingDoor);
      if (this.state !== GAME_STATES.PLAYING) return;
    }

    // Ana hedef kontrolü -> ESCAPE aşamasına geçiş
    if (
      this.state === GAME_STATES.PLAYING &&
      this.target &&
      !this.target.collected &&
      rectsOverlap(this.lily, this.target)
    ) {
      this.target.collected = true;
      this.state = GAME_STATES.ESCAPE;
      if (this.doorVisitor) {
        this.activeCatcher = this.doorVisitor.character;
        this.sudeX = this.doorVisitor.x;
        this.sudeFacing = this.lily.x + this.lily.w / 2 < this.sudeX ? -1 : 1;
        this.escapeChaseFromDoor = true;
        this.sudeWaitingUnderLily = false;
        this.doorVisitor = null;
        this.escapeTimer = this.level.escapeTime;
      } else {
        this.escapeChaseFromDoor = false;
        this.sudeFacing = -1;
        this.sudeWaitingUnderLily = false;
        if (this.sudeInvestigating) {
          const startX = WORLD_WIDTH + 34;
          const endX = this.bed.x + this.bed.w + 48;
          const remRatio = Math.max(
            0.15,
            Math.min(1, (this.sudeX - endX) / (startX - endX)),
          );
          this.escapeTimer = this.level.escapeTime * remRatio;
          this.sudeInvestigating = false;
          this.sudeReturning = false;
        } else {
          this.escapeTimer = this.level.escapeTime;
        }
      }
      this.audio.play('pickup');
      this.#spawnSparkles(
        this.target.x + this.target.w / 2,
        this.target.y + this.target.h / 2,
        16,
        '#f4d37e',
      );
    }

    // Genel bölüm süresi biterse Sude eve gelir!
    if (
      this.state === GAME_STATES.PLAYING &&
      this.levelTimer >= this.maxLevelTime &&
      !this.sudeInvestigating
    ) {
      this.sudeInvestigating = true;
      this.sudeArrivalReason = 'time';
      this.sudeX = WORLD_WIDTH + 34;
      this.doorVisitor = null;
    }

    // Sude (çok havlama veya süre bitimi nedeniyle) odaya yürüyorsa
    if (this.state === GAME_STATES.PLAYING && this.sudeInvestigating) {
      if (this.sudeReturning) {
        this.sudeX += 115 * dt;
        if (this.sudeX >= WORLD_WIDTH + 38) {
          this.sudeInvestigating = false;
          this.sudeReturning = false;
          this.sudeArrivalReason = null;
          this.sudeX = WORLD_WIDTH + 40;
          this.barkCount = 0;
        }
      } else {
        const walkSpeed =
          (WORLD_WIDTH + 34 - (this.bed.x + this.bed.w + 48)) /
          this.level.escapeTime;
        this.sudeX -= walkSpeed * dt;
        const lilyCenterX = this.lily.x + this.lily.w / 2;
        const sudeCaughtLily =
          !inBed &&
          Math.abs(lilyCenterX - this.sudeX) < 34 &&
          this.lily.y + this.lily.h > 466 - 132;

        const isTimeUp = this.sudeArrivalReason === 'time';
        const catcherName = this.#catcherDisplayName();
        if (sudeCaughtLily) {
          this.#loseLevel(
            isTimeUp
              ? `Süre doldu! ${catcherName} eve geldi ve seni yakaladı!`
              : `Çok havladığın için ${catcherName} 'Lily, noldu?' diye geldi ve seni yakaladı!`,
            'Yandın!',
          );
          return;
        }
        if (this.sudeX <= this.bed.x + this.bed.w + 48) {
          if (!isTimeUp && inBed) {
            this.sudeReturning = true;
            this.barkCount = 0;
          } else {
            this.#loseLevel(
              isTimeUp
                ? `Süre doldu! ${catcherName} eve geldi, operasyon yarım kaldı.`
                : `Çok havladığın için ${catcherName} 'Lily, noldu?' diye odaya girdi ve seni yakaladı!`,
              'Yandın!',
            );
            return;
          }
        }
      }
    }

    // Kaçış geri sayımı, yakalayıcının gerçek zamanlı yaklaşması ve yakalama kontrolü
    if (this.state === GAME_STATES.ESCAPE) {
      this.escapeTimer -= dt;
      const lilyCenterX = this.lily.x + this.lily.w / 2;

      if (this.escapeChaseFromDoor) {
        const dx = lilyCenterX - this.sudeX;
        if (Math.abs(dx) > 10) {
          this.sudeFacing = Math.sign(dx);
          this.sudeX += Math.sign(dx) * Math.min(Math.abs(dx), 128 * dt);
          this.sudeWaitingUnderLily = false;
        } else {
          this.sudeWaitingUnderLily = true;
        }
      } else {
        const progress = Math.min(
          1,
          Math.max(0, 1 - this.escapeTimer / this.level.escapeTime),
        );
        const startX = WORLD_WIDTH + 34;
        const endX = this.bed.x + this.bed.w + 48;
        this.sudeX = startX + (endX - startX) * progress;
        this.sudeFacing = -1;
        this.sudeWaitingUnderLily = false;
      }

      if (this.escapeTimer > 0 && this.escapeTimer <= 4.0) {
        const sec = Math.ceil(this.escapeTimer);
        if (this.lastTickSec !== sec) {
          this.lastTickSec = sec;
          this.audio.play('tick');
        }
      }

      const sudeCaughtLily =
        !inBed &&
        Math.abs(lilyCenterX - this.sudeX) < 34 &&
        this.lily.y + this.lily.h > 466 - 132;

      const catcherName = this.#catcherDisplayName();
      if (inBed) {
        this.#winLevel();
      } else if (sudeCaughtLily) {
        this.#loseLevel(`${catcherName} seni yakaladı!`);
      } else if (this.escapeTimer <= 0) {
        this.escapeTimer = 0;
        this.#loseLevel(`${catcherName} odaya girdi ve seni yakaladı!`);
      }
    }

    this.#updateEffects(dt);
    this.#syncHud();
  }

  #handleBark() {
    const barkX = this.lily.x + this.lily.w / 2 + this.lily.facing * 24;
    const barkY = this.lily.y + 14;
    this.barkWaves.push({
      x: barkX,
      y: barkY,
      radius: 10,
      maxRadius: PHYSICS.barkRadius,
      life: 0.42,
      maxLife: 0.42,
    });

    const lilyCx = this.lily.x + this.lily.w / 2;
    const lilyCy = this.lily.y + this.lily.h / 2;

    for (const entity of this.entities) {
      if (entity instanceof RobotVacuum) {
        const vacCx = entity.x + entity.w / 2;
        const vacCy = entity.y + entity.h / 2;
        const dist = Math.hypot(vacCx - lilyCx, vacCy - lilyCy);
        if (dist <= PHYSICS.barkRadius) {
          entity.stun(PHYSICS.vacuumStunDuration);
          this.#spawnSparkles(vacCx, entity.y, 8, '#f4d37e');
        }
      } else if (entity instanceof FallingPillow) {
        const pilCx = entity.x + entity.w / 2;
        const pilCy = entity.y + entity.h / 2;
        const dist = Math.hypot(pilCx - lilyCx, pilCy - lilyCy);
        if (dist <= PHYSICS.barkRadius + 40 && entity.triggerDrop()) {
          this.#spawnSparkles(pilCx, pilCy, 8, '#8fb8ca');
        }
      } else if (entity instanceof SeyhanGuard) {
        entity.alertNow();
      }
    }

    // Eko uyuyan bölümlerde havlarsan uyanıp üstüne atlar!
    const hasSleepingCat = this.entities.some(
      (e) => e instanceof GrumpyCat && !e.awake,
    );
    if (hasSleepingCat) {
      this.#triggerEkoAttack("Havlama sesin Eko'yu uyandırdı ve üstüne atladı!");
    }

    // 3 kereden fazla havlarsan Sude duyup 'Lily, noldu?' diye gelir!
    this.barkCount += 1;
    if (
      this.barkCount > 3 &&
      this.state === GAME_STATES.PLAYING &&
      !this.sudeInvestigating
    ) {
      this.sudeInvestigating = true;
      this.sudeArrivalReason = 'bark';
      this.sudeX = WORLD_WIDTH + 34;
      this.doorVisitor = null;
    }
  }

  #triggerEkoAttack(reason) {
    if (this.ekoAttacking) return;
    let wokeAny = false;
    for (const entity of this.entities) {
      if (entity instanceof GrumpyCat && !entity.awake) {
        entity.wakeUp(this.lily.x);
        wokeAny = true;
      }
    }
    if (!wokeAny) return;
    this.ekoAttacking = true;
    this.pendingLoseReason = reason;
    this.audio.play('catWake');
  }

  #winLevel() {
    this.state = GAME_STATES.WON;
    this.doorVisitor = null;
    this.lily.vx = 0;
    this.lily.vy = 0;
    this.lily.animState = 'sleep';
    this.lily.x = this.bed.x + (this.bed.w - this.lily.w) / 2;
    this.lily.y = this.bed.y + this.bed.h - this.lily.h - 4;
    this.audio.play('win');
    this.#spawnConfetti(this.bed.x + this.bed.w / 2, this.bed.y - 10, 26);

    const fastClear = this.levelTimer <= this.level.parTime;
    const bonusCollected = Boolean(this.bonus?.collected);
    const bones = 1 + (fastClear ? 1 : 0) + (bonusCollected ? 1 : 0);

    this.storage.saveLevelResult(this.level.id, bones, this.levelTimer);
    this.ui.setTouchControlsVisible(false);
    this.ui.showResult({
      won: true,
      bones,
      time: this.levelTimer,
      parTime: this.level.parTime,
      bonusCollected,
      fastClear,
      hasNextLevel: this.currentLevelIndex < LEVELS.length - 1,
    });
  }

  /**
   * @param {string} reason
   * @param {string} [title]
   * @param {{ bySude?: boolean }} [options]
   */
  #loseLevel(reason, title = 'Yakalandın!', options = {}) {
    const { bySude = true } = options;
    this.state = GAME_STATES.CAUGHT;
    this.doorVisitor = null;
    this.audio.play('caught');
    this.ui.setTouchControlsVisible(false);
    if (bySude) {
      this.sudeCaughtHold = true;
      this.caughtCutsceneDuration = 2.8;
      this.caughtModalDelay = 2.8;
      this.pendingLosePayload = { won: false, title, reason };
      this.lily.vx = 0;
      this.lily.vy = 0;
      this.lily.animState = 'sad';
      this.sudeX = Math.min(
        WORLD_WIDTH - 64,
        Math.max(96, this.sudeX > WORLD_WIDTH - 40 ? this.lily.x + 52 : this.sudeX),
      );
      return;
    }
    this.sudeCaughtHold = false;
    this.caughtModalDelay = 0;
    this.caughtCutsceneDuration = 2.8;
    this.pendingLosePayload = null;
    this.activeCatcher = this.#pickCatcher(this.level);
    this.ui.showResult({
      won: false,
      title,
      reason,
    });
  }

  #pickCatcher(level) {
    const hasSeyhan = Boolean(level?.entities?.some((e) => e.type === 'seyhan_guard'));
    const hasErkan = Boolean(level?.entities?.some((e) => e.type === 'dad_feeder'));
    let chosen = level?.catcher;
    if (!chosen) {
      const roll = Math.random();
      if (roll < 0.7) chosen = 'sude';
      else if (roll < 0.8) chosen = 'selinay';
      else if (roll < 0.9) chosen = 'erkan';
      else chosen = 'seyhan';
    }
    if (chosen === 'seyhan' && hasSeyhan) return 'sude';
    if (chosen === 'erkan' && hasErkan) return 'sude';
    return chosen;
  }

  #catcherDisplayName(character = this.activeCatcher) {
    if (character === 'selinay') return 'Selinay';
    if (character === 'erkan') return 'Erkan';
    if (character === 'seyhan') return 'Seyhan';
    return 'Sude';
  }

  #pickDoorVisitorCharacter() {
    const picked = this.#pickCatcher(this.level);
    const hasSeyhan = this.entities.some((e) => e instanceof SeyhanGuard);
    const hasErkan = this.entities.some((e) => e instanceof DadFeeder);
    if (picked === 'seyhan' && hasSeyhan) return 'sude';
    if (picked === 'erkan' && hasErkan) return 'sude';
    return picked;
  }

  #canDoorVisitorSeeLily(visitor, inBed, covers) {
    if (inBed || !this.lily) return false;
    const lilyBottom = this.lily.y + this.lily.h;
    if (lilyBottom <= 358) return false;

    const lilyCx = this.lily.x + this.lily.w / 2;
    if (Math.abs(lilyCx - visitor.x) < 36) return true;

    const range = visitor.visionRange ?? 230;
    const inFront =
      visitor.facing === -1
        ? lilyCx <= visitor.x + 18 && lilyCx >= visitor.x - range
        : lilyCx >= visitor.x - 18 && lilyCx <= visitor.x + range;
    if (!inFront) return false;

    const minX = Math.min(lilyCx, visitor.x);
    const maxX = Math.max(lilyCx, visitor.x);
    for (const cover of covers) {
      const coverCx = cover.x + cover.w / 2;
      if (coverCx > minX && coverCx < maxX && cover.y < lilyBottom - 10) {
        return false;
      }
    }
    return true;
  }

  #updateDoorVisitor(dt, inBed, covers, ringingDoor) {
    if (ringingDoor && !this.doorVisitor && !this.sudeInvestigating) {
      this.doorVisitor = {
        character: this.#pickDoorVisitorCharacter(),
        x: WORLD_WIDTH + 34,
        facing: -1,
        doorTargetX: Math.min(WORLD_WIDTH - 52, ringingDoor.x + ringingDoor.w / 2 + 24),
        doorCenterX: ringingDoor.x + ringingDoor.w / 2,
        visionRange: 230,
        state: 'to_door',
        timer: 0,
        lostSightTimer: 0,
      };
    }

    const visitor = this.doorVisitor;
    if (!visitor) return;

    if (this.sudeInvestigating) {
      this.doorVisitor = null;
      return;
    }

    const lilyCx = this.lily.x + this.lily.w / 2;
    const lilyBottom = this.lily.y + this.lily.h;

    if (visitor.state === 'to_door') {
      visitor.facing = -1;
      visitor.x -= 115 * dt;
      if (this.#canDoorVisitorSeeLily(visitor, inBed, covers)) {
        visitor.state = 'chasing';
        visitor.lostSightTimer = 0;
        this.audio.play('tick');
      } else if (visitor.x <= visitor.doorTargetX) {
        visitor.x = visitor.doorTargetX;
        visitor.state = 'checking';
        visitor.timer = 1.6;
        visitor.facing = visitor.doorCenterX < visitor.x ? -1 : 1;
      }
    } else if (visitor.state === 'checking') {
      visitor.timer -= dt;
      if (this.#canDoorVisitorSeeLily(visitor, inBed, covers)) {
        visitor.state = 'chasing';
        visitor.lostSightTimer = 0;
        this.audio.play('tick');
      } else if (visitor.timer <= 0) {
        visitor.state = 'returning';
        visitor.facing = 1;
      }
    } else if (visitor.state === 'returning') {
      visitor.facing = 1;
      visitor.x += 110 * dt;
      if (this.#canDoorVisitorSeeLily(visitor, inBed, covers)) {
        visitor.state = 'chasing';
        visitor.lostSightTimer = 0;
        this.audio.play('tick');
      } else if (visitor.x >= WORLD_WIDTH + 38) {
        this.doorVisitor = null;
        return;
      }
    }

    if (visitor.state === 'chasing') {
      visitor.facing = lilyCx < visitor.x ? -1 : 1;
      visitor.x += visitor.facing * 155 * dt;

      const caught =
        !inBed &&
        Math.abs(lilyCx - visitor.x) < 34 &&
        lilyBottom > 466 - 132;
      if (caught) {
        this.activeCatcher = visitor.character;
        this.sudeX = visitor.x;
        this.doorVisitor = null;
        this.#loseLevel(
          `${this.#catcherDisplayName()} kapıya bakmaya gelmişken seni yakaladı!`,
          'Yandın!',
          { bySude: true },
        );
        return;
      }

      if (inBed) {
        visitor.lostSightTimer += dt;
        const nearBed =
          this.bed && Math.abs(visitor.x - (this.bed.x + this.bed.w + 48)) < 48;
        if (nearBed || visitor.lostSightTimer >= 0.75) {
          visitor.state = 'returning';
          visitor.facing = 1;
          visitor.returnReason = 'sleeping';
          visitor.lostSightTimer = 0;
        }
      } else if (lilyBottom <= 358) {
        visitor.lostSightTimer += dt;
        if (visitor.lostSightTimer >= 2.2) {
          visitor.state = 'returning';
          visitor.facing = 1;
          visitor.returnReason = 'door';
          visitor.lostSightTimer = 0;
        }
      } else {
        visitor.lostSightTimer = 0;
      }
    }
  }

  #loadOutfit() {
    try {
      const saved = localStorage.getItem(OUTFIT_STORAGE_KEY);
      return saved === 'natural' ? 'natural' : 'gingham';
    } catch {
      return 'gingham';
    }
  }

  #syncHud() {
    this.ui.updateHud({
      state: this.state,
      levelIndex: this.currentLevelIndex,
      levelTitle: this.level.title,
      targetLabel: this.level.target.label,
      levelTimer: this.levelTimer,
      remainingTime: Math.max(0, this.maxLevelTime - this.levelTimer),
      parTime: this.level.parTime,
      escapeTimer: this.escapeTimer,
      catcherName: this.#catcherDisplayName(),
      sudeInvestigating: this.sudeInvestigating,
      sudeReturning: this.sudeReturning,
      sudeArrivalReason: this.sudeArrivalReason,
      doorVisitorName: this.doorVisitor ? this.#catcherDisplayName(this.doorVisitor.character) : null,
      doorVisitorState: this.doorVisitor?.state || null,
      bonusCollected: Boolean(this.bonus?.collected),
    });
  }

  #spawnDust(x, y, count) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'dust',
        x: x + (Math.random() - 0.5) * 18,
        y: y - Math.random() * 4,
        vx: (Math.random() - 0.5) * 85,
        vy: -20 - Math.random() * 45,
        radius: 3 + Math.random() * 3.5,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
      });
    }
  }

  #spawnSparkles(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 45 + Math.random() * 90;
      this.particles.push({
        kind: 'sparkle',
        color,
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 30,
        radius: 3 + Math.random() * 2.5,
        life: 0.45 + Math.random() * 0.2,
        maxLife: 0.65,
      });
    }
  }

  #spawnConfetti(x, y, count) {
    const palette = ['#d97352', '#8fb8ca', '#f4d37e', '#9ab892', '#eb9475'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'confetti',
        color: palette[i % palette.length],
        x: x + (Math.random() - 0.5) * 40,
        y,
        vx: (Math.random() - 0.5) * 220,
        vy: -130 - Math.random() * 140,
        gravity: 340,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 10,
        radius: 4 + Math.random() * 2.5,
        life: 1.1 + Math.random() * 0.5,
        maxLife: 1.6,
      });
    }
  }

  #updateEffects(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.gravity) {
        p.vy += p.gravity * dt;
      }
      if (p.vRot) {
        p.rot += p.vRot * dt;
      }
      p.vx *= 0.96;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.barkWaves.length - 1; i >= 0; i--) {
      const w = this.barkWaves[i];
      w.life -= dt;
      const progress = 1 - Math.max(0, w.life) / w.maxLife;
      w.radius = 10 + (w.maxRadius - 10) * progress;
      if (w.life <= 0) {
        this.barkWaves.splice(i, 1);
      }
    }
  }
}
