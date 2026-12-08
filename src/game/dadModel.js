import { COLORS } from './constants.js';
import { drawBox25D, drawContactShadow } from './depth25d.js';

/**
 * Sude'nin babasını (kırçıllı kısa saç & sakal, mavi yakalı kazak/tişört) ve
 * yemek masası etkileşimini 2.5D Cozy Diorama tarzında çizer.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./entities.js').DadFeeder} dad
 * @param {{ assets?: import('./assets.js').AssetManager, elapsed?: number, lilyOutfit?: string, vpX?: number }} [options]
 */
export function drawDadAtTable(ctx, dad, options = {}) {
  const {
    assets = null,
    elapsed = 0,
    lilyOutfit = 'gingham',
    vpX = 480,
  } = options;
  const floorY = 466;
  const cx = dad.x + dad.w / 2;

  // 1. Lily masadan ödülü kaptığı an: neşeli masa besleme illüstrasyonu!
  if (dad.feedingMoment > 0) {
    const tableKey =
      lilyOutfit === 'natural' ? 'dad_table_natural' : 'dad_table_gingham';
    const tableSprite =
      assets?.get(tableKey) ?? assets?.get('dad_table_gingham');
    if (tableSprite) {
      const targetH = 148;
      const aspect =
        tableSprite.naturalWidth && tableSprite.naturalHeight
          ? tableSprite.naturalWidth / tableSprite.naturalHeight
          : 1.05;
      const targetW = targetH * aspect;

      drawContactShadow(ctx, cx, floorY + 1, targetW * 0.44, 7.5, 0);
      ctx.save();
      ctx.translate(cx, floorY);
      ctx.drawImage(tableSprite, -targetW / 2, -targetH, targetW, targetH);

      // Uçuşan pembe kalpler
      ctx.fillStyle = '#f2879d';
      ctx.font = 'bold 14px Nunito, system-ui, sans-serif';
      ctx.textAlign = 'center';
      const rise = (elapsed * 22) % 18;
      ctx.fillText('♥', -12, -112 - rise);
      ctx.fillText('♥', 6, -124 - rise * 0.7);

      drawDadBubble(ctx, 'Afiyet olsun minik! ♥', 24, -158, elapsed, false);
      ctx.restore();
      return;
    }
  }

  // 2. Normal oynanış: Erkan masada oturarak bekler (sprite varsa doğrudan oturma illüstrasyonu)
  const isSneak = dad.mood === 'sneak';
  const isInnocent = dad.mood === 'innocent';
  const idleTableSprite = assets?.get('dad_table_idle');
  if (idleTableSprite) {
    const targetH = 148;
    const aspect =
      idleTableSprite.naturalWidth && idleTableSprite.naturalHeight
        ? idleTableSprite.naturalWidth / idleTableSprite.naturalHeight
        : 1.05;
    const targetW = targetH * aspect;
    const bob = isSneak
      ? Math.sin(elapsed * 4.5) * 1.4
      : Math.sin(elapsed * 2.2) * 0.9;

    drawContactShadow(ctx, cx, floorY + 1, targetW * 0.44, 7.5, 0);
    ctx.save();
    ctx.translate(cx, floorY + bob);
    ctx.drawImage(idleTableSprite, -targetW / 2, -targetH, targetW, targetH);
    ctx.restore();

    if (isSneak) {
      drawDadBubble(ctx, 'Şşşt, Sude görmesin!', cx + 24, floorY - 156, elapsed, false);
    } else if (isInnocent) {
      drawDadBubble(ctx, '♪ Ben vermedim!', cx + 24, floorY - 156, elapsed, true);
    }

    if (dad.droppedSnack) {
      drawDroppedSnack(ctx, dad.droppedSnack, elapsed);
    }
    return;
  }

  // Fallback: prosedürel masa + ayakta sprite
  const tableX = dad.x;
  const tableW = 68;
  drawContactShadow(ctx, tableX + tableW / 2, floorY + 1, 34, 6, 0);

  // Masa ayağı (2.5D)
  drawBox25D(ctx, {
    x: tableX + tableW / 2 - 5,
    y: 404,
    w: 10,
    h: 62,
    depth: 10,
    vpX,
    topColor: '#d9aa78',
    frontColor: COLORS.woodDark,
    sideColor: '#5c3f27',
    outline: COLORS.outline,
    lineWidth: 2.2,
    radius: 3,
  });

  // Masa tablası (2.5D)
  drawBox25D(ctx, {
    x: tableX,
    y: 392,
    w: tableW,
    h: 13,
    depth: 20,
    vpX,
    topColor: '#e7bd8c',
    frontColor: COLORS.wood,
    frontBottomColor: '#b57e4d',
    sideColor: COLORS.woodDark,
    outline: COLORS.outline,
    lineWidth: 2.6,
    radius: 5,
  });

  // Masanın üstündeki porselen tabak
  ctx.save();
  ctx.fillStyle = '#fff9ee';
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(tableX + tableW * 0.52, 389, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Baba karakteri (masanın sağında, sola dönük)
  const dadX = dad.x + dad.w - 36;
  drawContactShadow(ctx, dadX, floorY + 1, 26, 6, 0);

  const dadSprite = isSneak
    ? (assets?.get('dad_bend') ?? assets?.get('dad_idle'))
    : assets?.get('dad_idle');

  if (dadSprite) {
    const targetH = isSneak ? 122 : 132;
    const aspect =
      dadSprite.naturalWidth && dadSprite.naturalHeight
        ? dadSprite.naturalWidth / dadSprite.naturalHeight
        : 0.35;
    const targetW = targetH * aspect;
    const bob = isSneak
      ? Math.sin(elapsed * 5) * 1.4
      : Math.sin(elapsed * 2.2) * 1.0;

    ctx.save();
    ctx.translate(dadX, floorY + bob);
    ctx.scale(-1, 1); // dad_idle & dad_bend sağa baktığı için sola çevrilir
    ctx.drawImage(dadSprite, -targetW / 2, -targetH, targetW, targetH);
    ctx.restore();
  }

  // Konuşma baloncuğu
  if (isSneak) {
    drawDadBubble(ctx, 'Şşşt, Sude görmesin!', dadX - 8, floorY - 136, elapsed, false);
  } else if (isInnocent) {
    drawDadBubble(ctx, '♪ Ben vermedim!', dadX - 8, floorY - 144, elapsed, true);
  }

  // Masadan yere gizlice bırakılan yasak atıştırmalık
  if (dad.droppedSnack) {
    drawDroppedSnack(ctx, dad.droppedSnack, elapsed);
  }
}

function drawDadBubble(ctx, text, x, y, elapsed, innocent) {
  const bob = Math.sin(elapsed * 3.2) * 2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.font = 'bold 11px Nunito, system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  const bw = tw + 16;
  const bh = 22;

  ctx.fillStyle = innocent ? '#eef6fa' : '#fff9ee';
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = COLORS.outline;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

function drawDroppedSnack(ctx, snack, elapsed) {
  const bob = Math.sin(elapsed * 4.5) * 3;
  const cx = snack.x + snack.w / 2;
  const cy = snack.y + snack.h / 2 + bob;

  drawContactShadow(ctx, cx, 466, 12, 3.2, Math.max(0, 8 - bob));

  ctx.save();
  ctx.fillStyle = 'rgba(242, 167, 179, 0.36)';
  ctx.beginPath();
  ctx.arc(cx, cy, 17, 0, Math.PI * 2);
  ctx.fill();

  // Altın-pembe mini lezzet ikonu
  ctx.fillStyle = snack.kind === 'cheese' ? '#f4d37e' : '#d98a52';
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cx - 10, cy - 7, 20, 14, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f2879d';
  ctx.font = 'bold 11px Nunito, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('♥', cx, cy - 12);
  ctx.restore();
}
