/**
 * artwork.js
 * Cinematic 2D animated-film illustration factory & independent sprite renderer.
 * Pre-renders complex layered underwater environments into offscreen canvases for crisp 60fps rendering,
 * and renders independent articulated machinery & the 10-animation Salvager character.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  function createCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function makeBrassGradient(ctx, x1, y1, x2, y2) {
    const g = ctx.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, '#E8C57B');
    g.addColorStop(0.35, '#B58A4A');
    g.addColorStop(0.75, '#7A5424');
    g.addColorStop(1, '#4A3114');
    return g;
  }

  function makeCopperGradient(ctx, x1, y1, x2, y2) {
    const g = ctx.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, '#C4815E');
    g.addColorStop(0.45, '#87583F');
    g.addColorStop(1, '#4D2D1E');
    return g;
  }

  function drawWoodPlanks(ctx, x, y, w, h, horizontal = true) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, '#4E3724');
    grad.addColorStop(0.5, '#372517');
    grad.addColorStop(1, '#22150C');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = 'rgba(15, 9, 4, 0.65)';
    ctx.lineWidth = 1.5;
    if (horizontal) {
      for (let py = y + 10; py < y + h; py += 12) {
        ctx.beginPath();
        ctx.moveTo(x, py);
        ctx.lineTo(x + w, py);
        ctx.stroke();
      }
      for (let px = x + 38; px < x + w; px += 74) {
        ctx.beginPath();
        ctx.moveTo(px, y);
        ctx.lineTo(px, y + h);
        ctx.stroke();
      }
    } else {
      for (let px = x + 12; px < x + w; px += 14) {
        ctx.beginPath();
        ctx.moveTo(px, y);
        ctx.lineTo(px, y + h);
        ctx.stroke();
      }
    }

    // Subtle brass rivets
    ctx.fillStyle = '#9E763B';
    for (let px = x + 14; px < x + w - 8; px += 64) {
      ctx.beginPath();
      ctx.arc(px, y + 6, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCrate(ctx, x, y, w, h) {
    ctx.save();
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#6B4B2E');
    g.addColorStop(1, '#362313');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = '#1E130A';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    // Inner diagonal cross brace
    ctx.strokeStyle = '#4B321C';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 4);
    ctx.lineTo(x + w - 4, y + h - 4);
    ctx.moveTo(x + w - 4, y + 4);
    ctx.lineTo(x + 4, y + h - 4);
    ctx.stroke();

    ctx.strokeStyle = '#8F6B36';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
    ctx.restore();
  }

  function drawBarrel(ctx, cx, bottomY, w, h) {
    ctx.save();
    const topY = bottomY - h;
    const bulge = w * 0.14;
    const g = ctx.createLinearGradient(cx - w / 2, topY, cx + w / 2, topY);
    g.addColorStop(0, '#2C1B10');
    g.addColorStop(0.35, '#6A472C');
    g.addColorStop(0.65, '#4F3420');
    g.addColorStop(1, '#23150C');
    ctx.fillStyle = g;

    ctx.beginPath();
    ctx.moveTo(cx - w * 0.42, topY);
    ctx.quadraticCurveTo(cx - w / 2 - bulge, topY + h * 0.5, cx - w * 0.42, bottomY);
    ctx.lineTo(cx + w * 0.42, bottomY);
    ctx.quadraticCurveTo(cx + w / 2 + bulge, topY + h * 0.5, cx + w * 0.42, topY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#180E07';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Iron/brass hoops
    ctx.strokeStyle = '#6A757B';
    ctx.lineWidth = 3.5;
    [0.2, 0.8].forEach((t) => {
      const hy = topY + h * t;
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.47, hy);
      ctx.lineTo(cx + w * 0.47, hy);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawHangingLantern(ctx, x, y, chainLen, glowScale = 1) {
    ctx.save();
    // Chain
    ctx.strokeStyle = '#4B5257';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y - chainLen);
    ctx.lineTo(x, y);
    ctx.stroke();

    // Radial warm glow
    const rg = ctx.createRadialGradient(x, y + 16, 2, x, y + 16, 85 * glowScale);
    rg.addColorStop(0, 'rgba(255, 206, 110, 0.48)');
    rg.addColorStop(0.45, 'rgba(231, 163, 59, 0.16)');
    rg.addColorStop(1, 'rgba(231, 163, 59, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(x, y + 16, 85 * glowScale, 0, Math.PI * 2);
    ctx.fill();

    // Brass cap & cage
    ctx.fillStyle = makeBrassGradient(ctx, x - 12, y, x + 12, y + 28);
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 6);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 10, y + 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFE39D';
    ctx.fillRect(x - 6, y + 7, 12, 16);
    ctx.strokeStyle = '#7C5926';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 7, y + 7, 14, 16);

    ctx.fillStyle = '#5B3F1B';
    ctx.fillRect(x - 9, y + 23, 18, 4);
    ctx.restore();
  }

  const gearSpriteCache = {};

  function getGearSprite(outerR, teeth, colorMode = 'brass') {
    const key = `${outerR}_${teeth}_${colorMode}`;
    if (gearSpriteCache[key]) return gearSpriteCache[key];

    const size = Math.ceil(outerR * 2 + 16);
    const half = size / 2;
    const off = createCanvas(size, size);
    const octx = off.getContext('2d');
    octx.translate(half, half);

    const innerR = outerR * 0.78;
    const hubR = outerR * 0.28;
    octx.fillStyle = colorMode === 'copper'
      ? makeCopperGradient(octx, -outerR, -outerR, outerR, outerR)
      : makeBrassGradient(octx, -outerR, -outerR, outerR, outerR);

    octx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = ((i + 0.25) / teeth) * Math.PI * 2;
      const a2 = ((i + 0.55) / teeth) * Math.PI * 2;
      const a3 = ((i + 0.8) / teeth) * Math.PI * 2;
      if (i === 0) octx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else octx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      octx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      octx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      octx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    octx.closePath();
    octx.fill();

    octx.strokeStyle = 'rgba(20, 12, 6, 0.75)';
    octx.lineWidth = 2;
    octx.stroke();

    // Cutout spokes safely inside the offscreen gear sprite
    octx.globalCompositeOperation = 'destination-out';
    for (let s = 0; s < 5; s++) {
      const sa = (s / 5) * Math.PI * 2;
      const sb = ((s + 0.65) / 5) * Math.PI * 2;
      octx.beginPath();
      octx.arc(0, 0, innerR * 0.76, sa, sb);
      octx.arc(0, 0, hubR * 1.15, sb, sa, true);
      octx.closePath();
      octx.fill();
    }
    octx.globalCompositeOperation = 'source-over';

    // Center axle
    octx.fillStyle = '#382514';
    octx.beginPath();
    octx.arc(0, 0, hubR * 0.6, 0, Math.PI * 2);
    octx.fill();
    octx.strokeStyle = '#E6C278';
    octx.lineWidth = 2;
    octx.stroke();

    gearSpriteCache[key] = off;
    return off;
  }

  function drawGear(ctx, cx, cy, outerR, teeth, rot, colorMode = 'brass') {
    const sprite = getGearSprite(outerR, teeth, colorMode);
    const half = sprite.width / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.drawImage(sprite, -half, -half);
    ctx.restore();
  }

  class ArtworkFactory {
    constructor() {
      this.cache = {};
    }

    getLevelBackdrop(levelId) {
      const key = `bg_${levelId}`;
      if (this.cache[key]) return this.cache[key];

      const canvas = createCanvas(1280, 720);
      const ctx = canvas.getContext('2d');
      if (levelId === 1) {
        this._paintLevel1Backdrop(ctx);
      } else if (levelId === 2) {
        this._paintLevel2Backdrop(ctx);
      } else if (levelId === 3) {
        this._paintLevel3Backdrop(ctx);
      } else if (levelId === 4) {
        this._paintLevel4Backdrop(ctx);
      } else {
        this._paintLevel5Backdrop(ctx);
      }
      this.cache[key] = canvas;
      return canvas;
    }

    _paintUnderwaterBase(ctx) {
      const bg = ctx.createLinearGradient(0, 0, 0, 720);
      bg.addColorStop(0, '#092B3D');
      bg.addColorStop(0.45, '#0C2D3D');
      bg.addColorStop(0.85, '#071B2B');
      bg.addColorStop(1, '#04111C');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1280, 720);

      // Distant sunken hull ribs and gothic galleon windows
      ctx.save();
      for (let wx = 120; wx <= 1120; wx += 260) {
        // Arched galleon hull window
        const wg = ctx.createLinearGradient(wx, 110, wx, 390);
        wg.addColorStop(0, 'rgba(104, 228, 224, 0.24)');
        wg.addColorStop(0.6, 'rgba(22, 124, 128, 0.12)');
        wg.addColorStop(1, 'rgba(7, 27, 43, 0.04)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.moveTo(wx - 55, 380);
        ctx.lineTo(wx - 55, 195);
        ctx.arc(wx, 195, 55, Math.PI, 0);
        ctx.lineTo(wx + 55, 380);
        ctx.closePath();
        ctx.fill();

        // Mullion frame
        ctx.strokeStyle = '#183747';
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(wx, 140);
        ctx.lineTo(wx, 380);
        ctx.moveTo(wx - 55, 255);
        ctx.lineTo(wx + 55, 255);
        ctx.stroke();
      }

      // Barnacle clusters encrusting lower timber & arches
      [62, 195, 452, 620, 910, 1190].forEach((bx, idx) => {
        const by = 576 + (idx % 2) * 16;
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#5D747A' : '#85989B';
          ctx.beginPath();
          ctx.arc(bx + i * 7, by - (i % 2) * 4, 3.5 + (i % 2), Math.PI, 0);
          ctx.fill();
        }
      });
      ctx.restore();
    }

    _paintLevel1Backdrop(ctx) {
      this._paintUnderwaterBase(ctx);

      // Massive curved wooden ship ribs (background & midground)
      for (let rx = 70; rx <= 1220; rx += 190) {
        ctx.fillStyle = 'rgba(34, 21, 13, 0.85)';
        ctx.fillRect(rx - 14, 0, 28, 600);
        ctx.strokeStyle = 'rgba(92, 61, 35, 0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(rx - 14, 0, 28, 600);

        // Diagonal knee braces at ceiling
        ctx.beginPath();
        ctx.moveTo(rx - 14, 115);
        ctx.lineTo(rx - 68, 42);
        ctx.lineTo(rx - 50, 42);
        ctx.lineTo(rx - 14, 92);
        ctx.closePath();
        ctx.fill();
      }

      // Upper ceiling hull beam
      drawWoodPlanks(ctx, 0, 0, 1280, 48, true);

      // Broken upper timber balcony / rafters on left
      drawWoodPlanks(ctx, 0, 110, 310, 18, true);

      // Decorative background cargo barrels & crates on far left
      drawBarrel(ctx, 74, 575, 48, 66);
      drawBarrel(ctx, 126, 575, 46, 62);
      drawCrate(ctx, 158, 526, 54, 49);

      // Hanging ropes & chains
      ctx.strokeStyle = '#554735';
      ctx.lineWidth = 3;
      [[240, 48, 175], [610, 48, 130], [1030, 48, 165]].forEach(([x, y, len]) => {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 12, y + len * 0.5, x - 4, y + len);
        ctx.stroke();
      });

      // Warm amber hanging lanterns
      drawHangingLantern(ctx, 140, 128, 80, 1.05);
      drawHangingLantern(ctx, 640, 108, 60, 0.85);
      drawHangingLantern(ctx, 1110, 124, 76, 1.0);

      // Main cargo deck floor & lower hull stones
      drawWoodPlanks(ctx, 0, 575, 1280, 38, true);
      const under = ctx.createLinearGradient(0, 613, 0, 720);
      under.addColorStop(0, '#1B1410');
      under.addColorStop(1, '#06131E');
      ctx.fillStyle = under;
      ctx.fillRect(0, 613, 1280, 107);

      // Subtle stone rubble & bilge detail
      ctx.fillStyle = '#0D2230';
      for (let sx = 20; sx < 1260; sx += 55) {
        ctx.beginPath();
        ctx.ellipse(sx, 678 + (sx % 19), 26, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _paintLevel2Backdrop(ctx) {
      this._paintUnderwaterBase(ctx);

      // Monumental industrial engine arches & copper pipework in background
      ctx.save();
      ctx.globalAlpha = 0.52;
      drawGear(ctx, 210, 320, 145, 18, 0.2, 'brass');
      drawGear(ctx, 410, 260, 96, 14, 0.5, 'copper');
      drawGear(ctx, 940, 350, 160, 20, 0.1, 'brass');
      ctx.restore();

      // Heavy iron & copper vertical conduits
      [110, 560, 880, 1185].forEach((px) => {
        ctx.fillStyle = makeCopperGradient(ctx, px - 12, 0, px + 12, 0);
        ctx.fillRect(px - 10, 44, 20, 560);
        ctx.fillStyle = '#3B281B';
        ctx.fillRect(px - 14, 185, 28, 12);
        ctx.fillRect(px - 14, 415, 28, 12);
      });

      // Ceiling beam
      drawWoodPlanks(ctx, 0, 0, 1280, 44, true);

      // Hanging lanterns
      drawHangingLantern(ctx, 130, 118, 74, 0.9);
      drawHangingLantern(ctx, 640, 96, 52, 0.8);
      drawHangingLantern(ctx, 1160, 115, 72, 0.95);

      // Lower deck floor
      drawWoodPlanks(ctx, 0, 600, 1280, 36, true);
      ctx.fillStyle = '#061420';
      ctx.fillRect(0, 636, 1280, 84);
    }

    _paintLevel3Backdrop(ctx) {
      // Deep industrial engine room backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, 720);
      bg.addColorStop(0, '#061D2C');
      bg.addColorStop(0.55, '#092638');
      bg.addColorStop(1, '#030E17');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1280, 720);

      // Massive vertical riveted iron engine columns & cross girders
      [90, 445, 835, 1190].forEach((gx) => {
        ctx.fillStyle = '#182C38';
        ctx.fillRect(gx - 22, 36, 44, 575);
        ctx.strokeStyle = '#385869';
        ctx.lineWidth = 2;
        ctx.strokeRect(gx - 22, 36, 44, 575);

        ctx.fillStyle = '#B58A4A';
        for (let ry = 60; ry < 590; ry += 42) {
          ctx.beginPath();
          ctx.arc(gx - 13, ry, 2.5, 0, Math.PI * 2);
          ctx.arc(gx + 13, ry, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Heavy overhead copper pressure pipes
      [62, 238, 438].forEach((py) => {
        ctx.fillStyle = makeCopperGradient(ctx, 0, py - 9, 0, py + 9);
        ctx.fillRect(0, py - 8, 1280, 16);
        for (let fx = 120; fx < 1260; fx += 220) {
          ctx.fillStyle = '#B58A4A';
          ctx.fillRect(fx - 5, py - 12, 10, 24);
        }
      });

      // Suspended heavy anchor chains
      ctx.strokeStyle = '#53626B';
      ctx.lineWidth = 4;
      [280, 640, 1015].forEach((cx, idx) => {
        const len = 130 + idx * 24;
        for (let cy = 40; cy < len; cy += 14) {
          ctx.strokeRect(cx - 4, cy, 8, 11);
        }
      });

      // Ceiling & floor decking
      drawWoodPlanks(ctx, 0, 0, 1280, 40, true);
      drawWoodPlanks(ctx, 0, 605, 1280, 36, true);
      ctx.fillStyle = '#04101A';
      ctx.fillRect(0, 641, 1280, 79);

      drawHangingLantern(ctx, 110, 115, 72, 0.85);
      drawHangingLantern(ctx, 1170, 115, 72, 0.85);
    }

    _paintLevel4Backdrop(ctx) {
      // Deep ancient underwater stone aqueduct & branching junction chamber
      const bg = ctx.createLinearGradient(0, 0, 0, 720);
      bg.addColorStop(0, '#041624');
      bg.addColorStop(0.5, '#082738');
      bg.addColorStop(1, '#020B13');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1280, 720);

      // Deep underwater stone tunnel arches
      [215, 640, 1065].forEach((ax) => {
        const tg = ctx.createRadialGradient(ax, 270, 18, ax, 270, 190);
        tg.addColorStop(0, 'rgba(22, 124, 128, 0.25)');
        tg.addColorStop(1, 'rgba(3, 12, 20, 0.02)');
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.moveTo(ax - 120, 600);
        ctx.lineTo(ax - 120, 230);
        ctx.arc(ax, 230, 120, Math.PI, 0);
        ctx.lineTo(ax + 120, 600);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#193545';
        ctx.lineWidth = 10;
        ctx.stroke();
      });

      // Large branching brass pipe network & valve wheels
      ctx.strokeStyle = '#754C34';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(85, 600);
      ctx.lineTo(85, 290);
      ctx.lineTo(540, 290);
      ctx.moveTo(740, 290);
      ctx.lineTo(1195, 290);
      ctx.lineTo(1195, 600);
      ctx.stroke();

      [250, 510, 780, 1040].forEach((vx) => {
        ctx.strokeStyle = '#B58A4A';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(vx, 290, 18, 0, Math.PI * 2);
        ctx.moveTo(vx - 18, 290);
        ctx.lineTo(vx + 18, 290);
        ctx.moveTo(vx, 272);
        ctx.lineTo(vx, 308);
        ctx.stroke();
      });

      drawWoodPlanks(ctx, 0, 0, 1280, 38, true);
      drawWoodPlanks(ctx, 0, 600, 1280, 36, true);
      ctx.fillStyle = '#030C15';
      ctx.fillRect(0, 636, 1280, 84);

      drawHangingLantern(ctx, 90, 108, 68, 0.72);
      drawHangingLantern(ctx, 1185, 108, 68, 0.72);
    }

    _paintLevel5Backdrop(ctx) {
      // Grand central interferometer sanctum (Level 5 visual climax)
      const bg = ctx.createRadialGradient(640, 290, 40, 640, 340, 760);
      bg.addColorStop(0, '#0E485E');
      bg.addColorStop(0.45, '#08273A');
      bg.addColorStop(1, '#020B14');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1280, 720);

      // Cathedral-like vaulted stone & brass arches framing the Central Core
      for (let i = 0; i < 3; i++) {
        const halfW = 190 + i * 165;
        ctx.strokeStyle = i === 0 ? 'rgba(181, 138, 74, 0.55)' : 'rgba(28, 66, 84, 0.75)';
        ctx.lineWidth = i === 0 ? 7 : 11;
        ctx.beginPath();
        ctx.moveTo(640 - halfW, 600);
        ctx.lineTo(640 - halfW, 250);
        ctx.arc(640, 250, halfW, Math.PI, 0);
        ctx.lineTo(640 + halfW, 600);
        ctx.stroke();
      }

      // Ornate circular brass halo behind the central crystal
      ctx.strokeStyle = makeBrassGradient(ctx, 470, 120, 810, 460);
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(640, 290, 165, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(104, 228, 224, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(640, 290, 185, 0, Math.PI * 2);
      ctx.stroke();

      // Flanking stone buttresses
      [85, 1195].forEach((bx) => {
        ctx.fillStyle = '#0D2433';
        ctx.fillRect(bx - 28, 36, 56, 564);
        ctx.strokeStyle = '#735327';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx - 28, 36, 56, 564);
      });

      drawWoodPlanks(ctx, 0, 0, 1280, 38, true);
      drawWoodPlanks(ctx, 0, 600, 1280, 36, true);
      ctx.fillStyle = '#020A12';
      ctx.fillRect(0, 636, 1280, 84);

      drawHangingLantern(ctx, 135, 112, 72, 0.9);
      drawHangingLantern(ctx, 1145, 112, 72, 0.9);
    }

    getMenuBackdrop() {
      if (this.cache.menuBg) return this.cache.menuBg;
      const canvas = createCanvas(1280, 720);
      const ctx = canvas.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 720);
      g.addColorStop(0, '#0D4357');
      g.addColorStop(0.5, '#082436');
      g.addColorStop(1, '#030E18');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1280, 720);

      // Sunken galleon silhouette in deep water
      ctx.save();
      ctx.translate(640, 410);
      ctx.rotate(-0.08);
      ctx.fillStyle = 'rgba(4, 16, 26, 0.86)';
      ctx.beginPath();
      ctx.moveTo(-360, 20);
      ctx.lineTo(-270, 130);
      ctx.lineTo(250, 130);
      ctx.lineTo(350, -10);
      ctx.lineTo(290, -55);
      ctx.lineTo(-320, -20);
      ctx.closePath();
      ctx.fill();

      // Masts & tattered sails
      [-150, 35, 190].forEach((mx, idx) => {
        const mh = idx === 1 ? 310 : 250;
        ctx.fillRect(mx - 6, -mh, 12, mh);
        ctx.fillRect(mx - 85, -mh * 0.72, 170, 8);
        ctx.fillRect(mx - 65, -mh * 0.44, 130, 7);
        ctx.fillStyle = 'rgba(12, 46, 62, 0.55)';
        ctx.beginPath();
        ctx.moveTo(mx - 78, -mh * 0.7);
        ctx.quadraticCurveTo(mx - 20, -mh * 0.55, mx + 78, -mh * 0.7);
        ctx.lineTo(mx + 62, -mh * 0.46);
        ctx.quadraticCurveTo(mx, -mh * 0.52, mx - 62, -mh * 0.46);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(4, 16, 26, 0.86)';
      });
      ctx.restore();

      // Seabed rocks
      ctx.fillStyle = '#030C14';
      ctx.beginPath();
      ctx.moveTo(0, 720);
      ctx.lineTo(0, 620);
      ctx.quadraticCurveTo(280, 560, 560, 625);
      ctx.quadraticCurveTo(920, 675, 1280, 585);
      ctx.lineTo(1280, 720);
      ctx.closePath();
      ctx.fill();

      this.cache.menuBg = canvas;
      return canvas;
    }

    /* ======================================================================
       INDEPENDENT MACHINERY RENDERERS
       ====================================================================== */

    drawPlatform(ctx, plat) {
      drawWoodPlanks(ctx, plat.x, plat.y, plat.w, plat.h, true);
      // Brass brackets underneath
      ctx.fillStyle = makeBrassGradient(ctx, plat.x, plat.y, plat.x, plat.y + plat.h + 14);
      ctx.fillRect(plat.x + 14, plat.y + plat.h, 10, 10);
      ctx.fillRect(plat.x + plat.w - 24, plat.y + plat.h, 10, 10);
    }

    drawLadder(ctx, ladder) {
      const { x, y1, y2 } = ladder;
      ctx.save();
      ctx.strokeStyle = '#9D753B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x - 14, y1);
      ctx.lineTo(x - 14, y2);
      ctx.moveTo(x + 14, y1);
      ctx.lineTo(x + 14, y2);
      ctx.stroke();

      ctx.strokeStyle = '#DFBA74';
      ctx.lineWidth = 3;
      for (let ry = y1 + 14; ry < y2 - 6; ry += 22) {
        ctx.beginPath();
        ctx.moveTo(x - 14, ry);
        ctx.lineTo(x + 14, ry);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawHideAlcove(ctx, alcove, isPlayerInside, isHidden) {
      const { x, y, w, h } = alcove;
      ctx.save();
      // Shadowed sanctuary backdrop
      const g = ctx.createRadialGradient(x + w / 2, y + h * 0.55, 8, x + w / 2, y + h * 0.55, w * 0.72);
      g.addColorStop(0, isHidden ? 'rgba(22, 124, 128, 0.34)' : 'rgba(3, 12, 20, 0.72)');
      g.addColorStop(1, 'rgba(3, 12, 20, 0.12)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);

      // Foreground-feel cover crates & barrel props framing alcove
      drawCrate(ctx, x + 4, y + h - 42, 42, 42);
      drawBarrel(ctx, x + w - 22, y + h, 36, 50);

      // Subtle dashed stealth outline when nearby
      ctx.strokeStyle = isHidden
        ? '#68E4E0'
        : isPlayerInside
          ? 'rgba(231, 163, 59, 0.8)'
          : 'rgba(152, 186, 194, 0.25)';
      ctx.lineWidth = isHidden ? 2 : 1.2;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
      ctx.setLineDash([]);

      ctx.font = 'bold 10px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isHidden ? '#68E4E0' : 'rgba(233, 222, 196, 0.65)';
      ctx.fillText(isHidden ? 'HIDDEN' : 'COVER', x + w / 2, y + 14);
      ctx.restore();
    }

    drawEmitter(ctx, emitter, time) {
      const { x, y, label } = emitter;
      ctx.save();
      // Pedestal base
      ctx.fillStyle = makeBrassGradient(ctx, x - 22, y, x + 22, y + 58);
      ctx.fillRect(x - 16, y + 12, 32, 48);
      ctx.fillRect(x - 26, y + 52, 52, 12);

      // Emitter housing
      ctx.fillStyle = makeCopperGradient(ctx, x - 26, y - 24, x + 26, y + 24);
      ctx.beginPath();
      ctx.roundRect(x - 24, y - 22, 46, 44, 8);
      ctx.fill();
      ctx.strokeStyle = '#E2B870';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Glowing cyan wave crystal nozzle
      const pulse = 0.78 + Math.sin(time * 4.5) * 0.22;
      const ng = ctx.createRadialGradient(x + 16, y, 2, x + 16, y, 26);
      ng.addColorStop(0, `rgba(190, 255, 255, ${pulse})`);
      ng.addColorStop(0.5, 'rgba(104, 228, 224, 0.6)');
      ng.addColorStop(1, 'rgba(104, 228, 224, 0)');
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.arc(x + 16, y, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#68E4E0';
      ctx.beginPath();
      ctx.arc(x + 16, y, 8, 0, Math.PI * 2);
      ctx.fill();

      if (label) {
        ctx.font = 'bold 11px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#E9DEC4';
        ctx.fillText(label, x, y - 30);
      }
      ctx.restore();
    }

    drawSplitter(ctx, splitter, time, isHighlighted, isSelected) {
      const { x, y, id, modeIndex, modes, visualLerp } = splitter;
      ctx.save();

      // Stand column
      ctx.fillStyle = makeBrassGradient(ctx, x - 14, y, x + 14, y + 66);
      ctx.fillRect(x - 9, y + 22, 18, 42);
      ctx.fillRect(x - 24, y + 58, 48, 10);

      // Selection / proximity aura
      if (isHighlighted || isSelected) {
        ctx.strokeStyle = isHighlighted ? '#E2B870' : 'rgba(104, 228, 224, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 38, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Outer gimbal frame
      ctx.fillStyle = makeBrassGradient(ctx, x - 28, y - 28, x + 28, y + 28);
      ctx.beginPath();
      ctx.arc(x, y, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2B1B0C';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Inner crystal prism rotated smoothly by visualLerp
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((visualLerp || 0) * (Math.PI / 6));

      const isAntiPhase = modes[modeIndex].type === 'anti';
      const prismGrad = ctx.createLinearGradient(-16, -20, 16, 20);
      prismGrad.addColorStop(0, isAntiPhase ? '#A6FFFF' : '#68E4E0');
      prismGrad.addColorStop(0.5, isAntiPhase ? '#30B9C6' : '#167C80');
      prismGrad.addColorStop(1, '#0F4D5E');
      ctx.fillStyle = prismGrad;
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.lineTo(17, 0);
      ctx.lineTo(0, 21);
      ctx.lineTo(-17, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#D9FFFF';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Inner phase core dot
      ctx.fillStyle = isAntiPhase ? '#FFFFFF' : '#E7A33B';
      ctx.beginPath();
      ctx.arc(0, 0, 4 + Math.sin(time * 5) * 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Output port nozzles
      ctx.fillStyle = '#B58A4A';
      ctx.fillRect(x + 24, y - 5, 9, 10);
      ctx.fillRect(x - 5, y - 33, 10, 9);
      ctx.fillRect(x - 5, y + 24, 10, 9);

      // Mode badge
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isAntiPhase ? '#68E4E0' : '#E7A33B';
      ctx.fillText(`${id}: ${modes[modeIndex].short}`, x, y - 40);
      ctx.restore();
    }

    drawMirror(ctx, mirror, isHighlighted) {
      const { x, y, id, visualAngleDeg, angleDeg } = mirror;
      ctx.save();

      // Pedestal
      ctx.fillStyle = makeBrassGradient(ctx, x - 14, y, x + 14, y + 50);
      ctx.fillRect(x - 7, y + 20, 14, 30);
      ctx.fillRect(x - 20, y + 46, 40, 8);

      // Dial ring with 45-degree ticks
      ctx.strokeStyle = isHighlighted ? '#68E4E0' : 'rgba(181, 138, 74, 0.55)';
      ctx.lineWidth = isHighlighted ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 31, 0, Math.PI * 2);
      ctx.stroke();

      for (let deg = 0; deg < 360; deg += 45) {
        const rad = (deg * Math.PI) / 180;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(rad) * 28, y + Math.sin(rad) * 28);
        ctx.lineTo(x + Math.cos(rad) * 33, y + Math.sin(rad) * 33);
        ctx.strokeStyle = deg === angleDeg ? '#68E4E0' : '#B58A4A';
        ctx.lineWidth = deg === angleDeg ? 2.6 : 1.4;
        ctx.stroke();
      }

      if (isHighlighted) {
        // Show +45 degree preview guide arc and dashed target line
        const curRad = (angleDeg * Math.PI) / 180;
        const nextRad = ((angleDeg + 45) * Math.PI) / 180;
        ctx.strokeStyle = 'rgba(226, 184, 112, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 37, curRad, nextRad);
        ctx.stroke();

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(nextRad);
        ctx.strokeStyle = 'rgba(104, 228, 224, 0.45)';
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(-24, 0);
        ctx.lineTo(24, 0);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Rotating mirror assembly
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((visualAngleDeg * Math.PI) / 180);

      // Brass mirror backing frame
      ctx.fillStyle = makeBrassGradient(ctx, -26, -6, 26, 6);
      ctx.beginPath();
      ctx.roundRect(-26, -6, 52, 12, 4);
      ctx.fill();
      ctx.strokeStyle = '#2B1B0C';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Silvered reflective glass strip on both sides
      const sg = ctx.createLinearGradient(-24, 0, 24, 0);
      sg.addColorStop(0, '#8AD8E6');
      sg.addColorStop(0.5, '#F4FFFF');
      sg.addColorStop(1, '#79CBD8');
      ctx.fillStyle = sg;
      ctx.fillRect(-23, -2.5, 46, 5);
      ctx.restore();

      // Label & exact angle readout
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#E9DEC4';
      ctx.fillText(`${id} (${angleDeg}°)`, x, y - 38);
      ctx.restore();
    }

    drawSwitch(ctx, sw, isHighlighted) {
      const { x, y, id, targetMirrorId, toggleCount } = sw;
      ctx.save();

      if (isHighlighted) {
        const g = ctx.createRadialGradient(x, y - 10, 4, x, y - 10, 34);
        g.addColorStop(0, 'rgba(104, 228, 224, 0.35)');
        g.addColorStop(1, 'rgba(104, 228, 224, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y - 10, 34, 0, Math.PI * 2);
        ctx.fill();
      }

      // Base housing
      ctx.fillStyle = makeCopperGradient(ctx, x - 16, y - 12, x + 16, y + 6);
      ctx.beginPath();
      ctx.roundRect(x - 16, y - 10, 32, 16, 4);
      ctx.fill();
      ctx.strokeStyle = '#E2B870';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Lever arm tilts left/right with each toggle
      const lean = (toggleCount % 2 === 0 ? -1 : 1) * 0.42;
      ctx.save();
      ctx.translate(x, y - 8);
      ctx.rotate(lean);
      ctx.fillStyle = '#D6D9DC';
      ctx.fillRect(-2.5, -26, 5, 26);
      ctx.fillStyle = isHighlighted ? '#68E4E0' : '#E7A33B';
      ctx.beginPath();
      ctx.arc(0, -28, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2C1B0D';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      ctx.font = 'bold 10px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isHighlighted ? '#68E4E0' : '#E2B870';
      ctx.fillText(`${id}→${targetMirrorId}`, x, y + 19);
      ctx.restore();
    }

    drawChamber(ctx, chamber, result, time) {
      const { x, y, label } = chamber;
      const cancelled = result && result.cancelled;
      const clash = result && result.constructiveClash;
      ctx.save();

      // Glass chamber ring & brass bezel
      const glowColor = cancelled
        ? 'rgba(104, 228, 224, 0.52)'
        : clash
          ? 'rgba(185, 67, 67, 0.55)'
          : 'rgba(231, 163, 59, 0.36)';

      const rg = ctx.createRadialGradient(x, y, 8, x, y, 54);
      rg.addColorStop(0, glowColor);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, 54, 0, Math.PI * 2);
      ctx.fill();

      // Brass outer bezel
      ctx.fillStyle = makeBrassGradient(ctx, x - 34, y - 34, x + 34, y + 34);
      ctx.beginPath();
      ctx.arc(x, y, 34, 0, Math.PI * 2);
      ctx.fill();

      // Glass interior
      ctx.fillStyle = '#072233';
      ctx.beginPath();
      ctx.arc(x, y, 25, 0, Math.PI * 2);
      ctx.fill();

      // Inner wave core visualization + live phase oscilloscope line
      if (cancelled) {
        ctx.strokeStyle = '#68E4E0';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y, 16 + Math.sin(time * 4) * 1.5, 0, Math.PI * 2);
        ctx.stroke();

        // Flat zero-amplitude wave line representing cancellation
        ctx.strokeStyle = '#B7FFFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 16, y);
        ctx.lineTo(x + 16, y);
        ctx.stroke();
      } else {
        // Turbulent jagged core proportional to residual amplitude
        const amp = result ? Math.min(1, result.residualAmp) : 0.8;
        ctx.strokeStyle = clash ? '#FF6A6A' : '#E7A33B';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 2; a += Math.PI / 8) {
          const r = 10 + amp * 10 * Math.sin(a * 4 + time * 14);
          const px = x + Math.cos(a) * r;
          const py = y + Math.sin(a) * r;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();

        // Oscillating residual waveform inside chamber
        ctx.strokeStyle = clash ? '#FFA1A1' : '#FFE09B';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let dx = -16; dx <= 16; dx += 4) {
          const wy = y + Math.sin(dx * 0.35 - time * 12) * (amp * 9);
          if (dx === -16) ctx.moveTo(x + dx, wy);
          else ctx.lineTo(x + dx, wy);
        }
        ctx.stroke();
      }

      // Label & status readout
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = cancelled ? '#68E4E0' : '#E9DEC4';
      ctx.fillText(label, x, y - 42);
      ctx.fillStyle = cancelled ? '#8FF7CD' : clash ? '#FF8F8F' : '#E7A33B';
      const statusText = cancelled
        ? 'STABLE (0%)'
        : `RIPPLE ${Math.round((result ? result.residualAmp : 1) * 100)}%`;
      ctx.fillText(statusText, x, y + 48);
      ctx.restore();
    }

    drawCannonBallast(ctx, ballast, time) {
      const { x, y, railMinX, railMaxX, state, facing, dangerZone } = ballast;
      ctx.save();

      // Iron rail track
      const railY = y + 26;
      ctx.fillStyle = '#39464E';
      ctx.fillRect(railMinX - 36, railY, railMaxX - railMinX + 72, 7);
      ctx.fillStyle = '#6A7B85';
      ctx.fillRect(railMinX - 36, railY, railMaxX - railMinX + 72, 2);

      // Rail end bumpers
      [railMinX - 36, railMaxX + 30].forEach((bx) => {
        ctx.fillStyle = makeBrassGradient(ctx, bx, railY - 12, bx + 8, railY + 8);
        ctx.fillRect(bx, railY - 10, 8, 18);
      });

      // Danger zone sweep floor highlight during warning or surge
      if (state === 'warning' || state === 'surge') {
        const pulse = state === 'surge' ? 0.34 : 0.14 + 0.12 * Math.sin(time * 16);
        ctx.fillStyle = `rgba(185, 67, 67, ${pulse})`;
        ctx.fillRect(dangerZone.x1, railY - 76, dangerZone.x2 - dangerZone.x1, 76);

        ctx.strokeStyle = state === 'surge' ? '#FF5E5E' : '#E7A33B';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(dangerZone.x1, railY - 76, dangerZone.x2 - dangerZone.x1, 76);
        ctx.setLineDash([]);
      }

      // Cannon carriage body
      ctx.save();
      ctx.translate(x, y);
      if (facing < 0) ctx.scale(-1, 1);

      // Iron carriage wheels
      [-22, 20].forEach((wx) => {
        ctx.fillStyle = '#2B3238';
        ctx.beginPath();
        ctx.arc(wx, 18, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#9BA7AE';
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      // Wooden/brass naval carriage frame
      ctx.fillStyle = makeCopperGradient(ctx, -30, 0, 30, 18);
      ctx.beginPath();
      ctx.moveTo(-30, 16);
      ctx.lineTo(-24, 0);
      ctx.lineTo(26, 0);
      ctx.lineTo(30, 16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1E140B';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Heavy bronze cannon barrel
      ctx.save();
      ctx.rotate(-0.14);
      const cg = ctx.createLinearGradient(-34, -18, -34, 8);
      cg.addColorStop(0, '#9B7B47');
      cg.addColorStop(0.4, '#544329');
      cg.addColorStop(1, '#251E15');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(-34, -14);
      ctx.lineTo(38, -10);
      ctx.lineTo(42, -13);
      ctx.lineTo(42, 7);
      ctx.lineTo(38, 4);
      ctx.lineTo(-34, 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#14100B';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Cascabel knob
      ctx.beginPath();
      ctx.arc(-38, -3, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Warning beacon on top of carriage
      const beaconColor = state === 'surge'
        ? '#FF4B4B'
        : state === 'warning'
          ? (Math.sin(time * 18) > 0 ? '#E7A33B' : '#7A4212')
          : '#386A6E';
      ctx.fillStyle = beaconColor;
      ctx.beginPath();
      ctx.arc(-10, -18, 6, 0, Math.PI * 2);
      ctx.fill();
      if (state === 'warning' || state === 'surge') {
        ctx.fillStyle = state === 'surge' ? 'rgba(255,75,75,0.4)' : 'rgba(231,163,59,0.35)';
        ctx.beginPath();
        ctx.arc(-10, -18, 18, 0, Math.PI * 2);
        ctx.fill();

        // Steam/bubble pressure exhaust vent & forward surge chevron
        for (let p = 0; p < 3; p++) {
          const rise = ((time * 42 + p * 11) % 24);
          ctx.fillStyle = `rgba(210, 245, 255, ${0.55 - rise / 48})`;
          ctx.beginPath();
          ctx.arc(-26 - p * 4, -8 - rise, 3 + rise * 0.12, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = state === 'surge' ? '#FF7575' : '#E7A33B';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(46, -10);
        ctx.lineTo(56, 0);
        ctx.lineTo(46, 10);
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
    }

    drawExitHatch(ctx, exit, unlocked, time, isHighlighted) {
      const { x, y } = exit;
      ctx.save();

      if (unlocked) {
        const g = ctx.createRadialGradient(x, y, 8, x, y, 66);
        g.addColorStop(0, 'rgba(104, 228, 224, 0.58)');
        g.addColorStop(1, 'rgba(104, 228, 224, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 66, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outer bulkhead door frame
      ctx.fillStyle = makeBrassGradient(ctx, x - 34, y - 48, x + 34, y + 48);
      ctx.beginPath();
      ctx.roundRect(x - 32, y - 46, 64, 92, 12);
      ctx.fill();
      ctx.strokeStyle = unlocked ? '#68E4E0' : '#2E1E10';
      ctx.lineWidth = isHighlighted || unlocked ? 3 : 2;
      ctx.stroke();

      // Inner hatch disc
      ctx.fillStyle = unlocked ? '#0F4B58' : '#192935';
      ctx.beginPath();
      ctx.arc(x, y, 24, 0, Math.PI * 2);
      ctx.fill();

      // Wheel lock spokes
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(unlocked ? time * 1.4 : 0);
      ctx.strokeStyle = unlocked ? '#68E4E0' : '#9B753D';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.moveTo(Math.cos(a) * -18, Math.sin(a) * -18);
        ctx.lineTo(Math.cos(a) * 18, Math.sin(a) * 18);
      }
      ctx.stroke();
      ctx.restore();

      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = unlocked ? '#68E4E0' : '#E7A33B';
      ctx.fillText(unlocked ? 'EXIT OPEN' : 'EXIT LOCKED', x, y - 54);
      ctx.restore();
    }

    drawStabilizer(ctx, stab, ready, activated, isHighlighted, time) {
      const { x, y, label } = stab;
      ctx.save();

      // Pedestal
      ctx.fillStyle = makeBrassGradient(ctx, x - 22, y - 6, x + 22, y + 18);
      ctx.fillRect(x - 20, y - 4, 40, 18);
      ctx.fillStyle = makeCopperGradient(ctx, x - 16, y - 34, x + 16, y - 4);
      ctx.beginPath();
      ctx.roundRect(x - 16, y - 34, 32, 32, 5);
      ctx.fill();
      ctx.strokeStyle = activated ? '#68E4E0' : ready ? '#E2B870' : '#4E3926';
      ctx.lineWidth = isHighlighted ? 2.8 : 2;
      ctx.stroke();

      // Glowing activation orb
      const orbColor = activated ? '#68E4E0' : ready ? '#9BF7D0' : '#E7A33B';
      if (ready || activated) {
        const rg = ctx.createRadialGradient(x, y - 22, 2, x, y - 22, 34);
        rg.addColorStop(0, activated ? 'rgba(104, 228, 224, 0.7)' : 'rgba(155, 247, 208, 0.5)');
        rg.addColorStop(1, 'rgba(104, 228, 224, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(x, y - 22, 34, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = orbColor;
      ctx.beginPath();
      ctx.arc(x, y - 22, 8 + (ready && !activated ? Math.sin(time * 7) * 1.5 : 0), 0, Math.PI * 2);
      ctx.fill();

      ctx.font = 'bold 10px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = activated ? '#68E4E0' : ready ? '#9BF7D0' : '#E9DEC4';
      ctx.fillText(activated ? `${label} LOCKED` : ready ? `${label} READY [E]` : label, x, y - 44);
      ctx.restore();
    }

    drawCentralCore(ctx, core, allCancelled, restored, time) {
      const { x, y } = core;
      ctx.save();

      // Rotating brass gears behind the core
      const gearSpeed = restored ? 0.35 : allCancelled ? 0.65 : 1.9;
      drawGear(ctx, x - 92, y + 18, 64, 14, time * gearSpeed, 'brass');
      drawGear(ctx, x + 92, y + 18, 64, 14, -time * gearSpeed, 'copper');
      drawGear(ctx, x, y, 108, 20, time * gearSpeed * 0.45, 'brass');

      // Harmonic radial glow
      const pulse = restored ? 1.05 : 0.8 + Math.sin(time * (allCancelled ? 3 : 8)) * 0.18;
      const rg = ctx.createRadialGradient(x, y - 10, 12, x, y - 10, 130 * pulse);
      rg.addColorStop(0, restored ? 'rgba(198, 255, 255, 0.95)' : 'rgba(130, 245, 250, 0.72)');
      rg.addColorStop(0.45, allCancelled || restored ? 'rgba(104, 228, 224, 0.36)' : 'rgba(231, 163, 59, 0.22)');
      rg.addColorStop(1, 'rgba(104, 228, 224, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y - 10, 130 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Brass cradle pedestal
      ctx.fillStyle = makeBrassGradient(ctx, x - 48, y + 34, x + 48, y + 86);
      ctx.fillRect(x - 42, y + 40, 84, 42);
      ctx.strokeStyle = '#2B1B0C';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 42, y + 40, 84, 42);

      // Giant faceted blue energy crystal
      const cg = ctx.createLinearGradient(x - 32, y - 82, x + 32, y + 44);
      cg.addColorStop(0, '#D4FFFF');
      cg.addColorStop(0.5, allCancelled || restored ? '#68E4E0' : '#3AB7C9');
      cg.addColorStop(1, '#115D70');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(x, y - 86);
      ctx.lineTo(x + 34, y - 24);
      ctx.lineTo(x + 24, y + 40);
      ctx.lineTo(x - 24, y + 40);
      ctx.lineTo(x - 34, y - 24);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#E4FFFF';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Crystal facet lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y - 86);
      ctx.lineTo(x, y + 40);
      ctx.moveTo(x - 34, y - 24);
      ctx.lineTo(x + 34, y - 24);
      ctx.stroke();

      if (restored) {
        ctx.strokeStyle = 'rgba(104, 228, 224, 0.72)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y - 10, 74 + Math.sin(time * 2.5) * 4, 0, Math.PI * 2);
        ctx.stroke();

        // Harmonic balance rays linking the restored core to West, East, and Abyssal chambers
        ctx.strokeStyle = 'rgba(182, 255, 255, 0.45)';
        ctx.lineWidth = 3;
        [
          [515, 290],
          [765, 290],
          [640, 470],
        ].forEach(([tx, ty]) => {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(tx, ty);
          ctx.stroke();
        });
      }
      ctx.restore();
    }

    drawAnimatedLevelProps(ctx, level, time) {
      // Swaying underwater sea plants along chamber edges
      ctx.save();
      const baseY = level.id === 1 ? 575 : 600;
      const kelpSpots = [44, 62, 1222, 1242];
      kelpSpots.forEach((kx, idx) => {
        const h = 44 + (idx % 2) * 22;
        const sway = Math.sin(time * 1.8 + idx) * 8;
        ctx.strokeStyle = idx % 2 === 0 ? 'rgba(22, 124, 128, 0.68)' : 'rgba(42, 148, 134, 0.56)';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(kx, baseY);
        ctx.quadraticCurveTo(kx + sway, baseY - h * 0.55, kx + sway * 1.3, baseY - h);
        ctx.stroke();
      });
      ctx.restore();

      if (level.id === 2) {
        ctx.save();
        ctx.globalAlpha = 0.35;
        drawGear(ctx, 210, 320, 92, 16, time * 0.4, 'brass');
        drawGear(ctx, 940, 350, 96, 16, -time * 0.35, 'copper');
        ctx.restore();
      } else if (level.id === 3) {
        const pulse = level.enginePulse;
        const speed = pulse && pulse.locked ? 0.35 : 1.2;
        ctx.save();
        ctx.globalAlpha = 0.48;
        drawGear(ctx, 255, 250, 88, 16, time * speed, 'brass');
        drawGear(ctx, 385, 215, 58, 12, -time * speed * 1.5, 'copper');
        drawGear(ctx, 1025, 260, 94, 18, -time * speed, 'brass');
        ctx.restore();

        // Live glowing engine core & pressure gauges on wall
        const gx = 640;
        const gy = 135;
        const isInv = pulse && !pulse.locked && pulse.currentShiftDeg === 180;
        ctx.save();
        ctx.fillStyle = '#0D2230';
        ctx.beginPath();
        ctx.arc(gx, gy, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pulse && pulse.locked ? '#68E4E0' : isInv ? '#E7A33B' : '#68E4E0';
        ctx.lineWidth = 3;
        ctx.stroke();
        const needle = pulse && pulse.locked ? -Math.PI / 2 : isInv ? 0.6 : -2.2;
        ctx.strokeStyle = isInv ? '#FF7D4D' : '#68E4E0';
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + Math.cos(needle) * 24, gy + Math.sin(needle) * 24);
        ctx.stroke();

        // Radial countdown progress arc around the Engine Pulse dial
        if (pulse && !pulse.locked && pulse.timeRemaining !== undefined) {
          const frac = Math.max(0, Math.min(1, pulse.timeRemaining / pulse.halfPeriod));
          ctx.strokeStyle = isInv ? 'rgba(231, 163, 59, 0.85)' : 'rgba(104, 228, 224, 0.85)';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(gx, gy, 39, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
          ctx.stroke();
        }
        ctx.font = 'bold 10px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#E9DEC4';
        ctx.fillText(
          pulse && pulse.locked ? 'PULSE LOCKED' : isInv ? 'PULSE +180°' : 'PULSE 0°',
          gx,
          gy + 48
        );
        ctx.restore();
      }
    }

    /* ======================================================================
       INDEPENDENT SALVAGER CHARACTER SPRITE (10 ANIMATION STATES)
       ====================================================================== */
    drawSalvager(ctx, player, time) {
      const { x, y, facing, animState, animTimer, crouching, hidden } = player;
      ctx.save();
      ctx.translate(x, y);

      if (hidden) {
        ctx.globalAlpha = 0.72;
      }

      // Compute animation transforms per state
      let bobY = 0;
      let lean = 0;
      let stride = 0;
      let armReach = 0;
      let lanternLift = 0;
      let squashX = 1;
      let squashY = 1;
      let scaleY = crouching ? 0.68 : 1;

      switch (animState) {
        case 'idle':
          bobY = Math.sin(time * 2.8) * 1.8;
          lanternLift = Math.sin(time * 2.8 + 0.6) * 1.5;
          break;
        case 'walk':
          stride = Math.sin(animTimer * 10);
          bobY = Math.abs(Math.cos(animTimer * 10)) * -3.5;
          lean = 0.08;
          break;
        case 'turn':
          squashX = 0.76 + Math.abs(Math.sin(animTimer * 18)) * 0.24;
          break;
        case 'crouch':
          bobY = 4;
          lean = 0.22;
          break;
        case 'interact':
          armReach = 12 + Math.sin(animTimer * 14) * 4;
          lean = 0.16;
          break;
        case 'shiftSplitter':
          armReach = 16;
          lean = 0.22;
          bobY = Math.sin(animTimer * 12) * 2;
          break;
        case 'operateSwitch':
          armReach = 14;
          lean = 0.25;
          lanternLift = -6;
          break;
        case 'startled':
          bobY = -Math.abs(Math.sin(animTimer * 16)) * 8;
          lean = -0.18;
          squashY = 1.06;
          break;
        case 'victory':
          bobY = -Math.abs(Math.sin(time * 5)) * 5;
          lanternLift = -16;
          armReach = 8;
          break;
        case 'defeat':
          lean = -0.65;
          bobY = 18;
          squashY = 0.85;
          break;
        default:
          break;
      }

      ctx.scale(facing * squashX, scaleY * squashY);
      ctx.translate(0, bobY);
      ctx.rotate(lean);

      // Soft contact shadow on deck
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Brass oxygen tank on back
      ctx.fillStyle = makeBrassGradient(ctx, -17, -50, -7, -20);
      ctx.beginPath();
      ctx.roundRect(-16, -48, 10, 26, 4);
      ctx.fill();
      ctx.strokeStyle = '#2A1B0C';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Back leg + boot
      ctx.save();
      ctx.translate(-3, -24);
      ctx.rotate(-stride * 0.45);
      ctx.fillStyle = '#0F4D53';
      ctx.fillRect(-4, 0, 8, 17);
      ctx.fillStyle = '#4B321C';
      ctx.fillRect(-5, 16, 12, 7);
      ctx.restore();

      // Front leg + heavy brass-tipped boot
      ctx.save();
      ctx.translate(4, -24);
      ctx.rotate(stride * 0.45);
      ctx.fillStyle = '#167C80';
      ctx.fillRect(-4, 0, 8, 17);
      ctx.fillStyle = '#6B4729';
      ctx.fillRect(-4, 16, 13, 7);
      ctx.fillStyle = '#B58A4A';
      ctx.fillRect(5, 18, 4, 5);
      ctx.restore();

      // Torso (deep teal diving suit + leather utility harness)
      ctx.fillStyle = '#167C80';
      ctx.beginPath();
      ctx.roundRect(-11, -48, 22, 26, 6);
      ctx.fill();
      ctx.strokeStyle = '#0A2F37';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Leather utility harness & brass buckle
      ctx.strokeStyle = '#6B4326';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-9, -46);
      ctx.lineTo(9, -28);
      ctx.moveTo(-10, -29);
      ctx.lineTo(10, -29);
      ctx.stroke();
      ctx.fillStyle = '#E2B870';
      ctx.fillRect(-3, -32, 6, 6);

      // Antique brass diving helmet & circular glass viewport
      ctx.fillStyle = makeBrassGradient(ctx, -12, -68, 12, -46);
      ctx.beginPath();
      ctx.arc(0, -57, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#33200D';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Visor glass viewport
      const vg = ctx.createRadialGradient(6, -58, 1, 5, -57, 8);
      vg.addColorStop(0, '#B5FCFF');
      vg.addColorStop(0.65, '#3AA2B0');
      vg.addColorStop(1, '#113A45');
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.arc(5, -57, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#E2B870';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Helmet top goggles detail
      ctx.fillStyle = '#87583F';
      ctx.fillRect(-6, -71, 10, 4);

      // Front arm + brass lantern (dimmed when crouching/hiding!)
      const handX = 12 + armReach;
      const handY = -34 + lanternLift;
      ctx.strokeStyle = '#167C80';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(4, -43);
      ctx.lineTo(handX, handY);
      ctx.stroke();

      // Glove
      ctx.fillStyle = '#6E4728';
      ctx.beginPath();
      ctx.arc(handX, handY, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Brass Lantern
      const lx = handX + 4;
      const ly = handY + 4;
      if (!crouching && animState !== 'defeat') {
        const lg = ctx.createRadialGradient(lx, ly + 8, 2, lx, ly + 8, 62);
        lg.addColorStop(0, 'rgba(255, 221, 130, 0.45)');
        lg.addColorStop(0.5, 'rgba(231, 163, 59, 0.14)');
        lg.addColorStop(1, 'rgba(231, 163, 59, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, ly + 8, 62, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = makeBrassGradient(ctx, lx - 5, ly, lx + 5, ly + 15);
      ctx.fillRect(lx - 5, ly, 10, 14);
      ctx.fillStyle = crouching ? '#56472B' : '#FFE496';
      ctx.fillRect(lx - 3, ly + 3, 6, 8);

      // Startled indicator
      if (animState === 'startled') {
        ctx.fillStyle = '#E7A33B';
        ctx.font = 'bold 16px Segoe UI, sans-serif';
        ctx.fillText('!', 4, -76);
      }

      ctx.restore();
    }
  }

  GG.ArtworkFactory = ArtworkFactory;
  GG.drawGearHelper = drawGear;
  GG.drawBarrelHelper = drawBarrel;
  GG.drawCrateHelper = drawCrate;
  GG.drawLanternHelper = drawHangingLantern;
})(window);
