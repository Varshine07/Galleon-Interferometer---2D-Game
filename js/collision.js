/**
 * collision.js
 * Deterministic 2D AABB, circle, platform support, and solid-obstacle push-out collision helpers.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function pointInCircle(px, py, cx, cy, r) {
    return Math.hypot(px - cx, py - cy) <= r;
  }

  function findSupportingPlatform(x, y, platforms, tolerance = 12) {
    let best = null;
    let bestDist = tolerance + 1;
    for (const p of platforms) {
      if (x >= p.x - 6 && x <= p.x + p.w + 6) {
        const dist = Math.abs(y - p.y);
        if (dist <= tolerance && dist < bestDist) {
          best = p;
          bestDist = dist;
        }
      }
    }
    return best;
  }

  /**
   * Resolves horizontal player movement against solid deck obstacles without trapping.
   */
  function resolveHorizontalObstacles(playerX, playerY, playerWidth, playerHeight, obstacles) {
    if (!obstacles || obstacles.length === 0) return playerX;
    let x = playerX;
    const halfW = playerWidth * 0.45;
    for (const obs of obstacles) {
      const pRect = { x: x - halfW, y: playerY - playerHeight, w: halfW * 2, h: playerHeight };
      if (rectsOverlap(pRect, obs)) {
        const leftPush = obs.x - halfW;
        const rightPush = obs.x + obs.w + halfW;
        x = Math.abs(x - leftPush) <= Math.abs(rightPush - x) ? leftPush : rightPush;
      }
    }
    return x;
  }

  GG.Collision = {
    rectsOverlap,
    pointInCircle,
    findSupportingPlatform,
    resolveHorizontalObstacles,
  };
  GG.rectsOverlap = rectsOverlap;
})(window);
