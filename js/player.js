/**
 * player.js
 * Underwater salvager movement, trap-proof ladder climbing, stealth hiding,
 * solid obstacle resolution, and all 13 character animation states.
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

      // 13 distinct animation states:
      // idle, walkLeft, walkRight, turn, crouch, hide, interact,
      // operateSwitch, shiftSplitter, lookAround, startled, victory, defeat
      this.animState = 'idle';
      this.animTimer = 0;
      this.idleElapsed = 0;
      this.actionLockTimer = 0;
      this.turnTimer = 0;
      this.lockedOutcome = null; // 'victory' | 'defeat' | null
    }

    triggerActionAnim(animName, duration = 0.34) {
      if (this.lockedOutcome) return;
      this.animState = animName;
      this.actionLockTimer = duration;
      this.animTimer = 0;
      this.idleElapsed = 0;
    }

    setOutcome(outcome) {
      this.lockedOutcome = outcome;
      this.animState = outcome;
      this.animTimer = 0;
    }

    toggleCrouch() {
      if (this.lockedOutcome || this.onLadder) return false;
      this.crouching = !this.crouching;
      this.idleElapsed = 0;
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

      const ladder = levelState.ladders.find(
        (l) => Math.abs(this.x - l.x) <= 28 && this.y >= l.y1 - 8 && this.y <= l.y2 + 12
      );

      const prevY = this.y;
      const pushingPastEnd =
        ladder &&
        !this.onLadder &&
        ((moveY < 0 && Math.abs(this.y - ladder.y1) <= 1) ||
         (moveY > 0 && Math.abs(this.y - ladder.y2) <= 1));

      if (ladder && moveY !== 0 && !pushingPastEnd) {
        this.onLadder = true;
        this.crouching = false;
        this.x += (ladder.x - this.x) * Math.min(1, dt * 12);
        this.y = Math.max(ladder.y1, Math.min(ladder.y2, this.y + moveY * cfg.climbSpeed * dt));

        if (moveX !== 0) {
          const targetPlat = levelState.platforms.find((p) => {
            if (this.x < p.x - 6 || this.x > p.x + p.w + 6) return false;
            const crossed = (prevY > p.y && this.y <= p.y) || (prevY < p.y && this.y >= p.y);
            const atTopOrBottomStop =
              Math.abs(this.y - p.y) <= 8 &&
              ((moveY < 0 && Math.abs(this.y - ladder.y1) <= 2) ||
               (moveY > 0 && Math.abs(this.y - ladder.y2) <= 2));
            return (crossed && Math.abs(prevY - p.y) > 2) || atTopOrBottomStop;
          });
          if (targetPlat) {
            this.y = targetPlat.y;
            this.onLadder = false;
          }
        }
      } else if (this.onLadder) {
        const restingPlat = GG.Collision.findSupportingPlatform(this.x, this.y, levelState.platforms, 4);
        if (restingPlat && moveY === 0) {
          this.y = restingPlat.y;
          this.onLadder = false;
        } else if (moveX !== 0) {
          const snappedPlat = GG.Collision.findSupportingPlatform(this.x, this.y, levelState.platforms, 54);
          if (snappedPlat) {
            this.y = snappedPlat.y;
            this.onLadder = false;
          } else {
            const nearestPlat = GG.Collision.findSupportingPlatform(this.x, this.y, levelState.platforms, 600);
            if (nearestPlat) {
              const dir = nearestPlat.y > this.y ? 1 : -1;
              this.y += dir * cfg.climbSpeed * 1.4 * dt;
              if (Math.abs(this.y - nearestPlat.y) <= 14) {
                this.y = nearestPlat.y;
                this.onLadder = false;
              }
            } else {
              this.onLadder = false;
            }
          }
        }
      }

      if (!this.onLadder) {
        const speed = this.crouching ? cfg.crouchSpeed : cfg.walkSpeed;
        this.vx = moveX * speed;
        let nextX = Math.max(36, Math.min(GG.CONFIG.WIDTH - 36, this.x + this.vx * dt));

        const currentPlat = GG.Collision.findSupportingPlatform(this.x, this.y, levelState.platforms, 12);
        if (currentPlat) {
          nextX = Math.max(currentPlat.x + 16, Math.min(currentPlat.x + currentPlat.w - 16, nextX));
          this.y = currentPlat.y;
        }

        const pHeight = this.crouching ? cfg.crouchHeight : cfg.standHeight;
        this.x = GG.Collision.resolveHorizontalObstacles(
          nextX,
          this.y,
          cfg.width,
          pHeight,
          levelState.solidObstacles
        );

        if (moveX !== 0) {
          const newFacing = moveX > 0 ? 1 : -1;
          if (newFacing !== this.facing) {
            this.facing = newFacing;
            this.turnTimer = 0.14;
          }
          if (audio) audio.playFootstep(this.crouching);
        }
      } else {
        this.vx = 0;
      }

      // Stealth hiding status inside cargo covers
      const pBox = this.getHitbox();
      const inAlcove = levelState.hideAlcoves.some((alc) => GG.rectsOverlap(pBox, alc));
      this.hidden = this.crouching && inAlcove;

      // Track idle time for ambient lookAround animation
      const isMoving = Math.abs(moveX) > 0 || (this.onLadder && Math.abs(moveY) > 0);
      if (isMoving || this.crouching || this.actionLockTimer > 0) {
        this.idleElapsed = 0;
      } else {
        this.idleElapsed += dt;
      }

      // Select active state across all 13 animations
      if (this.actionLockTimer > 0) {
        // Maintain triggered interaction or startled pose
      } else if (this.turnTimer > 0) {
        this.animState = 'turn';
      } else if (this.hidden) {
        this.animState = 'hide';
      } else if (this.crouching) {
        this.animState = 'crouch';
      } else if (isMoving) {
        this.animState = this.facing < 0 ? 'walkLeft' : 'walkRight';
      } else if (this.idleElapsed >= 3.2 && this.idleElapsed % 5.0 >= 3.2 && this.idleElapsed % 5.0 <= 4.4) {
        this.animState = 'lookAround';
      } else {
        this.animState = 'idle';
      }
    }
  }

  GG.PlayerController = PlayerController;
})(window);
