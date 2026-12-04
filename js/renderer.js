/**
 * renderer.js
 * Responsive HiDPI 1280x720 Canvas renderer for menus and gameplay.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  class GameRenderer {
    constructor(canvas, artwork) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.artwork = artwork;
      this._dpr = 0;
      this._onResize = () => this._resize();
      global.addEventListener('resize', this._onResize);
      this._resize();
    }

    _resize() {
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      const targetW = GG.CONFIG.WIDTH * dpr;
      const targetH = GG.CONFIG.HEIGHT * dpr;
      if (this.canvas.width !== targetW || this.canvas.height !== targetH || this._dpr !== dpr) {
        this.canvas.width = targetW;
        this.canvas.height = targetH;
        this._dpr = dpr;
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    beginFrame() {
      this.ctx.clearRect(0, 0, GG.CONFIG.WIDTH, GG.CONFIG.HEIGHT);
    }

    destroy() {
      global.removeEventListener('resize', this._onResize);
    }

    renderMenuBackdrop(time, particles) {
      const ctx = this.ctx;
      ctx.drawImage(this.artwork.getMenuBackdrop(), 0, 0);

      // Gentle animated underwater sunbeams
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const rx = 180 + i * 280 + Math.sin(time * 0.4 + i) * 28;
        const g = ctx.createLinearGradient(rx, 0, rx + 80, 620);
        g.addColorStop(0, 'rgba(104, 228, 224, 0.16)');
        g.addColorStop(1, 'rgba(104, 228, 224, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(rx - 40, 0);
        ctx.lineTo(rx + 60, 0);
        ctx.lineTo(rx + 180, 720);
        ctx.lineTo(rx - 20, 720);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      particles.draw(ctx);
    }

    renderGameplay(state, time) {
      const ctx = this.ctx;
      const { level, player, waveSolution, particles, nearTarget, selectedSplitterId, exitUnlocked, shakeAmount } = state;

      ctx.save();
      if (shakeAmount > 0.1) {
        const sx = (Math.random() - 0.5) * shakeAmount;
        const sy = (Math.random() - 0.5) * shakeAmount;
        ctx.translate(sx, sy);
      }

      // 1. Background illustration & animated props (gears, gauges, central core)
      ctx.drawImage(this.artwork.getLevelBackdrop(level.id), 0, 0);
      this.artwork.drawAnimatedLevelProps(ctx, level, time);

      if (level.centralCore) {
        this.artwork.drawCentralCore(
          ctx,
          level.centralCore,
          waveSolution.allCancelled,
          Boolean(state.coreRestored),
          time
        );
      }

      // 2. Animated underwater light rays
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const rx = 210 + i * 280 + Math.sin(time * 0.55 + i) * 22;
        const g = ctx.createLinearGradient(rx, 0, rx + 70, 560);
        g.addColorStop(0, 'rgba(104, 228, 224, 0.09)');
        g.addColorStop(1, 'rgba(104, 228, 224, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(rx - 30, 0);
        ctx.lineTo(rx + 45, 0);
        ctx.lineTo(rx + 140, 680);
        ctx.lineTo(rx - 25, 680);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 3. Copper conduits connecting switches to their controlled mirrors
      this._drawSwitchConduits(ctx, level, nearTarget);

      // 4. Platforms & ladders
      level.platforms.forEach((p) => this.artwork.drawPlatform(ctx, p));
      level.ladders.forEach((l) => this.artwork.drawLadder(ctx, l));

      // 5. Stealth hiding alcoves
      const pBox = player.getHitbox();
      level.hideAlcoves.forEach((alc) => {
        const inside = GG.rectsOverlap(pBox, alc);
        this.artwork.drawHideAlcove(ctx, alc, inside, inside && player.crouching);
      });

      // 6. Glass ripple guide tubes & active ray-traced cyan wave beams
      if (!state.coreRestored) {
        this._drawWaveBeams(ctx, waveSolution.segments, time);
      }

      // 7. Independent Machinery
      level.emitters.forEach((em) => this.artwork.drawEmitter(ctx, em, time));
      level.splitters.forEach((sp) =>
        this.artwork.drawSplitter(
          ctx,
          sp,
          time,
          nearTarget && nearTarget.id === sp.id,
          sp.id === selectedSplitterId
        )
      );
      level.mirrors.forEach((mir) =>
        this.artwork.drawMirror(
          ctx,
          mir,
          nearTarget && nearTarget.targetMirrorId === mir.id
        )
      );
      level.switches.forEach((sw) =>
        this.artwork.drawSwitch(ctx, sw, nearTarget && nearTarget.id === sw.id)
      );
      level.chambers.forEach((ch) =>
        this.artwork.drawChamber(ctx, ch, waveSolution.chamberResults[ch.id], time)
      );

      if (level.stabilizer) {
        this.artwork.drawStabilizer(
          ctx,
          level.stabilizer,
          waveSolution.allCancelled,
          Boolean(level.stabilizerActivated),
          nearTarget && nearTarget.kind === 'stabilizer',
          time
        );
      }

      // 8. Exit Hatch (if chamber uses an exit hatch)
      if (level.exit) {
        this.artwork.drawExitHatch(
          ctx,
          level.exit,
          exitUnlocked,
          time,
          nearTarget && nearTarget.kind === 'exit'
        );
      }

      // 9. Salvager Character + Stealth visibility halo
      if (player.hidden) {
        ctx.save();
        ctx.strokeStyle = 'rgba(104, 228, 224, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.ellipse(player.x, player.y - 20, 26, 28, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      this.artwork.drawSalvager(ctx, player, time);

      // 10. Cannon Ballast Hazards
      level.ballasts.forEach((b) => this.artwork.drawCannonBallast(ctx, b, time));

      // 11. Underwater bubbles & sparks
      particles.draw(ctx);

      // 11b. Level 1 tutorial target chevron beacon
      if (state.tutorialTarget) {
        const { x: tx, y: ty } = state.tutorialTarget;
        const bob = Math.sin(time * 5.2) * 5;
        ctx.save();
        ctx.strokeStyle = '#68E4E0';
        ctx.fillStyle = 'rgba(104, 228, 224, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tx - 9, ty - 18 + bob);
        ctx.lineTo(tx + 9, ty - 18 + bob);
        ctx.lineTo(tx, ty - 6 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 12. Danger vignette when stability is critical or ballast is surging
      const surging = level.ballasts.some((b) => b.state === 'surge');
      const stab = state.stability ?? 100;
      if (surging || stab <= 35) {
        const intensity = surging ? 0.22 : Math.min(0.32, (35 - stab) / 95);
        const vg = ctx.createRadialGradient(640, 360, 340, 640, 360, 740);
        vg.addColorStop(0, 'rgba(185, 67, 67, 0)');
        vg.addColorStop(1, `rgba(185, 67, 67, ${intensity})`);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, 1280, 720);
      }

      ctx.restore();
    }

    _drawSwitchConduits(ctx, level, nearTarget) {
      ctx.save();
      level.switches.forEach((sw) => {
        const mir = level.mirrors.find((m) => m.id === sw.targetMirrorId);
        if (!mir) return;
        const active = nearTarget && nearTarget.id === sw.id;
        ctx.strokeStyle = active ? 'rgba(104, 228, 224, 0.72)' : 'rgba(135, 88, 63, 0.52)';
        ctx.lineWidth = active ? 3.5 : 2.5;
        ctx.setLineDash(active ? [] : [8, 5]);
        ctx.beginPath();
        ctx.moveTo(sw.x, sw.y);
        ctx.lineTo(sw.x, mir.y + 38);
        ctx.lineTo(mir.x, mir.y + 38);
        ctx.lineTo(mir.x, mir.y + 20);
        ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.restore();
    }

    _drawWaveBeams(ctx, segments, time) {
      ctx.save();
      for (const seg of segments) {
        const dx = seg.x2 - seg.x1;
        const dy = seg.y2 - seg.y1;
        const len = Math.hypot(dx, dy);
        if (len < 2) continue;

        const ux = dx / len;
        const uy = dy / len;
        const nx = -uy;
        const ny = ux;

        const isInverted = Math.abs(seg.phaseDeg - 180) < 15;
        const baseColor = isInverted ? '#47B8FF' : '#68E4E0';
        const coreColor = isInverted ? '#D4EEFF' : '#E2FFFF';

        // Translucent outer glass-channel aura
        ctx.strokeStyle = isInverted
          ? 'rgba(71, 184, 255, 0.24)'
          : 'rgba(104, 228, 224, 0.26)';
        ctx.lineWidth = 10 + seg.amp * 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();

        // Travelling sine wave along the segment reflecting exact phase (fast layered glow without shadowBlur)
        const phaseRad = (seg.phaseDeg * Math.PI) / 180;
        const waveAmp = 4 + seg.amp * 5.5;
        ctx.beginPath();
        const step = 10;
        for (let d = 0; d <= len; d += step) {
          const offset = Math.sin(d * 0.085 - time * 9.5 + phaseRad) * waveAmp;
          const px = seg.x1 + ux * d + nx * offset;
          const py = seg.y1 + uy * d + ny * offset;
          if (d === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = isInverted ? 'rgba(71, 184, 255, 0.34)' : 'rgba(104, 228, 224, 0.36)';
        ctx.lineWidth = 6.5;
        ctx.stroke();

        ctx.strokeStyle = baseColor;
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Travelling energy pulses
        ctx.fillStyle = coreColor;
        const pulseSpacing = 90;
        const shift = (time * 165) % pulseSpacing;
        for (let d = shift; d < len - 6; d += pulseSpacing) {
          const px = seg.x1 + ux * d;
          const py = seg.y1 + uy * d;
          ctx.beginPath();
          ctx.arc(px, py, 2.5 + seg.amp * 2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Phase label badge mid-segment on split arms
        if (len > 95 && seg.amp < 0.9) {
          const mx = (seg.x1 + seg.x2) / 2;
          const my = (seg.y1 + seg.y2) / 2 - 12;
          ctx.fillStyle = 'rgba(7, 27, 43, 0.78)';
          ctx.fillRect(mx - 18, my - 9, 36, 15);
          ctx.font = 'bold 10px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = isInverted ? '#8AD2FF' : '#68E4E0';
          ctx.fillText(`${Math.round(seg.phaseDeg)}°`, mx, my + 2);
        }

        // Visual hull leak flare whenever a misrouted branch strikes a wall
        if (seg.hitKind === 'wall') {
          const flareR = 9 + Math.sin(time * 14) * 3;
          ctx.fillStyle = 'rgba(231, 163, 59, 0.38)';
          ctx.beginPath();
          ctx.arc(seg.x2, seg.y2, flareR * 1.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#E7A33B';
          ctx.beginPath();
          ctx.arc(seg.x2, seg.y2, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  GG.GameRenderer = GameRenderer;
})(window);
