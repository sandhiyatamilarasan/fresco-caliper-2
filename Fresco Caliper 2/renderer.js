"use strict";

window.FrescoRenderer = (() => {
  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = window.FrescoConfig.WIDTH;
      this.height = window.FrescoConfig.HEIGHT;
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
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#eee5d3"); sky.addColorStop(.64, "#dfd0b6"); sky.addColorStop(1, "#c8ad83");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

      ctx.save(); ctx.globalAlpha = .26;
      for (let row = 0; row < 7; row++) {
        for (let col = -1; col < 15; col++) {
          const x = col * 78 + (row % 2) * 39, y = 44 + row * 53;
          ctx.fillStyle = ["#ae7252", "#c49b58", "#79908a", "#b8aa85"][(row + col + 20) % 4];
          ctx.fillRect(x, y, 72, 47);
          ctx.strokeStyle = "rgba(89,62,42,.35)"; ctx.lineWidth = 2; ctx.strokeRect(x, y, 72, 47);
        }
      }
      ctx.restore();

      ctx.fillStyle = "rgba(72,49,32,.16)"; ctx.fillRect(0, 200, W, 9);
      ctx.fillStyle = "#79583c"; ctx.fillRect(0, 270, W, 22);
      ctx.fillStyle = "#a37b52"; ctx.fillRect(0, 270, W, 5);
      ctx.strokeStyle = "rgba(49,31,20,.38)"; ctx.lineWidth = 3;
      for (let x = 28; x < W; x += 95) {
        ctx.beginPath(); ctx.moveTo(x, 270); ctx.lineTo(x, 243); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(20, 245); ctx.lineTo(940, 245); ctx.stroke();
      ctx.fillStyle = "#593b28"; ctx.fillRect(0, 292, W, 11);
      for (let x = 0; x < W; x += 66) {
        ctx.fillStyle = x % 132 ? "#a77a4f" : "#b88e61"; ctx.fillRect(x, 303, 64, 18);
        ctx.strokeStyle = "rgba(55,36,23,.32)"; ctx.strokeRect(x, 303, 64, 18);
      }
      ctx.fillStyle = "rgba(66,43,27,.25)"; ctx.fillRect(0, 322, W, 3);

      const open = state.sorted === state.settings.parts;
      ctx.save();
      if (open) { ctx.shadowColor = "#e8c058"; ctx.shadowBlur = 24 + Math.sin(state.elapsed * 5) * 7; }
      ctx.fillStyle = open ? "#d4b15d" : "#785843"; ctx.fillRect(870, 194, 54, 75);
      ctx.fillStyle = open ? "#fbf0ca" : "#b99b6f"; ctx.fillRect(879, 203, 36, 66);
      ctx.fillStyle = "#69452d"; ctx.fillRect(908, 235, 4, 4);
      ctx.fillStyle = "#3e2d20"; ctx.font = "bold 12px system-ui"; ctx.textAlign = "center";
      ctx.fillText(open ? "EXIT" : "LOCKED", 897, 187); ctx.restore();

      ctx.fillStyle = "rgba(46,34,24,.76)"; ctx.font = "bold 13px system-ui";
      ctx.fillText("CENTRAL WALKWAY · SOUND CARRIES", 20, 226);

      state.sentries.forEach((guard, index) => this.drawGuard(guard, index));
      this.drawPlayer(state.playerX);
      if (state.sorted < state.settings.parts) this.drawMosaic(state);
      this.drawCaliper(state);

      ctx.fillStyle = "rgba(55,38,25,.75)"; ctx.fillRect(24, 28, 180, 36);
      ctx.fillStyle = "#fbf3e5"; ctx.font = "12px system-ui"; ctx.fillText("WORKSHOP NOISE", 34, 43);
      ctx.fillStyle = "#7a6651"; ctx.fillRect(34, 50, 158, 7);
      ctx.fillStyle = state.noise > 60 ? "#b84738" : "#c29a4e"; ctx.fillRect(34, 50, 158 * state.noise / 100, 7);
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

    drawMosaic(state) {
      const ctx = this.ctx, x = 190, y = 338, width = 32 + state.currentTarget * 4.2;
      ctx.save(); ctx.shadowColor = "rgba(51,37,27,.25)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
      this.roundedRect(x, y, width, 40, 4, "#b95742", "#763c2e"); ctx.restore();
      this.roundedRect(x + 5, y + 5, width - 10, 30, 2, "#c77b57", null);
      ctx.fillStyle = "rgba(255,231,188,.6)";
      for (let i = 1; i < 4; i++) ctx.fillRect(x + i * width / 4, y + 7, 2, 26);
      ctx.fillStyle = "#38291e"; ctx.font = "bold 15px Georgia"; ctx.textAlign = "center";
      ctx.fillText(`${state.currentTarget} units`, x + width / 2, y + 63); ctx.textAlign = "left";
    }

    drawCaliper(state) {
      const ctx = this.ctx, centerX = 505, jawWidth = 55 + (state.caliper - 8) * 8;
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
      const ctx = this.ctx, x = guard.x, y = 232 + index * 3;
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = guard.alert > 0 ? "#a13d30" : "#49616a";
      ctx.beginPath(); ctx.arc(0, -13, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#d4b28a"; ctx.fillRect(-8, -4, 16, 21);
      ctx.fillStyle = "#493327"; ctx.fillRect(-8, 17, 6, 12); ctx.fillRect(2, 17, 6, 12);
      ctx.fillStyle = "#ddc386"; ctx.fillRect(-9, -17, 18, 5);
      if (guard.alert > 0) {
        ctx.fillStyle = "#a63f32"; ctx.font = "bold 18px Georgia"; ctx.textAlign = "center";
        ctx.fillText("!", 0, -31);
      }
      ctx.restore();
    }

    drawPlayer(playerX) {
      const ctx = this.ctx;
      ctx.save(); ctx.translate(playerX, 235);
      ctx.fillStyle = "#b95742"; ctx.beginPath(); ctx.arc(0, -12, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#385d5b"; ctx.fillRect(-8, -3, 16, 24);
      ctx.fillStyle = "#5b3928"; ctx.fillRect(-7, 21, 6, 11); ctx.fillRect(2, 21, 6, 11);
      ctx.fillStyle = "#e0bd79"; ctx.fillRect(-10, -5, 20, 3); ctx.restore();
    }
  }

  return { Renderer };
})();
