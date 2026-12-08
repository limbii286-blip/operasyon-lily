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

  const startX = cx + facing * 14;
  const endX = cx + facing * seyhan.visionRange;
  const eyeY = by - 96;

  // Uyarı aşaması: arkasını dönmeden hemen önce tarayacağı alanı hafifçe göster
  if (seyhan.state === 'warning') {
    const pulse = 0.12 + 0.08 * Math.sin(elapsed * 14);
    ctx.save();
    ctx.fillStyle = `rgba(244, 211, 126, ${pulse.toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(startX, eyeY);
    ctx.lineTo(endX, by - 98);
    ctx.lineTo(endX, by);
    ctx.lineTo(startX, by);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(224, 152, 58, 0.5)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(startX, eyeY);
    ctx.lineTo(endX, by - 98);
    ctx.lineTo(endX, by);
    ctx.stroke();
    ctx.restore();
  }

  // İzleme aşamasında yer seviyesinde sıcak kehribar-kırmızı görüş konisi
  if (seyhan.state === 'watching') {
    const coneGrad = ctx.createLinearGradient(startX, eyeY, endX, by);
    coneGrad.addColorStop(0, 'rgba(235, 148, 117, 0.36)');
    coneGrad.addColorStop(1, 'rgba(244, 211, 126, 0.1)');

    ctx.save();
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(startX, eyeY);
    ctx.lineTo(endX, by - 98);
    ctx.lineTo(endX, by);
    ctx.lineTo(startX, by);
    ctx.closePath();
    ctx.fill();

    // Zemin üzerinde belirgin görüş alanı şeridi
    const zoneMinX = Math.min(startX, endX);
    const zoneW = Math.abs(endX - startX);
    ctx.fillStyle = 'rgba(217, 83, 79, 0.22)';
    ctx.fillRect(zoneMinX, by - 5, zoneW, 5);

    ctx.strokeStyle = 'rgba(217, 83, 79, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(startX, eyeY);
    ctx.lineTo(endX, by - 98);
    ctx.lineTo(endX, by);
    ctx.stroke();
    ctx.restore();
  }

  drawContactShadow(ctx, cx, by + 1, 26, 6, 0);

  const isBackTurned = seyhan.state === 'cooking' || seyhan.state === 'warning';
  const backSprite = assets?.get('seyhan_back');
  const sprite = isBackTurned
    ? (backSprite ?? assets?.get('seyhan_idle') ?? assets?.get('seyhan_angry'))
    : (assets?.get('seyhan_angry') ?? assets?.get('seyhan_idle'));

  if (sprite) {
    const targetH = 128;
    const aspect =
      sprite.naturalWidth && sprite.naturalHeight
        ? sprite.naturalWidth / sprite.naturalHeight
        : 0.46;
    const targetW = targetH * aspect;
    const breath = seyhan.state === 'watching' ? 0 : Math.sin(elapsed * 2.5) * 1.1;
    // seyhan_back sağa (+1) dönük çizilmiştir; arkası dönükken gözetlediği yönün tersine (-facing) bakar.
    // seyhan_idle / seyhan_angry ise gözetlediği yöne (facing) bakar.
    const drawFacing = isBackTurned ? -facing : facing;

    ctx.save();
    ctx.translate(cx, by + breath);
    ctx.scale(drawFacing, 1);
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
