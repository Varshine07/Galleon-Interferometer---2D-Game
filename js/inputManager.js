/**
 * inputManager.js
 * Keyboard & mouse input handler with anti-repeat edge triggers and 1280x720 coordinate mapping.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  class InputManager {
    constructor(canvas) {
      this.canvas = canvas;
      this.keysDown = new Set();
      this.justPressed = new Set();
      this.clickQueue = [];

      this._onKeyDown = (e) => {
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
          e.preventDefault();
        }
        if (e.repeat) return;
        if (!this.keysDown.has(e.code)) {
          this.justPressed.add(e.code);
        }
        this.keysDown.add(e.code);
      };

      this._onKeyUp = (e) => {
        this.keysDown.delete(e.code);
      };

      this._onBlur = () => {
        this.keysDown.clear();
        this.justPressed.clear();
      };

      this._onPointerDown = (e) => {
        if (e.button !== 0) return;
        const rect = this.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = ((e.clientX - rect.left) / rect.width) * GG.CONFIG.WIDTH;
        const y = ((e.clientY - rect.top) / rect.height) * GG.CONFIG.HEIGHT;
        this.clickQueue.push({ x, y });
      };

      global.addEventListener('keydown', this._onKeyDown);
      global.addEventListener('keyup', this._onKeyUp);
      global.addEventListener('blur', this._onBlur);
      this.canvas.addEventListener('pointerdown', this._onPointerDown);
    }

    isDown(code) {
      return this.keysDown.has(code);
    }

    wasPressed(code) {
      return this.justPressed.has(code);
    }

    consumeClicks() {
      if (this.clickQueue.length === 0) return [];
      const copy = this.clickQueue.slice();
      this.clickQueue.length = 0;
      return copy;
    }

    endFrame() {
      this.justPressed.clear();
    }

    clearAll() {
      this.keysDown.clear();
      this.justPressed.clear();
      this.clickQueue.length = 0;
    }

    destroy() {
      global.removeEventListener('keydown', this._onKeyDown);
      global.removeEventListener('keyup', this._onKeyUp);
      global.removeEventListener('blur', this._onBlur);
      this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    }
  }

  GG.InputManager = InputManager;
})(window);
