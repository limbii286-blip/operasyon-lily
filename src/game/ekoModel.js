import { COLORS, EKO_COLORS } from './constants.js';

/**
 * Eko karakterini (gerçekçi tombul tekir-beyaz kedi anatomisi,
 * gradyanlı tekir sırt, alın "M" çizgileri, beyaz bıyık yastığı & patiler,
 * pembe pati yastıkları, halkalı kuyruk ve radyal fıstık-yeşili gözler)
 * Cozy 2D tarzında çizer.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./entities.js').GrumpyCat} cat
 * @param {{ assets?: import('./assets.js').AssetManager, elapsed?: number, showShadow?: boolean }} [options]
 */
export function drawEko(ctx, cat, options = {}) {
  const { assets = null, elapsed = 0, showShadow = true } = options;

  const sprite = cat.awake
    ? assets?.get('eko_angry') ?? assets?.get('grumpy_cat')
    : assets?.get('eko_sleep') ?? assets?.get('grumpy_cat');
  if (sprite) {
    drawEkoSprite(ctx, sprite, cat, { elapsed, showShadow });
    return;
  }

  ctx.save();
  const cx = cat.x + cat.w / 2;
  const by = cat.y + cat.h;
  const breath = cat.awake ? 0 : Math.sin(cat.sleepPhase || 0) * 1.3;

  ctx.translate(cx, by);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (showShadow) {
    ctx.fillStyle = COLORS.shadow;
    ctx.beginPath();
    ctx.ellipse(0, 1, 25, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!cat.awake) {
    drawEkoSleep(ctx, breath, elapsed);
  } else {
    drawEkoAwake(ctx, cat);
  }

  ctx.restore();
}

function drawEkoSprite(ctx, sprite, cat, { elapsed, showShadow }) {
  const cx = cat.x + cat.w / 2;
  const by = cat.y + cat.h;
  const aspect =
    sprite.naturalWidth && sprite.naturalHeight
      ? sprite.naturalWidth / sprite.naturalHeight
      : 1.3;

  ctx.save();
  ctx.translate(cx, by);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (showShadow) {
    ctx.fillStyle = COLORS.shadow;
    ctx.beginPath();
    ctx.ellipse(0, 1, 25, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!cat.awake) {
    const targetH = 38;
    const targetW = targetH * aspect;
    const sy = 1 + Math.sin(cat.sleepPhase || 0) * 0.035;

    ctx.save();
    ctx.scale(1, sy);
    ctx.drawImage(sprite, -targetW / 2, -targetH, targetW, targetH);
    ctx.restore();

    ctx.fillStyle = EKO_COLORS.outline;
    ctx.font = 'bold 11px Nunito, system-ui, sans-serif';
    ctx.fillText('z..', 16, -34 - ((elapsed * 10) % 10));
    ctx.restore();
    return;
  }

  const isPouncing = cat.attackState === 'pouncing';
  // eko_angry.png sağa baktığı için sola atlarken yatay çevrilir
  const facingDir = cat.facing === -1 ? -1 : 1;
  const jumpY = isPouncing
    ? 0
    : -Math.abs(Math.sin((cat.wakeAnim || 0) * Math.PI)) * 12;

  const targetH = 54;
  const targetW = targetH * aspect;

  ctx.translate(0, jumpY);
  ctx.scale(facingDir, 1);

  ctx.save();
  if (isPouncing) {
    ctx.rotate(0.22);
    ctx.scale(1.12, 0.94);
  }
  ctx.drawImage(sprite, -targetW / 2, -targetH, targetW, targetH);
  ctx.restore();

  // Kızgın ünlem işareti (her zaman dik okunur)
  ctx.save();
  if (facingDir === -1) {
    ctx.scale(-1, 1);
  }
  ctx.fillStyle = COLORS.danger;
  ctx.strokeStyle = '#fff9ee';
  ctx.lineWidth = 2.5;
  ctx.font = 'bold 16px Nunito, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeText('!', 0, -targetH - 4);
  ctx.fillText('!', 0, -targetH - 4);
  ctx.restore();

  ctx.restore();
}

function drawEkoSleep(ctx, breath, elapsed) {
  ctx.strokeStyle = EKO_COLORS.outline;
  ctx.lineWidth = 2.2;

  drawRingedTail(ctx, 17, -6, 0.25);

  // Gradyanlı tekir-beyaz gövde
  const bodyGrad = ctx.createLinearGradient(0, -26, 0, -2);
  bodyGrad.addColorStop(0, EKO_COLORS.tabbyDark);
  bodyGrad.addColorStop(0.35, EKO_COLORS.tabbyBase);
  bodyGrad.addColorStop(1, EKO_COLORS.tabbyWarm);

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(2, -13, 22, 12.5 + breath * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Organik tekir sırt şeritleri
  ctx.strokeStyle = EKO_COLORS.tabbyDark;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-2, -23);
  ctx.quadraticCurveTo(2, -17, 1, -11);
  ctx.moveTo(6, -24);
  ctx.quadraticCurveTo(10, -17, 8, -10);
  ctx.moveTo(13, -21);
  ctx.quadraticCurveTo(16, -15, 14, -9);
  ctx.stroke();

  // Kabarık bembeyaz göğüs & karın
  ctx.fillStyle = EKO_COLORS.white;
  ctx.beginPath();
  ctx.ellipse(-10, -9, 10.5, 8, 0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = EKO_COLORS.outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(2, -13, 22, 12.5 + breath * 0.4, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Beyaz ön patiler & minik pembe pati yastığı
  ctx.fillStyle = EKO_COLORS.white;
  ctx.beginPath();
  ctx.ellipse(-15, -3, 6.4, 3.3, -0.1, 0, Math.PI * 2);
  ctx.ellipse(-6, -2.5, 5.2, 2.8, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = EKO_COLORS.earInner;
  ctx.beginPath();
  ctx.arc(-16.5, -2.8, 1.3, 0, Math.PI * 2);
  ctx.fill();

  drawEkoHead(ctx, -11, -18, false);

  ctx.fillStyle = EKO_COLORS.outline;
  ctx.font = 'bold 11px Nunito, system-ui, sans-serif';
  ctx.fillText('z..', 14, -24 - ((elapsed * 10) % 10));
}

function drawEkoAwake(ctx, cat) {
  const isPouncing = cat.attackState === 'pouncing';
  const facingDir = cat.facing === 1 ? -1 : 1; // Eko sola doğru çizildiği için sağa atlarken yatay çevrilir
  const jumpY = isPouncing
    ? 0
    : -Math.abs(Math.sin((cat.wakeAnim || 0) * Math.PI)) * 12;

  ctx.save();
  ctx.translate(0, jumpY);
  ctx.scale(facingDir, 1);
  if (isPouncing) {
    ctx.rotate(-0.22);
    ctx.scale(1.12, 0.94);
  }

  drawRingedTail(ctx, 16, -18, -0.75);

  ctx.fillStyle = EKO_COLORS.white;
  ctx.strokeStyle = EKO_COLORS.outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  if (isPouncing) {
    ctx.roundRect(-20, -18, 12, 7, 3);
    ctx.roundRect(7, -15, 7, 13, 3);
  } else {
    ctx.roundRect(-13, -15, 7, 15, 3);
    ctx.roundRect(7, -15, 7, 15, 3);
  }
  ctx.fill();
  ctx.stroke();

  const bodyGrad = ctx.createLinearGradient(0, -34, 0, -8);
  bodyGrad.addColorStop(0, EKO_COLORS.tabbyDark);
  bodyGrad.addColorStop(0.4, EKO_COLORS.tabbyBase);
  bodyGrad.addColorStop(1, EKO_COLORS.tabbyWarm);

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, -21, 18, 13.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = EKO_COLORS.white;
  ctx.beginPath();
  ctx.ellipse(-9, -18, 9, 9.5, 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = EKO_COLORS.tabbyDark;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.quadraticCurveTo(3, -24, 1, -16);
  ctx.moveTo(8, -30);
  ctx.quadraticCurveTo(10, -23, 8, -16);
  ctx.stroke();

  ctx.strokeStyle = EKO_COLORS.outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, -21, 18, 13.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  drawEkoHead(ctx, -11, -28, true);

  // "MİYAV!" balonu her zaman okunaklı yönde
  ctx.save();
  ctx.translate(16, -48);
  ctx.scale(facingDir, 1);
  ctx.fillStyle = '#fff9ee';
  ctx.strokeStyle = EKO_COLORS.outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-25, -10, 50, 19, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 10px Nunito, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MİYAV!', 0, 0);
  ctx.restore();

  ctx.restore();
}

function drawEkoHead(ctx, hx, hy, awake) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.strokeStyle = EKO_COLORS.outline;
  ctx.lineWidth = 2.1;

  // Geniş aralıklı kulaklar + minik kulak ucu tüyü
  for (const [ex, dir] of [[-7.5, -1], [6.5, 1]]) {
    ctx.fillStyle = EKO_COLORS.tabbyBase;
    ctx.beginPath();
    ctx.moveTo(ex - 4, -5);
    ctx.lineTo(ex + dir * 2.5, -15);
    ctx.lineTo(ex + 4, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = EKO_COLORS.earInner;
    ctx.beginPath();
    ctx.moveTo(ex - 1.8, -6.5);
    ctx.lineTo(ex + dir * 1.8, -12.5);
    ctx.lineTo(ex + 2, -7);
    ctx.closePath();
    ctx.fill();
  }

  // Tombul yuvarlak kafa (tekir tüy gradyanı)
  const headGrad = ctx.createRadialGradient(0, -3, 2, 0, 0, 13);
  headGrad.addColorStop(0, EKO_COLORS.tabbyWarm);
  headGrad.addColorStop(0.55, EKO_COLORS.tabbyBase);
  headGrad.addColorStop(1, EKO_COLORS.tabbyDark);

  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12.2, 10.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sıcak bal-kahve yanak geçişi
  ctx.fillStyle = EKO_COLORS.tabbyWarm;
  ctx.beginPath();
  ctx.ellipse(0, 2.5, 9, 5.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // İkonik beyaz bıyık yastığı & çene
  ctx.fillStyle = EKO_COLORS.white;
  ctx.beginPath();
  ctx.ellipse(-0.5, 4.8, 7.2, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Alında "M" çizgileri & yanak şeritleri
  ctx.strokeStyle = EKO_COLORS.tabbyDark;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -8.5);
  ctx.lineTo(-2.5, -5.2);
  ctx.moveTo(0, -9.2);
  ctx.lineTo(0, -5);
  ctx.moveTo(4, -8.5);
  ctx.lineTo(2.5, -5.2);
  ctx.moveTo(-10, 1);
  ctx.lineTo(-6.5, 1.5);
  ctx.moveTo(10, 1);
  ctx.lineTo(6.5, 1.5);
  ctx.stroke();

  ctx.strokeStyle = EKO_COLORS.outline;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12.2, 10.6, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Kiremit-terakota üçgen kedi burnu & dudak çizgisi
  ctx.fillStyle = EKO_COLORS.nose;
  ctx.beginPath();
  ctx.moveTo(-2.3, 1.6);
  ctx.lineTo(1.3, 1.6);
  ctx.lineTo(-0.5, 3.6);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = EKO_COLORS.outline;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-0.5, 3.6);
  ctx.lineTo(-0.5, 5.1);
  ctx.stroke();

  // Gözler
  if (!awake) {
    ctx.strokeStyle = EKO_COLORS.outline;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-7, -1.2);
    ctx.lineTo(-3, -0.2);
    ctx.moveTo(2, -0.2);
    ctx.lineTo(6, -1.2);
    ctx.stroke();
  } else {
    // Radyal fıstık-zeytin yeşili iris gradyanı
    for (const gx of [-4.6, 3.8]) {
      const irisGrad = ctx.createRadialGradient(gx, -1.2, 0.5, gx, -1.2, 3.2);
      irisGrad.addColorStop(0, '#c6e074');
      irisGrad.addColorStop(0.65, EKO_COLORS.eyeGreen);
      irisGrad.addColorStop(1, '#6f8b32');

      ctx.fillStyle = irisGrad;
      ctx.strokeStyle = EKO_COLORS.outline;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(gx, -1.2, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Keskin dikey kedi göz bebeği
      ctx.fillStyle = EKO_COLORS.pupil;
      ctx.beginPath();
      ctx.ellipse(gx, -1.2, 0.85, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Parıltı noktası
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(gx + 0.9, -2.2, 0.85, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = EKO_COLORS.tabbyDark;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-7.5, -5.2);
    ctx.lineTo(-2.2, -3.5);
    ctx.moveTo(6.5, -5.2);
    ctx.lineTo(1.5, -3.5);
    ctx.stroke();
  }

  // Beyaz bıyıklar
  ctx.strokeStyle = EKO_COLORS.white;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-6, 3.6);
  ctx.lineTo(-14, 2.6);
  ctx.moveTo(-6, 4.8);
  ctx.lineTo(-13.5, 6);
  ctx.moveTo(5, 3.6);
  ctx.lineTo(13, 2.6);
  ctx.moveTo(5, 4.8);
  ctx.lineTo(12.5, 6);
  ctx.stroke();

  ctx.restore();
}

function drawRingedTail(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.fillStyle = EKO_COLORS.tabbyBase;
  ctx.strokeStyle = EKO_COLORS.outline;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.roundRect(0, -4, 22, 8, 4);
  ctx.fill();

  ctx.fillStyle = EKO_COLORS.tabbyDark;
  ctx.fillRect(5, -3.5, 3.2, 7);
  ctx.fillRect(11, -3.5, 3.2, 7);
  ctx.fillRect(17, -3.5, 4.5, 7);

  ctx.beginPath();
  ctx.roundRect(0, -4, 22, 8, 4);
  ctx.stroke();
  ctx.restore();
}
