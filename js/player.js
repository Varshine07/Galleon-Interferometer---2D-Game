/**
 * player.js
 * Underwater salvager movement, ladder traversal, stealth crouch, and 10 animation states.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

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

    getStealthExposure() {
      if (this.hidden) return 0;
      if (this.crouching) return 0.35;
      return Math.abs(this.vx) > 20 ? 1.0 : 0.65;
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
        const snappedPlat = GG.Collision.findSupportingPlatform(this.x, this.y, levelState.platforms, 32);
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
        const currentPlat = GG.Collision.findSupportingPlatform(this.x, this.y, levelState.platforms, 12);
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
      const inAlcove = levelState.hideAlcoves.some((alc) => GG.rectsOverlap(pBox, alc));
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
  }

  GG.PlayerController = PlayerController;
})(window);
