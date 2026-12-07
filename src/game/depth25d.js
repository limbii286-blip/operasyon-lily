/**
 * 2.5D Cozy Diorama perspektif projeksiyonu, hacimli kutu/silindir çizimi
 * ve yüksekliğe duyarlı temas gölgesi yardımcıları.
 */

/**
 * Ön yüzdeki (x, y) noktasını kaçış noktasına (vpX, vpY) doğru depth kadar geriye yansıtır.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} depth
 * @param {number} [vpX=480]
 * @param {number} [vpY=210]
 * @returns {{ x: number, y: number }}
 */
export function project25D(x, y, depth, vpX = 480, vpY = 210) {
  const dx = Math.max(-depth * 1.35, Math.min(depth * 1.35, (vpX - x) * depth * 0.0022));
  const dy = -depth * 0.68 + (vpY - y) * 0; // Tutarlı üst yüzey görünürlüğü
  return { x: x + dx, y: y + dy };
}

/**
 * Verilen yatay aralığın altındaki en yakın yürünebilir yüzeyin Y koordinatını bulur.
 *
 * @param {number} x
 * @param {number} w
 * @param {number} bottomY
 * @param {Array<object>} [platforms=[]]
 * @param {Array<object>} [entities=[]]
 * @returns {number}
 */
export function findSurfaceBelow(x, w, bottomY, platforms = [], entities = []) {
  const left = x + 6;
  const right = x + w - 6;
  let bestY = 466;

  for (const p of platforms) {
    if (p.kind === 'floor') {
      if (p.y >= bottomY - 5 && p.y < bestY) bestY = p.y;
      continue;
    }
    if (right > p.x && left < p.x + p.w && p.y >= bottomY - 5 && p.y < bestY) {
      bestY = p.y;
    }
  }

  for (const e of entities) {
    if (
      e.type !== 'pouf' &&
      e.type !== 'bouncy_couch' &&
      e.type !== 'falling_pillow' &&
      e.type !== 'moving_platform' &&
      e.type !== 'crumble_shelf'
    ) {
      continue;
    }
    if (e.type === 'crumble_shelf' && e.state === 'gone') continue;
    if (right > e.x && left < e.x + e.w && e.y >= bottomY - 5 && e.y < bestY) {
      bestY = e.y;
    }
  }

  return Math.min(466, bestY);
}

/**
 * Yüksekliğe duyarlı iki katmanlı 2.5D temas gölgesi çizer.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx
 * @param {number} surfaceY
 * @param {number} baseRx
 * @param {number} baseRy
 * @param {number} [heightAboveSurface=0]
 */
export function drawContactShadow(ctx, cx, surfaceY, baseRx, baseRy, heightAboveSurface = 0) {
  const h = Math.max(0, heightAboveSurface);
  const scale = Math.max(0.38, 1 - h / 260);
  const alpha = Math.max(0.14, 1 - h / 220);

  ctx.save();
  ctx.fillStyle = `rgba(58, 38, 24, ${(0.16 * alpha).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx, surfaceY + 1, baseRx * 1.18 * scale, baseRy * 1.25 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `rgba(58, 38, 24, ${(0.28 * alpha).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx, surfaceY + 1, baseRx * 0.86 * scale, baseRy * 0.84 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Perspektif derinlikli 2.5D prizma/kutu çizer (yan yüz, üst yüz, ön yüz ve kenar ışığı).
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} opts
 */
export function drawBox25D(ctx, opts) {
  const {
    x,
    y,
    w,
    h,
    depth = 16,
    vpX = 480,
    vpY = 210,
    topColor,
    frontColor,
    frontBottomColor,
    sideColor,
    outline = '#4a3525',
    lineWidth = 2.6,
    radius = 6,
    topHighlight = 'rgba(255, 250, 236, 0.35)',
  } = opts;

  const tl = project25D(x, y, depth, vpX, vpY);
  const tr = project25D(x + w, y, depth, vpX, vpY);
  const bl = project25D(x, y + h, depth, vpX, vpY);
  const br = project25D(x + w, y + h, depth, vpX, vpY);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = outline;
  ctx.lineWidth = lineWidth;

  // Görünür yan yüz (kaçış noktasına bakan taraf)
  if (x + w / 2 < vpX) {
    ctx.fillStyle = sideColor;
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(tr.x, tr.y);
    ctx.lineTo(br.x, br.y);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = sideColor;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(tl.x, tl.y);
    ctx.lineTo(bl.x, bl.y);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Üst yüz (önden arkaya sıcak gradyan)
  const topGrad = ctx.createLinearGradient(x, y, tl.x, tl.y);
  topGrad.addColorStop(0, topColor);
  topGrad.addColorStop(1, sideColor);
  ctx.fillStyle = topGrad;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(tl.x, tl.y);
  ctx.lineTo(tr.x, tr.y);
  ctx.lineTo(x + w, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ön yüz
  const frontGrad = ctx.createLinearGradient(x, y, x, y + h);
  frontGrad.addColorStop(0, frontColor);
  frontGrad.addColorStop(1, frontBottomColor || frontColor);
  ctx.fillStyle = frontGrad;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();

  // Üst ön kenar parlama çizgisi
  if (topHighlight) {
    ctx.strokeStyle = topHighlight;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.min(radius, 6), y + 2);
    ctx.lineTo(x + w - Math.min(radius, 6), y + 2);
    ctx.stroke();
  }

  ctx.strokeStyle = outline;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.stroke();
  ctx.restore();
}

/**
 * 2.5D yuvarlatılmış silindirik gövde çizer (puf, robot süpürge vb.).
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} opts
 */
export function drawCylinder25D(ctx, opts) {
  const {
    x,
    y,
    w,
    h,
    depth = 12,
    topColor,
    frontColor,
    sideShadowColor,
    outline = '#4a3525',
    lineWidth = 2.6,
  } = opts;

  const cx = x + w / 2;
  const capRy = Math.max(4, depth * 0.52);
  const capCy = y + capRy * 0.85;
  const bodyTop = capCy;
  const bodyBottom = y + h - capRy * 0.4;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = outline;
  ctx.lineWidth = lineWidth;

  // Silindir yan gövde (sol-orta aydınlık, sağ gölgeli)
  const bodyGrad = ctx.createLinearGradient(x, y, x + w, y);
  bodyGrad.addColorStop(0, sideShadowColor);
  bodyGrad.addColorStop(0.28, frontColor);
  bodyGrad.addColorStop(0.65, frontColor);
  bodyGrad.addColorStop(1, sideShadowColor);

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(x, bodyTop);
  ctx.lineTo(x, bodyBottom);
  ctx.ellipse(cx, bodyBottom, w / 2, capRy * 0.72, 0, Math.PI, 0, true);
  ctx.lineTo(x + w, bodyTop);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Üst elips kapak
  const topGrad = ctx.createRadialGradient(cx - w * 0.14, capCy - capRy * 0.25, 2, cx, capCy, w * 0.6);
  topGrad.addColorStop(0, topColor);
  topGrad.addColorStop(1, frontColor);
  ctx.fillStyle = topGrad;
  ctx.beginPath();
  ctx.ellipse(cx, capCy, w / 2, capRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // İnce üst kenar ışığı
  ctx.strokeStyle = 'rgba(255, 250, 236, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(cx, capCy, Math.max(2, w / 2 - 2.5), Math.max(2, capRy - 1.5), 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.restore();
}
