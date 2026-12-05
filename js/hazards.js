/**
 * hazards.js
 * Cannon Ballast rail hazards and underwater particle/ripple effects.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  class CannonBallast {
    constructor(def) {
      this.id = def.id;
      this.railMinX = def.railMinX;
      this.railMaxX = def.railMaxX;
      this.y = def.y;
      this.x = def.startX ?? def.railMinX;
      this.facing = def.startDir ?? 1;

      this.patrolSpeed = def.patrolSpeed ?? 65;
      this.surgeSpeed = def.surgeSpeed ?? 360;
      this.patrolDuration = def.patrolDuration ?? 3.2;
      this.warningDuration = def.warningDuration ?? 1.45;
      this.cooldownDuration = def.cooldownDuration ?? 0.95;

      this.state = 'patrol'; // 'patrol' | 'warning' | 'surge' | 'cooldown' | 'halted'
      this.stateTimer = 0;
      this.dangerZone = { x1: this.railMinX - 24, x2: this.railMaxX + 24 };
    }

    halt() {
      this.state = 'halted';
    }

    update(dt, audio, player) {
      if (this.state === 'halted') return;
      this.stateTimer += dt;

      if (this.state === 'patrol') {
        this.x += this.facing * this.patrolSpeed * dt;
        if (this.x >= this.railMaxX) {
          this.x = this.railMaxX;
          this.facing = -1;
        } else if (this.x <= this.railMinX) {
          this.x = this.railMinX;
          this.facing = 1;
        }

        if (this.stateTimer >= this.patrolDuration) {
          this.state = 'warning';
          this.stateTimer = 0;
          this.facing = Math.abs(this.x - this.railMinX) < Math.abs(this.x - this.railMaxX) ? 1 : -1;
          if (audio) audio.playWarningAlert();
          if (player && Math.abs(player.y - (this.y + 26)) < 80 && !player.hidden) {
            player.triggerActionAnim('startled', 0.35);
          }
        }
      } else if (this.state === 'warning') {
        if (this.stateTimer >= this.warningDuration) {
          this.state = 'surge';
          this.stateTimer = 0;
          if (audio) audio.playBallastMove();
        }
      } else if (this.state === 'surge') {
        this.x += this.facing * this.surgeSpeed * dt;
        const reachedEnd =
          (this.facing > 0 && this.x >= this.railMaxX) ||
          (this.facing < 0 && this.x <= this.railMinX);
        if (reachedEnd) {
          this.x = Math.max(this.railMinX, Math.min(this.railMaxX, this.x));
          this.state = 'cooldown';
          this.stateTimer = 0;
        }
      } else if (this.state === 'cooldown') {
        if (this.stateTimer >= this.cooldownDuration) {
          this.state = 'patrol';
          this.stateTimer = 0;
          this.facing *= -1;
        }
      }
    }

    getCollisionRect() {
      return {
        x: this.x - 30,
        y: this.y - 16,
        w: 60,
        h: 42,
      };
    }

    checkPlayerHit(player) {
      if (player.hidden) return false;
      if (this.state !== 'surge') return false;
      const pBox = player.getHitbox();
      const cBox = this.getCollisionRect();
      return GG.rectsOverlap(pBox, cBox);
    }
  }

  class AmbientParticles {
    constructor(count = 46) {
      this.bubbles = [];
      this.sparks = [];
      this.ripples = [];
      for (let i = 0; i < count; i++) {
        this.bubbles.push({
          x: Math.random() * 1280,
          y: Math.random() * 720,
          r: 1.5 + Math.random() * 3.8,
          vy: 14 + Math.random() * 28,
          vx: (Math.random() - 0.5) * 10,
          alpha: 0.16 + Math.random() * 0.38,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    spawnBurst(x, y, color = '#68E4E0', count = 14) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 130;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          life: 0.35 + Math.random() * 0.4,
          maxLife: 0.75,
          r: 2 + Math.random() * 2.5,
          color,
        });
      }
    }

    spawnRipple(x, y, maxR = 26, color = '#68E4E0') {
      this.ripples.push({
        x,
        y,
        r: 4,
        maxR,
        life: 0.45,
        maxLife: 0.45,
        color,
      });
    }

    update(dt, time) {
      for (const b of this.bubbles) {
        b.y -= b.vy * dt;
        b.x += (b.vx + Math.sin(time * 1.6 + b.phase) * 8) * dt;
        if (b.y < -12) {
          b.y = 732;
          b.x = Math.random() * 1280;
        }
      }

      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 90 * dt;
        s.life -= dt;
        if (s.life <= 0) this.sparks.splice(i, 1);
      }

      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.life -= dt;
        const t = 1 - Math.max(0, rp.life / rp.maxLife);
        rp.r = 4 + t * (rp.maxR - 4);
        if (rp.life <= 0) this.ripples.splice(i, 1);
      }
    }

    draw(ctx) {
      ctx.save();
      for (const rp of this.ripples) {
        ctx.globalAlpha = Math.max(0, (rp.life / rp.maxLife) * 0.55);
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (const b of this.bubbles) {
        ctx.strokeStyle = `rgba(182, 245, 255, ${b.alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const s of this.sparks) {
        ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  GG.CannonBallast = CannonBallast;
  GG.AmbientParticles = AmbientParticles;
})(window);
