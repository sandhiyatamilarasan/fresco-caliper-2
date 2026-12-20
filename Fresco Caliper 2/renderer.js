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
      this.drawScaffold(state);
      this.drawCentralWalkway(state);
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
      if (state.level === 2) this.drawLevelTwoMosaics(state);
      else if (state.sorted < state.settings.parts) this.drawMosaic(state);
      this.drawLevelTwoTargets(state);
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
      const beginner = state.level === 1;
      const levelTwo = state.level === 2;
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, beginner ? "#e5d7b3" : levelTwo ? "#c7b99b" : "#d9b676");
      sky.addColorStop(.38, beginner ? "#cbb88f" : levelTwo ? "#a9916c" : "#b98b59");
      sky.addColorStop(.72, beginner ? "#9b8060" : levelTwo ? "#715943" : "#7f5a3e");
      sky.addColorStop(1, beginner ? "#6a503b" : levelTwo ? "#443629" : "#503521");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.globalAlpha = beginner ? .84 : .92;
      ctx.fillStyle = beginner ? "#c6aa79" : levelTwo ? "#957448" : "#ad7e4d";
      ctx.beginPath();
      ctx.moveTo(0, 190);
      ctx.quadraticCurveTo(480, -80, 960, 190);
      ctx.lineTo(960, 280);
      ctx.lineTo(0, 280);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = beginner ? "rgba(104,78,49,.28)" : levelTwo ? "rgba(58,43,29,.62)" : "rgba(91,57,35,.44)";
      ctx.lineWidth = beginner ? 7 : levelTwo ? 12 : 10;
      ctx.beginPath();
      ctx.moveTo(0, 190);
      ctx.quadraticCurveTo(480, -80, 960, 190);
      ctx.stroke();

      ctx.strokeStyle = beginner ? "rgba(116,88,57,.48)" : levelTwo ? "rgba(67,48,31,.7)" : "rgba(91,57,35,.44)";
      ctx.lineWidth = beginner ? 2 : 3;
      const ribCount = beginner ? 8 : levelTwo ? 15 : 12;
      for (let i = 0; i <= ribCount; i++) {
        const t = i / ribCount;
        const x = 70 + t * 820;
        const apexOffset = Math.abs(t - .5) * 2;
        const yTop = 190 - (1 - apexOffset * apexOffset) * 118;
        ctx.beginPath();
        ctx.moveTo(480, 168);
        ctx.quadraticCurveTo(480 + (x - 480) * .48, yTop - 18, x, 242);
        ctx.stroke();
      }

      ctx.lineWidth = beginner ? 1 : 2;
      for (let y = 72; y < 250; y += beginner ? 44 : levelTwo ? 25 : 31) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.quadraticCurveTo(480, y - 82 - Math.abs(y - 140) * .24, 960, y);
        ctx.stroke();
      }

      ctx.fillStyle = beginner ? "#d4bd91" : levelTwo ? "#b49a6c" : "#c09a63";
      ctx.beginPath();
      ctx.arc(480, 86, 52, Math.PI, 0);
      ctx.lineTo(532, 86);
      ctx.lineTo(532, 166);
      ctx.lineTo(428, 166);
      ctx.lineTo(428, 86);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = beginner ? "#8d704b" : levelTwo ? "#5d432c" : "#70462f";
      ctx.lineWidth = beginner ? 4 : 5;
      ctx.stroke();

      ctx.fillStyle = beginner ? "#829c91" : levelTwo ? "#536e70" : "#5d7a7a";
      ctx.beginPath();
      ctx.arc(480, 92, 28, Math.PI, 0);
      ctx.lineTo(508, 92);
      ctx.lineTo(508, 165);
      ctx.lineTo(452, 165);
      ctx.lineTo(452, 92);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = beginner ? "#ead7ad" : levelTwo ? "#d3b775" : "#d7b66f";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = beginner ? "rgba(93,78,56,.12)" : levelTwo ? "rgba(50,39,28,.26)" : "rgba(79,64,41,.18)";
      ctx.fillRect(0, 244, W, 86);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = beginner ? .18 : .28;
      ctx.fillStyle = beginner ? "#f5e1b5" : "#f0cf89";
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
      ctx.fillStyle = beginner ? "rgba(239,223,182,.24)" : "rgba(239,211,150,.38)";
      const moteCount = beginner ? 10 : 18;
      for (let i = 0; i < moteCount; i++) {
        const x = (i * 67 + 31) % W;
        const baseY = 118 + (i * 29) % 145;
        const y = baseY + Math.sin(state.elapsed * .55 + i) * 3;
        ctx.beginPath();
        ctx.arc(x, y, 1 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawScaffold(state) {
      const ctx = this.ctx, W = this.width;
      const beginner = state.level === 1;
      const levelTwo = state.level === 2;
      const supportSpacing = beginner ? 150 : 118;

      ctx.fillStyle = beginner ? "#644a32" : "#4a3020";
      ctx.fillRect(0, 258, W, 20);
      ctx.fillStyle = beginner ? "#b89462" : "#a17749";
      ctx.fillRect(0, 258, W, 5);
      ctx.fillStyle = beginner ? "#d7c08f" : "#c8a56b";
      ctx.fillRect(0, 263, W, 3);

      ctx.strokeStyle = beginner ? "#795b3b" : "#5d3d26";
      ctx.lineWidth = beginner ? 8 : 10;
      ctx.lineCap = "round";
      for (let x = 28; x < W; x += supportSpacing) {
        ctx.beginPath();
        ctx.moveTo(x, 258);
        ctx.lineTo(x - 18, 332);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 90, 258);
        ctx.lineTo(x + 108, 332);
        ctx.stroke();
      }

      ctx.strokeStyle = beginner ? "rgba(111,79,48,.58)" : "rgba(91,55,32,.8)";
      ctx.lineWidth = beginner ? 3 : 5;
      for (let x = 20; x < W; x += supportSpacing) {
        ctx.beginPath();
        ctx.moveTo(x - 8, 291);
        ctx.lineTo(x + 101, 318);
        if (!beginner) {
          ctx.moveTo(x + 101, 291);
          ctx.lineTo(x - 8, 318);
        }
        ctx.stroke();
      }

      if (levelTwo) {
        ctx.fillStyle = "#493727";
        ctx.fillRect(0, 226, W, 7);
        ctx.fillStyle = "#bd9b64";
        ctx.fillRect(0, 226, W, 2);
        ctx.strokeStyle = "rgba(64,46,31,.85)";
        ctx.lineWidth = 3;
        for (let x = 34; x < W; x += 96) {
          ctx.beginPath();
          ctx.moveTo(x, 233);
          ctx.lineTo(x + 48, 258);
          ctx.lineTo(x + 96, 233);
          ctx.stroke();
        }
      }

      ctx.fillStyle = beginner ? "#5d432e" : "#44301f";
      ctx.fillRect(0, 324, W, 16);
      ctx.fillStyle = beginner ? "#c4a372" : "#b18a58";
      ctx.fillRect(0, 324, W, 5);

      ctx.fillStyle = beginner ? "#907354" : "#735038";
      ctx.fillRect(0, 340, W, 200);
      ctx.fillStyle = beginner ? "#b09169" : "#8f6b46";
      ctx.fillRect(0, 340, W, 5);
      ctx.fillStyle = beginner ? "#65503b" : "#3e2a1d";
      ctx.fillRect(0, 527, W, 13);

      ctx.save();
      ctx.globalAlpha = beginner ? .1 : .18;
      ctx.strokeStyle = beginner ? "#ead5ad" : "#d2b17b";
      ctx.lineWidth = beginner ? 1 : 2;
      for (let y = 352; y < 520; y += beginner ? 42 : 28) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      for (let x = 0; x < W; x += beginner ? 96 : 64) {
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

    drawCentralWalkway(state) {
      const ctx = this.ctx;
      const beginner = state.level === 1;
      const levelTwo = state.level === 2;

      ctx.fillStyle = beginner ? "#94734d" : "#7e5b3b";
      ctx.fillRect(0, 260, 960, 64);
      ctx.fillStyle = beginner ? "#b89a6d" : "#a98458";
      ctx.fillRect(0, 260, 960, 7);
      ctx.fillStyle = beginner ? "#dfc89b" : "#d1b478";
      ctx.fillRect(0, 267, 960, 3);

      ctx.save();
      ctx.globalAlpha = .42;
      ctx.fillStyle = "#4a321f";
      for (let x = 0; x < 960; x += 96) {
        ctx.fillRect(x, 260, 3, 64);
      }
      ctx.restore();

      ctx.fillStyle = beginner ? "#70563a" : "#5a3c27";
      ctx.fillRect(0, 318, 960, 22);
      ctx.fillStyle = beginner ? "#c7a879" : "#b18a55";
      ctx.fillRect(0, 318, 960, 5);

      ctx.strokeStyle = beginner ? "#765b3d" : "#5b3d27";
      ctx.lineWidth = beginner ? 4 : 5;
      ctx.beginPath();
      ctx.moveTo(18, 248);
      ctx.lineTo(942, 248);
      ctx.moveTo(18, 276);
      ctx.lineTo(942, 276);
      ctx.stroke();

      ctx.lineWidth = 4;
      for (let x = 18; x <= 942; x += beginner ? 84 : 66) {
        ctx.beginPath();
        ctx.moveTo(x, 248);
        ctx.lineTo(x, 276);
        ctx.stroke();
      }

      ctx.fillStyle = beginner ? "rgba(53,42,29,.72)" : "rgba(46,34,24,.86)";
      ctx.font = beginner ? "bold 11px system-ui" : "bold 12px system-ui";
      ctx.textAlign = "center";
      ctx.fillText(
        beginner ? "SENTRY WALKWAY · KEEP QUIET" : levelTwo ? "DUAL SENTRIES · WATCH THE WALKWAY" : "CENTRAL WALKWAY · SOUND CARRIES",
        480,
        252
      );
      ctx.textAlign = "left";
    }

    drawSortingLanes(state) {
      const ctx = this.ctx;
      const layout = this.laneLayout;
      const laneStarts = layout.starts;
      const laneWidth = layout.width;
      const beginner = state.level === 1;
      const levelTwo = state.level === 2;
      const beginnerLaneColors = [
        { header: "#d8b7a5", body: "#ead9cb", border: "#8e6454" },
        { header: "#e1ca91", body: "#eee3c5", border: "#947a45" },
        { header: "#a9c5c2", body: "#d7e5df", border: "#557b76" },
        { header: "#b8c5a1", body: "#dfe5d1", border: "#68794f" }
      ];
      const movingIds = new Set(state.movingParts.map((transfer) => transfer.part.id));

      ctx.fillStyle = beginner ? "#a9875e" : "#6f5035";
      ctx.fillRect(88, 350, 784, 153);
      ctx.fillStyle = beginner ? "#c4a779" : "#9d7650";
      ctx.fillRect(88, 350, 784, 7);

      laneStarts.forEach((x, index) => {
        const lane = this.lanes[index];
        const laneParts = state.sortedParts.filter((part) => part.laneIndex === index);
        const parkedParts = laneParts.filter((part) => !movingIds.has(part.id));
        const laneColors = beginnerLaneColors[index];
        ctx.save();
        ctx.fillStyle = beginner ? laneColors.body : "rgba(54,37,24,.78)";
        ctx.fillRect(x - 8, layout.laneTop, laneWidth + 16, layout.laneHeight);

        ctx.fillStyle = beginner ? laneColors.header : "rgba(239,220,175,.92)";
        ctx.fillRect(x, 365, laneWidth, 34);
        ctx.strokeStyle = beginner ? laneColors.border : "#68472f";
        ctx.lineWidth = beginner ? 2 : 3;
        ctx.strokeRect(x, 365, laneWidth, 34);

        if (levelTwo) {
          ctx.save();
          ctx.strokeStyle = "rgba(228,211,172,.38)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + laneWidth / 2, 399);
          ctx.lineTo(x + laneWidth / 2, 497);
          for (let row = 1; row < layout.rows; row++) {
            const dividerY = layout.firstTileY + (layout.rows - row) * layout.rowStep - 1;
            ctx.moveTo(x, dividerY);
            ctx.lineTo(x + laneWidth, dividerY);
          }
          ctx.stroke();
          ctx.fillStyle = "#553827";
          ctx.font = "bold 8px system-ui";
          ctx.textAlign = "center";
          ctx.fillText("A", x + laneWidth / 2 - layout.columnStep / 2, 394);
          ctx.fillText("B", x + laneWidth / 2 + layout.columnStep / 2, 394);
          ctx.restore();
        }

        ctx.fillStyle = beginner ? "#3f352a" : "#553827";
        ctx.textAlign = "center";
        ctx.font = beginner ? "bold 11px system-ui" : levelTwo ? "bold 9px system-ui" : "bold 10px system-ui";
        ctx.fillText(
          beginner
            ? `${lane.min}–${lane.max} units (${laneParts.length})`
            : `${lane.min}–${lane.max} units · ${laneParts.length}`,
          x + laneWidth / 2,
          levelTwo ? 378 : 387
        );

        if (laneParts.length === 0) {
          ctx.fillStyle = beginner ? "rgba(66,57,44,.68)" : "rgba(239,220,175,.72)";
          ctx.font = beginner ? "bold 11px system-ui" : "italic 11px Georgia";
          ctx.fillText(beginner ? "READY FOR TILE" : "Awaiting mosaics", x + laneWidth / 2, 445);
        } else {
          parkedParts.forEach((part) => {
            const bounds = layout.getTileBounds(index, part.slotIndex, part.width);
            this.drawTile(part, bounds.x, bounds.y, bounds.width, bounds.height, String(part.width));
          });
        }
        ctx.restore();
      });

      ctx.fillStyle = beginner ? "#70583e" : "#4d3422";
      ctx.fillRect(88, 497, 784, 14);
      ctx.fillStyle = beginner ? "#c9ad7e" : "#b99a66";
      ctx.fillRect(88, 497, 784, 4);

      ctx.save();
      ctx.strokeStyle = beginner ? "rgba(104,78,50,.24)" : "rgba(222,194,138,.24)";
      ctx.lineWidth = beginner ? 1 : 2;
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

      ctx.fillStyle = beginner ? "rgba(55,43,29,.82)" : "rgba(47,32,21,.9)";
      ctx.font = beginner ? "bold 11px system-ui" : "bold 10px system-ui";
      ctx.textAlign = "center";
      ctx.fillText(beginner ? "MATCH THE INCOMING WIDTH" : "WIDTH SORTING LANES", 480, 350);
      ctx.textAlign = "left";
    }

    drawMosaic(state) {
      const part = state.currentPart;
      if (!part || state.movingParts.some((transfer) => transfer.progress < .18)) return;
      const ctx = this.ctx, layout = this.laneLayout, width = part.width * 8, height = part.height;
      const x = layout.sourceX - width / 2, y = layout.sourceY;
      this.drawTile(part, x, y, width, height);
      ctx.fillStyle = "#38291e";
      ctx.font = state.level === 1 ? "bold 13px system-ui" : "bold 13px Georgia";
      ctx.textAlign = "center";
      ctx.fillText(state.level === 1
        ? `MATCH THIS WIDTH · ${part.width} units`
        : `INCOMING · ${part.width} units`, layout.sourceX, y + height + 18);
      ctx.textAlign = "left";
    }

    drawLevelTwoMosaics(state) {
      const ctx = this.ctx, layout = this.laneLayout;
      state.activeParts.forEach((part, splitLane) => {
        if (!part || state.movingParts.some((transfer) => transfer.part.splitLane === splitLane && transfer.progress < .18)) return;
        const sourceX = layout.sourceX + (splitLane === 0 ? -90 : 90);
        const width = part.width * 8;
        const x = sourceX - width / 2;
        const y = layout.sourceY;
        this.drawTile(part, x, y, width, part.height);
        ctx.fillStyle = "#38291e";
        ctx.font = "bold 11px system-ui";
        ctx.textAlign = "center";
        ctx.fillText(`SPLIT ${splitLane === 0 ? "A" : "B"} · ${part.width} units`, sourceX, y + part.height + 16);
      });
      ctx.textAlign = "left";
    }

    drawLevelTwoTargets(state) {
      if (state.level !== 2 || state.sorted >= state.settings.parts) return;
      const ctx = this.ctx;
      const targets = [
        { label: "SPLIT A", part: state.activeParts[0], splitLane: 0, x: 700, fill: "#f0dfbb", border: "#8b633d" },
        { label: "SPLIT B", part: state.activeParts[1], splitLane: 1, x: 812, fill: "#d8e1d6", border: "#58716a" }
      ];

      ctx.save();
      for (const target of targets) {
        const selected = target.splitLane === state.activeSplitLane;
        this.roundedRect(target.x, 86, 104, 76, 6, selected ? "#f2dfb6" : target.fill, selected ? "#9d4f32" : target.border);
        ctx.fillStyle = "#493a2a";
        ctx.font = "bold 9px system-ui";
        ctx.textAlign = "center";
        ctx.fillText(selected ? `${target.label} · SELECTED` : target.label, target.x + 52, 102);
        if (!target.part) {
          ctx.font = "11px system-ui";
          ctx.fillText("QUEUE COMPLETE", target.x + 52, 130);
          continue;
        }

        const lane = this.lanes.find((candidate) =>
          target.part.width >= candidate.min && target.part.width <= candidate.max
        );
        ctx.font = "bold 17px Georgia";
        ctx.fillText(`${target.part.width} units`, target.x + 52, 125);
        ctx.font = "10px system-ui";
        ctx.fillText(lane ? `Target lane ${lane.min}–${lane.max}` : "No matching lane", target.x + 52, 146);
        const remaining = Math.ceil(state.splitPlasterTimers[target.splitLane]);
        ctx.font = "bold 9px system-ui";
        ctx.fillText(`Plaster ${remaining}s`, target.x + 52, 158);
      }
      ctx.restore();
    }

    drawMovingMosaics(state) {
      const layout = this.laneLayout;
      for (const transfer of state.movingParts) {
        const { part, laneIndex, slotIndex, progress } = transfer;
        if (transfer.delay > 0 || progress === 0) continue;
        const bounds = layout.getTransferBounds(part, laneIndex, slotIndex, progress, transfer.sourceX);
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
