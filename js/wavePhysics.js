/**
 * wavePhysics.js
 * Real-time 2D ray-routed wave propagation & phasor interference solver.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  function degToRad(deg) {
    return (deg * Math.PI) / 180;
  }

  function normalizeVec(x, y) {
    const len = Math.hypot(x, y) || 1;
    return { x: x / len, y: y / len };
  }

  /**
   * Computes ray intersection distance along (ox, oy) + t*(dx, dy) with a circle of radius r.
   * Returns positive t > minT if hit, else null.
   */
  function rayCircleDist(ox, oy, dx, dy, cx, cy, r, minT = 14) {
    const vx = cx - ox;
    const vy = cy - oy;
    const proj = vx * dx + vy * dy;
    if (proj <= minT) return null;
    const perpSq = vx * vx + vy * vy - proj * proj;
    if (perpSq > r * r) return null;
    return proj;
  }

  function rayWallDist(ox, oy, dx, dy, width, height) {
    let tMin = 2000;
    if (dx > 0.001) tMin = Math.min(tMin, (width - 24 - ox) / dx);
    if (dx < -0.001) tMin = Math.min(tMin, (24 - ox) / dx);
    if (dy > 0.001) tMin = Math.min(tMin, (height - 44 - oy) / dy);
    if (dy < -0.001) tMin = Math.min(tMin, (48 - oy) / dy);
    return Math.max(10, tMin);
  }

  class WavePhysicsSolver {
    solve(levelState) {
      const segments = [];
      const chamberArrivals = {};
      const chamberChannelMap = {};
      let wallLeaks = 0;

      levelState.chambers.forEach((ch) => {
        chamberArrivals[ch.id] = [];
        chamberChannelMap[ch.id] = ch;
      });

      const queue = [];
      levelState.emitters.forEach((em) => {
        const rad = degToRad(em.dirDeg);
        queue.push({
          x: em.x + Math.cos(rad) * 18,
          y: em.y + Math.sin(rad) * 18,
          dx: Math.cos(rad),
          dy: Math.sin(rad),
          amp: em.amp ?? 1.0,
          phaseDeg: em.phaseDeg ?? 0,
          sourceId: em.id,
          depth: 0,
          ignoreId: em.id,
        });
      });

      const maxBounces = GG.CONFIG.WAVE.maxBounces;
      const width = GG.CONFIG.WIDTH;
      const height = GG.CONFIG.HEIGHT;

      while (queue.length > 0) {
        const ray = queue.shift();
        if (ray.depth > maxBounces || ray.amp < 0.05) continue;

        let bestHit = null;
        let bestDist = rayWallDist(ray.x, ray.y, ray.dx, ray.dy, width, height);

        // Check Splitters
        for (const sp of levelState.splitters) {
          if (sp.id === ray.ignoreId) continue;
          const dist = rayCircleDist(ray.x, ray.y, ray.dx, ray.dy, sp.x, sp.y, 24);
          if (dist !== null && dist < bestDist) {
            bestDist = dist;
            bestHit = { kind: 'splitter', obj: sp };
          }
        }

        // Check Mirrors (skip edge-on parallel hits so beam passes unobstructed)
        for (const mir of levelState.mirrors) {
          if (mir.id === ray.ignoreId) continue;
          const dist = rayCircleDist(ray.x, ray.y, ray.dx, ray.dy, mir.x, mir.y, 22);
          if (dist !== null && dist < bestDist) {
            const alpha = degToRad(mir.angleDeg);
            const nx = -Math.sin(alpha);
            const ny = Math.cos(alpha);
            const dot = ray.dx * nx + ray.dy * ny;
            if (Math.abs(dot) >= 0.14) {
              bestDist = dist;
              bestHit = { kind: 'mirror', obj: mir, nx, ny, dot };
            }
          }
        }

        // Check Chambers
        for (const ch of levelState.chambers) {
          if (ch.id === ray.ignoreId) continue;
          const dist = rayCircleDist(ray.x, ray.y, ray.dx, ray.dy, ch.x, ch.y, 28);
          if (dist !== null && dist < bestDist) {
            bestDist = dist;
            bestHit = { kind: 'chamber', obj: ch };
          }
        }

        const endX = bestHit ? bestHit.obj.x : ray.x + ray.dx * bestDist;
        const endY = bestHit ? bestHit.obj.y : ray.y + ray.dy * bestDist;

        segments.push({
          x1: ray.x,
          y1: ray.y,
          x2: endX,
          y2: endY,
          amp: ray.amp,
          phaseDeg: ((ray.phaseDeg % 360) + 360) % 360,
          hitKind: bestHit ? bestHit.kind : 'wall',
        });

        if (!bestHit) {
          wallLeaks += 1;
          continue;
        }

        if (bestHit.kind === 'splitter') {
          const sp = bestHit.obj;
          const mode = sp.modes[sp.modeIndex];
          mode.outputs.forEach((out) => {
            const rad = degToRad(out.dirDeg);
            queue.push({
              x: sp.x,
              y: sp.y,
              dx: Math.cos(rad),
              dy: Math.sin(rad),
              amp: ray.amp * out.ampScale,
              phaseDeg: (ray.phaseDeg + out.phaseOffset) % 360,
              sourceId: ray.sourceId,
              depth: ray.depth + 1,
              ignoreId: sp.id,
            });
          });
        } else if (bestHit.kind === 'mirror') {
          const { obj: mir, nx, ny, dot } = bestHit;
          const rx = ray.dx - 2 * dot * nx;
          const ry = ray.dy - 2 * dot * ny;
          const norm = normalizeVec(rx, ry);
          const pulseShift =
            mir.pulsePhaseAffected && levelState.enginePulse && !levelState.enginePulse.locked
              ? levelState.enginePulse.currentShiftDeg || 0
              : 0;
          queue.push({
            x: mir.x,
            y: mir.y,
            dx: norm.x,
            dy: norm.y,
            amp: ray.amp,
            phaseDeg: (ray.phaseDeg + (mir.phaseShiftDeg || 0) + pulseShift) % 360,
            sourceId: ray.sourceId,
            depth: ray.depth + 1,
            ignoreId: mir.id,
          });
        } else if (bestHit.kind === 'chamber') {
          chamberArrivals[bestHit.obj.id].push({
            amp: ray.amp,
            phaseDeg: ((ray.phaseDeg % 360) + 360) % 360,
          });
        }
      }

      // Compute phasor sum per chamber
      const chamberResults = {};
      let allCancelled = levelState.chambers.length > 0;
      let anyClash = false;
      let maxInstability = 0;

      levelState.chambers.forEach((ch) => {
        const arrivals = chamberArrivals[ch.id];
        let re = 0;
        let im = 0;
        arrivals.forEach((a) => {
          const rad = degToRad(a.phaseDeg);
          re += a.amp * Math.cos(rad);
          im += a.amp * Math.sin(rad);
        });
        const vectorAmp = Math.hypot(re, im);

        // Must receive >= 2 opposing waves to cancel; unrouted waves still destabilize the hull
        const cancelled =
          arrivals.length >= 2 && vectorAmp <= GG.CONFIG.WAVE.cancellationThreshold;
        const constructiveClash = arrivals.length >= 2 && vectorAmp >= 0.85;
        const effectiveRipple = cancelled
          ? 0
          : arrivals.length === 0
            ? 0.85
            : Math.min(1, vectorAmp);

        if (!cancelled) allCancelled = false;
        if (constructiveClash) anyClash = true;
        maxInstability = Math.max(maxInstability, effectiveRipple);

        chamberResults[ch.id] = {
          arrivals,
          residualAmp: effectiveRipple,
          vectorAmp,
          cancelled,
          constructiveClash,
        };
      });

      if (levelState.strictNoLeaks && wallLeaks > 0) {
        allCancelled = false;
        maxInstability = Math.max(maxInstability, 0.45);
      }

      return {
        segments,
        chamberResults,
        allCancelled,
        anyClash,
        maxInstability,
        wallLeaks,
      };
    }
  }

  GG.WavePhysicsSolver = WavePhysicsSolver;
})(window);
