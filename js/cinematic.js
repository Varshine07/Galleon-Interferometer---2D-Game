/**
 * cinematic.js
 * Five-scene animated cinematic opening sequence (~46 seconds).
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  const SCENES = [
    {
      id: 1,
      tag: 'SCENE I · THE LOST GALLEON',
      duration: 9.0,
      narration:
        'Long ago, beneath the endless ocean, a legendary galleon carried a secret unlike any other.',
    },
    {
      id: 2,
      tag: 'SCENE II · THE INTERFEROMETER',
      duration: 9.0,
      narration:
        'Within its deepest chamber rested the Galleon Interferometer, a machine capable of controlling the destructive power of underwater waves.',
    },
    {
      id: 3,
      tag: 'SCENE III · THE CATASTROPHE',
      duration: 10.0,
      narration:
        'But one day, the machine lost its balance. Destructive ripples spread through the ship, and the ancient vessel disappeared into the depths.',
    },
    {
      id: 4,
      tag: 'SCENE IV · THE DISCOVERY',
      duration: 9.0,
      narration:
        'Years later, a young salvager discovered the forgotten machine and uncovered a way to restore its power.',
    },
    {
      id: 5,
      tag: 'SCENE V · THE JOURNEY BEGINS',
      duration: 9.0,
      narration:
        'Now, the secrets of the sunken galleon await. Master the waves. Outsmart the machinery. And awaken the lost interferometer.',
    },
  ];

  class CinematicController {
    constructor(artwork, audio) {
      this.artwork = artwork;
      this.audio = audio;
      this.active = false;
      this.elapsed = 0;
      this.sceneIdx = 0;
      this.onComplete = null;

      this.particles = [];
      for (let i = 0; i < 65; i++) {
        this.particles.push({
          x: Math.random() * 1280,
          y: Math.random() * 720,
          r: 1.4 + Math.random() * 3.5,
          vy: 14 + Math.random() * 32,
          phase: Math.random() * Math.PI * 2,
        });
      }

      this.fishes = [];
      for (let i = 0; i < 16; i++) {
        this.fishes.push({
          x: Math.random() * 1280,
          y: 120 + Math.random() * 440,
          speed: 28 + Math.random() * 42,
          size: 7 + Math.random() * 9,
          dir: i % 2 === 0 ? 1 : -1,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    start(onComplete) {
      this.active = true;
      this.elapsed = 0;
      this.sceneIdx = 0;
      this.onComplete = onComplete;
      this.audio.startAmbience();
    }

    stop() {
      this.active = false;
      this.audio.stopAmbience();
    }

    skip() {
      if (!this.active) return;
      this.stop();
      if (this.onComplete) this.onComplete();
    }

    getCurrentSceneInfo() {
      const totalDuration = SCENES.reduce((sum, s) => sum + s.duration, 0);
      let acc = 0;
      for (let i = 0; i < SCENES.length; i++) {
        const s = SCENES[i];
        if (this.elapsed < acc + s.duration || i === SCENES.length - 1) {
          const localTime = Math.max(0, this.elapsed - acc);
          const progress = Math.min(1, localTime / s.duration);
          const totalProgress = Math.min(1, this.elapsed / totalDuration);
          return { scene: s, index: i, localTime, progress, totalProgress };
        }
        acc += s.duration;
      }
      return { scene: SCENES[0], index: 0, localTime: 0, progress: 0, totalProgress: 0 };
    }

    update(dt) {
      if (!this.active) return null;
      this.elapsed += dt;

      const totalDuration = SCENES.reduce((sum, s) => sum + s.duration, 0);
      if (this.elapsed >= totalDuration) {
        this.skip();
        return null;
      }

      const info = this.getCurrentSceneInfo();
      if (info.index !== this.sceneIdx) {
        this.sceneIdx = info.index;
        if (info.scene.id === 3) {
          this.audio.playWarningAlert();
        } else if (info.scene.id === 4) {
          this.audio.playWaveTravel();
        } else if (info.scene.id === 5) {
          this.audio.playWaveCancel();
        }
      }

      if (Math.random() < dt * 1.4) {
        this.audio.playBubble();
      }

      for (const p of this.particles) {
        p.y -= p.vy * dt;
        p.x += Math.sin(this.elapsed * 1.5 + p.phase) * 10 * dt;
        if (p.y < -10) {
          p.y = 730;
          p.x = Math.random() * 1280;
        }
      }

      for (const f of this.fishes) {
        f.x += f.dir * f.speed * dt;
        if (f.dir > 0 && f.x > 1340) f.x = -60;
        if (f.dir < 0 && f.x < -60) f.x = 1340;
      }

      return info;
    }

    render(ctx) {
      if (!this.active) return;
      const info = this.getCurrentSceneInfo();
      const { scene, localTime, progress } = info;

      ctx.save();
      if (scene.id === 1) this._renderScene1(ctx, localTime, progress);
      else if (scene.id === 2) this._renderScene2(ctx, localTime, progress);
      else if (scene.id === 3) this._renderScene3(ctx, localTime, progress);
      else if (scene.id === 4) this._renderScene4(ctx, localTime, progress);
      else this._renderScene5(ctx, localTime, progress);

      // Ambient underwater particles & bubbles across all scenes
      this._renderParticles(ctx);

      // Smooth fade-in / fade-out between scenes
      const fadeAlpha =
        localTime < 0.7
          ? 1 - localTime / 0.7
          : localTime > scene.duration - 0.7
            ? (localTime - (scene.duration - 0.7)) / 0.7
            : 0;
      if (fadeAlpha > 0) {
        ctx.fillStyle = `rgba(3, 12, 20, ${Math.min(1, fadeAlpha)})`;
        ctx.fillRect(0, 0, 1280, 720);
      }
      ctx.restore();
    }

    _drawLightRays(ctx, intensity = 0.25, sway = 0) {
      ctx.save();
      for (let i = 0; i < 5; i++) {
        const rx = 140 + i * 240 + Math.sin(sway + i) * 35;
        const g = ctx.createLinearGradient(rx, 0, rx + 90, 620);
        g.addColorStop(0, `rgba(104, 228, 224, ${intensity})`);
        g.addColorStop(1, 'rgba(104, 228, 224, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(rx - 45, 0);
        ctx.lineTo(rx + 60, 0);
        ctx.lineTo(rx + 210, 720);
        ctx.lineTo(rx - 15, 720);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _renderParticles(ctx) {
      ctx.save();
      for (const p of this.particles) {
        ctx.strokeStyle = 'rgba(182, 245, 255, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    _renderScene1(ctx, t, p) {
      // Sunlight fading as ship sinks deeper
      const topR = Math.round(22 - p * 14);
      const topG = Math.round(124 - p * 75);
      const topB = Math.round(145 - p * 72);
      const bg = ctx.createLinearGradient(0, 0, 0, 720);
      bg.addColorStop(0, `rgb(${topR}, ${topG}, ${topB})`);
      bg.addColorStop(0.55, '#0A2E41');
      bg.addColorStop(1, '#04121D');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1280, 720);

      this._drawLightRays(ctx, 0.28 * (1 - p * 0.6), t * 0.6);

      // Parallax distant reef silhouettes
      ctx.fillStyle = 'rgba(5, 22, 34, 0.72)';
      ctx.beginPath();
      ctx.moveTo(0, 720);
      ctx.lineTo(0, 560);
      ctx.quadraticCurveTo(320 - p * 40, 480, 660, 580);
      ctx.quadraticCurveTo(980, 640, 1280, 520);
      ctx.lineTo(1280, 720);
      ctx.closePath();
      ctx.fill();

      // Schools of fish swimming past
      ctx.fillStyle = 'rgba(13, 52, 70, 0.85)';
      for (const f of this.fishes) {
        ctx.save();
        ctx.translate(f.x, f.y + Math.sin(t * 3 + f.phase) * 8);
        ctx.scale(f.dir, 1);
        ctx.beginPath();
        ctx.ellipse(0, 0, f.size, f.size * 0.42, 0, 0, Math.PI * 2);
        ctx.moveTo(-f.size * 0.8, 0);
        ctx.lineTo(-f.size * 1.45, -f.size * 0.45);
        ctx.lineTo(-f.size * 1.45, f.size * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Descending Pirate Galleon with swaying sails & rigging
      const shipX = 560 + p * 140;
      const shipY = 230 + p * 230;
      const tilt = -0.05 + Math.sin(t * 1.1) * 0.03 - p * 0.14;
      const zoom = 0.86 + p * 0.18;

      ctx.save();
      ctx.translate(shipX, shipY);
      ctx.scale(zoom, zoom);
      ctx.rotate(tilt);

      // Hull
      const hg = ctx.createLinearGradient(-220, -20, 220, 90);
      hg.addColorStop(0, '#4E3622');
      hg.addColorStop(0.5, '#2C1D11');
      hg.addColorStop(1, '#150D07');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.moveTo(-250, -25);
      ctx.lineTo(-180, 82);
      ctx.lineTo(185, 82);
      ctx.lineTo(255, -18);
      ctx.lineTo(215, -52);
      ctx.lineTo(140, -14);
      ctx.lineTo(-190, -14);
      ctx.lineTo(-225, -45);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#9C7338';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Glowing cabin windows
      ctx.fillStyle = 'rgba(104, 228, 224, 0.65)';
      for (let wx = -130; wx <= 120; wx += 48) {
        ctx.fillRect(wx, 14, 16, 20);
      }

      // Three masts + undulating underwater sails & ropes
      [-115, 10, 130].forEach((mx, idx) => {
        const mh = idx === 1 ? 230 : 185;
        ctx.fillStyle = '#332214';
        ctx.fillRect(mx - 5, -mh, 10, mh);
        ctx.fillRect(mx - 65, -mh * 0.72, 130, 6);
        ctx.fillRect(mx - 50, -mh * 0.42, 100, 5);

        const billow = Math.sin(t * 2.2 + idx) * 14;
        ctx.fillStyle = 'rgba(218, 228, 226, 0.34)';
        ctx.beginPath();
        ctx.moveTo(mx - 58, -mh * 0.7);
        ctx.quadraticCurveTo(mx + billow, -mh * 0.56, mx + 58, -mh * 0.7);
        ctx.lineTo(mx + 46, -mh * 0.44);
        ctx.quadraticCurveTo(mx + billow * 0.6, -mh * 0.5, mx - 46, -mh * 0.44);
        ctx.closePath();
        ctx.fill();

        // Swaying ropes
        ctx.strokeStyle = 'rgba(165, 138, 92, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(mx, -mh);
        ctx.quadraticCurveTo(mx - 40 + billow, -mh * 0.5, mx - 85, -15);
        ctx.stroke();
      });
      ctx.restore();
    }

    _renderScene2(ctx, t, p) {
      // Zooming into the brass Interferometer chamber
      const bg = ctx.createLinearGradient(0, 0, 0, 720);
      bg.addColorStop(0, '#092B3D');
      bg.addColorStop(1, '#04121C');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1280, 720);
      this._drawLightRays(ctx, 0.14, t * 0.4);

      ctx.save();
      const zoom = 0.94 + p * 0.12;
      ctx.translate(640, 360);
      ctx.scale(zoom, zoom);
      ctx.translate(-640, -360);

      // Background meshing gears
      GG.drawGearHelper(ctx, 350, 290, 118, 16, t * 0.45, 'brass');
      GG.drawGearHelper(ctx, 515, 250, 74, 12, -t * 0.72, 'copper');
      GG.drawGearHelper(ctx, 930, 310, 125, 18, -t * 0.4, 'brass');

      // Glass channels
      ctx.strokeStyle = 'rgba(155, 232, 240, 0.32)';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(220, 360);
      ctx.lineTo(1060, 360);
      ctx.moveTo(450, 220);
      ctx.lineTo(830, 220);
      ctx.moveTo(450, 500);
      ctx.lineTo(830, 500);
      ctx.stroke();

      // Smooth glowing cyan waves travelling along glass channels
      ctx.strokeStyle = '#68E4E0';
      ctx.lineWidth = 4;
      ctx.shadowColor = '#68E4E0';
      ctx.shadowBlur = 14;
      [220, 360, 500].forEach((cy, idx) => {
        ctx.beginPath();
        for (let x = 260; x <= 1020; x += 12) {
          const y = cy + Math.sin(x * 0.04 - t * 5 + idx) * 6;
          if (x === 260) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      ctx.shadowBlur = 0;

      // Central Glowing Blue Energy Core & Wave-Splitter
      const cg = ctx.createRadialGradient(640, 360, 10, 640, 360, 140);
      cg.addColorStop(0, 'rgba(184, 255, 255, 0.92)');
      cg.addColorStop(0.4, 'rgba(104, 228, 224, 0.42)');
      cg.addColorStop(1, 'rgba(104, 228, 224, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(640, 360, 140, 0, Math.PI * 2);
      ctx.fill();

      // Brass arch cradle around core
      ctx.strokeStyle = '#D3A65B';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(640, 360, 86, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating crystal diamond core
      ctx.fillStyle = '#89F7F4';
      ctx.beginPath();
      ctx.moveTo(640, 290);
      ctx.lineTo(682, 360);
      ctx.lineTo(640, 430);
      ctx.lineTo(598, 360);
      ctx.closePath();
      ctx.fill();

      // Rotating mirror panels flanking core
      this.artwork.drawMirror(ctx, { x: 420, y: 220, id: 'M1', angleDeg: 135, visualAngleDeg: 135 + Math.sin(t) * 8 }, true);
      this.artwork.drawMirror(ctx, { x: 860, y: 500, id: 'M2', angleDeg: 45, visualAngleDeg: 45 - Math.sin(t) * 8 }, true);
      ctx.restore();
    }

    _renderScene3(ctx, t, p) {
      // Catastrophe: machinery shaking, accelerating gears, red pressure spikes, wild mirrors & ballast
      const shake = (4 + p * 8) * Math.sin(t * 42);
      const shakeY = (3 + p * 5) * Math.cos(t * 37);

      const bg = ctx.createLinearGradient(0, 0, 0, 720);
      bg.addColorStop(0, '#0A1E2B');
      bg.addColorStop(1, '#020910');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1280, 720);

      ctx.save();
      ctx.translate(shake, shakeY);

      // Accelerating brass gears
      const speed = 1.5 + p * 7.5;
      GG.drawGearHelper(ctx, 290, 280, 120, 16, t * speed, 'brass');
      GG.drawGearHelper(ctx, 470, 240, 80, 12, -t * speed * 1.4, 'copper');
      GG.drawGearHelper(ctx, 960, 300, 130, 18, t * speed * 1.2, 'brass');

      // Danger Red alarm ambient pulse
      const alarm = 0.16 + 0.14 * Math.sin(t * 14);
      ctx.fillStyle = `rgba(185, 67, 67, ${alarm})`;
      ctx.fillRect(0, 0, 1280, 720);

      // Wild jagged cyan waves bursting through channels
      ctx.strokeStyle = '#68E4E0';
      ctx.lineWidth = 6;
      ctx.beginPath();
      for (let x = 140; x <= 1140; x += 14) {
        const y = 330 + Math.sin(x * 0.08 - t * 22) * (24 + p * 26);
        if (x === 140) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Uncontrollably spinning mirrors
      const spin = (t * 280) % 360;
      this.artwork.drawMirror(ctx, { x: 420, y: 200, id: 'M1', angleDeg: Math.round(spin / 45) * 45, visualAngleDeg: spin }, false);
      this.artwork.drawMirror(ctx, { x: 860, y: 200, id: 'M2', angleDeg: Math.round(spin / 45) * 45, visualAngleDeg: -spin * 1.3 }, false);

      // Pressure gauge spiking into red
      ctx.fillStyle = '#0D2230';
      ctx.beginPath();
      ctx.arc(640, 165, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#B94343';
      ctx.lineWidth = 6;
      ctx.stroke();
      const needleAng = -2.2 + Math.min(2.9, p * 3.1 + Math.sin(t * 20) * 0.25);
      ctx.strokeStyle = '#FF5E5E';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(640, 165);
      ctx.lineTo(640 + Math.cos(needleAng) * 44, 165 + Math.sin(needleAng) * 44);
      ctx.stroke();

      // Shifting Cannon Ballast sliding wildly along deck rail
      const ballastX = 640 + Math.sin(t * 4.5) * 320;
      this.artwork.drawCannonBallast(
        ctx,
        {
          x: ballastX,
          y: 525,
          railMinX: 280,
          railMaxX: 1000,
          state: 'surge',
          facing: Math.cos(t * 4.5) >= 0 ? 1 : -1,
          dangerZone: { x1: 260, x2: 1020 },
        },
        t
      );

      ctx.restore();
    }

    _renderScene4(ctx, t, p) {
      // Discovery: Salvager exploring the quiet wreck with warm brass lantern & glowing schematic
      ctx.drawImage(this.artwork.getLevelBackdrop(1), 0, 0);
      this._drawLightRays(ctx, 0.16, t * 0.5);

      // Holographic interferometer blueprint glowing on right
      const holoAlpha = Math.min(1, p * 1.5);
      ctx.save();
      ctx.globalAlpha = holoAlpha;
      ctx.strokeStyle = '#68E4E0';
      ctx.lineWidth = 2;
      ctx.fillStyle = 'rgba(104, 228, 224, 0.1)';
      ctx.fillRect(680, 190, 340, 230);
      ctx.strokeRect(680, 190, 340, 230);

      // Hologram interferometer diagram inside frame
      ctx.beginPath();
      ctx.arc(850, 305, 58, 0, Math.PI * 2);
      ctx.moveTo(740, 305);
      ctx.lineTo(960, 305);
      ctx.moveTo(850, 225);
      ctx.lineTo(850, 385);
      ctx.stroke();
      ctx.restore();

      // Salvager walking slowly toward the hologram & machinery
      const px = 220 + Math.min(1, p * 1.15) * 290;
      const walking = p < 0.82;
      this.artwork.drawSalvager(
        ctx,
        {
          x: px,
          y: 575,
          facing: 1,
          animState: walking ? 'walk' : 'interact',
          animTimer: t,
          crouching: false,
          hidden: false,
        },
        t
      );
    }

    _renderScene5(ctx, t, p) {
      // Salvager approaching chamber entrance + Title reveal
      ctx.drawImage(this.artwork.getLevelBackdrop(2), 0, 0);
      this._drawLightRays(ctx, 0.22, t * 0.4);

      this.artwork.drawExitHatch(ctx, { x: 960, y: 545 }, true, t, true);

      const px = 260 + Math.min(1, p * 0.9) * 320;
      this.artwork.drawSalvager(
        ctx,
        {
          x: px,
          y: 595,
          facing: 1,
          animState: p < 0.72 ? 'walk' : 'idle',
          animTimer: t,
          crouching: false,
          hidden: false,
        },
        t
      );
    }
  }

  GG.CinematicController = CinematicController;
  GG.CINEMATIC_SCENES = SCENES;
})(window);
