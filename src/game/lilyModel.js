import { COLORS, LILY_COLORS } from './constants.js';

/**
 * Lily karakterini (apple-head Chihuahua, dev kulaklar, iri koyu gözler,
 * pastel mavi pötikare elbise ve sarı zilli tasma) katmanlı Cozy 2D tarzında çizer.
 * Sprite-ready: `options.assets` içinde özel PNG varsa otomatik olarak onu kullanır.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./player.js').Lily} lily
 * @param {{ assets?: import('./assets.js').AssetManager, renderScale?: number, showShadow?: boolean, showBarkBubble?: boolean }} [options]
 */
export function drawLily(ctx, lily, options = {}) {
  const {
    assets = null,
    renderScale = 1,
    showShadow = true,
    showBarkBubble = true,
  } = options;

  const state = lily.animState || 'idle';
  const t = lily.animTime || 0;
  const facing = lily.facing === -1 ? -1 : 1;
  const scaleX = (lily.scaleX ?? 1) * renderScale;
  const scaleY = (lily.scaleY ?? 1) * renderScale;

  // Ayakların yere bastığı merkez nokta
  const anchorX = lily.x + lily.w / 2;
  const anchorY = lily.y + lily.h;

  // Sprite-ready kontrolü
  const spriteKey =
    state === 'fall' ? 'lily_jump' : `lily_${state === 'push' || state === 'bark' ? 'idle' : state}`;
  const sprite = assets?.get(spriteKey);
  if (sprite) {
    ctx.save();
    ctx.translate(anchorX, anchorY);
    ctx.scale(facing * scaleX, scaleY);
    ctx.drawImage(sprite, -lily.w / 2, -lily.h, lily.w, lily.h);
    ctx.restore();
    return;
  }

  // Zemin gölgesi
  if (showShadow) {
    ctx.save();
    ctx.fillStyle = COLORS.shadow;
    const shadowW = state === 'sleep' ? 25 * renderScale : 19 * renderScale;
    const shadowH = 4.5 * renderScale;
    ctx.beginPath();
    ctx.ellipse(anchorX, anchorY + 1, shadowW, shadowH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(anchorX, anchorY);
  ctx.scale(facing * scaleX, scaleY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (state === 'sleep') {
    drawSleepPose(ctx, t, lily.outfit !== 'natural');
    ctx.restore();
    return;
  }

  // Duruma göre vücut hareketi ve eğim
  const isRunning = state === 'run';
  const isJumping = state === 'jump' || state === 'fall';
  const isPushing = state === 'push';
  const isBarking = state === 'bark';

  const walkCycle = t * 14;
  const walkBounce = isRunning ? Math.abs(Math.sin(walkCycle)) * -3.2 : Math.sin(t * 3.2) * -0.6;
  const leanAngle = isPushing ? 0.16 : isRunning ? 0.06 : isBarking ? -0.1 : 0;

  // Yerde duran bacaklar için küçük gövde dönüşü
  ctx.translate(0, walkBounce);
  ctx.rotate(leanAngle);

  // 1. Arka bacaklar
  drawBackLegs(ctx, state, walkCycle);

  // 2. Sallanan tüylü kuyruk
  drawTail(ctx, t, state);

  // 3. Gövde & krem göğüs yakası
  drawTorso(ctx, lily.outfit !== 'natural');

  // 4. Ön bacaklar ve zarif patiler
  drawFrontLegs(ctx, state, walkCycle);

  // 5. Apple-head kafa, dev kulaklar, iri parlak gözler ve ifade
  drawHead(ctx, lily, t, state);

  // 6. Havlama dalgası ve "HAV!" balonu
  if (isBarking && showBarkBubble) {
    drawBarkEffects(ctx, t, facing);
  }

  ctx.restore();
}

function drawBackLegs(ctx, state, walkCycle) {
  const isRunning = state === 'run';
  const isAir = state === 'jump' || state === 'fall';

  const hindSwing = isRunning ? Math.sin(walkCycle + Math.PI) * 5.5 : isAir ? -4 : 0;
  const frontFarSwing = isRunning ? Math.sin(walkCycle) * 5.5 : isAir ? 3.5 : 0;

  // Arka sağ/uzak bacak (but + ince pati)
  drawSingleLeg(ctx, -11 + hindSwing * 0.6, -13, -12 + hindSwing, 0, LILY_COLORS.coatBack, true);
  // Ön uzak bacak
  drawSingleLeg(ctx, 7 + frontFarSwing * 0.5, -13, 8 + frontFarSwing, 0, LILY_COLORS.coatBack, false);
}

function drawFrontLegs(ctx, state, walkCycle) {
  const isRunning = state === 'run';
  const isAir = state === 'jump' || state === 'fall';
  const isPushing = state === 'push';

  const hindNearSwing = isRunning ? Math.sin(walkCycle) * 5.5 : isAir ? -2.5 : 0;
  const frontNearSwing = isRunning ? Math.sin(walkCycle + Math.PI) * 5.5 : isAir ? 4 : isPushing ? 4 : 0;

  // Arka yakın bacak
  drawSingleLeg(ctx, -8 + hindNearSwing * 0.6, -12, -9 + hindNearSwing, 0, LILY_COLORS.coatBase, true);
  // Ön yakın bacak
  drawSingleLeg(ctx, 10 + frontNearSwing * 0.5, -12, 11 + frontNearSwing, 0, LILY_COLORS.coatBase, false);
}

function drawSingleLeg(ctx, topX, topY, footX, footY, color, isHind) {
  ctx.save();
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;

  ctx.beginPath();
  if (isHind) {
    // Hafif kıvrımlı arka but
    ctx.moveTo(topX - 3, topY);
    ctx.quadraticCurveTo(topX - 5, (topY + footY) * 0.5, footX - 2, footY - 1.5);
    ctx.lineTo(footX + 2.5, footY - 1.5);
    ctx.quadraticCurveTo(topX + 3, (topY + footY) * 0.5, topX + 3, topY);
  } else {
    // İnce zarif ön bacak
    ctx.moveTo(topX - 2.2, topY);
    ctx.lineTo(footX - 2, footY - 1.5);
    ctx.lineTo(footX + 2.2, footY - 1.5);
    ctx.lineTo(topX + 2.2, topY);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Minik krem pati ucu
  ctx.fillStyle = LILY_COLORS.coatCream;
  ctx.beginPath();
  ctx.ellipse(footX + 0.8, footY - 1.5, 2.7, 1.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawTail(ctx, t, state) {
  const wagSpeed = state === 'run' || state === 'bark' ? 16 : 7.5;
  const wagAngle = Math.sin(t * wagSpeed) * 0.35;

  ctx.save();
  ctx.translate(-14, -18);
  ctx.rotate(-0.45 + wagAngle);

  // Kuyruk ana şekli (yukarı kıvrılan ince tüylü kuyruk)
  ctx.fillStyle = LILY_COLORS.coatBase;
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.quadraticCurveTo(-11, -3, -12, -14);
  ctx.quadraticCurveTo(-9, -16, -6, -12);
  ctx.quadraticCurveTo(-5, -4, 2, -1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Krem kuyruk ucu vurgusu
  ctx.fillStyle = LILY_COLORS.coatCream;
  ctx.beginPath();
  ctx.ellipse(-10, -12, 2.4, 3.2, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTorso(ctx, hasDress) {
  ctx.save();
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 2.2;

  // Gövde ana formu
  ctx.fillStyle = LILY_COLORS.coatBase;
  ctx.beginPath();
  ctx.ellipse(0, -16, 15.5, 8.8, -0.04, 0, Math.PI * 2);
  ctx.fill();

  // Sırt karamel gölgesi
  ctx.fillStyle = LILY_COLORS.coatBack;
  ctx.beginPath();
  ctx.ellipse(-1, -19.5, 12.5, 4.2, -0.05, Math.PI, Math.PI * 2);
  ctx.fill();

  // Krem göğüs yakası (Chihuahua chest ruff)
  ctx.fillStyle = LILY_COLORS.coatCream;
  ctx.beginPath();
  ctx.ellipse(11, -15, 6.2, 6.8, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Gövde dış konturu
  ctx.beginPath();
  ctx.ellipse(0, -16, 15.5, 8.8, -0.04, 0, Math.PI * 2);
  ctx.stroke();

  if (hasDress) {
    drawGinghamDress(ctx);
  }

  ctx.restore();
}

function drawGinghamDress(ctx) {
  ctx.save();
  // Pastel mavi-beyaz pötikare elbise gövdesi
  ctx.beginPath();
  ctx.moveTo(9, -23.5);
  ctx.quadraticCurveTo(-2, -25, -13, -21.5);
  ctx.quadraticCurveTo(-16, -15.5, -13, -10.5);
  ctx.quadraticCurveTo(-2, -9.5, 8.5, -10.5);
  ctx.quadraticCurveTo(12, -16.5, 9, -23.5);
  ctx.closePath();

  // Kırpma maskesi içine pötikare desen
  ctx.save();
  ctx.clip();
  ctx.fillStyle = LILY_COLORS.dressWhite;
  ctx.fillRect(-18, -28, 34, 22);

  ctx.fillStyle = LILY_COLORS.dressBlue;
  const step = 4.2;
  for (let gx = -18; gx < 16; gx += step * 2) {
    ctx.fillRect(gx, -28, step, 22);
  }
  ctx.globalAlpha = 0.55;
  for (let gy = -28; gy < -6; gy += step * 2) {
    ctx.fillRect(-18, gy, 34, step);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Elbise konturu
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Etek ucu fırfırı (beyaz dantel dalgalar)
  ctx.fillStyle = LILY_COLORS.dressWhite;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const rx = -12.5 + i * 5.5;
    ctx.arc(rx + 2.5, -10.5, 3.1, 0, Math.PI);
  }
  ctx.fill();
  ctx.stroke();

  // Sırtında minik beyaz-sarı papatya detayı
  ctx.fillStyle = LILY_COLORS.dressWhite;
  ctx.beginPath();
  ctx.arc(-3, -19.5, 2.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = LILY_COLORS.bellYellow;
  ctx.beginPath();
  ctx.arc(-3, -19.5, 1.2, 0, Math.PI * 2);
  ctx.fill();

  // Renkli boncuklu tasma ve sarı zil
  const beads = [
    { x: 10, y: -21, c: LILY_COLORS.collarRed },
    { x: 11.5, y: -18.5, c: LILY_COLORS.collarGreen },
    { x: 11.5, y: -15.5, c: LILY_COLORS.collarBlue },
  ];
  for (const b of beads) {
    ctx.fillStyle = b.c;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = LILY_COLORS.outline;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Minik sarı zil
  ctx.fillStyle = LILY_COLORS.bellYellow;
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(13.2, -13, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHead(ctx, lily, t, state) {
  const isBarking = state === 'bark';
  const isRunning = state === 'run';
  const isAir = state === 'jump' || state === 'fall';
  const isPushing = state === 'push';

  const headTilt = isBarking ? -0.22 : isPushing ? 0.12 : Math.sin(t * 2.8) * 0.03;
  const earTwitch = Math.sin(t * 5.2) > 0.94 ? 0.1 : 0;
  const earSweep = isAir ? -0.22 : isRunning ? -0.08 : 0;

  ctx.save();
  ctx.translate(12, -25);
  ctx.rotate(headTilt);

  // 1. Arka (uzak) dev kulak
  drawEar(ctx, 3, -8, 0.28 + earSweep + earTwitch, false);

  // 2. Apple-head kubbeli kafa + kısa sivri burun silüeti
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 2.2;
  ctx.fillStyle = LILY_COLORS.coatBase;

  ctx.beginPath();
  ctx.arc(0, -2, 11.2, 0, Math.PI * 2);
  ctx.fill();

  // Krem alın / yanak vurgusu
  ctx.fillStyle = LILY_COLORS.coatCream;
  ctx.beginPath();
  ctx.ellipse(4.5, 1.5, 7, 5.8, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Kafa dış konturu
  ctx.beginPath();
  ctx.arc(0, -2, 11.2, 0, Math.PI * 2);
  ctx.stroke();

  // Kısa Chihuahua burnu (muzzle)
  ctx.fillStyle = LILY_COLORS.coatCream;
  ctx.beginPath();
  ctx.ellipse(10.5, 1.2, 5.2, 4.1, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sıcak kakao kahverengisi burun ucu
  ctx.fillStyle = LILY_COLORS.nose;
  ctx.beginPath();
  ctx.ellipse(14.6, 0.1, 2.5, 2.0, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Burun parlama noktası
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.arc(14.1, -0.6, 0.75, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Ağız ve pembe dil
  if (isBarking) {
    // Açık havlama ağzı
    ctx.fillStyle = '#5c2c2c';
    ctx.strokeStyle = LILY_COLORS.outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(11.2, 4.2, 3.2, 2.7, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = LILY_COLORS.tongue;
    ctx.beginPath();
    ctx.ellipse(12.2, 5.4, 2.1, 1.4, 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (isRunning || state === 'jump') {
    // Mutlu koşma gülümsemesi + minik pembe dil
    ctx.strokeStyle = LILY_COLORS.outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(10.2, 2.7, 2.5, 0.1, Math.PI - 0.1);
    ctx.stroke();

    ctx.fillStyle = LILY_COLORS.tongue;
    ctx.beginPath();
    ctx.ellipse(11.2, 4.8, 1.7, 2.1, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Tatlı kapalı gülümseme
    ctx.strokeStyle = LILY_COLORS.outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(10.5, 2.5, 2.2, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  // Gözler (doğal göz kırpma destekli iri parlak koyu gözler)
  const blinkCycle = (lily.blinkTimer ?? t) % 4.2;
  const isBlinking = blinkCycle > 4.04;

  // Göz çevresi yumuşak bal-kahve gölgesi
  ctx.fillStyle = LILY_COLORS.eyeRing;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.ellipse(4.8, -2.5, 4.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (isBlinking) {
    ctx.strokeStyle = LILY_COLORS.outline;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(5.2, -2.2, 2.8, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else {
    // İri, yuvarlak, parlak koyu kahverengi göz
    ctx.fillStyle = LILY_COLORS.eye;
    ctx.beginPath();
    ctx.arc(5.4, -2.6, 3.3, 0, Math.PI * 2);
    ctx.fill();

    // Uzak göz (hafif perspektif)
    ctx.beginPath();
    ctx.arc(10.4, -3.0, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Çift beyaz ışık parıltısı (catchlight)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(6.4, -3.7, 1.15, 0, Math.PI * 2);
    ctx.arc(4.4, -1.6, 0.55, 0, Math.PI * 2);
    ctx.arc(11.1, -3.8, 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  // İtme pozunda kararlı minik kaş
  if (isPushing) {
    ctx.strokeStyle = LILY_COLORS.outline;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(2.5, -6.8);
    ctx.lineTo(8.0, -5.4);
    ctx.stroke();
  }

  // 3. Ön (yakın) dev dik kulak
  drawEar(ctx, -4.5, -7.5, -0.25 + earSweep, true);

  ctx.restore();
}

function drawEar(ctx, x, y, angle, isFront) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Dış kulak (dev Chihuahua radar kulağı)
  ctx.fillStyle = isFront ? LILY_COLORS.coatBase : LILY_COLORS.coatBack;
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(-4.5, 2);
  ctx.quadraticCurveTo(-5.5, -10, -0.5, -16.5);
  ctx.quadraticCurveTo(4.8, -10, 4.5, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Kulak ucu hafif koyu karamel gölge
  ctx.fillStyle = LILY_COLORS.coatBack;
  ctx.beginPath();
  ctx.ellipse(-0.4, -13.5, 2.1, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Şeftali-pembe iç kulak
  ctx.fillStyle = isFront ? LILY_COLORS.earInner : LILY_COLORS.earInnerDeep;
  ctx.beginPath();
  ctx.moveTo(-2.4, 0.5);
  ctx.quadraticCurveTo(-2.8, -7.5, -0.2, -12.2);
  ctx.quadraticCurveTo(2.4, -7.5, 2.2, 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawBarkEffects(ctx, t, facing) {
  const pulse = (t * 2.6) % 1;
  ctx.save();
  // Ağızdan yayılan dairesel ses dalgası
  ctx.strokeStyle = `rgba(217, 115, 82, ${(1 - pulse) * 0.85})`;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(28, -24, 6 + pulse * 14, -0.65, 0.65);
  ctx.stroke();

  ctx.strokeStyle = `rgba(217, 115, 82, ${(1 - pulse) * 0.55})`;
  ctx.beginPath();
  ctx.arc(28, -24, 12 + pulse * 16, -0.55, 0.55);
  ctx.stroke();

  // Çizgi roman tarzı "HAV!" balonu (metin okunaklı kalsın diye facing terslenirse düzeltilir)
  ctx.translate(22, -49);
  if (facing === -1) {
    ctx.scale(-1, 1);
  }
  ctx.fillStyle = '#fff9ee';
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 2;

  // Balon gövdesi
  ctx.beginPath();
  ctx.roundRect(-18, -11, 36, 18, 8);
  ctx.fill();
  ctx.stroke();

  // Balon kuyruğu
  ctx.beginPath();
  ctx.moveTo(-4, 7);
  ctx.lineTo(-7, 12);
  ctx.lineTo(2, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = LILY_COLORS.outline;
  ctx.font = 'bold 10px Nunito, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HAV!', 0, -2);
  ctx.restore();
}

function drawSleepPose(ctx, t, hasDress) {
  const breath = Math.sin(t * 2.2) * 0.03;

  ctx.save();
  ctx.scale(1 + breath, 1 - breath * 0.7);

  // Kıvrılmış kuyruk
  ctx.fillStyle = LILY_COLORS.coatBase;
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-14, -6, 6.5, 3.2, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Kıvrılmış gövde (donut pozu)
  ctx.fillStyle = LILY_COLORS.coatBase;
  ctx.beginPath();
  ctx.ellipse(-2, -9, 16, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = LILY_COLORS.coatBack;
  ctx.beginPath();
  ctx.ellipse(-3, -12, 12, 4.2, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(-2, -9, 16, 8.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (hasDress) {
    ctx.fillStyle = LILY_COLORS.dressBlue;
    ctx.beginPath();
    ctx.ellipse(-4, -9.5, 10, 6.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Ön patiler (çene altına uzatılmış)
  ctx.fillStyle = LILY_COLORS.coatCream;
  ctx.beginPath();
  ctx.ellipse(12, -2.5, 6.5, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Baş (patilerin üstüne yaslanmış)
  ctx.save();
  ctx.translate(9, -11);

  // Yatık kulaklar
  drawEar(ctx, -4, -5, -0.65, false);

  ctx.fillStyle = LILY_COLORS.coatBase;
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Burun
  ctx.fillStyle = LILY_COLORS.coatCream;
  ctx.beginPath();
  ctx.ellipse(8.5, 2.2, 4.2, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = LILY_COLORS.nose;
  ctx.beginPath();
  ctx.ellipse(11.6, 1.5, 2.1, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mutlu kapalı uyku gözü
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(4.2, -0.5, 2.6, 0.2, Math.PI - 0.2);
  ctx.stroke();

  drawEar(ctx, -6, -3.5, -0.85, true);
  ctx.restore();
  ctx.restore();

  // Yukarı süzülen Zzz...
  const zOffset = (t * 14) % 18;
  ctx.save();
  ctx.fillStyle = LILY_COLORS.outline;
  ctx.font = 'bold 11px Nunito, system-ui, sans-serif';
  ctx.globalAlpha = Math.max(0.2, 1 - zOffset / 18);
  ctx.fillText('Z', 16, -24 - zOffset * 0.7);
  ctx.font = 'bold 9px Nunito, system-ui, sans-serif';
  ctx.fillText('z', 24, -30 - zOffset);
  ctx.fillText('z', 30, -35 - zOffset * 1.15);
  ctx.restore();
}
