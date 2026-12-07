import { COLORS, GAME_STATES, WORLD_HEIGHT, WORLD_WIDTH } from './constants.js';
import { drawEko } from './ekoModel.js';
import { drawLily } from './lilyModel.js';
import { drawSude } from './sudeModel.js';

/**
 * Cozy 2D illüstrasyon çizicisi.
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
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    this.#drawBackground(ctx, state.roomTheme || 'kitchen', state.elapsed || 0);
    this.#drawPlatforms(ctx, state.platforms || []);

    if (state.bed) {
      this.#drawBed(ctx, state.bed, state.state === GAME_STATES.ESCAPE, state.elapsed || 0);
    }

    for (const entity of state.entities || []) {
      this.#drawEntity(ctx, entity, state.elapsed || 0);
    }

    if (state.bonus && !state.bonus.collected) {
      this.#drawLoot(ctx, state.bonus, state.elapsed || 0);
    }
    if (state.target && !state.target.collected) {
      this.#drawLoot(ctx, state.target, state.elapsed || 0);
    }

    this.#drawBarkWaves(ctx, state.barkWaves || []);
    this.#drawParticles(ctx, state.particles || []);

    if (state.lily) {
      drawLily(ctx, state.lily, {
        assets: this.assets,
        renderScale: 1.15,
      });
    }

    this.#drawSudeInScene(ctx, state);

    if (state.state === GAME_STATES.ESCAPE) {
      this.#drawEscapeVignette(
        ctx,
        state.elapsed || 0,
        state.escapeTimer ?? 10,
      );
    }

    ctx.restore();
  }

  #drawBackground(ctx, roomTheme, elapsed) {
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

    // Sıcak krem duvar
    ctx.fillStyle = COLORS.cream;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Alt lambri
    ctx.fillStyle = COLORS.beige;
    ctx.fillRect(0, WORLD_HEIGHT - 160, WORLD_WIDTH, 86);
    ctx.strokeStyle = 'rgba(74, 53, 37, 0.14)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, WORLD_HEIGHT - 160);
    ctx.lineTo(WORLD_WIDTH, WORLD_HEIGHT - 160);
    ctx.stroke();

    // Oda temasına özel duvar detayları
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
      // Salon duvar çerçevesi ve sıcak halı şeridi
      ctx.fillStyle = '#fff9ee';
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 3;
      this.#roundRect(ctx, 430, 74, 110, 78, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLORS.sage;
      ctx.beginPath();
      ctx.arc(485, 118, 20, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = COLORS.terracottaLight;
      ctx.beginPath();
      ctx.arc(465, 98, 9, 0, Math.PI * 2);
      ctx.fill();

      // Zemin halısı
      ctx.fillStyle = 'rgba(143, 184, 202, 0.28)';
      ctx.fillRect(210, WORLD_HEIGHT - 74, 480, 12);
    } else if (roomTheme === 'bedroom') {
      // Yatak odası ay-yıldız tablosu ve sıcak halı
      ctx.fillStyle = '#2f3d56';
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 3;
      this.#roundRect(ctx, 455, 76, 86, 86, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLORS.warmYellow;
      ctx.beginPath();
      ctx.arc(495, 115, 16, 0.4, Math.PI * 1.6);
      ctx.fill();

      ctx.fillStyle = 'rgba(217, 115, 82, 0.22)';
      ctx.fillRect(155, WORLD_HEIGHT - 74, 540, 12);
    } else if (roomTheme === 'balcony') {
      // Balkon gökyüzü arka planı, bulutlar ve ahşap korkuluk
      ctx.fillStyle = '#d9ecf4';
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT - 74);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(210, 95, 26, 0, Math.PI * 2);
      ctx.arc(240, 90, 32, 0, Math.PI * 2);
      ctx.arc(272, 96, 24, 0, Math.PI * 2);
      ctx.arc(640, 115, 24, 0, Math.PI * 2);
      ctx.arc(670, 110, 30, 0, Math.PI * 2);
      ctx.arc(700, 118, 22, 0, Math.PI * 2);
      ctx.fill();

      // Korkuluk yatay & dikey çıtalar
      ctx.strokeStyle = 'rgba(74, 53, 37, 0.24)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 330);
      ctx.lineTo(WORLD_WIDTH, 330);
      for (let rx = 40; rx < WORLD_WIDTH; rx += 70) {
        ctx.moveTo(rx, 330);
        ctx.lineTo(rx, WORLD_HEIGHT - 74);
      }
      ctx.stroke();
    } else if (roomTheme === 'bathroom') {
      // Banyo pastel nane-mavi fayanslar ve yuvarlak ayna
      ctx.fillStyle = '#e5f1ef';
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT - 74);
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
        ctx.moveTo(0, by);
        ctx.lineTo(WORLD_WIDTH, by);
        ctx.stroke();
      }

      // Yuvarlak ayna
      ctx.fillStyle = '#d9ecf4';
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(795, 130, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (roomTheme === 'study') {
      // Çalışma odası renkli kitaplık sırtları
      ctx.fillStyle = '#f9efe0';
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT - 74);
      const bookColors = ['#d97352', '#8fb8ca', '#9ab892', '#f4d37e', '#c88d55'];
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = bookColors[i % bookColors.length];
        this.#roundRect(ctx, 430 + i * 18, 96, 15, 46, 3);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = COLORS.wood;
      this.#roundRect(ctx, 420, 142, 128, 12, 5);
      ctx.fill();
      ctx.stroke();
    } else if (roomTheme === 'laundry') {
      // Çamaşır odası ip ve asılı çoraplar
      ctx.fillStyle = '#eef4f7';
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT - 74);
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
      // Kiler sıcak ahşap raflar & kavanozlar
      ctx.fillStyle = '#f8eedf';
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT - 74);
      ctx.fillStyle = COLORS.wood;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.5;
      this.#roundRect(ctx, 430, 118, 150, 12, 5);
      ctx.fill();
      ctx.stroke();
      for (let jx = 448; jx <= 545; jx += 34) {
        ctx.fillStyle = '#fff9ee';
        this.#roundRect(ctx, jx, 86, 22, 32, 5);
        ctx.fill();
        ctx.stroke();
      }
    } else if (roomTheme === 'attic') {
      // Tavan arası üçgen çatı kirişi & loş sıcak ton
      ctx.fillStyle = '#efe0cb';
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT - 74);
      ctx.strokeStyle = 'rgba(74, 53, 37, 0.22)';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(0, 140);
      ctx.lineTo(WORLD_WIDTH / 2, 0);
      ctx.lineTo(WORLD_WIDTH, 140);
      ctx.stroke();
    } else if (roomTheme === 'grand_hall') {
      // Büyük final salonu: parti bayrakları ve sıcak ışık
      ctx.fillStyle = '#fdf3e3';
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT - 74);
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

    // Cozy pencere
    const winX = 110;
    const winY = 66;
    const winW = 155;
    const winH = 142;
    ctx.fillStyle = '#d9ecf4';
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 3.5;
    this.#roundRect(ctx, winX, winY, winW, winH, 12);
    ctx.fill();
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

    // Dekoratif duvar rafı ve saksı bitki
    ctx.fillStyle = COLORS.wood;
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 2.8;
    this.#roundRect(ctx, 390, 128, 145, 14, 6);
    ctx.fill();
    ctx.stroke();

    // Saksı
    ctx.fillStyle = COLORS.terracotta;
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

    // Kavanoz
    ctx.fillStyle = '#fff9ee';
    this.#roundRect(ctx, 478, 96, 26, 32, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.woodDark;
    this.#roundRect(ctx, 476, 91, 30, 7, 3);
    ctx.fill();
    ctx.stroke();

    // Pencereden süzülen eğik gün ışığı huzmeleri
    ctx.fillStyle = COLORS.sunlight;
    ctx.beginPath();
    ctx.moveTo(winX + 12, winY + 12);
    ctx.lineTo(winX + winW - 12, winY + 12);
    ctx.lineTo(winX + winW + 175, WORLD_HEIGHT - 74);
    ctx.lineTo(winX + 120, WORLD_HEIGHT - 74);
    ctx.closePath();
    ctx.fill();

    // Işık içinde süzülen minik toz zerreleri
    ctx.fillStyle = 'rgba(255, 250, 232, 0.7)';
    for (let i = 0; i < 6; i++) {
      const mx = 210 + i * 38 + Math.sin(elapsed * 0.9 + i) * 10;
      const my = 140 + ((i * 53 + elapsed * 12) % 270);
      ctx.beginPath();
      ctx.arc(mx, my, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  #drawPlatforms(ctx, platforms) {
    for (const p of platforms) {
      if (p.kind === 'floor') {
        ctx.fillStyle = COLORS.wood;
        ctx.fillRect(p.x, p.y, p.w, p.h);

        ctx.strokeStyle = 'rgba(74, 53, 37, 0.18)';
        ctx.lineWidth = 2;
        for (let px = 80; px < WORLD_WIDTH; px += 120) {
          ctx.beginPath();
          ctx.moveTo(px, p.y);
          ctx.lineTo(px, p.y + p.h);
          ctx.stroke();
        }

        ctx.strokeStyle = COLORS.outline;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.w, p.y);
        ctx.stroke();
        continue;
      }

      if (p.oneWay) {
        ctx.fillStyle = COLORS.shadow;
        this.#roundRect(ctx, p.x + 4, p.y + 6, p.w, p.h, 8);
        ctx.fill();

        ctx.fillStyle = COLORS.woodDark;
        ctx.strokeStyle = COLORS.outline;
        ctx.lineWidth = 2.5;
        ctx.fillRect(p.x + 18, p.y + p.h - 2, 10, 14);
        ctx.strokeRect(p.x + 18, p.y + p.h - 2, 10, 14);
        ctx.fillRect(p.x + p.w - 28, p.y + p.h - 2, 10, 14);
        ctx.strokeRect(p.x + p.w - 28, p.y + p.h - 2, 10, 14);

        ctx.fillStyle = COLORS.wood;
        ctx.strokeStyle = COLORS.outline;
        ctx.lineWidth = 3;
        this.#roundRect(ctx, p.x, p.y, p.w, p.h, 8);
        ctx.fill();
        ctx.stroke();
        continue;
      }

      // Katı mutfak tezgahı + dolap kapakları
      ctx.fillStyle = COLORS.shadow;
      this.#roundRect(ctx, p.x + 6, p.y + 6, p.w, p.h, 10);
      ctx.fill();

      ctx.fillStyle = COLORS.beige;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 3.5;
      this.#roundRect(ctx, p.x, p.y, p.w, p.h, 10);
      ctx.fill();
      ctx.stroke();

      // Dolap kapak çizgileri ve kulplar
      ctx.strokeStyle = 'rgba(74, 53, 37, 0.25)';
      ctx.lineWidth = 2;
      const doorW = (p.w - 30) / 2;
      this.#roundRect(ctx, p.x + 10, p.y + 32, doorW, p.h - 44, 6);
      ctx.stroke();
      this.#roundRect(ctx, p.x + 20 + doorW, p.y + 32, doorW, p.h - 44, 6);
      ctx.stroke();

      ctx.fillStyle = COLORS.woodDark;
      ctx.beginPath();
      ctx.arc(p.x + doorW, p.y + 58, 4, 0, Math.PI * 2);
      ctx.arc(p.x + 30 + doorW, p.y + 58, 4, 0, Math.PI * 2);
      ctx.fill();

      // Üst ahşap tezgah tablası
      ctx.fillStyle = COLORS.wood;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 3.5;
      this.#roundRect(ctx, p.x - 4, p.y, p.w + 8, 22, 8);
      ctx.fill();
      ctx.stroke();
    }
  }

  #drawBed(ctx, bed, isEscape, elapsed) {
    const sprite = this.assets.get('bed');
    if (sprite) {
      ctx.drawImage(sprite, bed.x, bed.y, bed.w, bed.h);
    } else {
      ctx.save();
      ctx.fillStyle = COLORS.shadow;
      ctx.beginPath();
      ctx.ellipse(bed.x + bed.w / 2, bed.y + bed.h, bed.w * 0.52, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dış terakota kenarlık
      ctx.fillStyle = COLORS.terracotta;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 3;
      this.#roundRect(ctx, bed.x, bed.y + 10, bed.w, bed.h - 10, 16);
      ctx.fill();
      ctx.stroke();

      // İç yumuşak krem minder
      ctx.fillStyle = COLORS.cream;
      this.#roundRect(ctx, bed.x + 10, bed.y + 16, bed.w - 20, bed.h - 20, 10);
      ctx.fill();
      ctx.stroke();

      // Ön yaka girintisi
      ctx.fillStyle = COLORS.terracottaLight;
      this.#roundRect(ctx, bed.x + 22, bed.y + bed.h - 12, bed.w - 44, 10, 5);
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

  #drawEntity(ctx, entity, elapsed) {
    if (entity.type === 'pouf') {
      const sprite = this.assets.get('pouf');
      if (sprite) {
        ctx.drawImage(sprite, entity.x, entity.y, entity.w, entity.h);
        return;
      }
      ctx.save();
      ctx.fillStyle = COLORS.shadow;
      ctx.beginPath();
      ctx.ellipse(
        entity.x + entity.w / 2,
        entity.y + entity.h,
        entity.w * 0.48,
        5,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();

      ctx.fillStyle = COLORS.terracotta;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 3;
      this.#roundRect(ctx, entity.x, entity.y, entity.w, entity.h, 16);
      ctx.fill();
      ctx.stroke();

      // Üst parlama & örgü dikişleri
      ctx.fillStyle = COLORS.terracottaLight;
      this.#roundRect(ctx, entity.x + 6, entity.y + 4, entity.w - 12, 12, 8);
      ctx.fill();

      ctx.strokeStyle = 'rgba(74, 53, 37, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(entity.x + entity.w * 0.33, entity.y + 4);
      ctx.lineTo(entity.x + entity.w * 0.33, entity.y + entity.h - 4);
      ctx.moveTo(entity.x + entity.w * 0.67, entity.y + 4);
      ctx.lineTo(entity.x + entity.w * 0.67, entity.y + entity.h - 4);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (entity.type === 'robot_vacuum') {
      const sprite = this.assets.get('robot_vacuum');
      if (sprite) {
        ctx.drawImage(sprite, entity.x, entity.y, entity.w, entity.h);
      } else {
        ctx.save();
        ctx.fillStyle = COLORS.shadow;
        ctx.beginPath();
        ctx.ellipse(
          entity.x + entity.w / 2,
          entity.y + entity.h,
          entity.w * 0.5,
          4,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();

        // Gövde
        ctx.fillStyle = '#5a636b';
        ctx.strokeStyle = COLORS.outline;
        ctx.lineWidth = 2.8;
        this.#roundRect(ctx, entity.x, entity.y + 5, entity.w, entity.h - 5, 10);
        ctx.fill();
        ctx.stroke();

        // Üst kapak
        ctx.fillStyle = '#e8e2d8';
        this.#roundRect(ctx, entity.x + 5, entity.y + 1, entity.w - 10, 10, 6);
        ctx.fill();
        ctx.stroke();

        // Durum LED'i (devriyede yeşil, şaşkınken sarı/turuncu)
        ctx.fillStyle = entity.stunTimer > 0 ? COLORS.warmYellow : '#7ec879';
        ctx.beginPath();
        ctx.arc(entity.x + entity.w / 2, entity.y + 6, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Şaşkınlık yıldızları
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
      ctx.fillStyle = COLORS.shadow;
      ctx.beginPath();
      ctx.ellipse(
        entity.x + entity.w / 2,
        entity.y + entity.h,
        entity.w * 0.52,
        5,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();

      // Koltuk ahşap ayakları
      ctx.fillStyle = COLORS.woodDark;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.5;
      ctx.fillRect(entity.x + 12, entity.y + entity.h - 10, 12, 10);
      ctx.strokeRect(entity.x + 12, entity.y + entity.h - 10, 12, 10);
      ctx.fillRect(entity.x + entity.w - 24, entity.y + entity.h - 10, 12, 10);
      ctx.strokeRect(entity.x + entity.w - 24, entity.y + entity.h - 10, 12, 10);

      // Koltuk gövdesi
      ctx.fillStyle = COLORS.softBlue;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 3;
      this.#roundRect(
        ctx,
        entity.x,
        entity.y + 10 + squash * 0.4,
        entity.w,
        entity.h - 16 - squash * 0.4,
        12,
      );
      ctx.fill();
      ctx.stroke();

      // Yaylı üst minder
      ctx.fillStyle = COLORS.softBlueLight;
      this.#roundRect(
        ctx,
        entity.x + 6 - squash * 0.4,
        entity.y + squash,
        entity.w - 12 + squash * 0.8,
        20 - squash * 0.4,
        10,
      );
      ctx.fill();
      ctx.stroke();

      // Yay oku ipucu
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2;
      const cx = entity.x + entity.w / 2;
      const cy = entity.y + 10 + squash;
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
      const sprite = this.assets.get('pillow');
      if (sprite) {
        ctx.drawImage(sprite, px, entity.y, entity.w, entity.h);
        return;
      }

      ctx.save();
      ctx.fillStyle = COLORS.softBlueLight;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.8;
      this.#roundRect(ctx, px, entity.y, entity.w, entity.h, 12);
      ctx.fill();
      ctx.stroke();

      // Dikiş çizgisi & düğme
      ctx.strokeStyle = 'rgba(74, 53, 37, 0.28)';
      ctx.lineWidth = 1.8;
      this.#roundRect(ctx, px + 6, entity.y + 5, entity.w - 12, entity.h - 10, 7);
      ctx.stroke();

      ctx.fillStyle = COLORS.terracotta;
      ctx.beginPath();
      ctx.arc(px + entity.w / 2, entity.y + entity.h / 2, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (entity.type === 'creaky_floor') {
      const sprite = this.assets.get('creaky_floor');
      if (sprite) {
        ctx.drawImage(sprite, entity.x, entity.y, entity.w, entity.h);
        return;
      }

      ctx.save();
      ctx.fillStyle = entity.triggered ? COLORS.danger : COLORS.woodDark;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.5;
      this.#roundRect(ctx, entity.x, entity.y, entity.w, entity.h, 4);
      ctx.fill();
      ctx.stroke();

      // Gıcırdayan çatlak / uyarı çizgileri
      ctx.strokeStyle = COLORS.warmYellow;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(entity.x + 12, entity.y + 3);
      ctx.lineTo(entity.x + 22, entity.y + 7);
      ctx.lineTo(entity.x + 32, entity.y + 3);
      ctx.moveTo(entity.x + entity.w - 28, entity.y + 3);
      ctx.lineTo(entity.x + entity.w - 18, entity.y + 7);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (entity.type === 'grumpy_cat') {
      drawEko(ctx, entity, { assets: this.assets, elapsed });
      return;
    }

    if (entity.type === 'pressure_pad') {
      ctx.save();
      const pressOffset = entity.pressed ? 4 : 0;
      ctx.fillStyle = COLORS.woodDark;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.5;
      this.#roundRect(ctx, entity.x, entity.y + 4, entity.w, entity.h - 2, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = entity.pressed ? COLORS.warmYellow : COLORS.terracotta;
      this.#roundRect(
        ctx,
        entity.x + 4,
        entity.y + pressOffset,
        entity.w - 8,
        entity.h - 2,
        4,
      );
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (entity.type === 'gate') {
      ctx.save();
      ctx.fillStyle = COLORS.wood;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 3;
      this.#roundRect(ctx, entity.x, entity.y, entity.w, entity.h, 6);
      ctx.fill();
      ctx.stroke();

      // Yatay ahşap çıtalar
      ctx.strokeStyle = 'rgba(74, 53, 37, 0.35)';
      ctx.lineWidth = 2;
      for (let gy = entity.y + 18; gy < entity.y + entity.h - 10; gy += 22) {
        ctx.beginPath();
        ctx.moveTo(entity.x + 3, gy);
        ctx.lineTo(entity.x + entity.w - 3, gy);
        ctx.stroke();
      }

      // Kilit göstergesi
      ctx.fillStyle = entity.isOpen ? '#7ec879' : COLORS.danger;
      ctx.beginPath();
      ctx.arc(entity.x + entity.w / 2, entity.y + entity.h / 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (entity.type === 'moving_platform') {
      ctx.save();
      // Hareket izi noktaları
      ctx.fillStyle = 'rgba(74, 53, 37, 0.2)';
      ctx.beginPath();
      ctx.arc(entity.startX + entity.w / 2, entity.startY + entity.h / 2, 3, 0, Math.PI * 2);
      ctx.arc(entity.endX + entity.w / 2, entity.endY + entity.h / 2, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = COLORS.shadow;
      this.#roundRect(ctx, entity.x + 4, entity.y + 6, entity.w, entity.h, 8);
      ctx.fill();

      ctx.fillStyle = COLORS.softBlue;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 3;
      this.#roundRect(ctx, entity.x, entity.y, entity.w, entity.h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (entity.type === 'timed_switch') {
      ctx.save();
      ctx.fillStyle = COLORS.woodDark;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.5;
      this.#roundRect(ctx, entity.x, entity.y + 5, entity.w, entity.h - 3, 4);
      ctx.fill();
      ctx.stroke();

      const pressOff = entity.pressed ? 3 : 0;
      ctx.fillStyle = entity.pressed ? COLORS.warmYellow : COLORS.sage;
      this.#roundRect(
        ctx,
        entity.x + 4,
        entity.y + pressOff,
        entity.w - 8,
        entity.h - 4,
        4,
      );
      ctx.fill();
      ctx.stroke();

      // Kalan süre çubuğu
      if (entity.pressed && entity.duration > 0) {
        const ratio = Math.max(0, entity.timer / entity.duration);
        ctx.fillStyle = COLORS.cream;
        ctx.fillRect(entity.x, entity.y - 10, entity.w, 5);
        ctx.fillStyle = ratio < 0.3 ? COLORS.danger : COLORS.warmYellow;
        ctx.fillRect(entity.x, entity.y - 10, entity.w * ratio, 5);
        ctx.strokeStyle = COLORS.outline;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(entity.x, entity.y - 10, entity.w, 5);
      }
      ctx.restore();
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

      const shakeX =
        entity.state === 'shaking' ? Math.sin(elapsed * 65) * 3.5 : 0;
      ctx.fillStyle = entity.state === 'shaking' ? '#d98a5f' : COLORS.wood;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2.8;
      this.#roundRect(ctx, entity.x + shakeX, entity.y, entity.w, entity.h, 7);
      ctx.fill();
      ctx.stroke();

      // Çatlak çizgisi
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
      ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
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

    if (state.state === GAME_STATES.MENU) {
      drawSude(
        ctx,
        { x: 825, y: floorY, facing: -1, mood: 'wave', animTime: elapsed },
        { assets: this.assets, renderScale: 1.2 },
      );
    } else if (state.state === GAME_STATES.PLAYING && state.sudeInvestigating) {
      drawSude(
        ctx,
        {
          x: state.sudeX ?? WORLD_WIDTH + 34,
          y: floorY,
          facing: -1,
          mood: state.sudeArrivalReason === 'time' ? 'home' : 'check',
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
          facing: -1,
          mood: 'walk',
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
          animTime: elapsed,
        },
        { assets: this.assets, renderScale: 1.15 },
      );
    } else if (state.state === GAME_STATES.CAUGHT && state.lily) {
      const sudeX = Math.min(
        WORLD_WIDTH - 48,
        Math.max(100, state.sudeX ?? state.lily.x + 60),
      );
      const facing = state.lily.x + state.lily.w / 2 < sudeX ? -1 : 1;
      drawSude(
        ctx,
        { x: sudeX, y: floorY, facing, mood: 'caught', animTime: elapsed },
        { assets: this.assets, renderScale: 1.15 },
      );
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
