/**
 * renderer.js
 * High-DPI responsive HTML5 Canvas renderer for gameplay, wave beams, stealth halos, and menus.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  class GameRenderer {
    constructor(canvas, artwork) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.artwork = artwork;
      this._onResize = () => this.setupCanvas();
      this.setupCanvas();
      global.addEventListener('resize', this._onResize);
    }

    setupCanvas() {
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      this.canvas.width = Math.round(GG.CONFIG.WIDTH * dpr);
      this.canvas.height = Math.round(GG.CONFIG.HEIGHT * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    renderMenuBackdrop(time) {
      const ctx = this.ctx;
      const bg = this.artwork.getBackdrop('core');
      if (bg) ctx.drawImage(bg, 0, 0);
      this.artwork.drawGear(ctx, 640, 360, 175, 22, time * 0.12, '#B58A4A', 0.26);
      this.artwork.drawGear(ctx, 290, 440, 92, 14, -time * 0.22, '#87583F', 0.24);
      this.artwork.drawGear(ctx, 990, 270, 92, 14, -time * 0.22, '#87583F', 0.24);
    }

    renderGameplay(level, player, waveSolution, gameState, particles, tutorialHint, time) {
      const ctx = this.ctx;
      ctx.save();
      if (gameState.shakeAmount > 0.2) {
        const sx = (Math.random() - 0.5) * gameState.shakeAmount * 2;
        const sy = (Math.random() - 0.5) * gameState.shakeAmount * 2;
        ctx.translate(sx, sy);
      }

      this.artwork.drawBackdrop(ctx, level, time);
      this.artwork.drawStructure(ctx, level);
      this._drawWaveBeams(ctx, waveSolution, time);
      this._drawMirrorGuides(ctx, level, gameState);
      this.artwork.drawMachinery(ctx, level, waveSolution, gameState, time);
      this.artwork.drawSalvager(ctx, player, time);
      this._drawPlayerStealthHalo(ctx, player);

      if (particles) {
        particles.draw(ctx);
      }

      if (tutorialHint && tutorialHint.target) {
        this._drawTargetBeacon(ctx, tutorialHint.target.x, tutorialHint.target.y, time);
      }

      this._drawDangerVignette(ctx, level, gameState);
      ctx.restore();
    }

    _drawWaveBeams(ctx, waveSolution, time) {
      if (!waveSolution || !waveSolution.segments) return;
      ctx.save();
      ctx.lineCap = 'round';

      waveSolution.segments.forEach((seg) => {
        const isAnti = Math.abs(((seg.phaseDeg + 360) % 360) - 180) < 15;
        const coreColor = seg.hitKind === 'wall'
          ? '#E7A33B'
          : isAnti
            ? '#A9F5EE'
            : '#68E4E0';
        const glowColor = seg.hitKind === 'wall'
          ? 'rgba(231, 163, 59, 0.22)'
          : 'rgba(104, 228, 224, 0.24)';

        // Outer translucent bloom stroke (replaces costly shadowBlur)
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = Math.max(5, 11 * seg.amp);
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();

        // Crisp core stroke
        ctx.strokeStyle = coreColor;
        ctx.lineWidth = Math.max(2, 3.6 * seg.amp);
        ctx.setLineDash(isAnti ? [10, 6] : []);
        ctx.lineDashOffset = -time * 55;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated traveling ripple crest
        const len = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
        if (len > 24) {
          const frac = ((time * 1.45) % 1 + 1) % 1;
          const cx = seg.x1 + (seg.x2 - seg.x1) * frac;
          const cy = seg.y1 + (seg.y2 - seg.y1) * frac;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Wall leak flare
        if (seg.hitKind === 'wall') {
          ctx.fillStyle = 'rgba(231, 163, 59, 0.78)';
          ctx.beginPath();
          ctx.arc(seg.x2, seg.y2, 5 + Math.sin(time * 8) * 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.restore();
    }

    _drawMirrorGuides(ctx, level, gameState) {
      if (!gameState.nearTarget) return;
      const nt = gameState.nearTarget;
      const targetMirId = nt.kind === 'switch' ? nt.targetMirrorId : nt.kind === 'mirror' ? nt.id : null;
      if (!targetMirId) return;
      const mir = level.mirrors.find((m) => m.id === targetMirId);
      if (!mir) return;

      const nextAngleRad = (((mir.angleDeg + 45) % 360) * Math.PI) / 180;
      ctx.save();
      ctx.translate(mir.x, mir.y);
      ctx.strokeStyle = 'rgba(231, 163, 59, 0.5)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 29, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(nextAngleRad);
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(18, 0);
      ctx.stroke();
      ctx.restore();
    }

    _drawPlayerStealthHalo(ctx, player) {
      if (!player.hidden) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(104, 228, 224, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(player.x, player.y - 24, 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    _drawTargetBeacon(ctx, x, y, time) {
      const pulse = 20 + Math.sin(time * 5) * 6;
      ctx.save();
      ctx.strokeStyle = 'rgba(104, 228, 224, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    _drawDangerVignette(ctx, level, gameState) {
      const surging = level.ballasts.some((b) => b.state === 'surge' || b.state === 'warning');
      const lowStab = gameState.stability < 35;
      if (!surging && !lowStab) return;

      const alpha = lowStab ? 0.28 : 0.14;
      const w = GG.CONFIG.WIDTH;
      const h = GG.CONFIG.HEIGHT;
      const rad = ctx.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, w * 0.65);
      rad.addColorStop(0, 'rgba(185, 67, 67, 0)');
      rad.addColorStop(1, `rgba(185, 67, 67, ${alpha})`);
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, w, h);
    }

    destroy() {
      global.removeEventListener('resize', this._onResize);
    }
  }

  GG.GameRenderer = GameRenderer;
})(window);
