import { COLORS, GAME_STATES, WORLD_HEIGHT, WORLD_WIDTH } from './constants.js';
import { drawDadAtTable } from './dadModel.js';
import {
  drawBox25D,
  drawContactShadow,
  drawCylinder25D,
  findSurfaceBelow,
} from './depth25d.js';
import { drawEko } from './ekoModel.js';
import { drawLily } from './lilyModel.js';
import { drawSeyhan } from './seyhanModel.js';
import { drawSude, hasCatcherHoldSprite } from './sudeModel.js';

/**
 * 2.5D Cozy Diorama illüstrasyon çizicisi.
 * Mantıksal 960x540 dünyasını devicePixelRatio ile keskin biçimde ölçekler.
 * Tüm varlıklar için önce `assets.get(key)` kontrolü yapar (sprite-ready).
 */
export class Renderer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('./assets.js').AssetManager} assets
   */
  constructor(canvas, assets) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.assets = assets;
    this.dpr = 1;
    this.camParallax = 0;
    this.resize();
  }

  resize() {
    const parent = this.canvas.parentElement;
    let availW = parent ? parent.clientWidth : window.innerWidth;
    let availH = parent ? parent.clientHeight : window.innerHeight;
    if (parent && typeof getComputedStyle === 'function') {
      const cs = getComputedStyle(parent);
      availW -= (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
      availH -= (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    }
    if (availW <= 0 || availH <= 0) return;

    const targetAspect = WORLD_WIDTH / WORLD_HEIGHT;
    let cssW = availW;
    let cssH = cssW / targetAspect;

    if (cssH > availH) {
      cssH = availH;
      cssW = cssH * targetAspect;
    }

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.style.width = `${Math.floor(cssW)}px`;
    this.canvas.style.height = `${Math.floor(cssH)}px`;
    this.canvas.width = Math.floor(WORLD_WIDTH * this.dpr);
    this.canvas.height = Math.floor(WORLD_HEIGHT * this.dpr);
  }

  /**
   * @param {object} state
   */
  render(state) {
    const ctx = this.ctx;
    const targetParallax = state.lily
      ? (state.lily.x + state.lily.w / 2) / WORLD_WIDTH - 0.5
      : 0;
    this.camParallax += (targetParallax - this.camParallax) * 0.08;
    const vpX = WORLD_WIDTH / 2 + this.camParallax * 120;
    const platforms = state.platforms || [];
    const entities = state.entities || [];
    const elapsed = state.elapsed || 0;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    this.#drawBackground(ctx, state.roomTheme || 'kitchen', elapsed, vpX);
    this.#drawPlatforms(ctx, platforms, vpX, state.roomTheme || 'kitchen');

    const activeActorChar = state.seyhanPursuit
      ? 'seyhan'
      : state.state === GAME_STATES.PLAYING && !state.sudeInvestigating && state.doorVisitor
        ? state.doorVisitor.character || state.activeCatcher
        : state.state === GAME_STATES.ESCAPE ||
            state.state === GAME_STATES.WON ||
            (state.state === GAME_STATES.CAUGHT && state.sudeCaughtHold) ||
            (state.state === GAME_STATES.PLAYING && state.sudeInvestigating)
          ? state.activeCatcher
          : null;

    for (const entity of entities) {
      if (entity.type === 'front_door') {
        this.#drawFrontDoor(ctx, entity, elapsed, vpX);
      } else if (entity.type === 'dad_feeder') {
        if (activeActorChar === 'erkan') continue;
        drawDadAtTable(ctx, entity, {
          assets: this.assets,
          elapsed,
          lilyOutfit: state.lily?.outfit || 'gingham',
          vpX,
        });
      }
    }

    if (state.bed) {
      this.#drawBed(ctx, state.bed, state.state === GAME_STATES.ESCAPE, elapsed);
    }

    for (const entity of entities) {
      if (entity.type === 'front_door' || entity.type === 'dad_feeder') continue;
      if (entity.type === 'seyhan_guard' && (entity.hiddenForChase || activeActorChar === 'seyhan')) continue;
      this.#drawEntity(ctx, entity, elapsed, vpX, platforms, entities);
    }

    if (state.bonus && !state.bonus.collected) {
      this.#drawLoot(ctx, state.bonus, elapsed);
    }
    if (state.target && !state.target.collected) {
      this.#drawLoot(ctx, state.target, elapsed);
    }

    this.#drawBarkWaves(ctx, state.barkWaves || []);
    this.#drawParticles(ctx, state.particles || []);

    const sudeHoldingLily =
      state.state === GAME_STATES.CAUGHT &&
      state.sudeCaughtHold &&
      Boolean(state.lily);

    const dadFeedingNearLily =
      Boolean(state.lily) &&
      entities.some((e) => e.type === 'dad_feeder' && e.feedingMoment > 0);

    if (state.lily && !sudeHoldingLily && !dadFeedingNearLily) {
      const shadowY = findSurfaceBelow(
        state.lily.x,
        state.lily.w,
        state.lily.y + state.lily.h,
        platforms,
        entities,
      );
      drawContactShadow(
        ctx,
        state.lily.x + state.lily.w / 2,
        shadowY,
        state.lily.animState === 'sleep' ? 27 : 22,
        5.2,
        shadowY - (state.lily.y + state.lily.h),
      );
      const hasSock = Boolean(
        (state.bonus?.collected && state.bonus?.kind === 'sock') ||
          (state.target?.collected && state.target?.kind === 'sock') ||
          state.state === GAME_STATES.ESCAPE,
      );
      drawLily(ctx, state.lily, {
        assets: this.assets,
        renderScale: 1.15,
        showShadow: false,
        isEscaping: state.state === GAME_STATES.ESCAPE,
        hasSock,
      });
    }

    this.#drawSudeInScene(ctx, state);
    this.#drawForegroundParallax(ctx, elapsed);

    if (state.state === GAME_STATES.ESCAPE) {
      this.#drawEscapeVignette(
        ctx,
        elapsed,
        state.escapeTimer ?? 10,
      );
    }

    ctx.restore();
  }

  #drawBackground(ctx, roomTheme, elapsed, vpX) {
    const bgKey =
      roomTheme === 'living_room'
        ? 'bg_living_room'
        : roomTheme === 'bedroom'
          ? 'bg_bedroom'
          : 'bg_kitchen';
    const bgImg = this.assets.get(bgKey);
    if (bgImg) {
      ctx.drawImage(bgImg, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      return;
    }

    const wallShift = -this.camParallax * 12;
    const farShift = -this.camParallax * 26;

    // Sıcak krem arka duvar gradyanı
    const wallGrad = ctx.createLinearGradient(0, 0, 0, 442);
    wallGrad.addColorStop(0, '#f3e7d4');
    wallGrad.addColorStop(0.22, COLORS.cream);
    wallGrad.addColorStop(1, '#f4e6d0');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Oda temasına özel arka duvar detayları (hafif paralaks ile)
    ctx.save();
    ctx.translate(wallShift, 0);

    if (roomTheme === 'kitchen') {
      ctx.fillStyle = '#eaf2f5';
      ctx.strokeStyle = 'rgba(74, 53, 37, 0.14)';
      ctx.lineWidth = 2;
      ctx.fillRect(650, 240, 290, 90);
      ctx.strokeRect(650, 240, 290, 90);
      for (let tx = 650; tx < 940; tx += 36) {
        ctx.beginPath();
        ctx.moveTo(tx, 240);
        ctx.lineTo(tx, 330);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(650, 285);
      ctx.lineTo(940, 285);
      ctx.stroke();
    } else if (roomTheme === 'living_room') {
      ctx.fillStyle = 'rgba(58, 38, 24, 0.16)';
      this.#roundRect(ctx, 435, 79, 110, 78, 8);
      ctx.fill();

      drawBox25D(ctx, {
        x: 430,
        y: 74,
        w: 110,
        h: 78,
        depth: 6,
        vpX,
        topColor: '#fffdf7',
        frontColor: '#fff9ee',
        sideColor: '#dfd1bc',
        outline: COLORS.outline,
        lineWidth: 2.8,
        radius: 8,
      });

      ctx.fillStyle = COLORS.sage;
      ctx.beginPath();
      ctx.arc(485, 118, 20, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = COLORS.terracottaLight;
      ctx.beginPath();
      ctx.arc(465, 98, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (roomTheme === 'bedroom') {
      ctx.fillStyle = 'rgba(58, 38, 24, 0.16)';
      this.#roundRect(ctx, 460, 81, 86, 86, 10);
      ctx.fill();

      drawBox25D(ctx, {
        x: 455,
        y: 76,
        w: 86,
        h: 86,
        depth: 6,
        vpX,
        topColor: '#485a7a',
        frontColor: '#2f3d56',
        sideColor: '#232e42',
        outline: COLORS.outline,
        lineWidth: 2.8,
        radius: 10,
      });

      ctx.fillStyle = COLORS.warmYellow;
      ctx.beginPath();
      ctx.arc(495, 115, 16, 0.4, Math.PI * 1.6);
      ctx.fill();
    } else if (roomTheme === 'balcony') {
      ctx.fillStyle = '#d9ecf4';
      ctx.fillRect(-30, 0, WORLD_WIDTH + 60, WORLD_HEIGHT - 74);

      ctx.save();
      ctx.translate(farShift - wallShift, 0);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(210, 95, 26, 0, Math.PI * 2);
      ctx.arc(240, 90, 32, 0, Math.PI * 2);
      ctx.arc(272, 96, 24, 0, Math.PI * 2);
      ctx.arc(640, 115, 24, 0, Math.PI * 2);
      ctx.arc(670, 110, 30, 0, Math.PI * 2);
      ctx.arc(700, 118, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = 'rgba(74, 53, 37, 0.24)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-30, 330);
      ctx.lineTo(WORLD_WIDTH + 30, 330);
      for (let rx = 40; rx < WORLD_WIDTH; rx += 70) {
        ctx.moveTo(rx, 330);
        ctx.lineTo(rx, WORLD_HEIGHT - 74);
      }
      ctx.stroke();
    } else if (roomTheme === 'bathroom') {
      ctx.fillStyle = '#e5f1ef';
      ctx.fillRect(-30, 0, WORLD_WIDTH + 60, WORLD_HEIGHT - 74);
      ctx.strokeStyle = 'rgba(74, 53, 37, 0.1)';
      ctx.lineWidth = 1.5;
      for (let bx = 0; bx < WORLD_WIDTH; bx += 48) {
        ctx.beginPath();
        ctx.moveTo(bx, 220);
        ctx.lineTo(bx, WORLD_HEIGHT - 74);
        ctx.stroke();
      }
      for (let by = 220; by < WORLD_HEIGHT - 74; by += 36) {
        ctx.beginPath();
        ctx.moveTo(-30, by);
        ctx.lineTo(WORLD_WIDTH + 30, by);
        ctx.stroke();
      }

      // 3D kenarlı yuvarlak ayna
      ctx.fillStyle = 'rgba(58, 38, 24, 0.16)';
      ctx.beginPath();
      ctx.arc(799, 134, 43, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#d9ecf4';
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(795, 130, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(795, 130, 34, Math.PI * 1.1, Math.PI * 1.55);
      ctx.stroke();
    } else if (roomTheme === 'study') {
      ctx.fillStyle = '#f9efe0';
      ctx.fillRect(-30, 0, WORLD_WIDTH + 60, WORLD_HEIGHT - 74);
      const bookColors = ['#d97352', '#8fb8ca', '#9ab892', '#f4d37e', '#c88d55'];
      for (let i = 0; i < 6; i++) {
        drawBox25D(ctx, {
          x: 430 + i * 18,
          y: 96,
          w: 15,
          h: 46,
          depth: 8,
          vpX,
          topColor: '#fff5e4',
          frontColor: bookColors[i % bookColors.length],
          sideColor: '#6d503a',
          outline: COLORS.outline,
          lineWidth: 1.8,
          radius: 3,
        });
      }
      drawBox25D(ctx, {
        x: 420,
        y: 142,
        w: 128,
        h: 12,
        depth: 12,
        vpX,
        topColor: '#dcb07e',
        frontColor: COLORS.wood,
        sideColor: COLORS.woodDark,
        outline: COLORS.outline,
        lineWidth: 2.2,
        radius: 5,
      });
    } else if (roomTheme === 'laundry') {
      ctx.fillStyle = '#eef4f7';
      ctx.fillRect(-30, 0, WORLD_WIDTH + 60, WORLD_HEIGHT - 74);
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(310, 75);
      ctx.quadraticCurveTo(480, 108, 660, 75);
      ctx.stroke();
      for (const [sx, col] of [[390, COLORS.softBlue], [475, COLORS.terracottaLight], [560, COLORS.warmYellow]]) {
        ctx.fillStyle = col;
        this.#roundRect(ctx, sx, 94, 18, 28, 5);
        ctx.fill();
        ctx.stroke();
      }
    } else if (roomTheme === 'pantry') {
      ctx.fillStyle = '#f8eedf';
      ctx.fillRect(-30, 0, WORLD_WIDTH + 60, WORLD_HEIGHT - 74);
      drawBox25D(ctx, {
        x: 430,
        y: 118,
        w: 150,
        h: 12,
        depth: 12,
        vpX,
        topColor: '#dcb07e',
        frontColor: COLORS.wood,
        sideColor: COLORS.woodDark,
        outline: COLORS.outline,
        lineWidth: 2.4,
        radius: 5,
      });
      for (let jx = 448; jx <= 545; jx += 34) {
        drawCylinder25D(ctx, {
          x: jx,
          y: 86,
          w: 22,
          h: 32,
          depth: 7,
          topColor: '#ffffff',
          frontColor: '#fff9ee',
          sideShadowColor: '#e2d4be',
          outline: COLORS.outline,
          lineWidth: 2,
        });
      }
    } else if (roomTheme === 'attic') {
      ctx.fillStyle = '#efe0cb';
      ctx.fillRect(-30, 0, WORLD_WIDTH + 60, WORLD_HEIGHT - 74);
      ctx.strokeStyle = 'rgba(74, 53, 37, 0.24)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(0, 140);
      ctx.lineTo(WORLD_WIDTH / 2, 0);
      ctx.lineTo(WORLD_WIDTH, 140);
      ctx.stroke();
    } else if (roomTheme === 'grand_hall') {
      ctx.fillStyle = '#fdf3e3';
      ctx.fillRect(-30, 0, WORLD_WIDTH + 60, WORLD_HEIGHT - 74);
      const flagCols = [COLORS.terracotta, COLORS.softBlue, COLORS.warmYellow, COLORS.sage];
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        const fx = 280 + i * 48;
        ctx.fillStyle = flagCols[i % flagCols.length];
        ctx.beginPath();
        ctx.moveTo(fx, 44);
        ctx.lineTo(fx + 28, 44);
        ctx.lineTo(fx + 14, 72);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Alt lambri (arka duvar yüzeyi)
    ctx.fillStyle = COLORS.beige;
    ctx.fillRect(-30, WORLD_HEIGHT - 166, WORLD_WIDTH + 60, 68);
    ctx.strokeStyle = 'rgba(74, 53, 37, 0.16)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-30, WORLD_HEIGHT - 166);
    ctx.lineTo(WORLD_WIDTH + 30, WORLD_HEIGHT - 166);
    ctx.stroke();

    // Girintili 3D Cozy pencere
    const winX = 110;
    const winY = 66;
    const winW = 155;
    const winH = 142;

    // Pencere gölgesi
    ctx.fillStyle = 'rgba(58, 38, 24, 0.14)';
    this.#roundRect(ctx, winX + 6, winY + 7, winW, winH, 12);
    ctx.fill();

    // Pencere gökyüzü + dış bulut paralaksı
    ctx.save();
    this.#roundRect(ctx, winX, winY, winW, winH, 12);
    ctx.clip();
    ctx.fillStyle = '#d9ecf4';
    ctx.fillRect(winX, winY, winW, winH);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(winX + 55 + farShift * 0.5, winY + 46, 18, 0, Math.PI * 2);
    ctx.arc(winX + 76 + farShift * 0.5, winY + 42, 22, 0, Math.PI * 2);
    ctx.arc(winX + 100 + farShift * 0.5, winY + 48, 16, 0, Math.PI * 2);
    ctx.fill();

    // Pencere içi derinlik yanakları (duvar kalınlığı)
    ctx.fillStyle = 'rgba(74, 53, 37, 0.12)';
    ctx.fillRect(winX, winY, winW, 10);
    ctx.fillRect(winX, winY, 9, winH);
    ctx.restore();

    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 3.5;
    this.#roundRect(ctx, winX, winY, winW, winH, 12);
    ctx.stroke();

    // Perde detayları
    ctx.fillStyle = COLORS.softBlueLight;
    ctx.beginPath();
    ctx.moveTo(winX, winY);
    ctx.lineTo(winX + 34, winY);
    ctx.quadraticCurveTo(winX + 20, winY + 70, winX + 8, winY + winH);
    ctx.lineTo(winX, winY + winH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(winX + winW, winY);
    ctx.lineTo(winX + winW - 34, winY);
    ctx.quadraticCurveTo(winX + winW - 20, winY + 70, winX + winW - 8, winY + winH);
    ctx.lineTo(winX + winW, winY + winH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pencere bölmeleri
    ctx.beginPath();
    ctx.moveTo(winX + winW / 2, winY);
    ctx.lineTo(winX + winW / 2, winY + winH);
    ctx.moveTo(winX, winY + winH / 2);
    ctx.lineTo(winX + winW, winY + winH / 2);
    ctx.stroke();

    // Çıkıntılı 3D pencere denizliği
    drawBox25D(ctx, {
      x: winX - 8,
      y: winY + winH - 2,
      w: winW + 16,
      h: 10,
      depth: 10,
      vpX,
      topColor: '#fffcf5',
      frontColor: '#f3e4cd',
      sideColor: '#d5c1a4',
      outline: COLORS.outline,
      lineWidth: 2.4,
      radius: 4,
    });

    // 2.5D Dekoratif duvar rafı ve saksı bitki
    drawBox25D(ctx, {
      x: 390,
      y: 128,
      w: 145,
      h: 13,
      depth: 12,
      vpX,
      topColor: '#deb280',
      frontColor: COLORS.wood,
      sideColor: COLORS.woodDark,
      outline: COLORS.outline,
      lineWidth: 2.6,
      radius: 5,
    });

    // Saksı
    ctx.fillStyle = COLORS.terracotta;
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(415, 102);
    ctx.lineTo(445, 102);
    ctx.lineTo(440, 128);
    ctx.lineTo(420, 128);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Yapraklar
    ctx.fillStyle = COLORS.sage;
    ctx.beginPath();
    ctx.ellipse(422, 92, 9, 5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(438, 92, 9, 5, 0.5, 0, Math.PI * 2);
    ctx.ellipse(430, 86, 6, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 3D Kavanoz
    drawCylinder25D(ctx, {
      x: 478,
      y: 96,
      w: 26,
      h: 32,
      depth: 8,
      topColor: '#ffffff',
      frontColor: '#fff9ee',
      sideShadowColor: '#e4d6c0',
      outline: COLORS.outline,
      lineWidth: 2.4,
    });
    ctx.fillStyle = COLORS.woodDark;
    this.#roundRect(ctx, 476, 91, 30, 7, 3);
    ctx.fill();
    ctx.stroke();

    ctx.restore(); // wallShift sonu

    // 2.5D Oda Yan Duvarları (perspektif kutu derinliği)
    this.#drawRoomSideWalls(ctx, roomTheme);

    // Tavan kartonpiyer & üst gölge
    const ceilGrad = ctx.createLinearGradient(0, 0, 0, 20);
    ceilGrad.addColorStop(0, 'rgba(74, 53, 37, 0.16)');
    ceilGrad.addColorStop(1, 'rgba(74, 53, 37, 0)');
    ctx.fillStyle = ceilGrad;
    ctx.fillRect(0, 0, WORLD_WIDTH, 20);

    // Pencereden 3D zemine düşen eğik gün ışığı huzmesi
    ctx.fillStyle = COLORS.sunlight;
    ctx.beginPath();
    ctx.moveTo(winX + 12 + wallShift, winY + 12);
    ctx.lineTo(winX + winW - 12 + wallShift, winY + 12);
    ctx.lineTo(winX + winW + 175 + wallShift, 466);
    ctx.lineTo(winX + 120 + wallShift, 466);
    ctx.closePath();
    ctx.fill();

    // Işık içinde süzülen minik toz zerreleri
    ctx.fillStyle = 'rgba(255, 250, 232, 0.72)';
    for (let i = 0; i < 6; i++) {
      const mx = 210 + i * 38 + Math.sin(elapsed * 0.9 + i) * 10 + wallShift * 0.6;
      const my = 140 + ((i * 53 + elapsed * 12) % 290);
      ctx.beginPath();
      ctx.arc(mx, my, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  #drawRoomSideWalls(ctx, roomTheme) {
    const backFloorY = 440;
    const frontFloorY = 466;
    const wallW = 26;
    const wallShade =
      roomTheme === 'bathroom'
        ? '#cfe2de'
        : roomTheme === 'balcony'
          ? '#c4dce8'
          : '#e7d5bc';
    const wainscotShade = '#d4be9f';

    // Sol yan duvar
    ctx.save();
    ctx.fillStyle = wallShade;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(wallW, 12);
    ctx.lineTo(wallW, backFloorY);
    ctx.lineTo(0, frontFloorY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = wainscotShade;
    ctx.beginPath();
    ctx.moveTo(0, 372);
    ctx.lineTo(wallW, 374);
    ctx.lineTo(wallW, backFloorY);
    ctx.lineTo(0, frontFloorY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(74, 53, 37, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wallW, 12);
    ctx.lineTo(wallW, backFloorY);
    ctx.lineTo(0, frontFloorY);
    ctx.stroke();

    // Sağ yan duvar
    ctx.fillStyle = wallShade;
    ctx.beginPath();
    ctx.moveTo(WORLD_WIDTH, 0);
    ctx.lineTo(WORLD_WIDTH - wallW, 12);
    ctx.lineTo(WORLD_WIDTH - wallW, backFloorY);
    ctx.lineTo(WORLD_WIDTH, frontFloorY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = wainscotShade;
    ctx.beginPath();
    ctx.moveTo(WORLD_WIDTH, 372);
    ctx.lineTo(WORLD_WIDTH - wallW, 374);
    ctx.lineTo(WORLD_WIDTH - wallW, backFloorY);
    ctx.lineTo(WORLD_WIDTH, frontFloorY);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(WORLD_WIDTH - wallW, 12);
    ctx.lineTo(WORLD_WIDTH - wallW, backFloorY);
    ctx.lineTo(WORLD_WIDTH, frontFloorY);
    ctx.stroke();

    // Arka duvar süpürgelik şeridi
    ctx.fillStyle = '#dec9aa';
    ctx.fillRect(wallW, backFloorY - 9, WORLD_WIDTH - wallW * 2, 9);
    ctx.strokeStyle = 'rgba(74, 53, 37, 0.18)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(wallW, backFloorY - 9);
    ctx.lineTo(WORLD_WIDTH - wallW, backFloorY - 9);
    ctx.stroke();
    ctx.restore();
  }

  #drawPlatforms(ctx, platforms, vpX, roomTheme = 'kitchen') {
    for (const p of platforms) {
      if (p.kind === 'floor') {
        const backY = 440;
        const frontY = p.y; // 466

        // 2.5D geriye doğru giden yürünebilir ahşap zemin düzlemi
        const floorPlaneGrad = ctx.createLinearGradient(0, backY, 0, frontY);
        floorPlaneGrad.addColorStop(0, '#c69362');
        floorPlaneGrad.addColorStop(1, '#dcab79');
        ctx.fillStyle = floorPlaneGrad;
        ctx.fillRect(0, backY, WORLD_WIDTH, frontY - backY);

        // Arka duvar-zemin birleşim ortam gölgesi
        const wallAo = ctx.createLinearGradient(0, backY, 0, backY + 12);
        wallAo.addColorStop(0, 'rgba(58, 38, 24, 0.22)');
        wallAo.addColorStop(1, 'rgba(58, 38, 24, 0)');
        ctx.fillStyle = wallAo;
        ctx.fillRect(0, backY, WORLD_WIDTH, 12);

        // Kaçış noktasına yönelen perspektif parke çizgileri
        ctx.strokeStyle = 'rgba(74, 53, 37, 0.22)';
        ctx.lineWidth = 1.8;
        for (let px = -60; px <= WORLD_WIDTH + 60; px += 90) {
          const backPx = vpX + (px - vpX) * 0.86;
          ctx.beginPath();
          ctx.moveTo(backPx, backY);
          ctx.lineTo(px, frontY);
          ctx.stroke();
        }

        // Salon ve Yatak Odası için zemin düzlemine oturan 2.5D perspektif halı
        if (roomTheme === 'living_room' || roomTheme === 'bedroom') {
          const rugFill =
            roomTheme === 'living_room'
              ? 'rgba(143, 184, 202, 0.48)'
              : 'rgba(217, 115, 82, 0.36)';
          const rLeft = roomTheme === 'living_room' ? 210 : 155;
          const rRight = roomTheme === 'living_room' ? 690 : 695;
          ctx.fillStyle = rugFill;
          ctx.strokeStyle = 'rgba(74, 53, 37, 0.22)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(rLeft + 18, 444);
          ctx.lineTo(rRight - 18, 444);
          ctx.lineTo(rRight, 463);
          ctx.lineTo(rLeft, 463);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Ön kesit ahşap zemin kalınlığı (466 -> 540)
        const frontEdgeGrad = ctx.createLinearGradient(0, frontY, 0, frontY + p.h);
        frontEdgeGrad.addColorStop(0, COLORS.wood);
        frontEdgeGrad.addColorStop(1, '#a97449');
        ctx.fillStyle = frontEdgeGrad;
        ctx.fillRect(p.x, frontY, p.w, p.h);

        ctx.strokeStyle = 'rgba(74, 53, 37, 0.2)';
        ctx.lineWidth = 2;
        for (let px = 30; px < WORLD_WIDTH; px += 90) {
          ctx.beginPath();
          ctx.moveTo(px, frontY);
          ctx.lineTo(px, frontY + p.h);
          ctx.stroke();
        }

        // Ön kenar üst ışık çizgisi & dış çizgi
        ctx.strokeStyle = 'rgba(255, 250, 236, 0.42)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(p.x, frontY + 2);
        ctx.lineTo(p.x + p.w, frontY + 2);
        ctx.stroke();

        ctx.strokeStyle = COLORS.outline;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(p.x, frontY);
        ctx.lineTo(p.x + p.w, frontY);
        ctx.stroke();
        continue;
      }

      if (p.oneWay) {
        // Duvar gölgesi & 3D ahşap raf dirsekleri
        ctx.fillStyle = 'rgba(58, 38, 24, 0.16)';
        this.#roundRect(ctx, p.x + 6, p.y + 8, p.w, p.h, 8);
        ctx.fill();

        for (const bx of [p.x + 18, p.x + p.w - 28]) {
          drawBox25D(ctx, {
            x: bx,
            y: p.y + p.h - 2,
            w: 10,
            h: 14,
            depth: 10,
            vpX,
            topColor: COLORS.wood,
            frontColor: COLORS.woodDark,
            sideColor: '#6d4b31',
            outline: COLORS.outline,
            lineWidth: 2.2,
            radius: 2,
          });
        }

        drawBox25D(ctx, {
          x: p.x,
          y: p.y,
          w: p.w,
          h: p.h,
          depth: 16,
          vpX,
          topColor: '#e2b684',
          frontColor: COLORS.wood,
          frontBottomColor: '#b98352',
          sideColor: COLORS.woodDark,
          outline: COLORS.outline,
          lineWidth: 2.8,
          radius: 7,
        });
        continue;
      }

      // Katı 2.5D mutfak tezgahı + gömme dolap kapakları
      drawContactShadow(ctx, p.x + p.w / 2, p.y + p.h, p.w * 0.52, 6.5, 0);

      drawBox25D(ctx, {
        x: p.x,
        y: p.y + 8,
        w: p.w,
        h: p.h - 8,
        depth: 24,
        vpX,
        topColor: '#efe2ce',
        frontColor: COLORS.beige,
        frontBottomColor: '#dac5a9',
        sideColor: '#c9b294',
        outline: COLORS.outline,
        lineWidth: 3,
        radius: 8,
      });

      // Gömme dolap kapak çerçeveleri ve 3D kulplar
      ctx.strokeStyle = 'rgba(74, 53, 37, 0.25)';
      ctx.lineWidth = 2;
      const doorW = (p.w - 30) / 2;
      this.#roundRect(ctx, p.x + 10, p.y + 32, doorW, p.h - 44, 6);
      ctx.stroke();
      this.#roundRect(ctx, p.x + 20 + doorW, p.y + 32, doorW, p.h - 44, 6);
      ctx.stroke();

      for (const kx of [p.x + doorW, p.x + 30 + doorW]) {
        ctx.fillStyle = COLORS.woodDark;
        ctx.strokeStyle = COLORS.outline;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(kx, p.y + 58, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Üst çıkıntılı 3D ahşap tezgah tablası
      drawBox25D(ctx, {
        x: p.x - 4,
        y: p.y,
        w: p.w + 8,
        h: 20,
        depth: 28,
        vpX,
        topColor: '#e7bd8c',
        frontColor: COLORS.wood,
        frontBottomColor: '#b57e4d',
        sideColor: COLORS.woodDark,
        outline: COLORS.outline,
        lineWidth: 3.2,
        radius: 7,
      });
    }
  }

  #drawFrontDoor(ctx, door, elapsed, vpX) {
    const shakeX = door.ringing ? Math.sin((door.ringPhase || elapsed) * 42) * 1.5 : 0;
    const dx = door.x + shakeX;
    const dy = door.y;
    const dw = door.w;
    const dh = door.h;

    ctx.save();
    // Kapı önü hoşgeldin paspası (2.5D zemin düzleminde trapez)
    ctx.fillStyle = '#c47b59';
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dx + 6, 449);
    ctx.lineTo(dx + dw - 6, 449);
    ctx.lineTo(dx + dw + 4, 463);
    ctx.lineTo(dx - 4, 463);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dış kapı kasası (2.5D)
    drawBox25D(ctx, {
      x: dx - 4,
      y: dy - 4,
      w: dw + 8,
      h: dh - 14,
      depth: 10,
      vpX,
      topColor: '#e2b684',
      frontColor: COLORS.woodDark,
      sideColor: '#5c3f27',
      outline: COLORS.outline,
      lineWidth: 2.6,
      radius: 5,
    });

    // Kapı kanadı
    const leafGrad = ctx.createLinearGradient(dx, dy, dx + dw, dy + dh - 16);
    leafGrad.addColorStop(0, '#c28856');
    leafGrad.addColorStop(1, '#9d693e');
    ctx.fillStyle = leafGrad;
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 2.4;
    this.#roundRect(ctx, dx + 3, dy + 3, dw - 6, dh - 20, 3);
    ctx.fill();
    ctx.stroke();

    // Üst & alt kapı göbek panelleri
    const topPanelH = Math.round(dh * 0.28);
    const botPanelY = dy + Math.round(dh * 0.44);
    const botPanelH = Math.round(dh * 0.34);
    ctx.strokeStyle = 'rgba(74, 53, 37, 0.35)';
    ctx.lineWidth = 2;
    this.#roundRect(ctx, dx + 12, dy + 14, dw - 24, topPanelH, 3);
    ctx.stroke();
    this.#roundRect(ctx, dx + 12, botPanelY, dw - 24, botPanelH, 3);
    ctx.stroke();

    // Pirinç kapı dürbünü & kapı kolu
    ctx.fillStyle = COLORS.warmYellow;
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(dx + dw / 2, dy + Math.round(dh * 0.22), 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(dx + dw - 14, dy + Math.round(dh * 0.48), 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Kapı zili düğmesi (sağ kasada)
    const bellX = dx + dw + 7;
    const bellY = dy + Math.round(dh * 0.44);
    ctx.fillStyle = door.ringing ? COLORS.warmYellow : COLORS.cream;
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 1.8;
    this.#roundRect(ctx, bellX - 4, bellY - 6, 8, 12, 3);
    ctx.fill();
    ctx.stroke();

    // Zil çalarken ses dalgaları ve "DİNG-DONG!" etiketi
    if (door.ringing) {
      const p = door.ringPhase || 0;
      for (let i = 0; i < 2; i++) {
        const phase = (p * 1.8 + i * 0.5) % 1;
        const rad = 10 + phase * 32;
        ctx.save();
        ctx.globalAlpha = (1 - phase) * 0.8;
        ctx.strokeStyle = i === 0 ? COLORS.warmYellow : COLORS.terracotta;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(bellX, bellY, rad, -Math.PI * 0.65, Math.PI * 0.65);
        ctx.stroke();
        ctx.restore();
      }

      const bob = Math.sin(p * 16) * 2.5;
      const bx = dx + dw / 2;
      const by = dy - 18 + bob;
      ctx.font = 'bold 11px Nunito, system-ui, sans-serif';
      const tw = ctx.measureText('DİNG-DONG!').width;
      const bw = tw + 16;
      ctx.fillStyle = COLORS.warmYellow;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.2;
      this.#roundRect(ctx, bx - bw / 2, by - 11, bw, 22, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLORS.outline;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('DİNG-DONG!', bx, by + 1);
    }

    ctx.restore();
  }

  #drawBed(ctx, bed, isEscape, elapsed) {
    const sprite = this.assets.get('bed');
    if (sprite) {
      ctx.drawImage(sprite, bed.x, bed.y, bed.w, bed.h);
    } else {
      ctx.save();
      drawContactShadow(ctx, bed.x + bed.w / 2, bed.y + bed.h, bed.w * 0.54, 7, 0);

      // Arka yükseltilmiş peluş yatak duvarı
      const outerGrad = ctx.createLinearGradient(bed.x, bed.y + 4, bed.x, bed.y + bed.h);
      outerGrad.addColorStop(0, COLORS.terracottaLight);
      outerGrad.addColorStop(1, COLORS.terracotta);
      ctx.fillStyle = outerGrad;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 3;
      this.#roundRect(ctx, bed.x, bed.y + 8, bed.w, bed.h - 8, 16);
      ctx.fill();
      ctx.stroke();

      // İç yumuşak krem minder + iç gölge
      ctx.fillStyle = COLORS.cream;
      this.#roundRect(ctx, bed.x + 9, bed.y + 13, bed.w - 18, bed.h - 17, 11);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(74, 53, 37, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bed.x + 16, bed.y + 16);
      ctx.lineTo(bed.x + bed.w - 16, bed.y + 16);
      ctx.stroke();

      // Ön yaka girintisi
      ctx.fillStyle = COLORS.terracottaLight;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.4;
      this.#roundRect(ctx, bed.x + 22, bed.y + bed.h - 11, bed.w - 44, 10, 5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Kaçış aşamasında yatak üstünde zıplayan "BURAYA!" oku
    if (isEscape) {
      const bob = Math.sin(elapsed * 8) * 5;
      const cx = bed.x + bed.w / 2;
      const ay = bed.y - 22 + bob;
      ctx.save();
      ctx.fillStyle = COLORS.warmYellow;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, ay + 14);
      ctx.lineTo(cx - 11, ay);
      ctx.lineTo(cx - 4, ay);
      ctx.lineTo(cx - 4, ay - 12);
      ctx.lineTo(cx + 4, ay - 12);
      ctx.lineTo(cx + 4, ay);
      ctx.lineTo(cx + 11, ay);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  #drawEntity(ctx, entity, elapsed, vpX, platforms, entities) {
    if (entity.type === 'pouf') {
      const sprite = this.assets.get('pouf');
      const shadowY = findSurfaceBelow(
        entity.x,
        entity.w,
        entity.y + entity.h,
        platforms,
        entities,
      );
      drawContactShadow(
        ctx,
        entity.x + entity.w / 2,
        shadowY,
        entity.w * 0.5,
        5.5,
        shadowY - (entity.y + entity.h),
      );
      if (sprite) {
        ctx.drawImage(sprite, entity.x, entity.y, entity.w, entity.h);
        return;
      }

      drawCylinder25D(ctx, {
        x: entity.x,
        y: entity.y,
        w: entity.w,
        h: entity.h,
        depth: 13,
        topColor: '#f3ae92',
        frontColor: COLORS.terracotta,
        sideShadowColor: '#b35537',
        outline: COLORS.outline,
        lineWidth: 2.8,
      });

      // Örgü dikey dikiş şeritleri
      ctx.save();
      ctx.strokeStyle = 'rgba(74, 53, 37, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(entity.x + entity.w * 0.33, entity.y + 12);
      ctx.lineTo(entity.x + entity.w * 0.33, entity.y + entity.h - 5);
      ctx.moveTo(entity.x + entity.w * 0.67, entity.y + 12);
      ctx.lineTo(entity.x + entity.w * 0.67, entity.y + entity.h - 5);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (entity.type === 'robot_vacuum') {
      drawContactShadow(ctx, entity.x + entity.w / 2, entity.y + entity.h, entity.w * 0.52, 4.5, 0);
      const sprite = this.assets.get('robot_vacuum');
      if (sprite) {
        ctx.drawImage(sprite, entity.x, entity.y, entity.w, entity.h);
      } else {
        drawCylinder25D(ctx, {
          x: entity.x,
          y: entity.y,
          w: entity.w,
          h: entity.h,
          depth: 11,
          topColor: '#f5f0e7',
          frontColor: '#667079',
          sideShadowColor: '#434b52',
          outline: COLORS.outline,
          lineWidth: 2.6,
        });

        // Durum LED'i + parlama halesi
        const ledColor = entity.stunTimer > 0 ? COLORS.warmYellow : '#7ec879';
        ctx.save();
        ctx.fillStyle = entity.stunTimer > 0 ? 'rgba(244, 211, 126, 0.45)' : 'rgba(126, 200, 121, 0.42)';
        ctx.beginPath();
        ctx.arc(entity.x + entity.w / 2, entity.y + 6, 7.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = ledColor;
        ctx.beginPath();
        ctx.arc(entity.x + entity.w / 2, entity.y + 6, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Şaşkınlık yıldızları (3D yörünge)
      if (entity.stunTimer > 0) {
        const cx = entity.x + entity.w / 2;
        const cy = entity.y - 12;
        ctx.save();
        for (let i = 0; i < 3; i++) {
          const a = entity.dizzyPhase + (i * Math.PI * 2) / 3;
          const sx = cx + Math.cos(a) * 16;
          const sy = cy + Math.sin(a) * 5;
          ctx.fillStyle = COLORS.warmYellow;
          ctx.strokeStyle = COLORS.outline;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(sx, sy, 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
      return;
    }

    if (entity.type === 'bouncy_couch') {
      const sprite = this.assets.get('bouncy_couch');
      const squash = Math.sin((entity.bounceAnim || 0) * Math.PI) * 9;
      drawContactShadow(ctx, entity.x + entity.w / 2, entity.y + entity.h, entity.w * 0.54, 6, 0);
      if (sprite) {
        ctx.drawImage(
          sprite,
          entity.x - squash * 0.4,
          entity.y + squash,
          entity.w + squash * 0.8,
          entity.h - squash,
        );
        return;
      }

      ctx.save();
      // 4 perspektif ahşap ayak (arka ayaklar daha koyu ve yüksek)
      ctx.fillStyle = '#6d4b31';
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2;
      ctx.fillRect(entity.x + 18, entity.y + entity.h - 14, 10, 9);
      ctx.strokeRect(entity.x + 18, entity.y + entity.h - 14, 10, 9);
      ctx.fillRect(entity.x + entity.w - 28, entity.y + entity.h - 14, 10, 9);
      ctx.strokeRect(entity.x + entity.w - 28, entity.y + entity.h - 14, 10, 9);

      ctx.fillStyle = COLORS.woodDark;
      ctx.lineWidth = 2.4;
      ctx.fillRect(entity.x + 12, entity.y + entity.h - 10, 11, 10);
      ctx.strokeRect(entity.x + 12, entity.y + entity.h - 10, 11, 10);
      ctx.fillRect(entity.x + entity.w - 23, entity.y + entity.h - 10, 11, 10);
      ctx.strokeRect(entity.x + entity.w - 23, entity.y + entity.h - 10, 11, 10);
      ctx.restore();

      // Koltuk 2.5D gövdesi
      drawBox25D(ctx, {
        x: entity.x,
        y: entity.y + 12 + squash * 0.4,
        w: entity.w,
        h: entity.h - 18 - squash * 0.4,
        depth: 18,
        vpX,
        topColor: '#a4c9d9',
        frontColor: COLORS.softBlue,
        frontBottomColor: '#76a0b3',
        sideColor: '#6790a3',
        outline: COLORS.outline,
        lineWidth: 2.8,
        radius: 10,
      });

      // Yaylı 2.5D üst minder
      drawBox25D(ctx, {
        x: entity.x + 6 - squash * 0.4,
        y: entity.y + squash,
        w: entity.w - 12 + squash * 0.8,
        h: 18 - squash * 0.4,
        depth: 16,
        vpX,
        topColor: '#d0e6f0',
        frontColor: COLORS.softBlueLight,
        frontBottomColor: '#9bc0d1',
        sideColor: '#7ea4b5',
        outline: COLORS.outline,
        lineWidth: 2.6,
        radius: 8,
      });

      // Yay oku ipucu
      ctx.save();
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2;
      const cx = entity.x + entity.w / 2;
      const cy = entity.y + 9 + squash;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy + 3);
      ctx.lineTo(cx, cy - 3);
      ctx.lineTo(cx + 8, cy + 3);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (entity.type === 'falling_pillow') {
      const shakeX =
        entity.shakeTimer > 0 ? Math.sin(elapsed * 55) * 4 : 0;
      const px = entity.x + shakeX;
      const shadowY = findSurfaceBelow(
        entity.x,
        entity.w,
        entity.y + entity.h,
        platforms,
        entities,
      );
      drawContactShadow(
        ctx,
        px + entity.w / 2,
        shadowY,
        entity.w * 0.48,
        5,
        shadowY - (entity.y + entity.h),
      );

      const sprite = this.assets.get('pillow');
      if (sprite) {
        ctx.drawImage(sprite, px, entity.y, entity.w, entity.h);
        return;
      }

      const w = entity.w;
      const h = entity.h;
      const py = entity.y;
      const cx = px + w / 2;
      const cy = py + h / 2;

      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      // Alt yan kalınlık (2.5D dolgunluk gölgesi)
      ctx.fillStyle = '#d7be9b';
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(px + 4, py + h - 4);
      ctx.quadraticCurveTo(cx, py + h + 6, px + w - 4, py + h - 4);
      ctx.lineTo(px + w - 2, py + h - 9);
      ctx.quadraticCurveTo(cx, py + h, px + 2, py + h - 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Organik kabarık yastık gövdesi (köşeleri hafif dışa taşan, ortası dolgun siluet)
      const pillowGrad = ctx.createLinearGradient(px, py - 4, px, py + h);
      pillowGrad.addColorStop(0, '#fffdf8');
      pillowGrad.addColorStop(0.55, '#f6e7cf');
      pillowGrad.addColorStop(1, '#e5cba8');

      const tracePillow = (inset = 0) => {
        const x0 = px + inset;
        const y0 = py + inset * 0.7;
        const x1 = px + w - inset;
        const y1 = py + h - inset * 0.7;
        const mx = (x0 + x1) / 2;
        const my = (y0 + y1) / 2;
        const bulgeY = Math.max(4, (y1 - y0) * 0.24);
        const bulgeX = Math.max(3, (x1 - x0) * 0.08);

        ctx.beginPath();
        ctx.moveTo(x0 + 3, y0 + 2);
        ctx.quadraticCurveTo(mx, y0 - bulgeY, x1 - 3, y0 + 2);
        ctx.quadraticCurveTo(x1 + bulgeX, my, x1 - 3, y1 - 2);
        ctx.quadraticCurveTo(mx, y1 + bulgeY * 0.72, x0 + 3, y1 - 2);
        ctx.quadraticCurveTo(x0 - bulgeX, my, x0 + 3, y0 + 2);
        ctx.closePath();
      };

      ctx.fillStyle = pillowGrad;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.6;
      tracePillow(0);
      ctx.fill();
      ctx.stroke();

      // Orta pastel mavi kumaş şeridi (klipsli)
      ctx.save();
      tracePillow(1.5);
      ctx.clip();
      ctx.fillStyle = 'rgba(154, 194, 224, 0.42)';
      ctx.fillRect(px - 6, cy - h * 0.16, w + 12, h * 0.32);
      ctx.strokeStyle = 'rgba(74, 53, 37, 0.25)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px - 6, cy - h * 0.16);
      ctx.lineTo(px + w + 6, cy - h * 0.16);
      ctx.moveTo(px - 6, cy + h * 0.16);
      ctx.lineTo(px + w + 6, cy + h * 0.16);
      ctx.stroke();
      ctx.restore();

      // Üst yumuşak kumaş parlaması & kesikli dikiş biyeleri
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(px + 12, py + 5);
      ctx.quadraticCurveTo(cx, py - 2, px + w - 12, py + 5);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(116, 82, 54, 0.35)';
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 3]);
      tracePillow(5);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Köşe kırışıklık çizgileri & 4 minik püskül/ponpon
      const corners = [
        [px + 3, py + 2, 1, 1],
        [px + w - 3, py + 2, -1, 1],
        [px + w - 3, py + h - 2, -1, -1],
        [px + 3, py + h - 2, 1, -1],
      ];
      for (const [kx, ky, dx, dy] of corners) {
        ctx.strokeStyle = 'rgba(74, 53, 37, 0.38)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(kx + dx * 3, ky + dy * 2);
        ctx.quadraticCurveTo(kx + dx * 8, ky + dy * 6, kx + dx * 12, ky + dy * 7);
        ctx.stroke();

        ctx.fillStyle = COLORS.terracotta;
        ctx.strokeStyle = COLORS.outline;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(kx, ky, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Orta düğme çukuru ve kumaş katı
      ctx.fillStyle = 'rgba(74, 53, 37, 0.16)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 1.5, 5.5, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e07b54';
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
      return;
    }

    if (entity.type === 'creaky_floor') {
      const sprite = this.assets.get('creaky_floor');
      if (sprite) {
        ctx.drawImage(sprite, entity.x, entity.y, entity.w, entity.h);
        return;
      }

      // Gıcırdayan gevşek tahta altı gölgesi & 2.5D kabartma
      ctx.save();
      ctx.fillStyle = 'rgba(58, 38, 24, 0.32)';
      this.#roundRect(ctx, entity.x + 2, entity.y + 3, entity.w, entity.h, 4);
      ctx.fill();
      ctx.restore();

      drawBox25D(ctx, {
        x: entity.x,
        y: entity.y - 2,
        w: entity.w,
        h: entity.h,
        depth: 8,
        vpX,
        topColor: entity.triggered ? '#eb736f' : '#a97a54',
        frontColor: entity.triggered ? COLORS.danger : COLORS.woodDark,
        sideColor: '#5e4028',
        outline: COLORS.outline,
        lineWidth: 2.4,
        radius: 4,
      });

      ctx.save();
      ctx.strokeStyle = COLORS.warmYellow;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(entity.x + 12, entity.y + 1);
      ctx.lineTo(entity.x + 22, entity.y + 5);
      ctx.lineTo(entity.x + 32, entity.y + 1);
      ctx.moveTo(entity.x + entity.w - 28, entity.y + 1);
      ctx.lineTo(entity.x + entity.w - 18, entity.y + 5);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (entity.type === 'grumpy_cat') {
      const shadowY = findSurfaceBelow(
        entity.x,
        entity.w,
        entity.y + entity.h,
        platforms,
        entities,
      );
      drawContactShadow(
        ctx,
        entity.x + entity.w / 2,
        shadowY,
        26,
        5.5,
        shadowY - (entity.y + entity.h),
      );
      drawEko(ctx, entity, { assets: this.assets, elapsed, showShadow: false });
      return;
    }

    if (entity.type === 'seyhan_guard') {
      drawSeyhan(ctx, entity, { assets: this.assets, elapsed });
      return;
    }

    if (entity.type === 'pressure_pad') {
      const pressOffset = entity.pressed ? 4 : 0;
      drawBox25D(ctx, {
        x: entity.x,
        y: entity.y + 4,
        w: entity.w,
        h: entity.h - 2,
        depth: 10,
        vpX,
        topColor: '#a67b56',
        frontColor: COLORS.woodDark,
        sideColor: '#5c3f27',
        outline: COLORS.outline,
        lineWidth: 2.4,
        radius: 4,
      });

      drawBox25D(ctx, {
        x: entity.x + 4,
        y: entity.y + pressOffset,
        w: entity.w - 8,
        h: entity.h - 2,
        depth: 8,
        vpX,
        topColor: entity.pressed ? '#fae49c' : '#eb9475',
        frontColor: entity.pressed ? COLORS.warmYellow : COLORS.terracotta,
        sideColor: entity.pressed ? '#d1ab47' : '#ab4f32',
        outline: COLORS.outline,
        lineWidth: 2.2,
        radius: 4,
      });
      return;
    }

    if (entity.type === 'gate') {
      drawContactShadow(ctx, entity.x + entity.w / 2, entity.y + entity.h, entity.w * 0.65, 5, 0);
      drawBox25D(ctx, {
        x: entity.x,
        y: entity.y,
        w: entity.w,
        h: entity.h,
        depth: 12,
        vpX,
        topColor: '#e2b684',
        frontColor: COLORS.wood,
        frontBottomColor: '#b37d4d',
        sideColor: COLORS.woodDark,
        outline: COLORS.outline,
        lineWidth: 2.8,
        radius: 5,
      });

      ctx.save();
      ctx.strokeStyle = 'rgba(74, 53, 37, 0.35)';
      ctx.lineWidth = 2;
      for (let gy = entity.y + 18; gy < entity.y + entity.h - 10; gy += 22) {
        ctx.beginPath();
        ctx.moveTo(entity.x + 3, gy);
        ctx.lineTo(entity.x + entity.w - 3, gy);
        ctx.stroke();
      }

      ctx.fillStyle = entity.isOpen ? '#7ec879' : COLORS.danger;
      ctx.beginPath();
      ctx.arc(entity.x + entity.w / 2, entity.y + entity.h / 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (entity.type === 'moving_platform') {
      ctx.save();
      // Arka duvar ray çizgisi & uç pimleri
      ctx.strokeStyle = 'rgba(74, 53, 37, 0.18)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(entity.startX + entity.w / 2, entity.startY + entity.h / 2);
      ctx.lineTo(entity.endX + entity.w / 2, entity.endY + entity.h / 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = COLORS.woodDark;
      ctx.beginPath();
      ctx.arc(entity.startX + entity.w / 2, entity.startY + entity.h / 2, 4, 0, Math.PI * 2);
      ctx.arc(entity.endX + entity.w / 2, entity.endY + entity.h / 2, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(58, 38, 24, 0.16)';
      this.#roundRect(ctx, entity.x + 6, entity.y + 8, entity.w, entity.h, 8);
      ctx.fill();
      ctx.restore();

      drawBox25D(ctx, {
        x: entity.x,
        y: entity.y,
        w: entity.w,
        h: entity.h,
        depth: 16,
        vpX,
        topColor: '#b8d7e5',
        frontColor: COLORS.softBlue,
        frontBottomColor: '#76a0b3',
        sideColor: '#6790a3',
        outline: COLORS.outline,
        lineWidth: 2.8,
        radius: 7,
      });
      return;
    }

    if (entity.type === 'timed_switch') {
      drawBox25D(ctx, {
        x: entity.x,
        y: entity.y + 5,
        w: entity.w,
        h: entity.h - 3,
        depth: 10,
        vpX,
        topColor: '#a67b56',
        frontColor: COLORS.woodDark,
        sideColor: '#5c3f27',
        outline: COLORS.outline,
        lineWidth: 2.4,
        radius: 4,
      });

      const pressOff = entity.pressed ? 3 : 0;
      drawBox25D(ctx, {
        x: entity.x + 4,
        y: entity.y + pressOff,
        w: entity.w - 8,
        h: entity.h - 4,
        depth: 8,
        vpX,
        topColor: entity.pressed ? '#fae49c' : '#b7d4ae',
        frontColor: entity.pressed ? COLORS.warmYellow : COLORS.sage,
        sideColor: entity.pressed ? '#d1ab47' : '#73916b',
        outline: COLORS.outline,
        lineWidth: 2.2,
        radius: 4,
      });

      if (entity.pressed && entity.duration > 0) {
        ctx.save();
        const ratio = Math.max(0, entity.timer / entity.duration);
        ctx.fillStyle = COLORS.cream;
        ctx.fillRect(entity.x, entity.y - 12, entity.w, 5);
        ctx.fillStyle = ratio < 0.3 ? COLORS.danger : COLORS.warmYellow;
        ctx.fillRect(entity.x, entity.y - 12, entity.w * ratio, 5);
        ctx.strokeStyle = COLORS.outline;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(entity.x, entity.y - 12, entity.w, 5);
        ctx.restore();
      }
      return;
    }

    if (entity.type === 'crumble_shelf') {
      ctx.save();
      if (entity.state === 'gone') {
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(74, 53, 37, 0.32)';
        ctx.lineWidth = 2;
        this.#roundRect(ctx, entity.x, entity.y, entity.w, entity.h, 6);
        ctx.stroke();
        ctx.restore();
        return;
      }
      ctx.restore();

      const shakeX =
        entity.state === 'shaking' ? Math.sin(elapsed * 65) * 3.5 : 0;
      drawBox25D(ctx, {
        x: entity.x + shakeX,
        y: entity.y,
        w: entity.w,
        h: entity.h,
        depth: 14,
        vpX,
        topColor: entity.state === 'shaking' ? '#eba883' : '#e2b684',
        frontColor: entity.state === 'shaking' ? '#d98a5f' : COLORS.wood,
        sideColor: COLORS.woodDark,
        outline: COLORS.outline,
        lineWidth: 2.6,
        radius: 6,
      });

      ctx.save();
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(entity.x + shakeX + entity.w * 0.42, entity.y + 2);
      ctx.lineTo(entity.x + shakeX + entity.w * 0.48, entity.y + 9);
      ctx.lineTo(entity.x + shakeX + entity.w * 0.44, entity.y + entity.h - 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  #drawLoot(ctx, loot, elapsed) {
    const bob = Math.sin(elapsed * 3.5 + (loot.bobPhase || 0)) * 3.5;
    const cx = loot.x + loot.w / 2;
    const cy = loot.y + loot.h / 2 + bob;

    drawContactShadow(
      ctx,
      cx,
      loot.y + loot.h + 4,
      14,
      3.8,
      Math.max(0, 8 - bob),
    );

    const spriteKey =
      loot.kind === 'cookie'
        ? 'cookie_plate'
        : loot.kind === 'sock'
          ? 'sock'
          : 'treat_jar';
    const sprite = this.assets.get(spriteKey);
    if (sprite) {
      ctx.drawImage(sprite, loot.x, loot.y + bob, loot.w, loot.h);
      return;
    }

    ctx.save();
    // Hafif altın parıltı halesi
    ctx.fillStyle = 'rgba(244, 211, 126, 0.34)';
    ctx.beginPath();
    ctx.arc(cx, cy, loot.w * 0.68, 0, Math.PI * 2);
    ctx.fill();

    if (loot.kind === 'cookie') {
      // Tabak
      ctx.fillStyle = COLORS.cream;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 8, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Kurabiyeler
      const cookies = [
        { x: cx - 7, y: cy + 2 },
        { x: cx + 7, y: cy + 3 },
        { x: cx, y: cy - 4 },
      ];
      for (const c of cookies) {
        ctx.fillStyle = '#d49a5a';
        ctx.beginPath();
        ctx.arc(c.x, c.y, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Çikolata parçaları
        ctx.fillStyle = COLORS.outline;
        ctx.beginPath();
        ctx.arc(c.x - 2.5, c.y - 1.5, 1.3, 0, Math.PI * 2);
        ctx.arc(c.x + 2.5, c.y + 1, 1.3, 0, Math.PI * 2);
        ctx.arc(c.x, c.y + 3, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (loot.kind === 'sock') {
      // Çizgili kayıp çorap
      ctx.translate(cx, cy);
      ctx.rotate(-0.2);
      ctx.fillStyle = COLORS.softBlue;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-6, -13);
      ctx.lineTo(5, -13);
      ctx.lineTo(5, 3);
      ctx.quadraticCurveTo(13, 5, 13, 10);
      ctx.quadraticCurveTo(13, 15, 4, 15);
      ctx.lineTo(-5, 11);
      ctx.quadraticCurveTo(-8, 9, -6, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Beyaz çizgi
      ctx.fillStyle = COLORS.cream;
      ctx.fillRect(-5, -8, 9, 4);
    } else if (loot.kind === 'treat') {
      // Ödül maması kavanozu
      ctx.fillStyle = '#fff9ee';
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.6;
      this.#roundRect(ctx, cx - 13, cy - 11, 26, 26, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLORS.terracotta;
      this.#roundRect(ctx, cx - 15, cy - 16, 30, 7, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLORS.warmYellow;
      this.#roundRect(ctx, cx - 8, cy - 1, 16, 10, 4);
      ctx.fill();
    } else if (loot.kind === 'slipper') {
      // Sude'nin sevimli pembe ev terliği
      ctx.fillStyle = '#f2a7b3';
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 15, 7.5, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f7c6ce';
      ctx.beginPath();
      ctx.ellipse(cx + 4, cy + 1, 9, 6.5, -0.1, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (loot.kind === 'ball') {
      // Tenis topu
      ctx.fillStyle = '#c8e05a';
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx - 5, cy, 8, -0.7, 0.7);
      ctx.stroke();
    } else if (loot.kind === 'cake') {
      // Doğum günü pastası & yanan mum
      ctx.fillStyle = COLORS.cream;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.5;
      this.#roundRect(ctx, cx - 16, cy - 2, 32, 16, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f2a7b3';
      this.#roundRect(ctx, cx - 17, cy - 6, 34, 8, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = COLORS.softBlue;
      ctx.fillRect(cx - 2, cy - 16, 4, 10);
      ctx.strokeRect(cx - 2, cy - 16, 4, 10);
      ctx.fillStyle = COLORS.warmYellow;
      ctx.beginPath();
      ctx.arc(cx, cy - 19, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (loot.kind === 'cheese') {
      // Kaşar peyniri dilimi
      ctx.fillStyle = '#f6cf65';
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - 15, cy + 8);
      ctx.lineTo(cx + 15, cy + 8);
      ctx.lineTo(cx + 10, cy - 10);
      ctx.lineTo(cx - 12, cy - 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.arc(cx - 4, cy + 2, 2.5, 0, Math.PI * 2);
      ctx.arc(cx + 5, cy, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (loot.kind === 'borek') {
      // Çıtır kol böreği / su böreği
      ctx.fillStyle = '#e5a95c';
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.4;
      this.#roundRect(ctx, cx - 16, cy - 7, 32, 16, 6);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#b97732';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 3);
      ctx.quadraticCurveTo(cx, cy + 3, cx + 10, cy - 3);
      ctx.stroke();
    } else if (loot.kind === 'meatball') {
      // Anne köftesi tabağı
      ctx.fillStyle = COLORS.cream;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 7, 18, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (const [mx, my] of [[cx - 6, cy + 2], [cx + 6, cy + 3], [cx, cy - 3]]) {
        ctx.fillStyle = '#8b4d32';
        ctx.beginPath();
        ctx.ellipse(mx, my, 6.5, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (loot.kind === 'pizza') {
      // Dilim pizza
      ctx.fillStyle = '#f4cb68';
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - 13, cy - 11);
      ctx.lineTo(cx + 13, cy - 11);
      ctx.lineTo(cx, cy + 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d98a4e';
      this.#roundRect(ctx, cx - 14, cy - 14, 28, 6, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c84b3c';
      ctx.beginPath();
      ctx.arc(cx - 3, cy - 2, 2.6, 0, Math.PI * 2);
      ctx.arc(cx + 4, cy + 2, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Altın kemik ödülü (bone_treat)
      ctx.fillStyle = COLORS.warmYellow;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(cx - 10, cy - 4, 20, 8, 4);
      ctx.fill();
      ctx.stroke();
      const ends = [
        [cx - 10, cy - 4],
        [cx - 10, cy + 4],
        [cx + 10, cy - 4],
        [cx + 10, cy + 4],
      ];
      for (const [ex, ey] of ends) {
        ctx.beginPath();
        ctx.arc(ex, ey, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  #drawParticles(ctx, particles) {
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.9;
      if (p.kind === 'confetti') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.scale(1, Math.max(0.25, Math.abs(Math.cos((p.rot || 0) * 2))));
        ctx.fillStyle = p.color;
        ctx.strokeStyle = COLORS.outline;
        ctx.lineWidth = 1.2;
        ctx.fillRect(-p.radius, -p.radius * 0.55, p.radius * 2, p.radius * 1.1);
        ctx.strokeRect(-p.radius, -p.radius * 0.55, p.radius * 2, p.radius * 1.1);
        ctx.restore();
        continue;
      }
      ctx.fillStyle = p.kind === 'sparkle' ? p.color : COLORS.beige;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * (0.6 + alpha * 0.4), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  #drawBarkWaves(ctx, barkWaves) {
    for (const w of barkWaves) {
      const alpha = Math.max(0, w.life / w.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.65;
      ctx.strokeStyle = COLORS.terracotta;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(w.x, w.y, w.radius, w.radius * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.35;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(w.x, w.y, w.radius * 0.68, w.radius * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  #drawForegroundParallax(ctx, elapsed) {
    const fgShift = this.camParallax * 26;
    ctx.save();

    // Sol ve sağ alt köşede yumuşak odak dışı ön plan silüetleri (oyun alanını kapatmaz)
    ctx.fillStyle = 'rgba(74, 53, 37, 0.09)';
    ctx.beginPath();
    ctx.ellipse(-6 + fgShift, WORLD_HEIGHT + 8, 54, 28, -0.2, 0, Math.PI * 2);
    ctx.ellipse(WORLD_WIDTH + 6 + fgShift, WORLD_HEIGHT + 8, 54, 28, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Ön plan bokeh ışık tozları
    ctx.fillStyle = 'rgba(255, 248, 224, 0.32)';
    for (let i = 0; i < 3; i++) {
      const bx = 180 + i * 310 + fgShift * 1.2 + Math.sin(elapsed * 0.7 + i * 2) * 14;
      const by = 498 + Math.cos(elapsed * 0.8 + i) * 6;
      ctx.beginPath();
      ctx.arc(bx, by, 5 + i * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  #drawEscapeVignette(ctx, elapsed, escapeTimer) {
    const speed = escapeTimer < 4 ? 8 : 4.5;
    const pulse = 0.22 + (Math.sin(elapsed * speed) * 0.5 + 0.5) * 0.26;
    const grad = ctx.createRadialGradient(
      WORLD_WIDTH / 2,
      WORLD_HEIGHT / 2,
      WORLD_HEIGHT * 0.34,
      WORLD_WIDTH / 2,
      WORLD_HEIGHT / 2,
      WORLD_WIDTH * 0.62,
    );
    grad.addColorStop(0, 'rgba(217, 83, 79, 0)');
    grad.addColorStop(1, `rgba(217, 83, 79, ${pulse.toFixed(3)})`);

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  }

  #drawSudeInScene(ctx, state) {
    const elapsed = state.elapsed || 0;
    const floorY = 466;
    const character = state.activeCatcher || 'sude';

    if (state.state === GAME_STATES.MENU) {
      drawSude(
        ctx,
        { x: 825, y: floorY, facing: -1, mood: 'wave', character: 'sude', animTime: elapsed },
        { assets: this.assets, renderScale: 1.2 },
      );
    } else if (state.seyhanPursuit) {
      drawSude(
        ctx,
        {
          x: state.seyhanPursuit.x,
          y: floorY,
          facing: state.seyhanPursuit.facing,
          mood: 'door_chase',
          character: 'seyhan',
          urgent: true,
          animTime: elapsed,
        },
        { assets: this.assets, renderScale: 1.15 },
      );
    } else if (state.state === GAME_STATES.PLAYING && state.sudeInvestigating) {
      drawSude(
        ctx,
        {
          x: state.sudeX ?? WORLD_WIDTH + 34,
          y: floorY,
          facing: state.sudeReturning ? 1 : -1,
          mood: state.sudeReturning
            ? 'bed_sleep_return'
            : state.sudeArrivalReason === 'time'
              ? 'home'
              : 'check',
          character,
          animTime: elapsed,
        },
        { assets: this.assets, renderScale: 1.15 },
      );
    } else if (
      state.state === GAME_STATES.PLAYING &&
      !state.sudeInvestigating &&
      state.doorVisitor
    ) {
      const visitor = state.doorVisitor;
      const facing = visitor.facing === 1 ? 1 : -1;
      if (visitor.state !== 'chasing') {
        const range = visitor.visionRange ?? 230;
        const tipX = visitor.x + facing * range;
        const coneGrad = ctx.createLinearGradient(visitor.x, floorY - 54, tipX, floorY);
        coneGrad.addColorStop(0, 'rgba(255, 224, 130, 0.28)');
        coneGrad.addColorStop(1, 'rgba(255, 224, 130, 0.03)');
        ctx.save();
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(visitor.x + facing * 12, floorY - 96);
        ctx.lineTo(tipX, 358);
        ctx.lineTo(tipX, floorY);
        ctx.lineTo(visitor.x + facing * 10, floorY);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      const mood =
        visitor.state === 'to_door'
          ? 'door_walk'
          : visitor.state === 'checking'
            ? 'door_check'
            : visitor.state === 'returning'
              ? visitor.returnReason === 'sleeping'
                ? 'bed_sleep_return'
                : 'door_return'
              : 'door_chase';
      drawSude(
        ctx,
        {
          x: visitor.x,
          y: floorY,
          facing,
          mood,
          character: visitor.character || character,
          urgent: visitor.state === 'chasing',
          animTime: elapsed,
        },
        { assets: this.assets, renderScale: 1.15 },
      );
    } else if (state.state === GAME_STATES.ESCAPE) {
      const sudeX = state.sudeX ?? WORLD_WIDTH + 34;
      drawSude(
        ctx,
        {
          x: sudeX,
          y: floorY,
          facing: state.sudeFacing ?? -1,
          mood: state.sudeWaitingUnderLily ? 'peek' : 'walk',
          character,
          urgent: (state.escapeTimer ?? 10) <= 3.5,
          animTime: elapsed,
        },
        { assets: this.assets, renderScale: 1.15 },
      );
    } else if (state.state === GAME_STATES.WON && state.bed) {
      drawSude(
        ctx,
        {
          x: state.bed.x + state.bed.w + 68,
          y: floorY,
          facing: -1,
          mood: 'happy',
          character,
          animTime: elapsed,
        },
        { assets: this.assets, renderScale: 1.15 },
      );
    } else if (state.state === GAME_STATES.CAUGHT && state.lily && state.sudeCaughtHold) {
      const sudeX = Math.min(
        WORLD_WIDTH - 48,
        Math.max(100, state.sudeX ?? state.lily.x + 60),
      );
      const facing = state.sudeCaughtHold
        ? -1
        : state.lily.x + state.lily.w / 2 < sudeX
          ? -1
          : 1;
      drawSude(
        ctx,
        {
          x: sudeX,
          y: floorY,
          facing,
          mood: 'caught',
          character,
          caughtHold: Boolean(state.sudeCaughtHold),
          caughtElapsed: state.caughtElapsed || 0,
          lilyOutfit: state.lily.outfit,
          animTime: elapsed,
        },
        { assets: this.assets, renderScale: 1.15 },
      );

      if (
        state.sudeCaughtHold &&
        !hasCatcherHoldSprite(this.assets, character, state.lily.outfit)
      ) {
        const heldX = sudeX + facing * 26;
        const heldY = floorY - 72;
        const hasSock = Boolean(
          (state.bonus?.collected && state.bonus?.kind === 'sock') ||
            (state.target?.collected && state.target?.kind === 'sock'),
        );
        const heldLily = {
          ...state.lily,
          x: heldX - state.lily.w / 2,
          y: heldY - state.lily.h,
          facing,
          animState: 'sad',
          animTime: elapsed,
        };
        drawLily(ctx, heldLily, {
          assets: this.assets,
          renderScale: 1.1,
          showShadow: false,
          hasSock,
          sad: true,
        });

        // Sude'nin Lily'yi tutan elleri
        ctx.save();
        ctx.fillStyle = '#f0c4a6';
        ctx.strokeStyle = COLORS.outline;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(heldX - 8, heldY - 12, 6.2, 4.2, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(heldX + 8, heldY - 10, 6.2, 4.2, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  #roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
