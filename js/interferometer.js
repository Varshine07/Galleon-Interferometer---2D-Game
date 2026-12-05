/**
 * interferometer.js
 * Wave-splitter shifting, 45-degree mirror/switch synchronization, Engine Pulse timer, and interaction lookup.
 */
(function (global) {
  'use strict';

  const GG = (global.GalleonGame = global.GalleonGame || {});

  class InterferometerController {
    shiftSplitter(splitter, player, audio, particles) {
      splitter.modeIndex = (splitter.modeIndex + 1) % splitter.modes.length;
      if (player) player.triggerActionAnim('shiftSplitter', 0.32);
      if (audio) {
        audio.playSplitterShift();
        audio.playWaveTravel();
      }
      if (particles) particles.spawnBurst(splitter.x, splitter.y, '#68E4E0', 10);
      return splitter.modes[splitter.modeIndex];
    }

    toggleSwitch(sw, level, player, audio, particles) {
      sw.toggleCount += 1;
      const mir = level.mirrors.find((m) => m.id === sw.targetMirrorId);
      if (mir) {
        return this.rotateMirror(mir, level, player, audio, particles, false);
      }
      return null;
    }

    rotateMirror(mir, level, player, audio, particles, syncLinkedSwitch = true) {
      if (syncLinkedSwitch && level) {
        const linkedSw = level.switches.find((s) => s.targetMirrorId === mir.id);
        if (linkedSw) linkedSw.toggleCount += 1;
      }
      mir.angleDeg = (mir.angleDeg + 45) % 360;
      if (particles) particles.spawnBurst(mir.x, mir.y, '#E2B870', 8);
      if (player) player.triggerActionAnim('operateSwitch', 0.3);
      if (audio) {
        audio.playSwitchToggle();
        audio.playMirrorRotate();
        audio.playWaveTravel();
      }
      return mir.angleDeg;
    }

    updateVisualInterpolation(level, dt) {
      for (const mir of level.mirrors) {
        let diff = mir.angleDeg - mir.visualAngleDeg;
        if (diff < -180) diff += 360;
        if (diff > 180) diff -= 360;
        mir.visualAngleDeg += diff * Math.min(1, dt * 14);
      }
      for (const sp of level.splitters) {
        sp.visualLerp += (sp.modeIndex - sp.visualLerp) * Math.min(1, dt * 12);
      }
    }

    updateEnginePulse(level, elapsedTime, audio) {
      if (!level.enginePulse || level.enginePulse.locked) {
        if (level.enginePulse) level.enginePulse.preWarning = false;
        return;
      }
      const ep = level.enginePulse;
      const mod = elapsedTime % ep.period;
      const prevShift = ep.currentShiftDeg;
      ep.currentShiftDeg = mod < ep.halfPeriod ? 0 : 180;
      ep.timeRemaining = mod < ep.halfPeriod ? ep.halfPeriod - mod : ep.period - mod;
      ep.preWarning = ep.timeRemaining <= 1.25;
      if (prevShift !== ep.currentShiftDeg && audio) {
        audio.playWaveTravel();
      }
    }

    findNearestSplitter(level, player) {
      const pc = player.getCenter();
      let best = null;
      let bestDist = GG.CONFIG.PLAYER.interactRadius + 16;
      for (const sp of level.splitters) {
        const d = Math.hypot(pc.x - sp.x, pc.y - sp.y);
        if (d <= bestDist) {
          bestDist = d;
          best = sp;
        }
      }
      return best;
    }

    findNearestInteractable(level, player, waveSolution, exitUnlocked) {
      const pc = player.getCenter();
      const maxR = GG.CONFIG.PLAYER.interactRadius;
      let best = null;
      let bestDist = maxR + 1;

      const check = (kind, obj, prompt) => {
        const d = Math.hypot(pc.x - obj.x, pc.y - obj.y);
        if (d <= maxR && d < bestDist) {
          bestDist = d;
          best = { kind, id: obj.id || kind, obj, prompt, targetMirrorId: obj.targetMirrorId };
        }
      };

      for (const sp of level.splitters) {
        check('splitter', sp, `[Q] / [E] Shift Wave-Splitter ${sp.id} (${sp.modes[sp.modeIndex].name})`);
      }
      for (const sw of level.switches) {
        const mir = level.mirrors.find((m) => m.id === sw.targetMirrorId);
        const angleStr = mir ? `${mir.angleDeg}°` : '';
        const aligned = mir && mir.targetAngleDeg !== undefined && mir.angleDeg % 180 === mir.targetAngleDeg % 180;
        const hintStr = mir && mir.targetAngleDeg !== undefined
          ? aligned
            ? '✓ Aligned'
            : `Target ${mir.targetAngleDeg}°`
          : '';
        check('switch', sw, `[E] Toggle ${sw.id} → ${sw.targetMirrorId} +45° (${angleStr}${hintStr ? ` · ${hintStr}` : ''})`);
      }
      for (const mir of level.mirrors) {
        const linkedSw = level.switches.find((s) => s.targetMirrorId === mir.id);
        const aligned = mir.targetAngleDeg !== undefined && mir.angleDeg % 180 === mir.targetAngleDeg % 180;
        const hintStr = mir.targetAngleDeg !== undefined
          ? aligned
            ? '✓ Aligned'
            : `Target ${mir.targetAngleDeg}°`
          : '';
        check('mirror', mir, `[E] Rotate ${mir.id} +45° (${mir.angleDeg}°${hintStr ? ` · ${hintStr}` : ''}${linkedSw ? ` · ${linkedSw.id}` : ''})`);
      }

      if (level.stabilizer) {
        const st = level.stabilizer;
        const stDist = Math.hypot(pc.x - st.x, pc.y - st.y);
        if (stDist <= maxR + 10 && stDist < bestDist) {
          bestDist = stDist;
          best = {
            kind: 'stabilizer',
            id: st.id,
            obj: st,
            prompt: level.stabilizerActivated
              ? `${st.label} Locked & Stabilized`
              : waveSolution.allCancelled
                ? `[E] Activate ${st.label}`
                : `Cancel all channels before activating ${st.label}`,
          };
        }
      }

      if (level.exit) {
        const exDist = Math.hypot(pc.x - level.exit.x, pc.y - level.exit.y);
        if (exDist <= maxR + 10 && exDist < bestDist) {
          best = {
            kind: 'exit',
            id: 'exit',
            obj: level.exit,
            prompt: exitUnlocked
              ? '[E] Enter Unlocked Exit Hatch — Complete Chamber'
              : level.stabilizer && !level.stabilizerActivated
                ? `Activate ${level.stabilizer.label} first`
                : 'Exit Locked — Cancel all destructive ripples first',
          };
        }
      }

      if (!best) {
        const nearLadder = level.ladders.find(
          (l) => Math.abs(player.x - l.x) <= 28 && player.y >= l.y1 - 8 && player.y <= l.y2 + 12
        );
        if (nearLadder) {
          best = {
            kind: 'ladder',
            id: 'ladder',
            obj: nearLadder,
            prompt: player.onLadder
              ? '[W / S] Climb · [A / D] Step onto Deck'
              : '[W / S] Climb Ladder',
          };
        }
      }

      return best;
    }
  }

  GG.InterferometerController = InterferometerController;
})(window);
