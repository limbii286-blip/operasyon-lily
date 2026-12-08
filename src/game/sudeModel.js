import { COLORS, SUDE_COLORS } from './constants.js';
import { drawContactShadow } from './depth25d.js';

const CHARACTER_SPRITES = {
  sude: {
    idle: 'sude_idle',
    walk: 'sude_walk',
    walk_sheet: 'sude_walk_sheet',
    walkNativeFacing: 1,
    caught: 'sude_caught',
    crouch_gingham: 'sude_caught_crouch',
    crouch_natural: 'sude_caught_crouch_natural',
    hold_gingham: 'sude_caught_hold',
    hold_natural: 'sude_caught_hold_natural',
    catch_sheet_gingham: 'sude_catch_gingham_sheet',
    catch_sheet_natural: 'sude_catch_natural_sheet',
    catchSheetNativeFacing: 1,
  },
  selinay: {
    idle: 'selinay_idle',
    walk: 'selinay_walk',
    walk_sheet: 'selinay_walk_sheet',
    walkNativeFacing: 1,
    caught: 'selinay_angry',
    crouch_gingham: 'selinay_crouch_gingham',
    crouch_natural: 'selinay_crouch_natural',
    hold_gingham: 'selinay_hold_gingham',
    hold_natural: 'selinay_hold_natural',
    catch_sheet_gingham: 'selinay_catch_gingham_sheet',
    catch_sheet_natural: 'selinay_catch_natural_sheet',
    catchSheetNativeFacing: 1,
  },
  erkan: {
    idle: 'dad_idle',
    walk: 'erkan_walk',
    walk_sheet: 'erkan_walk_sheet',
    walkNativeFacing: 1,
    caught: 'erkan_angry',
    catch_sheet_gingham: 'erkan_catch_gingham_sheet',
    catch_sheet_natural: 'erkan_catch_natural_sheet',
    catchSheetNativeFacing: 1,
  },
  seyhan: {
    idle: 'seyhan_idle',
    walk: 'seyhan_walk',
    walk_sheet: 'seyhan_walk_sheet',
    walkNativeFacing: -1,
    caught: 'seyhan_angry',
    crouch_gingham: 'seyhan_crouch_gingham',
    crouch_natural: 'seyhan_crouch_natural',
    hold_gingham: 'seyhan_hold_gingham',
    hold_natural: 'seyhan_hold_natural',
    catch_sheet_gingham: 'seyhan_catch_gingham_sheet',
    catch_sheet_natural: 'seyhan_catch_natural_sheet',
    catchSheetNativeFacing: 1,
  },
};

export function hasCatcherHoldSprite(assets, character = 'sude', outfit = 'gingham') {
  const cfg = CHARACTER_SPRITES[character] || CHARACTER_SPRITES.sude;
  const sheetKey = outfit === 'natural' ? cfg.catch_sheet_natural : cfg.catch_sheet_gingham;
  if (sheetKey && assets?.get(sheetKey)) return true;
  const key = outfit === 'natural' ? cfg.hold_natural : cfg.hold_gingham;
  return Boolean(key && assets?.get(key));
}

/**
 * Sude (ve ailesi: Selinay, Erkan, Seyhan) karakterini Cozy 2.5D tarzında çizer.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number, facing?: number, mood?: 'wave' | 'peek' | 'walk' | 'happy' | 'caught' | 'check' | 'home', animTime?: number, urgent?: boolean, character?: 'sude' | 'selinay' | 'erkan' | 'seyhan' }} sude
 * @param {{ assets?: import('./assets.js').AssetManager, renderScale?: number }} [options]
 */
export function drawSude(ctx, sude, options = {}) {
  const { assets = null, renderScale = 1 } = options;
  const mood = sude.mood || 'happy';
  const facing = sude.facing === -1 ? -1 : 1;
  const t = sude.animTime || 0;
  const character = CHARACTER_SPRITES[sude.character] ? sude.character : 'sude';
  const cfg = CHARACTER_SPRITES[character];

  const isWalkingMood =
    mood === 'walk' ||
    mood === 'check' ||
    mood === 'home' ||
    mood === 'door_walk' ||
    mood === 'door_return' ||
    mood === 'door_chase' ||
    mood === 'bed_sleep_return';
  const idleSprite = assets?.get(cfg.idle) ?? assets?.get('sude_idle') ?? null;
  const isNatural = sude.lilyOutfit === 'natural';
  const crouchKey = isNatural ? cfg.crouch_natural : cfg.crouch_gingham;
  const holdKeyDefault = isNatural ? cfg.hold_natural : cfg.hold_gingham;

  const isCrouchStage =
    mood === 'caught' &&
    sude.caughtHold &&
    (sude.caughtElapsed ?? 2.8) < 1.15 &&
    Boolean(crouchKey && assets?.get(crouchKey));
  const holdKey = isCrouchStage ? crouchKey : holdKeyDefault;
  const holdSprite =
    mood === 'caught' && sude.caughtHold && holdKey
      ? (assets?.get(holdKey) ?? null)
      : null;

  const catchSheetKey = isNatural ? cfg.catch_sheet_natural : cfg.catch_sheet_gingham;
  const catchSheet =
    mood === 'caught' && sude.caughtHold && catchSheetKey
      ? (assets?.get(catchSheetKey) ?? null)
      : null;

  const spriteKey =
    mood === 'caught' || mood === 'peek'
      ? cfg.caught
      : isWalkingMood
        ? cfg.walk
        : cfg.idle;
  const sprite = holdSprite ?? assets?.get(spriteKey) ?? idleSprite;
  const walkSheet = assets?.get(cfg.walk_sheet) ?? null;
  if (sprite || catchSheet) {
    drawSudeSprite(ctx, sprite || catchSheet, sude, {
      mood,
      facing,
      t,
      renderScale,
      character,
      idleSprite,
      walkSheet,
      catchSheet,
      catchSheetNativeFacing: cfg.catchSheetNativeFacing ?? 1,
      walkNativeFacing: cfg.walkNativeFacing ?? 1,
      isHoldPose: Boolean(holdSprite),
      isCrouchPose: isCrouchStage,
    });
    return;
  }

  drawContactShadow(ctx, sude.x, sude.y + 1, 28 * renderScale, 6.5 * renderScale, 0);

  const isWalking =
    mood === 'walk' ||
    mood === 'check' ||
    mood === 'home' ||
    mood === 'door_walk' ||
    mood === 'door_return' ||
    mood === 'door_chase' ||
    mood === 'bed_sleep_return';
  const breath = isWalking
    ? Math.abs(Math.sin(t * 7.5)) * -2.8
    : Math.sin(t * 2.4) * 1.1;

  ctx.save();
  ctx.translate(sude.x, sude.y);
  ctx.scale(facing * renderScale, renderScale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  drawBackHair(ctx, breath);
  drawLegsAndSlippers(ctx, mood, t);
  drawBackArm(ctx, mood, t);
  drawStripedTop(ctx, breath);
  drawFaceAndFrontHair(ctx, mood, t, breath);
  drawFrontArm(ctx, mood, t);
  drawSpeechBubble(ctx, mood, facing, t, sude.urgent);

  ctx.restore();
}

function drawSudeSprite(
  ctx,
  sprite,
  sude,
  {
    mood,
    facing,
    t,
    renderScale,
    character = 'sude',
    idleSprite = null,
    walkSheet = null,
    catchSheet = null,
    catchSheetNativeFacing = 1,
    walkNativeFacing = 1,
    isHoldPose = false,
    isCrouchPose = false,
  },
) {
  const isWalking =
    mood === 'walk' ||
    mood === 'check' ||
    mood === 'home' ||
    mood === 'door_walk' ||
    mood === 'door_return' ||
    mood === 'door_chase' ||
    mood === 'bed_sleep_return';
  const isCaught = mood === 'caught' || mood === 'peek';

  const stepSpeed = sude.urgent || mood === 'door_chase' ? 10.5 : 7.8;
  const cycle = t * stepSpeed;
  const strideWave = Math.sin(cycle);

  if (isWalking) {
    drawContactShadow(
      ctx,
      sude.x,
      sude.y + 1,
      (25 + Math.abs(strideWave) * 7) * renderScale,
      6.2 * renderScale,
      0,
    );
  } else {
    drawContactShadow(ctx, sude.x, sude.y + 1, 28 * renderScale, 6.5 * renderScale, 0);
  }

  const targetH = isCrouchPose ? 98 : 128;

  if (isWalking) {
    if (walkSheet && walkSheet.naturalWidth >= 4) {
      const fps = sude.urgent || mood === 'door_chase' ? 7.6 : 5.4;
      const frameIdx = Math.floor(t * fps) % 4;
      const srcW = walkSheet.naturalWidth / 4;
      const srcH = walkSheet.naturalHeight || 480;
      const sheetTargetH = targetH * (480 / 452);
      const sheetFootOffset = sheetTargetH * (8 / 480);
      const targetW = sheetTargetH * (srcW / srcH);
      const bobY = -Math.abs(Math.sin(t * fps * Math.PI * 0.5)) * 2.0 * renderScale;

      ctx.save();
      ctx.translate(sude.x, sude.y + bobY);
      ctx.scale(facing * renderScale, renderScale);
      ctx.drawImage(
        walkSheet,
        frameIdx * srcW,
        0,
        srcW,
        srcH,
        -targetW / 2,
        -sheetTargetH + sheetFootOffset,
        targetW,
        sheetTargetH,
      );

      ctx.save();
      ctx.translate(0, -14);
      drawSpeechBubble(ctx, mood, facing, t, sude.urgent, character);
      ctx.restore();
      ctx.restore();
      return;
    }

    const natW = sprite.naturalWidth || 200;
    const natH = sprite.naturalHeight || 480;
    const targetW = targetH * (natW / natH);
    const bobY = -Math.abs(strideWave) * 3.0 * renderScale;

    ctx.save();
    ctx.translate(sude.x, sude.y + bobY);
    ctx.scale(facing * renderScale, renderScale);
    ctx.save();
    ctx.scale(walkNativeFacing, 1);
    ctx.rotate(strideWave * 0.018);
    ctx.drawImage(sprite, -targetW / 2, -targetH, targetW, targetH);
    ctx.restore();

    ctx.save();
    ctx.translate(0, -14);
    drawSpeechBubble(ctx, mood, facing, t, sude.urgent, character);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (catchSheet && catchSheet.naturalWidth >= 4) {
    const ce = sude.caughtElapsed ?? 2.8;
    const frameIdx = ce < 0.55 ? 0 : ce < 1.1 ? 1 : ce < 1.65 ? 2 : 3;
    const srcW = catchSheet.naturalWidth / 4;
    const srcH = catchSheet.naturalHeight || 480;
    const sheetTargetH = 128 * (480 / 452);
    const sheetFootOffset = sheetTargetH * (8 / 480);
    const targetW = sheetTargetH * (srcW / srcH);
    const tilt = frameIdx === 3 ? Math.sin(t * 4) * 0.012 : 0;

    ctx.save();
    ctx.translate(sude.x, sude.y);
    ctx.scale(facing * renderScale, renderScale);

    ctx.save();
    ctx.scale(catchSheetNativeFacing, 1);
    ctx.rotate(tilt);
    ctx.drawImage(
      catchSheet,
      frameIdx * srcW,
      0,
      srcW,
      srcH,
      -targetW / 2,
      -sheetTargetH + sheetFootOffset,
      targetW,
      sheetTargetH,
    );
    ctx.restore();

    drawSpeechBubble(ctx, mood, facing, t, sude.urgent, character);
    ctx.restore();
    return;
  }

  let tilt = 0;
  let sy = 1;
  if (isCaught) {
    tilt = Math.sin(t * 3.5) * 0.015;
  } else {
    sy = 1 + Math.sin(t * 2.6) * 0.012;
    if (mood === 'wave') {
      tilt = Math.sin(t * 5.2) * 0.03;
    }
  }

  const aspect = sprite.naturalWidth && sprite.naturalHeight ? sprite.naturalWidth / sprite.naturalHeight : 0.45;
  const targetW = targetH * aspect;
  // sude_caught_hold.png sola baktığı için nativeFacing = -1, diğerleri sağa (+1)
  const nativeFacing = isHoldPose ? -1 : 1;

  ctx.save();
  ctx.translate(sude.x, sude.y);
  ctx.scale(facing * renderScale, renderScale);

  ctx.save();
  ctx.scale(nativeFacing, sy);
  ctx.rotate(tilt);
  ctx.drawImage(sprite, -targetW / 2, -targetH, targetW, targetH);
  ctx.restore();

  if (mood === 'caught') {
    // Sude'nin yüzü yavaşça kızarır (sıcak kırmızı yanak & yüz kızarması)
    const blushAlpha = Math.min(1, (sude.caughtElapsed ?? 2.8) / 0.8);
    ctx.save();
    ctx.globalAlpha = blushAlpha;
    if (isHoldPose) {
      ctx.scale(-1, 1);
    }
    const blushX = isCrouchPose ? 10 : 8;
    const blushY = isCrouchPose ? -76 : -104;
    const flushGrad = ctx.createRadialGradient(blushX, blushY, 2, blushX, blushY, 20);
    flushGrad.addColorStop(0, 'rgba(232, 62, 58, 0.46)');
    flushGrad.addColorStop(1, 'rgba(232, 62, 58, 0)');
    ctx.fillStyle = flushGrad;
    ctx.beginPath();
    ctx.arc(blushX, blushY, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(225, 55, 52, 0.38)';
    ctx.beginPath();
    ctx.ellipse(blushX - 6, blushY + 3, 5.2, 3.0, -0.1, 0, Math.PI * 2);
    ctx.ellipse(blushX + 6, blushY + 3, 4.6, 2.8, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    if (facing === -1) {
      ctx.scale(-1, 1);
    }
    const bangY = isCrouchPose ? -88 : -112;
    ctx.fillStyle = COLORS.danger;
    ctx.strokeStyle = '#fff9ee';
    ctx.lineWidth = 2.5;
    ctx.font = 'bold 16px Nunito, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText('!', 22, bangY);
    ctx.fillText('!', 22, bangY);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(0, isCrouchPose ? 16 : -14);
  drawSpeechBubble(ctx, mood, facing, t, sude.urgent, character);
  ctx.restore();
  ctx.restore();
}

function drawBackHair(ctx, breath) {
  ctx.save();
  ctx.translate(0, breath * 0.5);

  const hairGrad = ctx.createLinearGradient(0, -115, 0, -42);
  hairGrad.addColorStop(0, SUDE_COLORS.hairShadow);
  hairGrad.addColorStop(0.45, SUDE_COLORS.hairBase);
  hairGrad.addColorStop(1, SUDE_COLORS.hairHighlight);

  ctx.fillStyle = hairGrad;
  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 2.1;

  // S-kıvrımlı omuzdan aşağı dalgalı saç silüeti
  ctx.beginPath();
  ctx.moveTo(-17, -100);
  ctx.bezierCurveTo(-28, -86, -22, -68, -25, -54);
  ctx.quadraticCurveTo(-22, -43, -13, -43);
  ctx.lineTo(13, -43);
  ctx.quadraticCurveTo(22, -45, 22, -57);
  ctx.bezierCurveTo(24, -74, 21, -92, 14, -106);
  ctx.quadraticCurveTo(0, -118, -17, -100);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Altın-karamel saç ışıltı bukleleri
  ctx.strokeStyle = SUDE_COLORS.hairHighlight;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-17, -79);
  ctx.bezierCurveTo(-22, -68, -18, -58, -16, -47);
  ctx.moveTo(-11, -74);
  ctx.bezierCurveTo(-15, -62, -11, -54, -10, -46);
  ctx.moveTo(15, -75);
  ctx.quadraticCurveTo(18, -60, 14, -47);
  ctx.stroke();
  ctx.restore();
}

function drawLegsAndSlippers(ctx, mood, t) {
  ctx.save();
  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 2.1;

  const isWalking = mood === 'walk' || mood === 'check' || mood === 'home';
  const stride = isWalking ? Math.sin(t * 7.5) * 0.34 : 0;

  for (const [hx, angle] of [[-5.5, -stride], [5.5, stride]]) {
    ctx.save();
    ctx.translate(hx, -46);
    ctx.rotate(angle);

    // Doğal incelen bacak formu
    ctx.fillStyle = SUDE_COLORS.leggings;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(5, 0);
    ctx.quadraticCurveTo(4.6, 20, 3.6, 40);
    ctx.lineTo(-3.6, 40);
    ctx.quadraticCurveTo(-4.6, 20, -5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Çorap ucu & pembe ev terliği
    ctx.fillStyle = SUDE_COLORS.shirtCream;
    ctx.fillRect(-3.4, 36, 6.8, 4.5);

    ctx.fillStyle = SUDE_COLORS.slipper;
    ctx.beginPath();
    ctx.ellipse(1.8, 43, 8.6, 4.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawStripedTop(ctx, breath) {
  ctx.save();
  ctx.translate(0, breath * 0.4);

  // Doğal omuz ve bel kıvrımlı kazak formu
  ctx.beginPath();
  ctx.moveTo(-12, -79);
  ctx.quadraticCurveTo(0, -82, 12, -79);
  ctx.quadraticCurveTo(15.5, -68, 12.5, -56);
  ctx.quadraticCurveTo(14.5, -49, 13.5, -44);
  ctx.lineTo(-13.5, -44);
  ctx.quadraticCurveTo(-14.5, -49, -12.5, -56);
  ctx.quadraticCurveTo(-15.5, -68, -12, -79);
  ctx.closePath();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = SUDE_COLORS.shirtCream;
  ctx.fillRect(-18, -83, 36, 42);

  ctx.fillStyle = SUDE_COLORS.shirtStripe;
  for (let sy = -76; sy < -43; sy += 6.2) {
    ctx.fillRect(-18, sy, 36, 2.7);
  }

  // Yumuşak yan gölge
  const shade = ctx.createLinearGradient(-15, 0, 15, 0);
  shade.addColorStop(0, 'rgba(74, 53, 37, 0.14)');
  shade.addColorStop(0.5, 'rgba(255, 255, 255, 0.08)');
  shade.addColorStop(1, 'rgba(74, 53, 37, 0.12)');
  ctx.fillStyle = shade;
  ctx.fillRect(-18, -83, 36, 42);
  ctx.restore();

  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 2.1;
  ctx.stroke();
  ctx.restore();
}

function drawBackArm(ctx, mood, t) {
  ctx.save();
  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 2.0;

  if (mood === 'wave') {
    const wave = Math.sin(t * 7) * 0.22;
    ctx.translate(11, -74);
    ctx.rotate(-0.95 + wave);
    drawStripedSleeve(ctx, 0, 0, 24);
    ctx.fillStyle = SUDE_COLORS.skin;
    ctx.beginPath();
    ctx.ellipse(25, 0, 4.2, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'caught') {
    ctx.translate(11, -74);
    drawStripedSleeve(ctx, 0, 0, 14, 0.7);
    ctx.fillStyle = SUDE_COLORS.skin;
    ctx.beginPath();
    ctx.arc(10, 17, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    const walkSwing = mood === 'walk' || mood === 'check' || mood === 'home' ? Math.sin(t * 7.5) * 0.42 : 0;
    ctx.translate(10, -74);
    ctx.rotate(1.15 + walkSwing);
    drawStripedSleeve(ctx, 0, 0, 21);
    ctx.fillStyle = SUDE_COLORS.skin;
    ctx.beginPath();
    ctx.arc(22, 0, 3.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawFrontArm(ctx, mood, t) {
  ctx.save();
  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 2.0;

  if (mood === 'caught') {
    ctx.translate(-11, -74);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-13, 10, -5, 22);
    ctx.lineWidth = 7.2;
    ctx.strokeStyle = SUDE_COLORS.shirtCream;
    ctx.stroke();
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = SUDE_COLORS.outline;
    ctx.stroke();

    ctx.fillStyle = SUDE_COLORS.skin;
    ctx.beginPath();
    ctx.arc(-4, 22, 3.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    const gentleSwing =
      mood === 'walk' || mood === 'check' || mood === 'home'
        ? -Math.sin(t * 7.5) * 0.42
        : mood === 'happy'
          ? Math.sin(t * 3) * 0.08
          : 0;
    ctx.translate(-11, -74);
    ctx.rotate(1.75 + gentleSwing);
    drawStripedSleeve(ctx, 0, 0, 22);
    ctx.fillStyle = SUDE_COLORS.skin;
    ctx.beginPath();
    ctx.arc(23, 0, 3.9, 0, Math.PI * 2);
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
  ctx.roundRect(0, -3.8, len, 7.6, 3.8);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = SUDE_COLORS.shirtCream;
  ctx.fillRect(0, -5, len, 10);
  ctx.fillStyle = SUDE_COLORS.shirtStripe;
  for (let sx = 4; sx < len; sx += 6) {
    ctx.fillRect(sx, -5, 2.4, 10);
  }
  ctx.restore();
  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 2.0;
  ctx.stroke();
  ctx.restore();
}

function drawFaceAndFrontHair(ctx, mood, t, breath) {
  ctx.save();
  ctx.translate(0, -93 + breath * 0.7);
  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 2.0;

  // Boyun & hafif köprücük gölgesi
  ctx.fillStyle = SUDE_COLORS.skinShadow;
  ctx.fillRect(-3.8, 9, 7.6, 8);

  // Yüz ten gradyanı ve hafif çene hattı
  const skinGrad = ctx.createRadialGradient(2, -3, 2, 0, 1, 16);
  skinGrad.addColorStop(0, '#f4cfb6');
  skinGrad.addColorStop(0.75, SUDE_COLORS.skin);
  skinGrad.addColorStop(1, SUDE_COLORS.skinShadow);

  ctx.fillStyle = skinGrad;
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.bezierCurveTo(14, -15, 14.5, -2, 12.2, 8);
  ctx.quadraticCurveTo(6.5, 15.5, 0.5, 15.5);
  ctx.quadraticCurveTo(-6.5, 15.5, -12, 8);
  ctx.bezierCurveTo(-14.5, -2, -14, -15, 0, -15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Kulak & parlayan altın halka küpe
  ctx.fillStyle = SUDE_COLORS.skin;
  ctx.beginPath();
  ctx.arc(-13.2, 1.8, 3.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = SUDE_COLORS.gold;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.arc(-13.2, 6.0, 3.3, 0, Math.PI * 2);
  ctx.stroke();

  // Yumuşak doğal allık
  ctx.fillStyle = SUDE_COLORS.blush;
  ctx.globalAlpha = 0.42;
  ctx.beginPath();
  ctx.ellipse(-6.2, 4.2, 4.0, 2.2, 0, 0, Math.PI * 2);
  ctx.ellipse(8.2, 4.2, 4.0, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Badem şeklinde kirpikli ela-kahve gözler
  const blink = t % 4.5 > 4.34;
  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 1.6;

  if (blink) {
    ctx.beginPath();
    ctx.arc(-3.5, -1, 2.8, 0.2, Math.PI - 0.2);
    ctx.arc(6.8, -1, 2.8, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else {
    for (const ex of [-3.5, 6.8]) {
      // Göz akı
      ctx.fillStyle = '#fffcf8';
      ctx.beginPath();
      ctx.ellipse(ex, -1.2, 3.4, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ela-kahve iris + koyu göz bebeği
      ctx.fillStyle = SUDE_COLORS.eye;
      ctx.beginPath();
      ctx.arc(ex + 0.2, -1.2, 2.0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#24150c';
      ctx.beginPath();
      ctx.arc(ex + 0.3, -1.2, 1.0, 0, Math.PI * 2);
      ctx.fill();

      // Üst kirpik çizgisi
      ctx.strokeStyle = SUDE_COLORS.outline;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ex, -0.8, 3.3, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();

      // Işık parıltısı
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + 0.9, -2.0, 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Kaşlar
  ctx.strokeStyle = SUDE_COLORS.hairShadow;
  ctx.lineWidth = 1.6;
  if (mood === 'caught') {
    ctx.beginPath();
    ctx.moveTo(-6.5, -6.5);
    ctx.lineTo(-0.5, -4.5);
    ctx.moveTo(9.8, -6.5);
    ctx.lineTo(3.8, -4.5);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-6.5, -5.4);
    ctx.quadraticCurveTo(-3.5, -7.2, -0.5, -5.4);
    ctx.moveTo(3.8, -5.4);
    ctx.quadraticCurveTo(6.8, -7.2, 9.8, -5.4);
    ctx.stroke();
  }

  // Burun köprüsü & ucu
  ctx.strokeStyle = SUDE_COLORS.skinShadow;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(1.8, -1);
  ctx.lineTo(2.4, 2.0);
  ctx.stroke();

  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(2.2, 2.3, 1.3, -0.2, Math.PI * 0.85);
  ctx.stroke();

  // Doğal dudaklar
  ctx.strokeStyle = SUDE_COLORS.lip;
  ctx.lineWidth = 2.0;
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
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(2.5, 8.1, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ön ortadan ayrılmış yüz çerçeveleyen dalgalı saç perçemleri
  const frontHairGrad = ctx.createLinearGradient(0, -16, 0, 12);
  frontHairGrad.addColorStop(0, SUDE_COLORS.hairShadow);
  frontHairGrad.addColorStop(0.5, SUDE_COLORS.hairBase);
  frontHairGrad.addColorStop(1, SUDE_COLORS.hairHighlight);

  ctx.fillStyle = frontHairGrad;
  ctx.strokeStyle = SUDE_COLORS.outline;
  ctx.lineWidth = 2.0;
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

function drawSpeechBubble(ctx, mood, facing, t, urgent = false, character = 'sude') {
  let text = '';
  if (mood === 'wave') text = 'Görüşürüz Lily!';
  else if (mood === 'peek') text = 'Lily?';
  else if (mood === 'walk') text = urgent ? 'Lily!!' : 'Lily? Orada mısın?';
  else if (mood === 'check') text = 'Lily, noldu?';
  else if (mood === 'home') text = 'Ben geldim Lily!';
  else if (mood === 'door_walk') text = 'Kapı çaldı!';
  else if (mood === 'door_check') text = 'Kim o?';
  else if (mood === 'door_return') text = 'Kimse yokmuş...';
  else if (mood === 'bed_sleep_return') text = 'Neyse, uyuyormuş...';
  else if (mood === 'door_chase') text = 'Gel buraya Lily!';
  else if (mood === 'happy') text = 'Aferin uslu kız! ♥';
  else if (mood === 'caught') {
    text = 'Gel buraya Lily!';
  }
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
