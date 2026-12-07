import { COLORS, EKO_COLORS } from './constants.js';

/**
 * Eko karakterini (tekir-beyaz bicolor tüy, alın "M" çizgileri,
 * bembeyaz göğüs/patiler, halkalı kalın kuyruk ve parlak yeşil gözler)
 * Cozy 2D tarzında çizer.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./entities.js').GrumpyCat} cat
 * @param {{ assets?: import('./assets.js').AssetManager, elapsed?: number }} [options]
 */
export function drawEko(ctx, cat, options = {}) {
  const { assets = null, elapsed = 0 } = options;

  const sprite = assets?.get('grumpy_cat');
  if (sprite) {
    ctx.drawImage(sprite, cat.x, cat.y, cat.w, cat.h);
    return;
  }

  ctx.save();
  const cx = cat.x + cat.w / 2;
  const by = cat.y + cat.h;
  const breath = cat.awake ? 0 : Math.sin(cat.sleepPhase || 0) * 1.3;

  ctx.translate(cx, by);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Zemin gölgesi
  ctx.fillStyle = COLORS.shadow;
  ctx.beginPath();
  ctx.ellipse(0, 1, 25, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!cat.awake) {
    drawEkoSleep(ctx, breath, elapsed);
  } else {
    drawEkoAwake(ctx, cat);
  }

  ctx.restore();
}

function drawEkoSleep(ctx, breath, elapsed) {
  ctx.strokeStyle = EKO_COLORS.outline;
  ctx.lineWidth = 2.4;

  // 1. Kalın halkalı tekir kuyruk (sağdan öne kıvrılmış)
  drawRingedTail(ctx, 17, -6, 0.25);

  // 2. Tombul tekir-beyaz gövde
  ctx.fillStyle = EKO_COLORS.tabbyBase;
  ctx.beginPath();
  ctx.ellipse(2, -13, 22, 12.5 + breath * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sırt koyu tekir çizgileri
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

  // Bembeyaz göğüs & karın yaması
  ctx.fillStyle = EKO_COLORS.white;
  ctx.beginPath();
  ctx.ellipse(-10, -9, 10.5, 8, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Gövde dış konturu
  ctx.strokeStyle = EKO_COLORS.outline;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(2, -13, 22, 12.5 + breath * 0.4, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Önde kıvrılmış beyaz patiler
  ctx.fillStyle = EKO_COLORS.white;
  ctx.beginPath();
  ctx.ellipse(-15, -3, 6.2, 3.2, -0.1, 0, Math.PI * 2);
  ctx.ellipse(-6, -2.5, 5.2, 2.8, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 3. Tombul tekir-beyaz kafa
  drawEkoHead(ctx, -11, -18, false);

  // 4. Uyku Zzz ve "Eko" isim etiketi
  ctx.fillStyle = EKO_COLORS.outline;
  ctx.font = 'bold 11px Nunito, system-ui, sans-serif';
  ctx.fillText('z..', 14, -24 - ((elapsed * 10) % 10));

  ctx.fillStyle = 'rgba(74, 53, 37, 0.74)';
  ctx.font = 'bold 10px Nunito, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Eko', 0, 12);
}

function drawEkoAwake(ctx, cat) {
  const jumpY = -Math.abs(Math.sin(cat.wakeAnim * Math.PI)) * 12;
  ctx.translate(0, jumpY);

  // Kabarmış halkalı tekir kuyruk
  drawRingedTail(ctx, 16, -18, -0.75);

  // Bembeyaz bacaklar
  ctx.fillStyle = EKO_COLORS.white;
  ctx.strokeStyle = EKO_COLORS.outline;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.roundRect(-13, -15, 7, 15, 3);
  ctx.roundRect(7, -15, 7, 15, 3);
  ctx.fill();
  ctx.stroke();

  // Kambur tekir-beyaz gövde
  ctx.fillStyle = EKO_COLORS.tabbyBase;
  ctx.beginPath();
  ctx.ellipse(0, -21, 18, 13.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Beyaz göğüs
  ctx.fillStyle = EKO_COLORS.white;
  ctx.beginPath();
  ctx.ellipse(-9, -18, 9, 9.5, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Sırt tekir çizgileri
  ctx.strokeStyle = EKO_COLORS.tabbyDark;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.quadraticCurveTo(3, -24, 1, -16);
  ctx.moveTo(8, -30);
  ctx.quadraticCurveTo(10, -23, 8, -16);
  ctx.stroke();

  // Gövde konturu
  ctx.strokeStyle = EKO_COLORS.outline;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, -21, 18, 13.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Uyanmış yeşil gözlü kafa
  drawEkoHead(ctx, -11, -28, true);

  // "MİYAV!" balonu
  ctx.fillStyle = '#fff9ee';
  ctx.strokeStyle = EKO_COLORS.outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-4, -58, 50, 19, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 10px Nunito, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MİYAV!', 21, -46);
}

function drawEkoHead(ctx, hx, hy, awake) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.strokeStyle = EKO_COLORS.outline;
  ctx.lineWidth = 2.3;

  // Geniş aralıklı kulaklar (hafif koyu uçlu)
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

  // Tombul yuvarlak kafa
  ctx.fillStyle = EKO_COLORS.tabbyBase;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12.2, 10.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sıcak bal-kahve yanak vurgusu
  ctx.fillStyle = EKO_COLORS.tabbyWarm;
  ctx.beginPath();
  ctx.ellipse(0, 2.5, 9, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bembeyaz çene & ağız çevresi (Eko'nun ikonik beyaz bıyık yastığı)
  ctx.fillStyle = EKO_COLORS.white;
  ctx.beginPath();
  ctx.ellipse(-0.5, 4.8, 7.2, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Alında karakteristik tekir "M" çizgileri
  ctx.strokeStyle = EKO_COLORS.tabbyDark;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -8.5);
  ctx.lineTo(-2.5, -5.2);
  ctx.moveTo(0, -9.2);
  ctx.lineTo(0, -5);
  ctx.moveTo(4, -8.5);
  ctx.lineTo(2.5, -5.2);
  // Yanak çizgileri
  ctx.moveTo(-10, 1);
  ctx.lineTo(-6.5, 1.5);
  ctx.moveTo(10, 1);
  ctx.lineTo(6.5, 1.5);
  ctx.stroke();

  // Kafa dış konturu
  ctx.strokeStyle = EKO_COLORS.outline;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12.2, 10.6, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Kiremit-terakota burun
  ctx.fillStyle = EKO_COLORS.nose;
  ctx.beginPath();
  ctx.ellipse(-0.5, 2.5, 2.3, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gözler
  if (!awake) {
    // Huysuz kapalı çizgi gözler
    ctx.strokeStyle = EKO_COLORS.outline;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-7, -1.2);
    ctx.lineTo(-3, -0.2);
    ctx.moveTo(2, -0.2);
    ctx.lineTo(6, -1.2);
    ctx.stroke();
  } else {
    // Parlak fıstık-zeytin yeşili gözler!
    for (const gx of [-4.6, 3.8]) {
      ctx.fillStyle = EKO_COLORS.eyeGreen;
      ctx.strokeStyle = EKO_COLORS.outline;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(gx, -1.2, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Dikey kedi göz bebeği
      ctx.fillStyle = EKO_COLORS.pupil;
      ctx.beginPath();
      ctx.ellipse(gx, -1.2, 0.9, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Parıltı noktası
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(gx + 0.9, -2.2, 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Kızgın kaşlar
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
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(0, -4, 22, 8, 4);
  ctx.fill();

  // Koyu tekir kuyruk halkaları
  ctx.fillStyle = EKO_COLORS.tabbyDark;
  ctx.fillRect(5, -3.5, 3.2, 7);
  ctx.fillRect(11, -3.5, 3.2, 7);
  ctx.fillRect(17, -3.5, 4.5, 7);

  ctx.beginPath();
  ctx.roundRect(0, -4, 22, 8, 4);
  ctx.stroke();
  ctx.restore();
}
