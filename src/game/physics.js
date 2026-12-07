/**
 * AABB çarpışma ve platform fiziği yardımcıları.
 */

/**
 * @param {{ x: number, y: number, w: number, h: number }} a
 * @param {{ x: number, y: number, w: number, h: number }} b
 * @returns {boolean}
 */
export function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

/**
 * Eksen bazlı AABB hareket ve çarpışma çözümlemesi.
 * `oneWay` platformlar yalnızca yukarıdan düşerken/basarken tutar.
 *
 * @param {{ x: number, y: number, w: number, h: number, vx: number, vy: number }} entity
 * @param {Array<{ x: number, y: number, w: number, h: number, oneWay?: boolean }>} platforms
 * @param {number} dt
 * @param {{ width: number, height: number }} worldBounds
 * @returns {{ onGround: boolean, hitWallLeft: boolean, hitWallRight: boolean, hitCeiling: boolean }}
 */
export function moveAndCollide(entity, platforms, dt, worldBounds) {
  let onGround = false;
  let hitWallLeft = false;
  let hitWallRight = false;
  let hitCeiling = false;

  const prevBottom = entity.y + entity.h;

  // 1. Yatay hareket ve katı duvar/platform çözümü
  entity.x += entity.vx * dt;

  if (entity.x < 0) {
    entity.x = 0;
    entity.vx = 0;
    hitWallLeft = true;
  } else if (entity.x + entity.w > worldBounds.width) {
    entity.x = worldBounds.width - entity.w;
    entity.vx = 0;
    hitWallRight = true;
  }

  for (const p of platforms) {
    if (p.oneWay) continue;
    if (!rectsOverlap(entity, p)) continue;

    if (entity.vx > 0) {
      entity.x = p.x - entity.w;
      entity.vx = 0;
      hitWallRight = true;
    } else if (entity.vx < 0) {
      entity.x = p.x + p.w;
      entity.vx = 0;
      hitWallLeft = true;
    }
  }

  // 2. Dikey hareket ve zemin/tavan/tek-yönlü raf çözümü
  entity.y += entity.vy * dt;

  if (entity.y < 0) {
    entity.y = 0;
    if (entity.vy < 0) entity.vy = 0;
    hitCeiling = true;
  }

  for (const p of platforms) {
    if (!rectsOverlap(entity, p)) continue;

    if (p.oneWay) {
      if (entity.vy >= 0 && prevBottom <= p.y + 8) {
        entity.y = p.y - entity.h;
        entity.vy = 0;
        onGround = true;
      }
      continue;
    }

    if (entity.vy >= 0) {
      entity.y = p.y - entity.h;
      entity.vy = 0;
      onGround = true;
    } else if (entity.vy < 0) {
      entity.y = p.y + p.h;
      entity.vy = 0;
      hitCeiling = true;
    }
  }

  if (entity.y + entity.h > worldBounds.height) {
    entity.y = worldBounds.height - entity.h;
    entity.vy = 0;
    onGround = true;
  }

  return { onGround, hitWallLeft, hitWallRight, hitCeiling };
}
