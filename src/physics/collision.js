export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

/**
 * Resolves entity motion against an array of solid boxes (tiles + dynamic platforms)
 * and one-way platforms, using separate X and Y axes for rock-solid precision.
 */
export function moveAndCollide(entity, dt, solids, oneWays = []) {
  entity.onGround = false;
  entity.onWall = 0;
  entity.hitCeiling = false;
  entity.groundSurface = 'normal';
  entity.standingPlatform = null;

  // --- Horizontal step ---
  entity.x += entity.vx * dt;
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (!s.solid) continue;
    if (rectsOverlap(entity, s)) {
      if (entity.vx > 0) {
        entity.x = s.x - entity.w;
        entity.onWall = 1;
      } else if (entity.vx < 0) {
        entity.x = s.x + s.w;
        entity.onWall = -1;
      }
      entity.vx = 0;
    }
  }

  // --- Vertical step ---
  const prevBottom = entity.y + entity.h;
  entity.y += entity.vy * dt;

  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (!s.solid) continue;
    if (rectsOverlap(entity, s)) {
      if (entity.vy > 0) {
        entity.y = s.y - entity.h;
        entity.vy = 0;
        entity.onGround = true;
        entity.groundSurface = s.surface || 'normal';
        entity.standingPlatform = s;
      } else if (entity.vy < 0) {
        // Gentle corner-correction when clipping just the tip of a ceiling block
        const overlapLeft = entity.x + entity.w - s.x;
        const overlapRight = s.x + s.w - entity.x;
        if (overlapLeft <= 3.5) {
          entity.x -= overlapLeft;
          continue;
        } else if (overlapRight <= 3.5) {
          entity.x += overlapRight;
          continue;
        }
        entity.y = s.y + s.h;
        entity.vy = 0;
        entity.hitCeiling = true;
        entity.ceilingHitObj = s;
      }
    }
  }

  // One-way platforms (pass through from below)
  if (entity.vy >= 0) {
    for (let i = 0; i < oneWays.length; i++) {
      const p = oneWays[i];
      if (!p.solid) continue;
      const horizontalOverlap = entity.x + entity.w > p.x && entity.x < p.x + p.w;
      if (horizontalOverlap && prevBottom <= p.y + 3 && entity.y + entity.h >= p.y) {
        entity.y = p.y - entity.h;
        entity.vy = 0;
        entity.onGround = true;
        entity.groundSurface = p.surface || 'normal';
        entity.standingPlatform = p;
      }
    }
  }
}
