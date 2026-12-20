"use strict";

window.FrescoRenderer = (() => {
  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = window.FrescoConfig.WIDTH;
      this.height = window.FrescoConfig.HEIGHT;
      this.lanes = window.FrescoConfig.SORT_LANES;
      this.laneLayout = window.FrescoConfig.SORT_LANE_LAYOUT;
    }

    initialize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.imageSmoothingEnabled = true;
      this.ctx.imageSmoothingQuality = "high";
    }

    roundedRect(x, y, w, h, r, fill, stroke) {
      const ctx = this.ctx;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
    }

    draw(state) {
      const ctx = this.ctx;
      const W = this.width, H = this.height;
      this.drawDome(state);
      this.drawScaffold();
      this.drawCentralWalkway();
      this.drawSortingLanes(state);

      const open = state.sorted === state.settings.parts;
      ctx.save();
      if (open) { ctx.shadowColor = "#e8c058"; ctx.shadowBlur = 24 + Math.sin(state.elapsed * 5) * 7; }
      ctx.fillStyle = open ? "#d4b15d" : "#785843"; ctx.fillRect(870, 194, 54, 75);
      ctx.fillStyle = open ? "#fbf0ca" : "#b99b6f"; ctx.fillRect(879, 203, 36, 66);
      ctx.fillStyle = "#69452d"; ctx.fillRect(908, 235, 4, 4);
      ctx.fillStyle = "#3e2d20"; ctx.font = "bold 12px system-ui"; ctx.textAlign = "center";
      ctx.fillText(open ? "EXIT" : "LOCKED", 897, 187); ctx.restore();

      state.sentries.forEach((guard, index) => this.drawGuard(guard, index));
      this.drawPlayer(state.playerX, state.playerVelocity, state.elapsed);
      if (state.sorted < state.settings.parts) this.drawMosaic(state);
      this.drawMovingMosaics(state);
      this.drawCaliper(state);

      ctx.fillStyle = "rgba(55,38,25,.75)"; ctx.fillRect(24, 28, 180, 36);
      ctx.fillStyle = "#fbf3e5"; ctx.font = "12px system-ui"; ctx.fillText("WORKSHOP NOISE", 34, 43);
      ctx.fillStyle = "#7a6651"; ctx.fillRect(34, 50, 158, 7);
      const noiseIsHigh = state.noise >= window.FrescoConfig.NOISE_WARNING_THRESHOLD;
      const noiseIsExcessive = state.noise >= window.FrescoConfig.NOISE_ALERT_THRESHOLD;
      ctx.fillStyle = noiseIsExcessive ? "#b84738" : noiseIsHigh ? "#d5a548" : "#c29a4e";
      ctx.fillRect(34, 50, 158 * state.noise / 100, 7);
      if (state.noiseWarning) {
        ctx.fillStyle = noiseIsExcessive ? "#ffb45c" : "#f0d4a0";
        ctx.font = "bold 9px system-ui";
        ctx.textAlign = "right";
        ctx.fillText(noiseIsExcessive ? "HEARD!" : "LOUD", 190, 43);
        ctx.textAlign = "left";
      }
      ctx.fillStyle = "#493526"; ctx.font = "bold 15px Georgia"; ctx.fillText(`${state.sorted} / ${state.settings.parts} MOSAICS`, 770, 40);

      if (state.messageTime > 0 && state.message) {
        ctx.fillStyle = "rgba(49,34,24,.88)";
        this.roundedRect(270, 75, 420, 38, 8, ctx.fillStyle, null);
        ctx.fillStyle = "#fff4df"; ctx.font = "bold 15px system-ui"; ctx.textAlign = "center";
        ctx.fillText(state.message, 480, 100); ctx.textAlign = "left";
      }
      for (const p of state.particles) {
        ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (state.state === "paused") {
        ctx.fillStyle = "rgba(35,25,18,.2)"; ctx.fillRect(0, 0, W, H);
      }
    }

    drawDome(state) {
      const ctx = this.ctx, W = this.width, H = this.height;
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#d9b676");
      sky.addColorStop(.38, "#b98b59");
      sky.addColorStop(.72, "#7f5a3e");
      sky.addColorStop(1, "#503521");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.globalAlpha = .92;
      ctx.fillStyle = "#ad7e4d";
      ctx.beginPath();
      ctx.moveTo(0, 190);
      ctx.quadraticCurveTo(480, -80, 960, 190);
      ctx.lineTo(960, 280);
      ctx.lineTo(0, 280);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(91,57,35,.44)";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(0, 190);
      ctx.quadraticCurveTo(480, -80, 960, 190);
      ctx.stroke();

      ctx.lineWidth = 3;
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        const x = 70 + t * 820;
        const apexOffset = Math.abs(t - .5) * 2;
        const yTop = 190 - (1 - apexOffset * apexOffset) * 118;
        ctx.beginPath();
        ctx.moveTo(480, 168);
        ctx.quadraticCurveTo(480 + (x - 480) * .48, yTop - 18, x, 242);
        ctx.stroke();
      }

      ctx.lineWidth = 2;
      for (let y = 72; y < 250; y += 31) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.quadraticCurveTo(480, y - 82 - Math.abs(y - 140) * .24, 960, y);
        ctx.stroke();
      }

      ctx.fillStyle = "#c09a63";
      ctx.beginPath();
      ctx.arc(480, 86, 52, Math.PI, 0);
      ctx.lineTo(532, 86);
      ctx.lineTo(532, 166);
      ctx.lineTo(428, 166);
      ctx.lineTo(428, 86);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#70462f";
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.fillStyle = "#5d7a7a";
      ctx.beginPath();
      ctx.arc(480, 92, 28, Math.PI, 0);
      ctx.lineTo(508, 92);
      ctx.lineTo(508, 165);
      ctx.lineTo(452, 165);
      ctx.lineTo(452, 92);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#d7b66f";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = "rgba(79,64,41,.18)";
      ctx.fillRect(0, 244, W, 86);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = .28;
      ctx.fillStyle = "#f0cf89";
      ctx.beginPath();
      ctx.moveTo(480, 86);
      ctx.lineTo(260, 285);
      ctx.lineTo(352, 285);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(480, 86);
      ctx.lineTo(608, 285);
      ctx.lineTo(700, 285);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.fillStyle = "rgba(239,211,150,.38)";
      for (let i = 0; i < 18; i++) {
        const x = (i * 67 + 31) % W;
        const baseY = 118 + (i * 29) % 145;
        const y = baseY + Math.sin(state.elapsed * .55 + i) * 3;
        ctx.beginPath();
        ctx.arc(x, y, 1 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawScaffold() {
      const ctx = this.ctx, W = this.width;

      ctx.fillStyle = "#4a3020";
      ctx.fillRect(0, 258, W, 20);
      ctx.fillStyle = "#a17749";
      ctx.fillRect(0, 258, W, 5);
      ctx.fillStyle = "#c8a56b";
      ctx.fillRect(0, 263, W, 3);

      ctx.strokeStyle = "#5d3d26";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      for (let x = 28; x < W; x += 118) {
        ctx.beginPath();
        ctx.moveTo(x, 258);
        ctx.lineTo(x - 18, 332);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 90, 258);
        ctx.lineTo(x + 108, 332);
        ctx.stroke();
      }

      ctx.strokeStyle = "rgba(91,55,32,.8)";
      ctx.lineWidth = 5;
      for (let x = 20; x < W; x += 118) {
        ctx.beginPath();
        ctx.moveTo(x - 8, 291);
        ctx.lineTo(x + 101, 318);
        ctx.moveTo(x + 101, 291);
        ctx.lineTo(x - 8, 318);
        ctx.stroke();
      }

      ctx.fillStyle = "#44301f";
      ctx.fillRect(0, 324, W, 16);
      ctx.fillStyle = "#b18a58";
      ctx.fillRect(0, 324, W, 5);

      ctx.fillStyle = "#735038";
      ctx.fillRect(0, 340, W, 200);
      ctx.fillStyle = "#8f6b46";
      ctx.fillRect(0, 340, W, 5);
      ctx.fillStyle = "#3e2a1d";
      ctx.fillRect(0, 527, W, 13);

      ctx.save();
      ctx.globalAlpha = .18;
      ctx.strokeStyle = "#d2b17b";
      ctx.lineWidth = 2;
      for (let y = 352; y < 520; y += 28) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      for (let x = 0; x < W; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 340);
        ctx.lineTo(x + 32, 540);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = "rgba(74,44,28,.12)";
      ctx.beginPath();
      ctx.moveTo(0, 260);
      ctx.lineTo(260, 260);
      ctx.lineTo(115, 540);
      ctx.lineTo(0, 540);
      ctx.closePath();
      ctx.fill();
    }

    drawCentralWalkway() {
      const ctx = this.ctx;

      ctx.fillStyle = "#7e5b3b";
      ctx.fillRect(0, 260, 960, 64);
      ctx.fillStyle = "#a98458";
      ctx.fillRect(0, 260, 960, 7);
      ctx.fillStyle = "#d1b478";
      ctx.fillRect(0, 267, 960, 3);

      ctx.save();
      ctx.globalAlpha = .42;
      ctx.fillStyle = "#4a321f";
      for (let x = 0; x < 960; x += 96) {
        ctx.fillRect(x, 260, 3, 64);
      }
      ctx.restore();

      ctx.fillStyle = "#5a3c27";
      ctx.fillRect(0, 318, 960, 22);
      ctx.fillStyle = "#b18a55";
      ctx.fillRect(0, 318, 960, 5);

      ctx.strokeStyle = "#5b3d27";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(18, 248);
      ctx.lineTo(942, 248);
      ctx.moveTo(18, 276);
      ctx.lineTo(942, 276);
      ctx.stroke();

      ctx.lineWidth = 4;
      for (let x = 18; x <= 942; x += 66) {
        ctx.beginPath();
        ctx.moveTo(x, 248);
        ctx.lineTo(x, 276);
        ctx.stroke();
      }

      ctx.fillStyle = "rgba(46,34,24,.86)";
      ctx.font = "bold 12px system-ui";
      ctx.textAlign = "center";
      ctx.fillText("CENTRAL WALKWAY · SOUND CARRIES", 480, 252);
      ctx.textAlign = "left";
    }

    drawSortingLanes(state) {
      const ctx = this.ctx;
      const layout = this.laneLayout;
      const laneStarts = layout.starts;
      const laneWidth = layout.width;
      const movingIds = new Set(state.movingParts.map((transfer) => transfer.part.id));

      ctx.fillStyle = "#6f5035";
      ctx.fillRect(88, 350, 784, 153);
      ctx.fillStyle = "#9d7650";
      ctx.fillRect(88, 350, 784, 7);

      laneStarts.forEach((x, index) => {
        const lane = this.lanes[index];
        const laneParts = state.sortedParts.filter((part) => part.laneIndex === index);
        const parkedParts = laneParts.filter((part) => !movingIds.has(part.id));
        ctx.save();
        ctx.fillStyle = "rgba(54,37,24,.78)";
        ctx.fillRect(x - 8, layout.laneTop, laneWidth + 16, layout.laneHeight);

        ctx.fillStyle = "rgba(239,220,175,.92)";
        ctx.fillRect(x, 365, laneWidth, 34);
        ctx.strokeStyle = "#68472f";
        ctx.lineWidth = 3;
        ctx.strokeRect(x, 365, laneWidth, 34);

        ctx.fillStyle = "#553827";
        ctx.font = "bold 10px system-ui";
        ctx.textAlign = "center";
        ctx.fillText(`${lane.min}–${lane.max} units · ${laneParts.length}`, x + laneWidth / 2, 387);

        if (laneParts.length === 0) {
          ctx.fillStyle = "rgba(239,220,175,.72)";
          ctx.font = "italic 11px Georgia";
          ctx.fillText("Awaiting mosaics", x + laneWidth / 2, 445);
        } else {
          parkedParts.forEach((part) => {
            const bounds = layout.getTileBounds(index, part.slotIndex, part.width);
            this.drawTile(part, bounds.x, bounds.y, bounds.width, bounds.height, String(part.width));
          });
        }
        ctx.restore();
      });

      ctx.fillStyle = "#4d3422";
      ctx.fillRect(88, 497, 784, 14);
      ctx.fillStyle = "#b99a66";
      ctx.fillRect(88, 497, 784, 4);

      ctx.save();
      ctx.strokeStyle = "rgba(222,194,138,.24)";
      ctx.lineWidth = 2;
      laneStarts.forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(x - 14, 350);
        ctx.lineTo(x - 14, 497);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + laneWidth + 14, 350);
        ctx.lineTo(x + laneWidth + 14, 497);
        ctx.stroke();
      });
      ctx.restore();

      ctx.fillStyle = "rgba(47,32,21,.9)";
      ctx.font = "bold 10px system-ui";
      ctx.textAlign = "center";
      ctx.fillText("WIDTH SORTING LANES", 480, 350);
      ctx.textAlign = "left";
    }

    drawMosaic(state) {
      const part = state.currentPart;
      if (!part || state.movingParts.some((transfer) => transfer.progress < .18)) return;
      const ctx = this.ctx, layout = this.laneLayout, width = part.width * 8, height = part.height;
      const x = layout.sourceX - width / 2, y = layout.sourceY;
      this.drawTile(part, x, y, width, height);
      ctx.fillStyle = "#38291e";
      ctx.font = "bold 13px Georgia";
      ctx.textAlign = "center";
      ctx.fillText(`INCOMING · ${part.width} units`, layout.sourceX, y + height + 18);
      ctx.textAlign = "left";
    }

    drawMovingMosaics(state) {
      const layout = this.laneLayout;
      for (const transfer of state.movingParts) {
        const { part, laneIndex, slotIndex, progress } = transfer;
        if (transfer.delay > 0 || progress === 0) continue;
        const bounds = layout.getTransferBounds(part, laneIndex, slotIndex, progress);
        this.drawTile(part, bounds.x, bounds.y, bounds.width, bounds.height, String(part.width));
      }
    }

    drawTile(part, x, y, width, height, label = "") {
      const ctx = this.ctx;
      const inset = Math.min(4, height * .12, width * .12);
      ctx.save();
      ctx.shadowColor = "rgba(51,37,27,.25)";
      ctx.shadowBlur = height > 24 ? 7 : 2;
      ctx.shadowOffsetY = height > 24 ? 3 : 1;
      this.roundedRect(x, y, width, height, Math.min(4, height * .16), part.base, "#4e3524");
      ctx.restore();
      this.roundedRect(
        x + inset,
        y + inset,
        width - inset * 2,
        height - inset * 2,
        Math.min(3, height * .12),
        part.glaze,
        null
      );
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x + inset, y + inset, width - inset * 2, height - inset * 2, Math.min(3, height * .12));
      ctx.clip();
      ctx.strokeStyle = part.accent;
      ctx.fillStyle = part.accent;
      ctx.lineWidth = Math.max(1, height * .045);
      const centerX = x + width / 2;
      const centerY = y + height / 2;
      if (part.pattern === "vein") {
        ctx.beginPath();
        ctx.moveTo(x + inset, centerY);
        ctx.bezierCurveTo(centerX - width * .18, y + height * .2, centerX + width * .18, y + height * .8, x + width - inset, centerY);
        ctx.stroke();
      } else if (part.pattern === "diamond") {
        ctx.beginPath();
        ctx.moveTo(centerX, y + inset);
        ctx.lineTo(x + width - inset, centerY);
        ctx.lineTo(centerX, y + height - inset);
        ctx.lineTo(x + inset, centerY);
        ctx.closePath();
        ctx.stroke();
      } else if (part.pattern === "cross") {
        ctx.beginPath();
        ctx.moveTo(centerX, y + inset);
        ctx.lineTo(centerX, y + height - inset);
        ctx.moveTo(x + inset, centerY);
        ctx.lineTo(x + width - inset, centerY);
        ctx.stroke();
      } else {
        const radius = Math.max(1, Math.min(width, height) * .16);
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.fill();
        for (let ray = 0; ray < 4; ray++) {
          const angle = ray * Math.PI / 2;
          ctx.beginPath();
          ctx.moveTo(centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius);
          ctx.lineTo(centerX + Math.cos(angle) * radius * 2, centerY + Math.sin(angle) * radius * 2);
          ctx.stroke();
        }
      }
      if (part.wear > 0) {
        const chip = Math.min(width * .08, height * part.wear);
        ctx.fillStyle = part.base;
        ctx.beginPath();
        ctx.moveTo(x + width - chip, y + inset);
        ctx.lineTo(x + width - inset, y + inset);
        ctx.lineTo(x + width - inset, y + inset + chip);
        ctx.closePath();
        ctx.fill();
      }
      if (label) {
        ctx.fillStyle = "#fff4df";
        ctx.font = "bold 9px system-ui";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, centerX, centerY);
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
      }
      ctx.restore();
    }

    drawCaliper(state) {
      const ctx = this.ctx, centerX = 505, jawWidth = state.caliper * 8;
      ctx.strokeStyle = "#6e442a"; ctx.lineWidth = 10; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(centerX - jawWidth / 2, 363); ctx.lineTo(centerX - jawWidth / 2, 424);
      ctx.moveTo(centerX + jawWidth / 2, 363); ctx.lineTo(centerX + jawWidth / 2, 424);
      ctx.moveTo(centerX - jawWidth / 2, 420); ctx.lineTo(centerX + jawWidth / 2, 420); ctx.stroke();
      ctx.fillStyle = "#593b28"; ctx.font = "12px system-ui"; ctx.textAlign = "center";
      ctx.fillText(`CALIPER  ${state.caliper}`, centerX, 450); ctx.textAlign = "left";
      if (state.dry > 0 && state.state === "playing") {
        ctx.fillStyle = "rgba(166,63,50,.9)"; ctx.font = "bold 13px system-ui"; ctx.textAlign = "center";
        ctx.fillText(`DRYING ${state.dry.toFixed(1)}s`, centerX, 472); ctx.textAlign = "left";
      }
    }

    drawGuard(guard, index) {
      const ctx = this.ctx;
      const alertPulse = guard.alert > 0 ? .5 + .5 * Math.sin(guard.phase * 9) : 0;
      const stride = Math.sin(guard.phase * 5) * 2.5;
      const bob = Math.abs(stride) * .5;
      const shake = guard.alert > 0 ? Math.sin(guard.phase * 22) * alertPulse * 1.5 : 0;
      const x = guard.x + shake, y = 232 + index * 3 - bob;
      ctx.save();
      if (guard.alert > 0) {
        ctx.globalAlpha = .2 + alertPulse * .22;
        ctx.strokeStyle = "#ffb45c";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y - 7, 18 + alertPulse * 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.shadowColor = "#ff5b43";
        ctx.shadowBlur = 5 + alertPulse * 10;
      }
      ctx.translate(x, y);
      ctx.fillStyle = guard.alert > 0 ? alertPulse > .5 ? "#b84738" : "#8f3028" : "#49616a";
      ctx.beginPath(); ctx.arc(0, -13, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#d4b28a"; ctx.fillRect(-8, -4, 16, 21);
      ctx.fillStyle = "#493327";
      ctx.fillRect(-8 + stride, 17, 6, 12);
      ctx.fillRect(2 - stride, 17, 6, 12);
      ctx.fillStyle = "#ddc386"; ctx.fillRect(-9, -17, 18, 5);
      if (guard.alert > 0) {
        ctx.fillStyle = "#a63f32";
        ctx.font = `bold ${16 + alertPulse * 4}px Georgia`;
        ctx.textAlign = "center";
        ctx.fillText("!", 0, -31 - Math.sin(guard.phase * 8) * 2);
      }
      ctx.restore();
    }

    drawPlayer(playerX, velocity = 0, elapsed = 0) {
      const ctx = this.ctx;
      const bob = Math.abs(velocity) > 8 ? Math.sin(elapsed * 10) * 2 : 0;
      ctx.save(); ctx.translate(playerX, 235 + bob);
      ctx.fillStyle = "#b95742"; ctx.beginPath(); ctx.arc(0, -12, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#385d5b"; ctx.fillRect(-8, -3, 16, 24);
      ctx.fillStyle = "#5b3928"; ctx.fillRect(-7, 21, 6, 11); ctx.fillRect(2, 21, 6, 11);
      ctx.fillStyle = "#e0bd79"; ctx.fillRect(-10, -5, 20, 3); ctx.restore();
    }
  }

  return { Renderer };
})();
