"use strict";

window.FrescoUI = (() => {
  const $ = (id) => document.getElementById(id);

  class UIController {
    constructor() {
      this.overlay = $("overlay");
      this.title = $("overlay-title");
      this.eyebrow = $("overlay-eyebrow");
      this.lead = $("overlay-lead");
      this.instructions = $("instructions");
      this.summary = $("summary");
      this.primary = $("primary");
      this.secondary = $("secondary");
      this.score = $("score");
      this.best = $("best");
      this.time = $("time");
      this.level = $("level");
      this.parts = $("parts");
      this.alerts = $("alerts");
      this.width = $("width");
      this.widthValue = $("width-value");
      this.caliperMinus = $("caliper-minus");
      this.caliperPlus = $("caliper-plus");
      this.lock = $("lock");
      this.pause = $("pause");
      this.hint = $("hint");
      this.moveLeft = $("move-left");
      this.moveRight = $("move-right");
      this.exit = $("exit");
    }

    sync(state) {
      this.level.textContent = String(state.level);
      this.score.textContent = String(state.score);
      this.best.textContent = String(state.best);
      this.time.textContent = `${Math.ceil(state.timeLeft)}s`;
      this.parts.textContent = `${state.sorted} / ${state.settings.parts}`;
      this.alerts.textContent = String(state.alerts);
      this.width.value = String(state.caliper);
      this.widthValue.textContent = `${state.caliper} units`;
      this.width.setAttribute("aria-valuetext", `${state.caliper} units`);
      if (this.caliperMinus) this.caliperMinus.disabled = state.state !== "playing" || state.caliper <= 8 || state.dry > 0;
      if (this.caliperPlus) this.caliperPlus.disabled = state.state !== "playing" || state.caliper >= 20 || state.dry > 0;
      this.lock.disabled = state.state !== "playing" || state.sorted >= state.settings.parts;
      this.pause.disabled = !["playing", "paused"].includes(state.state);
      this.pause.textContent = state.state === "paused" ? "Resume" : "Pause";
      if (this.exit) this.exit.disabled = state.state !== "playing" || state.sorted < state.settings.parts || state.exiting;
    }
  }

  return { UIController };
})();
