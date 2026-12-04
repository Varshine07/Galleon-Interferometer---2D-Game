/**
 * collision.js
 * Deterministic 2D AABB, circle, and platform collision helpers.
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

  GG.Collision = {
    rectsOverlap,
    pointInCircle,
    findSupportingPlatform,
  };
  GG.rectsOverlap = rectsOverlap;
})(window);
