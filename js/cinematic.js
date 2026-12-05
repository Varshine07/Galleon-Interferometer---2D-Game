/**
 * cinematic.js
 * 5-scene (~46 second) animated Canvas cinematic introduction with synchronized subtitles and progress bar.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  const SCENES = [
    {
      start: 0,
      end: 9.5,
      tag: 'SCENE I · THE LOST GALLEON',
      title: '',
      subtitle: 'Centuries ago, a great brass-hulled galleon vanished beneath storm-torn seas.',
    },
    {
      start: 9.5,
      end: 19.0,
      tag: 'SCENE II · THE MYSTERIOUS MACHINE',
      title: '',
      subtitle: 'Deep inside its cargo hold slumbered the Galleon Interferometer—engineered to bend destructive waves.',
    },
    {
      start: 19.0,
      end: 28.5,
      tag: 'SCENE III · THE CATASTROPHIC MALFUNCTION',
      title: '',
      subtitle: 'When its phase crystals fractured, runaway ripples tore through the ship and dragged it into the abyss.',
    },
    {
      start: 28.5,
      end: 37.5,
      tag: 'SCENE IV · THE SALVAGER ARRIVES',
      title: '',
      subtitle: 'Years later, a lone salvager descends into the wreck—armed only with precision and silence.',
    },
    {
      start: 37.5,
      end: 46.0,
      tag: 'SCENE V · THE SUNKEN QUEST',
      title: 'GALLEON INTERFEROMETER',
      subtitle: 'Silence is Survival. Precision is Power.',
    },
  ];

  class CinematicDirector {
    constructor(artwork) {
      this.artwork = artwork;
      this.active = false;
      this.elapsed = 0;
      this.duration = 46.0;
      this.onComplete = null;
      this.elTag = document.getElementById('cinematic-scene-tag');
      this.elTitle = document.getElementById('cinematic-title-reveal');
      this.elSubtitle = document.getElementById('cinematic-subtitle-text');
      this.elFill = document.getElementById('cinematic-progress-fill');
    }

    start(onComplete) {
      this.active = true;
      this.elapsed = 0;
      this.onComplete = onComplete;
      this._syncDom();
    }

    skip() {
      if (!this.active) return;
      this.active = false;
      if (this.elTitle) this.elTitle.classList.add('hidden');
      if (typeof this.onComplete === 'function') this.onComplete();
    }

    update(dt) {
      if (!this.active) return;
      this.elapsed += dt;
      this._syncDom();
      if (this.elapsed >= this.duration) {
        this.skip();
      }
    }

    _syncDom() {
      const scene =
        SCENES.find((s) => this.elapsed >= s.start && this.elapsed < s.end) || SCENES[SCENES.length - 1];
      if (this.elTag) this.elTag.textContent = scene.tag;
      if (this.elSubtitle) this.elSubtitle.textContent = scene.subtitle;
      if (this.elTitle) {
        if (scene.title) {
          this.elTitle.textContent = scene.title;
          this.elTitle.classList.remove('hidden');
        } else {
          this.elTitle.classList.add('hidden');
        }
      }
      if (this.elFill) {
        const pct = Math.min(100, Math.max(0, (this.elapsed / this.duration) * 100));
        this.elFill.style.width = `${pct.toFixed(1)}%`;
      }
    }

    render(ctx) {
      const w = GG.CONFIG.WIDTH;
      const h = GG.CONFIG.HEIGHT;
      const t = this.elapsed;

      // Abyssal underwater background
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, t < 12 ? '#0B3548' : '#061B2A');
      grad.addColorStop(1, '#020B13');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Floating dust & ascending bubbles
      ctx.save();
      for (let i = 0; i < 48; i++) {
        const bx = ((i * 173 + t * (12 + (i % 5) * 3)) % (w + 40)) - 20;
        const by = ((h - ((i * 89 + t * (28 + (i % 7) * 5)) % (h + 40))) + h) % h;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(104, 228, 224, 0.32)' : 'rgba(232, 244, 242, 0.16)';
        ctx.beginPath();
        ctx.arc(bx, by, 1.5 + (i % 4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (t < 9.5) {
        this._drawScene1Galleon(ctx, w, h, t);
      } else if (t < 19.0) {
        this._drawScene2Machine(ctx, w, h, t - 9.5);
      } else if (t < 28.5) {
        this._drawScene3Malfunction(ctx, w, h, t - 19.0);
      } else if (t < 37.5) {
        this._drawScene4Salvager(ctx, w, h, t - 28.5);
      } else {
        this._drawScene5Quest(ctx, w, h, t - 37.5);
      }
    }

    _drawScene1Galleon(ctx, w, h, st) {
      const sinkY = h * 0.38 + st * 22;
      const tilt = Math.min(0.28, st * 0.025);
      ctx.save();
      ctx.translate(w * 0.5, sinkY);
      ctx.rotate(tilt);

      // Wooden galleon silhouette
      ctx.fillStyle = '#2B1C14';
      ctx.beginPath();
      ctx.moveTo(-210, -25);
      ctx.lineTo(215, -35);
      ctx.lineTo(155, 55);
      ctx.lineTo(-165, 55);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#B58A4A';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Masts & sails
      [-95, 10, 110].forEach((mx, idx) => {
        const mh = idx === 1 ? 155 : 120;
        ctx.fillStyle = '#4A2F1E';
        ctx.fillRect(mx - 4, -mh, 8, mh);
        ctx.fillStyle = 'rgba(216, 226, 224, 0.22)';
        ctx.fillRect(mx - 36, -mh + 18, 72, mh * 0.56);
      });
      ctx.restore();
    }

    _drawScene2Machine(ctx, w, h, st) {
      const zoom = 1 + st * 0.032;
      ctx.save();
      ctx.translate(w * 0.5, h * 0.48);
      ctx.scale(zoom, zoom);

      if (this.artwork) {
        this.artwork.drawGear(ctx, 0, 0, 145, 18, st * 0.35, '#B58A4A', 0.72);
        this.artwork.drawGear(ctx, -135, 65, 65, 12, -st * 0.7, '#87583F', 0.75);
        this.artwork.drawGear(ctx, 135, -65, 65, 12, -st * 0.7, '#87583F', 0.75);
      }

      // Glowing cyan energy channels
      ctx.strokeStyle = '#68E4E0';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-280, 0);
      ctx.lineTo(280, 0);
      ctx.moveTo(0, -170);
      ctx.lineTo(0, 170);
      ctx.stroke();

      ctx.fillStyle = '#68E4E0';
      ctx.beginPath();
      ctx.arc(0, 0, 26 + Math.sin(st * 4) * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawScene3Malfunction(ctx, w, h, st) {
      const shakeX = Math.sin(st * 38) * 5;
      const shakeY = Math.cos(st * 29) * 4;
      ctx.save();
      ctx.translate(w * 0.5 + shakeX, h * 0.48 + shakeY);

      if (this.artwork) {
        this.artwork.drawGear(ctx, 0, 0, 135, 16, st * 2.2, '#87583F', 0.68);
      }

      // Fracturing red & amber shockwave rings
      for (let i = 0; i < 4; i++) {
        const r = ((st * 170 + i * 95) % 390) + 20;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(185, 67, 67, 0.75)' : 'rgba(231, 163, 59, 0.65)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawScene4Salvager(ctx, w, h, st) {
      ctx.save();
      // Beam light shaft
      const rayGrad = ctx.createLinearGradient(w * 0.42, 0, w * 0.62, h);
      rayGrad.addColorStop(0, 'rgba(104, 228, 224, 0.18)');
      rayGrad.addColorStop(1, 'rgba(7, 27, 43, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(w * 0.42, 0);
      ctx.lineTo(w * 0.56, 0);
      ctx.lineTo(w * 0.68, h);
      ctx.lineTo(w * 0.34, h);
      ctx.closePath();
      ctx.fill();

      // Descending salvager using actual Salvager artwork
      if (this.artwork) {
        const fakePlayer = {
          x: w * 0.5,
          y: 190 + st * 26,
          facing: 1,
          animState: st > 5 ? 'lookAround' : 'idle',
        };
        ctx.save();
        ctx.translate(fakePlayer.x, fakePlayer.y);
        ctx.scale(1.65, 1.65);
        ctx.translate(-fakePlayer.x, -fakePlayer.y);
        this.artwork.drawSalvager(ctx, fakePlayer, st);
        ctx.restore();
      }
      ctx.restore();
    }

    _drawScene5Quest(ctx, w, h, st) {
      ctx.save();
      ctx.translate(w * 0.5, h * 0.45);
      if (this.artwork) {
        this.artwork.drawGear(ctx, 0, 0, 165, 20, st * 0.25, '#B58A4A', 0.36);
      }
      const pulseR = 68 + Math.sin(st * 3) * 8;
      ctx.strokeStyle = 'rgba(104, 228, 224, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  GG.CinematicDirector = CinematicDirector;
})(window);
