/**
 * artwork.js
 * Pre-cached underwater galleon backdrops, cached brass gears, interactive machinery sprites,
 * and full 13-state articulated Underwater Salvager character renderer.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  class ArtworkEngine {
    constructor() {
      this.backdropCache = new Map();
      this.gearCache = new Map();
    }

    _makeCanvas(w, h) {
      if (typeof document !== 'undefined' && document.createElement) {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return c;
      }
      return null;
    }

    getGearSprite(radius, teeth, brassTone = '#B58A4A') {
      const key = `${radius}_${teeth}_${brassTone}`;
      if (this.gearCache.has(key)) return this.gearCache.get(key);
      const size = Math.ceil(radius * 2 + 12);
      const c = this._makeCanvas(size, size);
      if (!c) return null;

      const ctx = c.getContext('2d');
      const cx = size / 2;
      const cy = size / 2;
      ctx.save();
      ctx.translate(cx, cy);

      // Outer toothed rim
      ctx.beginPath();
      const innerR = radius * 0.82;
      for (let i = 0; i < teeth * 2; i++) {
        const angle = (i * Math.PI) / teeth;
        const r = i % 2 === 0 ? radius : innerR;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = brassTone;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(7, 27, 43, 0.72)';
      ctx.stroke();

      // Inner ring + hub cutouts (pre-cached once, zero runtime destination-out!)
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.35;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * radius * 0.48, Math.sin(a) * radius * 0.48, radius * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Hub ring highlight
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.25, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(243, 217, 158, 0.48)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      this.gearCache.set(key, c);
      return c;
    }

    drawGear(ctx, x, y, radius, teeth, angleRad, brassTone = '#B58A4A', alpha = 0.45) {
      const sprite = this.getGearSprite(radius, teeth, brassTone);
      if (!sprite) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.rotate(angleRad);
      ctx.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
      ctx.restore();
    }

    getBackdrop(theme = 'hold') {
      if (this.backdropCache.has(theme)) return this.backdropCache.get(theme);
      const w = GG.CONFIG.WIDTH;
      const h = GG.CONFIG.HEIGHT;
      const c = this._makeCanvas(w, h);
      if (!c) return null;
      const ctx = c.getContext('2d');

      // Deep oceanic water gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, theme === 'core' ? '#0C3246' : '#0B2F40');
      bgGrad.addColorStop(0.55, '#071B2B');
      bgGrad.addColorStop(1, '#04101B');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Diagonal underwater light rays
      ctx.save();
      for (let i = 0; i < 6; i++) {
        const x0 = 90 + i * 215;
        const rayGrad = ctx.createLinearGradient(x0, 0, x0 + 110, h);
        rayGrad.addColorStop(0, 'rgba(104, 228, 224, 0.08)');
        rayGrad.addColorStop(0.65, 'rgba(22, 124, 128, 0.03)');
        rayGrad.addColorStop(1, 'rgba(7, 27, 43, 0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(x0, 0);
        ctx.lineTo(x0 + 86, 0);
        ctx.lineTo(x0 + 230, h);
        ctx.lineTo(x0 + 95, h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Massive sunken oak hull ribs
      ctx.fillStyle = '#18242C';
      for (let rx = 70; rx < w; rx += 165) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(rx, 0);
        ctx.quadraticCurveTo(rx + 26, h * 0.5, rx + 4, h);
        ctx.lineTo(rx + 36, h);
        ctx.quadraticCurveTo(rx + 56, h * 0.5, rx + 30, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(135, 88, 63, 0.25)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // Horizontal aged plank bands + brass portholes
      ctx.fillStyle = 'rgba(26, 20, 16, 0.42)';
      ctx.fillRect(0, 44, w, 24);
      ctx.fillRect(0, h - 54, w, 54);

      for (let px = 190; px < w - 120; px += 300) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, 118, 34, 0, Math.PI * 2);
        ctx.fillStyle = '#0B3E52';
        ctx.fill();
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#6C4A2F';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px - 9, 108, 12, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(104, 228, 224, 0.16)';
        ctx.fill();
        ctx.restore();
      }

      // Weathered copper pipe network along upper ceiling
      ctx.save();
      ctx.strokeStyle = '#6C422E';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(0, 82);
      ctx.lineTo(w, 82);
      ctx.moveTo(0, 668);
      ctx.lineTo(w, 668);
      ctx.stroke();
      ctx.strokeStyle = '#9C6B4E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 79);
      ctx.lineTo(w, 79);
      ctx.stroke();
      for (let bx = 95; bx < w; bx += 180) {
        ctx.fillStyle = '#B58A4A';
        ctx.fillRect(bx, 73, 14, 18);
        ctx.fillRect(bx, 660, 14, 18);
      }
      ctx.restore();

      // Static barnacle clusters along hull rim & base
      ctx.save();
      for (let i = 0; i < 42; i++) {
        const bx = (i * 97 + 29) % w;
        const by = i % 2 === 0 ? 52 + (i % 5) * 4 : h - 58 + (i % 4) * 5;
        ctx.fillStyle = i % 3 === 0 ? '#5C6C72' : '#7D8D90';
        ctx.beginPath();
        ctx.arc(bx, by, 3 + (i % 4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      this.backdropCache.set(theme, c);
      return c;
    }

    drawBackdrop(ctx, level, time) {
      const theme = (level && level.theme) || 'hold';
      const bg = this.getBackdrop(theme);
      if (bg) ctx.drawImage(bg, 0, 0);

      // Slowly rotating ambient sunken gears
      this.drawGear(ctx, 185, 220, 66, 12, time * 0.14, '#87583F', 0.24);
      this.drawGear(ctx, 1085, 210, 74, 14, -time * 0.11, '#B58A4A', 0.22);
      if (theme === 'engine' || theme === 'core') {
        this.drawGear(ctx, 640, 325, 118, 18, time * 0.08, '#9D753B', 0.18);
      }

      // Gently swaying sea plants along bottom hull
      ctx.save();
      for (let i = 0; i < 11; i++) {
        const baseX = 75 + i * 114;
        const baseY = GG.CONFIG.HEIGHT - 28;
        const sway = Math.sin(time * 1.6 + i * 0.9) * 9;
        ctx.strokeStyle = i % 2 === 0 ? '#167C80' : '#0F5C62';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        ctx.quadraticCurveTo(baseX + sway * 0.6, baseY - 26, baseX + sway, baseY - 52 - (i % 3) * 10);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawStructure(ctx, level) {
      // Hide Alcoves (drawn behind player)
      level.hideAlcoves.forEach((alc) => {
        ctx.save();
        const grad = ctx.createLinearGradient(alc.x, alc.y, alc.x, alc.y + alc.h);
        grad.addColorStop(0, 'rgba(6, 20, 32, 0.92)');
        grad.addColorStop(1, 'rgba(13, 44, 62, 0.78)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(alc.x, alc.y, alc.w, alc.h, [18, 18, 2, 2]);
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#167C80';
        ctx.stroke();

        ctx.fillStyle = 'rgba(104, 228, 224, 0.72)';
        ctx.font = 'bold 10px Cinzel, serif';
        ctx.textAlign = 'center';
        ctx.fillText('COVER', alc.x + alc.w / 2, alc.y + 17);
        ctx.restore();
      });

      // Platforms & wooden steel-riveted catwalks
      level.platforms.forEach((plat) => {
        ctx.save();
        ctx.fillStyle = '#3B281B';
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.fillStyle = '#87583F';
        ctx.fillRect(plat.x, plat.y, plat.w, 4);
        ctx.strokeStyle = '#B58A4A';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
        for (let rx = plat.x + 18; rx < plat.x + plat.w - 10; rx += 55) {
          ctx.fillStyle = '#D5AC65';
          ctx.beginPath();
          ctx.arc(rx, plat.y + 8, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // Brass climbing ladders
      level.ladders.forEach((lad) => {
        ctx.save();
        ctx.strokeStyle = '#B58A4A';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(lad.x - 13, lad.y1);
        ctx.lineTo(lad.x - 13, lad.y2);
        ctx.moveTo(lad.x + 13, lad.y1);
        ctx.lineTo(lad.x + 13, lad.y2);
        ctx.stroke();

        ctx.strokeStyle = '#87583F';
        ctx.lineWidth = 3;
        for (let ry = lad.y1 + 16; ry < lad.y2 - 8; ry += 22) {
          ctx.beginPath();
          ctx.moveTo(lad.x - 13, ry);
          ctx.lineTo(lad.x + 13, ry);
          ctx.stroke();
        }
        if (lad.label && lad.label.toLowerCase().includes('express')) {
          ctx.fillStyle = 'rgba(7, 27, 43, 0.88)';
          ctx.fillRect(lad.x - 27, lad.y1 + 10, 54, 15);
          ctx.strokeStyle = '#68E4E0';
          ctx.lineWidth = 1;
          ctx.strokeRect(lad.x - 27, lad.y1 + 10, 54, 15);
          ctx.fillStyle = '#68E4E0';
          ctx.font = 'bold 8.5px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('EXPRESS', lad.x, lad.y1 + 20.5);
        }
        ctx.restore();
      });

      // Solid deck cargo crates
      (level.solidObstacles || []).forEach((obs) => {
        ctx.save();
        ctx.fillStyle = '#4A2F1E';
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.strokeStyle = '#B58A4A';
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
        ctx.beginPath();
        ctx.moveTo(obs.x + 4, obs.y + 4);
        ctx.lineTo(obs.x + obs.w - 4, obs.y + obs.h - 4);
        ctx.moveTo(obs.x + obs.w - 4, obs.y + 4);
        ctx.lineTo(obs.x + 4, obs.y + obs.h - 4);
        ctx.strokeStyle = 'rgba(181, 138, 74, 0.5)';
        ctx.stroke();
        ctx.restore();
      });
    }

    drawMachinery(ctx, level, waveSolution, gameState, time) {
      // Emitters
      level.emitters.forEach((em) => {
        ctx.save();
        ctx.translate(em.x, em.y);
        ctx.fillStyle = '#38251A';
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#B58A4A';
        ctx.stroke();

        const pulse = 0.72 + Math.sin(time * 5) * 0.22;
        ctx.fillStyle = `rgba(104, 228, 224, ${pulse})`;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#E8F4F2';
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(em.id, 0, -25);
        ctx.restore();
      });

      // Chambers
      level.chambers.forEach((ch) => {
        const res = waveSolution.chamberResults[ch.id];
        const cancelled = res && res.cancelled;
        const clash = res && res.constructiveClash;
        const color = cancelled ? '#68E4E0' : clash ? '#B94343' : '#E7A33B';

        ctx.save();
        ctx.translate(ch.x, ch.y);
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.fillStyle = cancelled
          ? 'rgba(22, 124, 128, 0.42)'
          : clash
            ? 'rgba(185, 67, 67, 0.36)'
            : 'rgba(16, 59, 74, 0.65)';
        ctx.fill();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = color;
        ctx.stroke();

        // Concentric harmonic core ring
        ctx.beginPath();
        ctx.arc(0, 0, 14 + Math.sin(time * 4) * (cancelled ? 1 : 3.5), 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#E8F4F2';
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(ch.id, 0, -34);
        ctx.fillStyle = color;
        ctx.font = 'bold 9px Inter, sans-serif';
        ctx.fillText(cancelled ? 'CALM' : clash ? 'CLASH' : 'ACTIVE', 0, 4);
        ctx.restore();
      });

      // Wave Splitters
      level.splitters.forEach((sp) => {
        const mode = sp.modes[sp.modeIndex];
        const isNear = gameState.nearTarget && gameState.nearTarget.id === sp.id;
        ctx.save();
        ctx.translate(sp.x, sp.y);
        if (isNear) {
          ctx.beginPath();
          ctx.arc(0, 0, 30, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(104, 228, 224, 0.72)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.rotate(sp.visualLerp * 0.45);
        ctx.fillStyle = '#253D47';
        ctx.strokeStyle = mode.type === 'anti' ? '#68E4E0' : '#B58A4A';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -21);
        ctx.lineTo(21, 0);
        ctx.lineTo(0, 21);
        ctx.lineTo(-21, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.rotate(-sp.visualLerp * 0.45);
        ctx.fillStyle = '#E8F4F2';
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(sp.id, 0, -27);
        ctx.fillStyle = mode.type === 'anti' ? '#68E4E0' : '#E7A33B';
        ctx.font = 'bold 9px Inter, sans-serif';
        ctx.fillText(mode.type.toUpperCase(), 0, 4);
        ctx.restore();
      });

      // Mirrors
      level.mirrors.forEach((mir) => {
        const isPulseActive =
          mir.pulsePhaseAffected &&
          level.enginePulse &&
          !level.enginePulse.locked &&
          level.enginePulse.currentShiftDeg === 180;
        const isPulseSoon =
          mir.pulsePhaseAffected &&
          level.enginePulse &&
          !level.enginePulse.locked &&
          level.enginePulse.preWarning;
        const isNear = gameState.nearTarget && gameState.nearTarget.id === mir.id;
        const isAligned =
          mir.targetAngleDeg !== null &&
          mir.targetAngleDeg !== undefined &&
          mir.angleDeg % 180 === mir.targetAngleDeg % 180;

        ctx.save();
        ctx.translate(mir.x, mir.y);
        if (isPulseSoon) {
          ctx.beginPath();
          ctx.arc(0, 0, 32 + Math.sin(time * 16) * 3, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(231, 163, 59, 0.9)';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
        if (isNear) {
          ctx.beginPath();
          ctx.arc(0, 0, 28, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(231, 163, 59, 0.75)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        if (!isAligned && mir.targetAngleDeg !== null && mir.targetAngleDeg !== undefined) {
          ctx.save();
          ctx.rotate((mir.targetAngleDeg * Math.PI) / 180);
          ctx.strokeStyle = 'rgba(104, 228, 224, 0.35)';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(-21, 0);
          ctx.lineTo(21, 0);
          ctx.stroke();
          ctx.restore();
        }
        ctx.beginPath();
        ctx.arc(0, 0, 21, 0, Math.PI * 2);
        ctx.strokeStyle = isPulseActive ? '#B94343' : isAligned ? '#68E4E0' : 'rgba(181, 138, 74, 0.6)';
        ctx.lineWidth = isAligned ? 2.5 : 2;
        ctx.stroke();

        ctx.rotate((mir.visualAngleDeg * Math.PI) / 180);
        ctx.fillStyle = '#B58A4A';
        ctx.fillRect(-20, -4, 40, 8);
        ctx.fillStyle = isPulseActive ? '#FF9A9A' : '#68E4E0';
        ctx.fillRect(-18, -2, 36, 3);
        ctx.rotate(-(mir.visualAngleDeg * Math.PI) / 180);

        ctx.fillStyle = isAligned ? '#68E4E0' : '#E8F4F2';
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${mir.id} ${mir.angleDeg}°${isAligned ? ' ✓' : ''}`, 0, -26);
        if (isPulseSoon) {
          ctx.fillStyle = '#E7A33B';
          ctx.font = 'bold 9px Inter, sans-serif';
          ctx.fillText('PULSE SOON!', 0, 32);
        }
        ctx.restore();
      });

      // Switches
      level.switches.forEach((sw) => {
        const isNear = gameState.nearTarget && gameState.nearTarget.id === sw.id;
        ctx.save();
        ctx.translate(sw.x, sw.y);
        if (isNear) {
          ctx.beginPath();
          ctx.arc(0, 0, 26, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(104, 228, 224, 0.8)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.fillStyle = '#4A2F1E';
        ctx.fillRect(-12, 10, 24, 24);
        ctx.strokeStyle = '#B58A4A';
        ctx.lineWidth = 2;
        ctx.strokeRect(-12, 10, 24, 24);

        const leverTilt = sw.toggleCount % 2 === 0 ? -0.45 : 0.45;
        ctx.save();
        ctx.translate(0, 12);
        ctx.rotate(leverTilt);
        ctx.strokeStyle = '#D5AC65';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -19);
        ctx.stroke();
        ctx.fillStyle = '#68E4E0';
        ctx.beginPath();
        ctx.arc(0, -20, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = '#E8F4F2';
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(sw.id, 0, -18);
        ctx.restore();
      });

      // Harmonic Stabilizer / Core Synchronizer
      if (level.stabilizer) {
        const st = level.stabilizer;
        const locked = level.stabilizerActivated;
        const readyToSync = Boolean(waveSolution && waveSolution.allCancelled && !locked);
        ctx.save();
        ctx.translate(st.x, st.y);
        if (readyToSync) {
          ctx.beginPath();
          ctx.arc(0, 0, 35 + Math.sin(time * 7) * 4, 0, Math.PI * 2);
          ctx.strokeStyle = '#68E4E0';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
        ctx.fillStyle = locked ? 'rgba(104, 228, 224, 0.28)' : readyToSync ? 'rgba(104, 228, 224, 0.18)' : 'rgba(231, 163, 59, 0.18)';
        ctx.beginPath();
        ctx.arc(0, 0, 27, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = locked || readyToSync ? '#68E4E0' : '#E7A33B';
        ctx.stroke();

        this.drawGear(ctx, 0, 0, 20, 8, locked ? 0 : time * 1.4, locked || readyToSync ? '#68E4E0' : '#B58A4A', 0.95);
        ctx.fillStyle = locked || readyToSync ? '#68E4E0' : '#E8F4F2';
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(locked ? 'LOCKED ✓' : readyToSync ? 'READY · SYNC [E]' : 'STABILIZER', 0, -34);
        ctx.restore();
      }

      // Exit Vault Hatch
      if (level.exit) {
        const ex = level.exit;
        const unlocked = gameState.exitUnlocked;
        ctx.save();
        ctx.translate(ex.x, ex.y);
        ctx.fillStyle = unlocked ? '#103B4A' : '#261C18';
        ctx.beginPath();
        ctx.roundRect(-24, -40, 48, 84, [24, 24, 3, 3]);
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = unlocked ? '#68E4E0' : '#87583F';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, -6, 13, 0, Math.PI * 2);
        ctx.fillStyle = unlocked ? '#68E4E0' : '#B94343';
        ctx.fill();
        ctx.fillStyle = '#E8F4F2';
        ctx.font = 'bold 10px Cinzel, serif';
        ctx.textAlign = 'center';
        ctx.fillText(unlocked ? 'EXIT OPEN' : 'LOCKED', 0, -48);
        ctx.restore();
      }

      // Cannon Ballasts
      level.ballasts.forEach((b) => {
        ctx.save();
        // Overhead/floor rail line
        ctx.strokeStyle = b.state === 'warning' || b.state === 'surge' ? 'rgba(185, 67, 67, 0.72)' : 'rgba(181, 138, 74, 0.45)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(b.railMinX - 24, b.y + 24);
        ctx.lineTo(b.railMaxX + 24, b.y + 24);
        ctx.stroke();

        ctx.translate(b.x, b.y);
        const bodyColor =
          b.state === 'surge' ? '#B94343' : b.state === 'warning' ? '#E7A33B' : '#3C4A54';
        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        ctx.roundRect(-28, -14, 56, 38, 10);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#B58A4A';
        ctx.stroke();

        // Warning eye lantern
        ctx.fillStyle = b.state === 'surge' ? '#FFDFDF' : b.state === 'warning' ? '#FFF1B8' : '#68E4E0';
        ctx.beginPath();
        ctx.arc(b.facing * 14, 2, 7, 0, Math.PI * 2);
        ctx.fill();

        // Cast iron wheels
        ctx.fillStyle = '#18242C';
        ctx.beginPath();
        ctx.arc(-16, 24, 6, 0, Math.PI * 2);
        ctx.arc(16, 24, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    /**
     * Renders the Salvager across all 13 animation states cleanly.
     */
    drawSalvager(ctx, player, time) {
      const state = player.animState;
      const facing = player.facing;
      const isCrouch = state === 'crouch' || state === 'hide' || state === 'defeat';
      const bob =
        state === 'walkLeft' || state === 'walkRight'
          ? Math.abs(Math.sin(time * 11)) * -4
          : Math.sin(time * 2.5) * 1.5;

      ctx.save();
      ctx.translate(player.x, player.y);
      if (state === 'hide') ctx.globalAlpha = 0.62;
      if (state === 'startled') ctx.translate(Math.sin(time * 55) * 2.5, -3);
      if (state === 'turn') ctx.scale(0.84, 1);

      const torsoTop = isCrouch ? -34 : -48 + bob;
      const headY = state === 'defeat' ? -24 : isCrouch ? -40 : -58 + bob;

      // Oxygen tank behind back
      ctx.fillStyle = '#87583F';
      ctx.fillRect(-facing * 13 - 4, torsoTop + 3, 8, 20);

      // Boots + walking stride
      const stride =
        state === 'walkLeft' || state === 'walkRight' ? Math.sin(time * 12) * 8 : 0;
      ctx.fillStyle = '#4A2F1E';
      ctx.beginPath();
      ctx.roundRect(-11 + stride * 0.5, -12, 9, 12, 3);
      ctx.roundRect(2 - stride * 0.5, -12, 9, 12, 3);
      ctx.fill();

      // Teal diving suit torso + harness
      ctx.fillStyle = '#167C80';
      ctx.beginPath();
      ctx.roundRect(-11, torsoTop, 22, isCrouch ? 24 : 36, 6);
      ctx.fill();
      ctx.strokeStyle = '#6B482F';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-9, torsoTop + 5);
      ctx.lineTo(9, torsoTop + 20);
      ctx.moveTo(9, torsoTop + 5);
      ctx.lineTo(-9, torsoTop + 20);
      ctx.stroke();

      // Action arm + brass lantern
      const raiseArm =
        state === 'interact' ||
        state === 'operateSwitch' ||
        state === 'shiftSplitter' ||
        state === 'victory';
      const armAngle = state === 'victory' ? -1.1 : raiseArm ? -0.5 : 0.2;
      ctx.save();
      ctx.translate(facing * 8, torsoTop + 10);
      ctx.rotate(facing * armAngle);
      ctx.strokeStyle = '#105A5E';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(facing * 14, 8);
      ctx.stroke();

      // Swinging brass lantern
      ctx.fillStyle = state === 'hide' ? '#4C646B' : '#E7A33B';
      ctx.beginPath();
      ctx.arc(facing * 15, 13, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Antique brass diving helmet
      const lookYaw = state === 'lookAround' ? Math.sin(time * 5) * 4 : facing * 4;
      ctx.fillStyle = '#B58A4A';
      ctx.beginPath();
      ctx.arc(0, headY, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6C4A2F';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Glowing circular viewport
      ctx.fillStyle = state === 'defeat' ? '#B94343' : state === 'startled' ? '#E7A33B' : '#68E4E0';
      ctx.beginPath();
      ctx.arc(lookYaw, headY, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2B1F16';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.restore();
    }
  }

  GG.ArtworkEngine = ArtworkEngine;
})(window);
