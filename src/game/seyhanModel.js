import { COLORS } from './constants.js';
import { drawContactShadow } from './depth25d.js';

/**
 * Seyhan'ı (mutfakta nöbet tutan anne, siyah başörtüsü ve desenli hırka)
 * ve izleme sırasındaki görüş konisini 2.5D Cozy Diorama tarzında çizer.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./entities.js').SeyhanGuard} seyhan
 * @param {{ assets?: import('./assets.js').AssetManager, elapsed?: number }} [options]
 */
export function drawSeyhan(ctx, seyhan, options = {}) {
  const { assets = null, elapsed = 0 } = options;
  const cx = seyhan.x + seyhan.w / 2;
  const by = seyhan.y + seyhan.h;
  const facing = seyhan.facing === 1 ? 1 : -1;

  // İzleme aşamasında yer seviyesinde sıcak kehribar görüş konisi
  if (seyhan.state === 'watching') {
    const startX = cx + facing * 14;
    const endX = cx + facing * seyhan.visionRange;
    const eyeY = by - 96;
    const coneGrad = ctx.createLinearGradient(startX, eyeY, endX, by);
    coneGrad.addColorStop(0, 'rgba(235, 148, 117, 0.34)');
    coneGrad.addColorStop(1, 'rgba(244, 211, 126, 0.08)');

    ctx.save();
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(startX, eyeY);
    ctx.lineTo(endX, by - 98);
    ctx.lineTo(endX, by);
    ctx.lineTo(startX, by);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(217, 83, 79, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(startX, eyeY);
    ctx.lineTo(endX, by - 98);
    ctx.moveTo(endX, by - 98);
    ctx.lineTo(endX, by);
    ctx.stroke();
    ctx.restore();
  }

  drawContactShadow(ctx, cx, by + 1, 26, 6, 0);

  const sprite =
    seyhan.state === 'watching'
      ? (assets?.get('seyhan_angry') ?? assets?.get('seyhan_idle'))
      : (assets?.get('seyhan_idle') ?? assets?.get('seyhan_angry'));

  if (sprite) {
    const targetH = 128;
    const aspect =
      sprite.naturalWidth && sprite.naturalHeight
        ? sprite.naturalWidth / sprite.naturalHeight
        : 0.46;
    const targetW = targetH * aspect;
    const breath = seyhan.state === 'watching' ? 0 : Math.sin(elapsed * 2.5) * 1.1;

    ctx.save();
    ctx.translate(cx, by + breath);
    ctx.scale(facing, 1); // seyhan_idle ve seyhan_angry sağa (+1) bakar
    ctx.drawImage(sprite, -targetW / 2, -targetH, targetW, targetH);
    ctx.restore();
  }

  // Durum göstergesi / baloncuk
  ctx.save();
  ctx.translate(cx, by - 138 + Math.sin(elapsed * 3.4) * 2);
  if (seyhan.state === 'cooking') {
    ctx.fillStyle = COLORS.outline;
    ctx.font = 'bold 13px Nunito, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('♪', 0, 0);
  } else {
    const text =
      seyhan.state === 'watching' ? 'Mutfaktan çık Lily!' : 'Lily? Orada mısın?';
    ctx.font = 'bold 11px Nunito, system-ui, sans-serif';
    const tw = ctx.measureText(text).width;
    const bw = tw + 16;
    ctx.fillStyle = seyhan.state === 'watching' ? '#fde8e8' : '#fff7dc';
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -11, bw, 22, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = seyhan.state === 'watching' ? COLORS.danger : COLORS.outline;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 1);
  }
  ctx.restore();
}
