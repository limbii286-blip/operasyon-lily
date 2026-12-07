import { COLORS, SUDE_COLORS } from './constants.js';

/**
 * Sude karakterini (uzun dalgalı kestane-kahve saç, altın halka küpeler,
 * krem-kahve çizgili ev kazağı, koyu kahve tayt ve pembe ev terlikleri)
 * katmanlı Cozy 2D çocuk kitabı illüstrasyonu tarzında çizer.
 * Sprite-ready: `options.assets` içinde `sude_<mood>` PNG'si varsa onu kullanır.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number, facing?: number, mood?: 'wave' | 'peek' | 'happy' | 'caught', animTime?: number }} sude
 * @param {{ assets?: import('./assets.js').AssetManager, renderScale?: number }} [options]
 */
export function drawSude(ctx, sude, options = {}) {
  const { assets = null, renderScale = 1 } = options;
  const mood = sude.mood || 'happy';
  const facing = sude.facing === -1 ? -1 : 1;
  const t = sude.animTime || 0;

  const sprite = assets?.get(`sude_${mood}`);
  if (sprite) {
    const w = 68 * renderScale;
    const h = 132 * renderScale;
    ctx.save();
    ctx.translate(sude.x, sude.y);
    ctx.scale(facing, 1);
    ctx.drawImage(sprite, -w / 2, -h, w, h);
    ctx.restore();
    return;
  }

  // Zemin gölgesi
  ctx.save();
  ctx.fillStyle = COLORS.shadow;
  ctx.beginPath();
  ctx.ellipse(sude.x, sude.y + 1, 24 * renderScale, 5.5 * renderScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const isWalking = mood === 'walk';
  const breath = isWalking ? Math.abs(Math.sin(t * 7.5)) * -2.8 : Math.sin(t * 2.4) * 1.1;

  ctx.save();
  ctx.translate(sude.x, sude.y);
  ctx.scale(facing * renderScale, renderScale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Arka hacimli dalgalı kestane-kahve saç katmanı
  drawBackHair(ctx, breath);

  // 2. Koyu kahve tayt ve sevimli pembe ev terlikleri
  drawLegsAndSlippers(ctx, mood, t);

  // 3. Arka kol (mood'a göre)
  drawBackArm(ctx, mood, t);

  // 4. Krem-kahve yatay çizgili ev kazağı
  drawStripedTop(ctx, breath);

  // 5. Boyun ve yüz (ela gözler, allık, altın halka küpe, gülümseme)
  drawFaceAndFrontHair(ctx, mood, t, breath);

  // 6. Ön kol (mood'a göre)
  drawFrontArm(ctx, mood, t);

  // 7. Konuşma balonu (her zaman okunaklı yönde)
  drawSpeechBubble(ctx, mood, facing, t, sude.urgent);

  ctx.restore();
}

function drawBackHair(ctx, breath) {
  ctx.save();
  ctx.translate(0, breath * 0.5);
  ctx.fillStyle = SUDE_COLORS.hairBase;
  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 2.4;

  // Omuzlara dökülen dalgalı saç silüeti
  ctx.beginPath();
  ctx.moveTo(-19, -98);
  ctx.quadraticCurveTo(-28, -76, -24, -56);
  ctx.quadraticCurveTo(-22, -46, -15, -44);
  ctx.lineTo(14, -44);
  ctx.quadraticCurveTo(22, -48, 22, -62);
  ctx.quadraticCurveTo(24, -84, 15, -104);
  ctx.quadraticCurveTo(0, -118, -19, -98);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Altın-karamel saç ışıltı dalgaları
  ctx.strokeStyle = SUDE_COLORS.hairHighlight;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-17, -76);
  ctx.quadraticCurveTo(-21, -62, -16, -49);
  ctx.moveTo(-11, -72);
  ctx.quadraticCurveTo(-14, -59, -10, -48);
  ctx.stroke();
  ctx.restore();
}

function drawLegsAndSlippers(ctx, mood, t) {
  ctx.save();
  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 2.3;

  const isWalking = mood === 'walk';
  const stride = isWalking ? Math.sin(t * 7.5) * 0.34 : 0;

  // Sol (arka) bacak
  ctx.save();
  ctx.translate(-6, -45);
  ctx.rotate(-stride);
  ctx.fillStyle = SUDE_COLORS.leggings;
  ctx.beginPath();
  ctx.roundRect(-4.5, 0, 9, 40, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = SUDE_COLORS.shirtCream;
  ctx.fillRect(-3.5, 35, 7, 5);
  ctx.fillStyle = SUDE_COLORS.slipper;
  ctx.beginPath();
  ctx.ellipse(1.5, 42, 8.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Sağ (ön) bacak
  ctx.save();
  ctx.translate(6, -45);
  ctx.rotate(stride);
  ctx.fillStyle = SUDE_COLORS.leggings;
  ctx.beginPath();
  ctx.roundRect(-4.5, 0, 9, 40, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = SUDE_COLORS.shirtCream;
  ctx.fillRect(-3.5, 35, 7, 5);
  ctx.fillStyle = SUDE_COLORS.slipper;
  ctx.beginPath();
  ctx.ellipse(1.5, 42, 8.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawStripedTop(ctx, breath) {
  ctx.save();
  ctx.translate(0, breath * 0.4);

  ctx.beginPath();
  ctx.moveTo(-11, -79);
  ctx.lineTo(11, -79);
  ctx.quadraticCurveTo(15, -62, 13, -44);
  ctx.lineTo(-13, -44);
  ctx.quadraticCurveTo(-15, -62, -11, -79);
  ctx.closePath();

  // Yatay çizgi deseni için clip
  ctx.save();
  ctx.clip();
  ctx.fillStyle = SUDE_COLORS.shirtCream;
  ctx.fillRect(-18, -82, 36, 42);

  ctx.fillStyle = SUDE_COLORS.shirtStripe;
  for (let sy = -76; sy < -43; sy += 6.5) {
    ctx.fillRect(-18, sy, 36, 2.8);
  }
  ctx.restore();

  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 2.3;
  ctx.stroke();
  ctx.restore();
}

function drawBackArm(ctx, mood, t) {
  ctx.save();
  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 2.2;

  if (mood === 'wave') {
    const wave = Math.sin(t * 7) * 0.22;
    ctx.translate(11, -74);
    ctx.rotate(-0.95 + wave);
    drawStripedSleeve(ctx, 0, 0, 24);
    ctx.fillStyle = SUDE_COLORS.skin;
    ctx.beginPath();
    ctx.arc(25, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'caught') {
    // Belde el
    ctx.translate(11, -74);
    drawStripedSleeve(ctx, 0, 0, 14, 0.7);
    ctx.fillStyle = SUDE_COLORS.skin;
    ctx.beginPath();
    ctx.arc(10, 17, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    const walkSwing = mood === 'walk' ? Math.sin(t * 7.5) * 0.42 : 0;
    ctx.translate(10, -74);
    ctx.rotate(1.15 + walkSwing);
    drawStripedSleeve(ctx, 0, 0, 21);
    ctx.fillStyle = SUDE_COLORS.skin;
    ctx.beginPath();
    ctx.arc(22, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawFrontArm(ctx, mood, t) {
  ctx.save();
  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 2.2;

  if (mood === 'caught') {
    ctx.translate(-11, -74);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-13, 10, -5, 22);
    ctx.lineWidth = 7.5;
    ctx.strokeStyle = SUDE_COLORS.shirtCream;
    ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = SUDE_COLORS.outline;
    ctx.stroke();

    ctx.fillStyle = SUDE_COLORS.skin;
    ctx.beginPath();
    ctx.arc(-4, 22, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    const gentleSwing =
      mood === 'walk'
        ? -Math.sin(t * 7.5) * 0.42
        : mood === 'happy'
          ? Math.sin(t * 3) * 0.08
          : 0;
    ctx.translate(-11, -74);
    ctx.rotate(1.75 + gentleSwing);
    drawStripedSleeve(ctx, 0, 0, 22);
    ctx.fillStyle = SUDE_COLORS.skin;
    ctx.beginPath();
    ctx.arc(23, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawStripedSleeve(ctx, x, y, len, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.roundRect(0, -4, len, 8, 4);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = SUDE_COLORS.shirtCream;
  ctx.fillRect(0, -5, len, 10);
  ctx.fillStyle = SUDE_COLORS.shirtStripe;
  for (let sx = 4; sx < len; sx += 6) {
    ctx.fillRect(sx, -5, 2.5, 10);
  }
  ctx.restore();
  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 2.1;
  ctx.stroke();
  ctx.restore();
}

function drawFaceAndFrontHair(ctx, mood, t, breath) {
  ctx.save();
  ctx.translate(0, -93 + breath * 0.7);
  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 2.3;

  // Boyun
  ctx.fillStyle = SUDE_COLORS.skinShadow;
  ctx.fillRect(-4, 9, 8, 8);

  // Yüz ovali
  ctx.fillStyle = SUDE_COLORS.skin;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14.5, 15.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Kulak ve altın halka küpe
  ctx.fillStyle = SUDE_COLORS.skin;
  ctx.beginPath();
  ctx.arc(-13.5, 2, 3.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = SUDE_COLORS.gold;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.arc(-13.5, 6.2, 3.2, 0, Math.PI * 2);
  ctx.stroke();

  // Yumuşak pembe allık
  ctx.fillStyle = SUDE_COLORS.blush;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.ellipse(-6, 4.5, 4.2, 2.4, 0, 0, Math.PI * 2);
  ctx.ellipse(8.5, 4.5, 4.2, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Gözler (doğal göz kırpma)
  const blink = (t % 4.5) > 4.34;
  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 1.7;

  if (blink) {
    ctx.beginPath();
    ctx.arc(-3.5, -1, 2.8, 0.2, Math.PI - 0.2);
    ctx.arc(6.8, -1, 2.8, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else {
    for (const ex of [-3.5, 6.8]) {
      ctx.fillStyle = SUDE_COLORS.eye;
      ctx.beginPath();
      ctx.arc(ex, -1.2, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + 0.8, -2.1, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Kaşlar
  ctx.strokeStyle = SUDE_COLORS.hairShadow;
  ctx.lineWidth = 1.7;
  if (mood === 'caught') {
    ctx.beginPath();
    ctx.moveTo(-6.5, -6.5);
    ctx.lineTo(-0.5, -4.5);
    ctx.moveTo(9.8, -6.5);
    ctx.lineTo(3.8, -4.5);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-6.5, -5.5);
    ctx.quadraticCurveTo(-3.5, -7.2, -0.5, -5.5);
    ctx.moveTo(3.8, -5.5);
    ctx.quadraticCurveTo(6.8, -7.2, 9.8, -5.5);
    ctx.stroke();
  }

  // Minik burun & gülümseme
  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(2.2, 2.2, 1.3, -0.3, Math.PI * 0.8);
  ctx.stroke();

  ctx.strokeStyle = SUDE_COLORS.lip;
  ctx.lineWidth = 2;
  if (mood === 'caught') {
    ctx.beginPath();
    ctx.arc(2, 9.2, 3.2, Math.PI + 0.3, -0.3);
    ctx.stroke();
  } else if (mood === 'peek') {
    ctx.fillStyle = SUDE_COLORS.lip;
    ctx.beginPath();
    ctx.arc(2.2, 7.6, 1.9, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(2, 6.2, 4.1, 0.18, Math.PI - 0.18);
    ctx.stroke();
  }

  // Ön ortadan ayrılmış dalgalı saç perçemleri
  ctx.fillStyle = SUDE_COLORS.hairBase;
  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(1, -15.5);
  ctx.quadraticCurveTo(-13, -15, -16, -2);
  ctx.quadraticCurveTo(-17, 7, -12, 13);
  ctx.quadraticCurveTo(-10, 2, -9, -6);
  ctx.quadraticCurveTo(-3, -11, 1, -12.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(1, -15.5);
  ctx.quadraticCurveTo(13, -15, 16, -3);
  ctx.quadraticCurveTo(17, 6, 13, 12);
  ctx.quadraticCurveTo(11, 1, 9.5, -6);
  ctx.quadraticCurveTo(5, -11, 1, -12.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawSpeechBubble(ctx, mood, facing, t, urgent = false) {
  let text = '';
  if (mood === 'wave') text = 'Görüşürüz Lily!';
  else if (mood === 'peek') text = 'Lily?';
  else if (mood === 'walk') text = urgent ? 'Lily!!' : 'Lily? Orada mısın?';
  else if (mood === 'happy') text = 'Aferin uslu kız! ♥';
  else if (mood === 'caught') text = 'LİLY! Yine mi?!';
  if (!text) return;

  const bob = Math.sin(t * 3) * 2;
  ctx.save();
  ctx.translate(0, -128 + bob);
  if (facing === -1) {
    ctx.scale(-1, 1);
  }

  ctx.font = 'bold 11px Nunito, system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  const bw = tw + 18;
  const bh = 22;

  ctx.fillStyle = '#fff9ee';
  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 9);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = mood === 'caught' ? COLORS.danger : SUDE_COLORS.outline;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}
