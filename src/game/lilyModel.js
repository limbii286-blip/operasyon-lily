import { COLORS, LILY_COLORS } from './constants.js';

/**
 * Lily karakterini (gerçekçi apple-head Chihuahua oranları, derinlikli tüy gradyanları,
 * katmanlı kulak kıvrımı, iris/göz bebeği detaylı iri gözler, pastel mavi pötikare elbise
 * ve sarı zilli tasma) Cozy 2D kitap illüstrasyonu tarzında çizer.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./player.js').Lily} lily
 * @param {{ assets?: import('./assets.js').AssetManager, renderScale?: number, showShadow?: boolean, showBarkBubble?: boolean, isEscaping?: boolean, hasSock?: boolean, sad?: boolean }} [options]
 */
export function drawLily(ctx, lily, options = {}) {
  const {
    assets = null,
    renderScale = 1,
    showShadow = true,
    showBarkBubble = true,
    isEscaping = false,
    hasSock = false,
    sad = false,
  } = options;

  const state = lily.animState || 'idle';
  const t = lily.animTime || 0;
  const facing = lily.facing === -1 ? -1 : 1;
  const scaleX = (lily.scaleX ?? 1) * renderScale;
  const scaleY = (lily.scaleY ?? 1) * renderScale;

  const anchorX = lily.x + lily.w / 2;
  const anchorY = lily.y + lily.h;

  let sprite = null;
  let idleSprite = null;
  let runSprite = null;
  let runSheet = null;
  let carrySprite = null;

  if (state === 'sleep') {
    sprite =
      lily.outfit !== 'natural'
        ? (assets?.get('lily_sleep_gingham') ?? assets?.get('lily_sleep') ?? null)
        : (assets?.get('lily_sleep') ?? null);
  } else {
    const prefix = lily.outfit === 'natural' ? 'lily_natural_' : 'lily_';
    idleSprite = assets?.get(`${prefix}idle`) ?? null;
    runSprite = assets?.get(`${prefix}run`) ?? null;
    runSheet = assets?.get(`${prefix}run_sheet`) ?? null;
    carrySprite = assets?.get(`${prefix}carry`) ?? null;
    sprite = idleSprite ?? runSprite ?? carrySprite;
  }

  if (sprite) {
    drawLilySprite(ctx, sprite, {
      anchorX,
      anchorY,
      state,
      t,
      facing,
      scaleX,
      scaleY,
      renderScale,
      showShadow,
      showBarkBubble,
      hasCarry: Boolean(hasSock || isEscaping),
      sad: Boolean(sad || state === 'sad'),
      vx: lily.vx || 0,
      vy: lily.vy || 0,
      idleSprite,
      runSprite,
      runSheet,
      carrySprite,
    });
    return;
  }

  if (showShadow) {
    ctx.save();
    ctx.fillStyle = COLORS.shadow;
    const shadowW = state === 'sleep' ? 25 * renderScale : 20 * renderScale;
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

  const isRunning = state === 'run';
  const isPushing = state === 'push';
  const isBarking = state === 'bark';

  const walkCycle = t * 14;
  const walkBounce = isRunning
    ? Math.abs(Math.sin(walkCycle)) * -3.0
    : Math.sin(t * 3.0) * -0.5;
  const leanAngle = isPushing ? 0.16 : isRunning ? 0.05 : isBarking ? -0.1 : 0;

  ctx.translate(0, walkBounce);
  ctx.rotate(leanAngle);

  drawBackLegs(ctx, state, walkCycle);
  drawTail(ctx, t, state);
  drawTorso(ctx, lily.outfit !== 'natural');
  drawFrontLegs(ctx, state, walkCycle);
  drawHead(ctx, lily, t, state);

  if (isBarking && showBarkBubble) {
    drawBarkEffects(ctx, t, facing);
  }

  ctx.restore();
}

function drawLilySprite(
  ctx,
  sprite,
  {
    anchorX,
    anchorY,
    state,
    t,
    facing,
    scaleX,
    scaleY,
    renderScale,
    showShadow,
    showBarkBubble,
    hasCarry = false,
    sad = false,
    vx = 0,
    vy = 0,
    idleSprite = null,
    runSprite = null,
    runSheet = null,
    carrySprite = null,
  },
) {
  if (showShadow) {
    ctx.save();
    ctx.fillStyle = COLORS.shadow;
    const shadowW = state === 'sleep' ? 25 * renderScale : 20 * renderScale;
    const shadowH = 4.5 * renderScale;
    ctx.beginPath();
    ctx.ellipse(anchorX, anchorY + 1, shadowW, shadowH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const isSleep = state === 'sleep';
  const isSad = sad || state === 'sad';
  let activeSprite = sprite;
  let sheetFrameIdx = -1;
  let bounceY = 0;
  let tilt = 0;
  let stretchX = 1;
  let stretchY = 1;
  let skewX = 0;

  if (isSleep) {
    stretchY = 1 + Math.sin(t * 2.1) * 0.03;
  } else if (isSad) {
    activeSprite = hasCarry ? (carrySprite || idleSprite || sprite) : (idleSprite || sprite);
    tilt = 0.12;
    stretchY = 0.94;
    stretchX = 1.03;
    bounceY = Math.sin(t * 10) * 0.7;
  } else if (state === 'run') {
    const speedRatio = Math.min(1.4, Math.max(0.55, Math.abs(vx) / 220));
    if (runSheet && runSheet.naturalWidth >= 4) {
      const fps = (hasCarry ? 11.2 : 10.5) * speedRatio;
      sheetFrameIdx = Math.floor(t * fps) % 4;
      activeSprite = runSheet;
      bounceY = sheetFrameIdx === 2 || sheetFrameIdx === 3 ? -2.2 : 0;
      tilt = 0.025;
    } else if (hasCarry) {
      const cycle = t * 14 * speedRatio;
      const wave = Math.sin(cycle);
      activeSprite = carrySprite || runSprite || sprite;
      bounceY = -Math.abs(wave) * 3.2;
      tilt = wave * 0.045 + 0.035;
      stretchX = 1 + wave * 0.03;
      stretchY = 1 - wave * 0.025;
    } else {
      const cycle = t * 13 * speedRatio;
      const wave = Math.sin(cycle);
      activeSprite = runSprite || sprite;
      bounceY = -Math.abs(wave) * 3.2;
      tilt = 0.035;
      stretchX = 1 + wave * 0.03;
      stretchY = 1 - wave * 0.025;
    }
  } else if (state === 'push') {
    if (runSheet && runSheet.naturalWidth >= 4) {
      sheetFrameIdx = Math.floor(t * 6.5) % 4;
      activeSprite = runSheet;
      tilt = 0.14;
    } else {
      const pushStep = Math.sin(t * 12);
      activeSprite = hasCarry
        ? (carrySprite || runSprite || sprite)
        : (runSprite || sprite);
      tilt = 0.15;
      stretchX = 1 + pushStep * 0.03;
      stretchY = 1 - pushStep * 0.025;
    }
  } else if (state === 'jump' || state === 'fall') {
    activeSprite = hasCarry ? (carrySprite || runSprite || sprite) : (runSprite || idleSprite || sprite);
    tilt = Math.max(-0.22, Math.min(0.2, (vy / 520) * 0.22));
    stretchY = 1 + Math.min(0.1, Math.abs(vy) / 4800);
    stretchX = 1 / stretchY;
  } else if (state === 'bark') {
    activeSprite = hasCarry ? (carrySprite || idleSprite || sprite) : (idleSprite || sprite);
    tilt = -0.12;
  } else {
    activeSprite = hasCarry ? (carrySprite || idleSprite || sprite) : (idleSprite || sprite);
    const breath = Math.sin(t * 3.2);
    stretchY = 1 + breath * 0.024;
    stretchX = 1 - breath * 0.012;
  }

  const baseTargetH = isSleep ? 34 : 44;
  const targetH = sheetFrameIdx >= 0 ? baseTargetH * (256 / 210) : baseTargetH;
  const sheetFootOffset = sheetFrameIdx >= 0 ? targetH * (12 / 256) : 0;
  const srcW =
    sheetFrameIdx >= 0
      ? activeSprite.naturalWidth / 4
      : activeSprite.naturalWidth || 1;
  const srcH = activeSprite.naturalHeight || 1;
  const aspect = srcW && srcH ? srcW / srcH : 1;
  const targetW = targetH * aspect;

  ctx.save();
  ctx.translate(anchorX, anchorY + bounceY);
  ctx.scale(facing * scaleX, scaleY);

  ctx.save();
  ctx.scale(stretchX, stretchY);
  if (skewX !== 0) {
    ctx.transform(1, 0, skewX, 1, 0, 0);
  }
  ctx.rotate(tilt);
  if (sheetFrameIdx >= 0) {
    ctx.drawImage(
      activeSprite,
      sheetFrameIdx * srcW,
      0,
      srcW,
      srcH,
      -targetW / 2,
      -targetH + sheetFootOffset,
      targetW,
      targetH,
    );
    if (hasCarry) {
      drawCarriedSock(ctx, targetW * 0.36, -targetH * 0.43 + sheetFootOffset, t);
    }
  } else {
    ctx.drawImage(activeSprite, -targetW / 2, -targetH, targetW, targetH);
  }

  if (isSad) {
    // Üzgün köpek yavrusu ifadesi (düşük kaşlar, gözyaşı damlası, bükük dudak)
    const fx = targetW * 0.23;
    const fy = -targetH * 0.62;
    ctx.strokeStyle = LILY_COLORS.outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(fx - 7, fy - 4.5);
    ctx.lineTo(fx - 1.5, fy - 7);
    ctx.moveTo(fx + 5, fy - 7);
    ctx.lineTo(fx + 9.5, fy - 4.5);
    ctx.stroke();

    // Parlak mavi gözyaşı damlası
    ctx.fillStyle = '#7ec4e8';
    ctx.strokeStyle = '#4a3525';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(fx - 2.5, fy + 1.5);
    ctx.quadraticCurveTo(fx - 5, fy + 5.5, fx - 2.5, fy + 7);
    ctx.quadraticCurveTo(fx, fy + 5.5, fx - 2.5, fy + 1.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(fx - 3.1, fy + 4.8, 0.8, 0, Math.PI * 2);
    ctx.fill();

    // Küçük üzgün ağız çizgisi
    ctx.strokeStyle = LILY_COLORS.outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(fx + 7, fy + 6.8, 2.5, Math.PI + 0.35, -0.35);
    ctx.stroke();
  }
  ctx.restore();

  if (isSleep) {
    ctx.save();
    if (facing === -1) {
      ctx.scale(-1, 1);
    }
    const zRise = (t * 14) % 18;
    ctx.fillStyle = LILY_COLORS.outline;
    ctx.globalAlpha = 1 - zRise / 20;
    ctx.font = 'bold 11px Nunito, system-ui, sans-serif';
    ctx.fillText('z', 14, -18 - zRise);
    ctx.font = 'bold 9px Nunito, system-ui, sans-serif';
    ctx.fillText('Z', 22, -25 - zRise * 0.7);
    ctx.restore();
  } else if (state === 'bark' && showBarkBubble) {
    drawBarkEffects(ctx, t, facing);
  }

  ctx.restore();
}

function drawBackLegs(ctx, state, walkCycle) {
  const isRunning = state === 'run';
  const isAir = state === 'jump' || state === 'fall';
  const hindSwing = isRunning ? Math.sin(walkCycle + Math.PI) * 5.2 : isAir ? -4 : 0;
  const frontFarSwing = isRunning ? Math.sin(walkCycle) * 5.2 : isAir ? 3.5 : 0;

  drawSingleLeg(ctx, -11 + hindSwing * 0.5, -13, -12 + hindSwing, 0, LILY_COLORS.coatBack, true);
  drawSingleLeg(ctx, 7 + frontFarSwing * 0.5, -13, 8 + frontFarSwing, 0, LILY_COLORS.coatBack, false);
}

function drawFrontLegs(ctx, state, walkCycle) {
  const isRunning = state === 'run';
  const isAir = state === 'jump' || state === 'fall';
  const isPushing = state === 'push';
  const hindNearSwing = isRunning ? Math.sin(walkCycle) * 5.2 : isAir ? -2.5 : 0;
  const frontNearSwing = isRunning
    ? Math.sin(walkCycle + Math.PI) * 5.2
    : isAir
      ? 4
      : isPushing
        ? 4
        : 0;

  drawSingleLeg(ctx, -8 + hindNearSwing * 0.5, -12, -9 + hindNearSwing, 0, LILY_COLORS.coatBase, true);
  drawSingleLeg(ctx, 10 + frontNearSwing * 0.5, -12, 11 + frontNearSwing, 0, LILY_COLORS.coatBase, false);
}

function drawSingleLeg(ctx, topX, topY, footX, footY, color, isHind) {
  ctx.save();
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.9;

  ctx.beginPath();
  if (isHind) {
    // Gerçekçi kalça ve diz kıvrımlı Chihuahua arka bacağı
    ctx.moveTo(topX - 3.2, topY);
    ctx.quadraticCurveTo(topX - 5.8, topY + 5, footX - 2.2, footY - 2);
    ctx.lineTo(footX + 2.2, footY - 2);
    ctx.quadraticCurveTo(topX + 2.8, topY + 6, topX + 3.2, topY);
  } else if (state === 'sad') {
    ctx.strokeStyle = LILY_COLORS.outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(10.5, 4.4, 2.2, Math.PI + 0.25, -0.25);
    ctx.stroke();

    // Üzgün kaş & gözyaşı
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-2, -6.5);
    ctx.lineTo(2.5, -8.5);
    ctx.moveTo(6.5, -8.5);
    ctx.lineTo(10.5, -6.5);
    ctx.stroke();

    ctx.fillStyle = '#7ec4e8';
    ctx.beginPath();
    ctx.arc(3.5, 1.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.moveTo(topX - 2.1, topY);
    ctx.lineTo(footX - 1.8, footY - 2);
    ctx.lineTo(footX + 2.0, footY - 2);
    ctx.lineTo(topX + 2.2, topY);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Krem pati & minik tırnak çizgisi
  ctx.fillStyle = LILY_COLORS.coatCream;
  ctx.beginPath();
  ctx.ellipse(footX + 0.9, footY - 1.6, 2.8, 1.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawTail(ctx, t, state) {
  const wagSpeed = state === 'run' || state === 'bark' ? 16 : 7.5;
  const wagAngle = Math.sin(t * wagSpeed) * 0.34;

  ctx.save();
  ctx.translate(-14, -18);
  ctx.rotate(-0.45 + wagAngle);

  const grad = ctx.createLinearGradient(0, 0, -12, -14);
  grad.addColorStop(0, LILY_COLORS.coatBack);
  grad.addColorStop(0.65, LILY_COLORS.coatBase);
  grad.addColorStop(1, LILY_COLORS.coatCream);

  ctx.fillStyle = grad;
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 1.9;

  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.quadraticCurveTo(-11, -3, -12, -14);
  ctx.quadraticCurveTo(-9, -16, -6, -12);
  ctx.quadraticCurveTo(-5, -4, 2, -1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawTorso(ctx, hasDress) {
  ctx.save();
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 2.1;

  // Gövde tüy gradyanı (karamel sırt -> altın bej -> krem karın)
  const furGrad = ctx.createLinearGradient(0, -25, 0, -8);
  furGrad.addColorStop(0, LILY_COLORS.coatBack);
  furGrad.addColorStop(0.45, LILY_COLORS.coatBase);
  furGrad.addColorStop(1, LILY_COLORS.coatCream);

  // Kavisli göğüs ve ince Chihuahua beli
  ctx.fillStyle = furGrad;
  ctx.beginPath();
  ctx.moveTo(-14, -18);
  ctx.quadraticCurveTo(-3, -24, 11, -22);
  ctx.quadraticCurveTo(17, -18, 15, -11);
  ctx.quadraticCurveTo(6, -7.5, -3, -9);
  ctx.quadraticCurveTo(-13, -10, -15, -15);
  ctx.closePath();
  ctx.fill();

  // Krem göğüs yakası
  ctx.fillStyle = LILY_COLORS.coatCream;
  ctx.beginPath();
  ctx.ellipse(11.2, -15.5, 5.5, 6.2, 0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-14, -18);
  ctx.quadraticCurveTo(-3, -24, 11, -22);
  ctx.quadraticCurveTo(17, -18, 15, -11);
  ctx.quadraticCurveTo(6, -7.5, -3, -9);
  ctx.quadraticCurveTo(-13, -10, -15, -15);
  ctx.closePath();
  ctx.stroke();

  if (hasDress) {
    drawGinghamDress(ctx);
  }
  ctx.restore();
}

function drawGinghamDress(ctx) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(9, -23.2);
  ctx.quadraticCurveTo(-2, -24.8, -13, -21.2);
  ctx.quadraticCurveTo(-16, -15.5, -13, -10.5);
  ctx.quadraticCurveTo(-2, -9.5, 8.5, -10.5);
  ctx.quadraticCurveTo(12, -16.5, 9, -23.2);
  ctx.closePath();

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
  // Yumuşak kumaş gölgesi
  const shade = ctx.createLinearGradient(0, -25, 0, -10);
  shade.addColorStop(0, 'rgba(255,255,255,0.18)');
  shade.addColorStop(1, 'rgba(74,53,37,0.14)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = shade;
  ctx.fillRect(-18, -28, 34, 22);
  ctx.restore();

  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 1.9;
  ctx.stroke();

  // Etek ucu fırfırı
  ctx.fillStyle = LILY_COLORS.dressWhite;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const rx = -12.5 + i * 5.5;
    ctx.arc(rx + 2.5, -10.5, 3.0, 0, Math.PI);
  }
  ctx.fill();
  ctx.stroke();

  // Papatya detayı
  ctx.fillStyle = LILY_COLORS.dressWhite;
  ctx.beginPath();
  ctx.arc(-3, -19.5, 2.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = LILY_COLORS.bellYellow;
  ctx.beginPath();
  ctx.arc(-3, -19.5, 1.2, 0, Math.PI * 2);
  ctx.fill();

  // Boncuklu tasma + parlak sarı zil
  const beads = [
    { x: 10, y: -21, c: LILY_COLORS.collarRed },
    { x: 11.5, y: -18.5, c: LILY_COLORS.collarGreen },
    { x: 11.5, y: -15.5, c: LILY_COLORS.collarBlue },
  ];
  for (const b of beads) {
    ctx.fillStyle = b.c;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 1.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = LILY_COLORS.outline;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  ctx.fillStyle = LILY_COLORS.bellYellow;
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(13.2, -13, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(12.4, -13.8, 0.8, 0, Math.PI * 2);
  ctx.fill();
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

  // 1. Arka kulak
  drawEar(ctx, 3, -8, 0.28 + earSweep + earTwitch, false);

  // 2. Apple-head kafa (gradyanlı tüy tonu)
  const headGrad = ctx.createRadialGradient(-2, -6, 2, 1, -1, 13);
  headGrad.addColorStop(0, LILY_COLORS.coatCream);
  headGrad.addColorStop(0.55, LILY_COLORS.coatBase);
  headGrad.addColorStop(1, LILY_COLORS.coatBack);

  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 2.1;
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.arc(0, -2, 11.2, 0, Math.PI * 2);
  ctx.fill();

  // Krem yanak & burun kökü geçişi
  ctx.fillStyle = LILY_COLORS.coatCream;
  ctx.beginPath();
  ctx.ellipse(5, 1.5, 6.8, 5.4, -0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, -2, 11.2, 0, Math.PI * 2);
  ctx.stroke();

  // Kısa narin Chihuahua burnu (muzzle)
  ctx.fillStyle = LILY_COLORS.coatCream;
  ctx.beginPath();
  ctx.ellipse(10.6, 1.3, 5.1, 3.9, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Kakao kahverengisi burun ucu + parlama
  ctx.fillStyle = LILY_COLORS.nose;
  ctx.beginPath();
  ctx.ellipse(14.7, 0.1, 2.5, 1.9, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  ctx.arc(14.2, -0.6, 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Ağız ve pembe dil
  if (isBarking) {
    ctx.fillStyle = '#5c2c2c';
    ctx.strokeStyle = LILY_COLORS.outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(11.2, 4.2, 3.1, 2.6, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = LILY_COLORS.tongue;
    ctx.beginPath();
    ctx.ellipse(12.2, 5.4, 2.0, 1.3, 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (isRunning || state === 'jump') {
    ctx.strokeStyle = LILY_COLORS.outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(10.2, 2.7, 2.4, 0.1, Math.PI - 0.1);
    ctx.stroke();
    ctx.fillStyle = LILY_COLORS.tongue;
    ctx.beginPath();
    ctx.ellipse(11.2, 4.8, 1.6, 2.0, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (state === 'sad') {
    ctx.strokeStyle = LILY_COLORS.outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(10.5, 4.4, 2.2, Math.PI + 0.25, -0.25);
    ctx.stroke();

    // Üzgün kaş & gözyaşı
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-2, -6.5);
    ctx.lineTo(2.5, -8.5);
    ctx.moveTo(6.5, -8.5);
    ctx.lineTo(10.5, -6.5);
    ctx.stroke();

    ctx.fillStyle = '#7ec4e8';
    ctx.beginPath();
    ctx.arc(3.5, 1.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = LILY_COLORS.outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(10.5, 2.5, 2.1, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  // Gerçekçi parlak koyu kahverengi gözler (iris + göz bebeği + çift parıltı)
  const blinkCycle = (lily.blinkTimer ?? t) % 4.2;
  const isBlinking = blinkCycle > 4.04;

  ctx.fillStyle = LILY_COLORS.eyeRing;
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.ellipse(4.8, -2.5, 4.6, 4.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (isBlinking) {
    ctx.strokeStyle = LILY_COLORS.outline;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(5.2, -2.2, 2.8, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (state === 'sad') {
    ctx.strokeStyle = LILY_COLORS.outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(10.5, 4.4, 2.2, Math.PI + 0.25, -0.25);
    ctx.stroke();

    // Üzgün kaş & gözyaşı
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-2, -6.5);
    ctx.lineTo(2.5, -8.5);
    ctx.moveTo(6.5, -8.5);
    ctx.lineTo(10.5, -6.5);
    ctx.stroke();

    ctx.fillStyle = '#7ec4e8';
    ctx.beginPath();
    ctx.arc(3.5, 1.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawRealisticDogEye(ctx, 5.4, -2.6, 3.4);
    drawRealisticDogEye(ctx, 10.4, -3.0, 2.35);
  }

  if (isPushing) {
    ctx.strokeStyle = LILY_COLORS.outline;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(2.5, -6.8);
    ctx.lineTo(8.0, -5.4);
    ctx.stroke();
  }

  // 3. Ön kulak
  drawEar(ctx, -4.5, -7.5, -0.25 + earSweep, true);
  ctx.restore();
}

function drawRealisticDogEye(ctx, x, y, r) {
  // Sıcak koyu kahve iris
  ctx.fillStyle = '#4d2a16';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Derin göz bebeği
  ctx.fillStyle = '#190d07';
  ctx.beginPath();
  ctx.arc(x + r * 0.08, y, r * 0.68, 0, Math.PI * 2);
  ctx.fill();

  // Üst göz kapağı konturu
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(x, y, r, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();

  // Çift parlak ışık yansıması
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + r * 0.32, y - r * 0.34, r * 0.34, 0, Math.PI * 2);
  ctx.arc(x - r * 0.28, y + r * 0.28, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
}

function drawEar(ctx, x, y, angle, isFront) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.fillStyle = isFront ? LILY_COLORS.coatBase : LILY_COLORS.coatBack;
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 1.9;

  ctx.beginPath();
  ctx.moveTo(-4.5, 2);
  ctx.quadraticCurveTo(-5.6, -10, -0.5, -16.8);
  ctx.quadraticCurveTo(4.9, -10, 4.5, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Kulak ucu koyu karamel gölge
  ctx.fillStyle = LILY_COLORS.coatBack;
  ctx.beginPath();
  ctx.ellipse(-0.4, -13.6, 2.0, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Şeftali-pembe gradyanlı iç kulak
  const innerGrad = ctx.createLinearGradient(0, 0, 0, -13);
  innerGrad.addColorStop(0, isFront ? LILY_COLORS.earInnerDeep : '#b8685d');
  innerGrad.addColorStop(1, LILY_COLORS.earInner);
  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.moveTo(-2.4, 0.5);
  ctx.quadraticCurveTo(-2.8, -7.5, -0.2, -12.3);
  ctx.quadraticCurveTo(2.4, -7.5, 2.2, 0.5);
  ctx.closePath();
  ctx.fill();

  // Kulak kıkırdak kıvrımı
  ctx.strokeStyle = 'rgba(74, 53, 37, 0.25)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(-1.2, -2);
  ctx.quadraticCurveTo(-0.5, -6, 0.8, -7.5);
  ctx.stroke();

  ctx.restore();
}

function drawBarkEffects(ctx, t, facing) {
  const pulse = (t * 2.6) % 1;
  ctx.save();
  ctx.strokeStyle = `rgba(217, 115, 82, ${(1 - pulse) * 0.85})`;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(28, -24, 6 + pulse * 14, -0.65, 0.65);
  ctx.stroke();

  ctx.strokeStyle = `rgba(217, 115, 82, ${(1 - pulse) * 0.55})`;
  ctx.beginPath();
  ctx.arc(28, -24, 12 + pulse * 16, -0.55, 0.55);
  ctx.stroke();

  ctx.translate(22, -49);
  if (facing === -1) {
    ctx.scale(-1, 1);
  }
  ctx.fillStyle = '#fff9ee';
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-18, -11, 36, 18, 8);
  ctx.fill();
  ctx.stroke();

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

function drawCarriedSock(ctx, mx, my, t) {
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(Math.sin(t * 14) * 0.18 + 0.12);
  ctx.fillStyle = '#fdf6ec';
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, -1);
  ctx.lineTo(3, -1);
  ctx.lineTo(4.5, 5.5);
  ctx.quadraticCurveTo(8.5, 7, 8, 9.5);
  ctx.quadraticCurveTo(6.5, 11.5, 2.5, 9.5);
  ctx.lineTo(-1.5, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#d97352';
  ctx.fillRect(-0.5, 1.2, 4.2, 2);
  ctx.restore();
}

function drawSleepPose(ctx, t, hasDress) {
  const breath = Math.sin(t * 2.2) * 0.03;

  ctx.save();
  ctx.scale(1 + breath, 1 - breath * 0.7);

  ctx.fillStyle = LILY_COLORS.coatBase;
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-14, -6, 6.5, 3.2, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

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

  ctx.fillStyle = LILY_COLORS.coatCream;
  ctx.beginPath();
  ctx.ellipse(12, -2.5, 6.5, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(9, -11);
  drawEar(ctx, -4, -5, -0.65, false);

  ctx.fillStyle = LILY_COLORS.coatBase;
  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = LILY_COLORS.coatCream;
  ctx.beginPath();
  ctx.ellipse(8.5, 2.2, 4.2, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = LILY_COLORS.nose;
  ctx.beginPath();
  ctx.ellipse(11.6, 1.5, 2.1, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = LILY_COLORS.outline;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(4.2, -0.5, 2.6, 0.2, Math.PI - 0.2);
  ctx.stroke();

  drawEar(ctx, -6, -3.5, -0.85, true);
  ctx.restore();
  ctx.restore();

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
