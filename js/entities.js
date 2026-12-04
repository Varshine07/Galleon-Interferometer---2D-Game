/**
 * entities.js
 * Player controller (10 animation states), Cannon Ballast hazards,
 * stealth cover checks, and underwater particle effects.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  class PlayerController {
    constructor(spawnX, spawnY) {
      this.x = spawnX;
      this.y = spawnY;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1; // 1 = right, -1 = left
      this.crouching = false;
      this.hidden = false;
      this.onLadder = false;

      this.animState = 'idle';
      this.animTimer = 0;
      this.actionLockTimer = 0;
      this.turnTimer = 0;
      this.lockedOutcome = null; // 'victory' | 'defeat' | null
    }

    triggerActionAnim(animName, duration = 0.34) {
      if (this.lockedOutcome) return;
      this.animState = animName;
      this.actionLockTimer = duration;
      this.animTimer = 0;
    }

    setOutcome(outcome) {
      this.lockedOutcome = outcome;
      this.animState = outcome;
      this.animTimer = 0;
    }

    toggleCrouch() {
      if (this.lockedOutcome || this.onLadder) return false;
      this.crouching = !this.crouching;
      return true;
    }

    getHitbox() {
      const cfg = GG.CONFIG.PLAYER;
      const h = this.crouching ? cfg.crouchHeight : cfg.standHeight;
      return {
        x: this.x - cfg.width * 0.45,
        y: this.y - h,
        w: cfg.width * 0.9,
        h,
      };
    }

    getCenter() {
      const box = this.getHitbox();
      return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
    }

    update(dt, input, levelState, audio) {
      this.animTimer += dt;
      if (this.lockedOutcome) {
        this.animState = this.lockedOutcome;
        return;
      }

      if (this.turnTimer > 0) this.turnTimer = Math.max(0, this.turnTimer - dt);
      if (this.actionLockTimer > 0) this.actionLockTimer = Math.max(0, this.actionLockTimer - dt);

      const cfg = GG.CONFIG.PLAYER;
      let moveX = 0;
      if (input.isDown('KeyA') || input.isDown('ArrowLeft')) moveX -= 1;
      if (input.isDown('KeyD') || input.isDown('ArrowRight')) moveX += 1;

      let moveY = 0;
      if (input.isDown('KeyW') || input.isDown('ArrowUp')) moveY -= 1;
      if (input.isDown('KeyS') || input.isDown('ArrowDown')) moveY += 1;

      // Check ladder overlap
      const ladder = levelState.ladders.find(
        (l) => Math.abs(this.x - l.x) <= 28 && this.y >= l.y1 - 8 && this.y <= l.y2 + 12
      );

      const prevY = this.y;
      if (ladder && moveY !== 0) {
        this.onLadder = true;
        this.crouching = false;
        this.x += (ladder.x - this.x) * Math.min(1, dt * 12);
        this.y = Math.max(ladder.y1, Math.min(ladder.y2, this.y + moveY * cfg.climbSpeed * dt));

        // If holding left/right while crossing a deck or reaching ladder top/bottom, step onto it cleanly
        if (moveX !== 0) {
          const crossedPlat = levelState.platforms.find((p) => {
            if (this.x < p.x - 6 || this.x > p.x + p.w + 6) return false;
            return (prevY > p.y && this.y <= p.y) || (prevY < p.y && this.y >= p.y) || Math.abs(this.y - p.y) <= 10;
          });
          if (crossedPlat && Math.abs(prevY - crossedPlat.y) > 4) {
            this.y = crossedPlat.y;
            this.onLadder = false;
          }
        }
      } else if (this.onLadder) {
        // Snap off ladder onto nearest platform (generous 32px catch window) when walking horizontally
        const snappedPlat = this._findSupportingPlatform(levelState.platforms, 32);
        if (snappedPlat && moveX !== 0) {
          this.y = snappedPlat.y;
          this.onLadder = false;
        }
      }

      if (!this.onLadder) {
        const speed = this.crouching ? cfg.crouchSpeed : cfg.walkSpeed;
        this.vx = moveX * speed;
        const nextX = Math.max(36, Math.min(GG.CONFIG.WIDTH - 36, this.x + this.vx * dt));

        // Keep player on current platform bounds if walking on elevated deck
        const currentPlat = this._findSupportingPlatform(levelState.platforms, 12);
        if (currentPlat) {
          this.x = Math.max(currentPlat.x + 16, Math.min(currentPlat.x + currentPlat.w - 16, nextX));
          this.y = currentPlat.y;
        } else {
          this.x = nextX;
        }

        if (moveX !== 0) {
          const newFacing = moveX > 0 ? 1 : -1;
          if (newFacing !== this.facing) {
            this.facing = newFacing;
            this.turnTimer = 0.14;
          }
          audio.playFootstep(this.crouching);
        }
      }

      // Check stealth cover status
      const pBox = this.getHitbox();
      const inAlcove = levelState.hideAlcoves.some((alc) => rectsOverlap(pBox, alc));
      this.hidden = this.crouching && inAlcove;

      // Determine active animation state
      if (this.actionLockTimer > 0) {
        // Keep triggered interaction/startled animation
      } else if (this.turnTimer > 0) {
        this.animState = 'turn';
      } else if (this.crouching) {
        this.animState = 'crouch';
      } else if (Math.abs(moveX) > 0 || (this.onLadder && Math.abs(moveY) > 0)) {
        this.animState = 'walk';
      } else {
        this.animState = 'idle';
      }
    }

    _findSupportingPlatform(platforms, tolerance = 12) {
      let best = null;
      let bestDist = tolerance + 1;
      for (const p of platforms) {
        if (this.x >= p.x - 6 && this.x <= p.x + p.w + 6) {
          const dist = Math.abs(this.y - p.y);
          if (dist <= tolerance && dist < bestDist) {
            best = p;
            bestDist = dist;
          }
        }
      }
      return best;
    }
  }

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
          // Aim surge toward the opposite rail end
          this.facing = Math.abs(this.x - this.railMinX) < Math.abs(this.x - this.railMaxX) ? 1 : -1;
          audio.playWarningAlert();
          if (player && Math.abs(player.y - (this.y + 26)) < 80 && !player.hidden) {
            player.triggerActionAnim('startled', 0.35);
          }
        }
      } else if (this.state === 'warning') {
        if (this.stateTimer >= this.warningDuration) {
          this.state = 'surge';
          this.stateTimer = 0;
          audio.playBallastMove();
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
      // Only an active high-speed surge is fatal; during patrol, warning, and cooldown
      // the carriage winches slowly along the background rail and can be slipped past.
      if (this.state !== 'surge') return false;
      const pBox = player.getHitbox();
      const cBox = this.getCollisionRect();
      return rectsOverlap(pBox, cBox);
    }
  }

  class AmbientParticles {
    constructor(count = 46) {
      this.bubbles = [];
      this.sparks = [];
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
    }

    draw(ctx) {
      ctx.save();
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

  GG.PlayerController = PlayerController;
  GG.CannonBallast = CannonBallast;
  GG.AmbientParticles = AmbientParticles;
  GG.rectsOverlap = rectsOverlap;
})(window);
