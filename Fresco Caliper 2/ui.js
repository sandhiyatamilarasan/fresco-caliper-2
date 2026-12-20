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
      this.levelSelect = $("level-select");
      this.levelOne = $("level-one");
      this.levelTwo = $("level-two");
      this.levelOneStatus = $("level-one-status");
      this.levelTwoStatus = $("level-two-status");
      this.level1Guide = $("level1-guide");
      this.score = $("score");
      this.best = $("best");
      this.time = $("time");
      this.plasterTime = $("plaster-time");
      this.plasterLabel = this.plasterTime.parentElement.querySelector("span");
      this.level = $("level");
      this.accuracy = $("accuracy");
      this.parts = $("parts");
      this.alerts = $("alerts");
      this.noiseWarning = $("noise-warning");
      this.width = $("width");
      this.widthValue = $("width-value");
      this.measurementStatus = $("measurement-status");
      this.measurementFeedback = $("measurement-feedback");
      this.measurementDetails = $("measurement-details");
      this.measurementResult = $("measurement-result");
      this.caliperMinus = $("caliper-minus");
      this.caliperPlus = $("caliper-plus");
      this.lock = $("lock");
      this.splitSelector = $("split-selector");
      this.splitA = $("split-a");
      this.splitB = $("split-b");
      this.splitATarget = $("split-a-target");
      this.splitBTarget = $("split-b-target");
      this.restart = $("restart");
      this.pause = $("pause");
      this.soundToggle = $("sound-toggle");
      this.hint = $("hint");
      this.moveLeft = $("move-left");
      this.moveRight = $("move-right");
      this.exit = $("exit");
    }

    setSoundMuted(muted) {
      this.soundToggle.textContent = muted ? "Sound: Off" : "Sound: On";
      this.soundToggle.setAttribute("aria-label", muted ? "Unmute game sound" : "Mute game sound");
      this.soundToggle.setAttribute("aria-pressed", String(muted));
    }

    setLevelSelection(unlockedLevel, selectedLevel) {
      this.level1Guide.hidden = selectedLevel !== 1;
      const levels = [
        { number: 1, button: this.levelOne, status: this.levelOneStatus },
        { number: 2, button: this.levelTwo, status: this.levelTwoStatus }
      ];
      for (const level of levels) {
        const unlocked = level.number <= unlockedLevel;
        level.button.disabled = !unlocked;
        level.button.setAttribute("aria-pressed", String(level.number === selectedLevel));
        level.button.setAttribute("aria-label", `Level ${level.number}, ${unlocked ? "unlocked" : "locked"}`);
        level.status.textContent = unlocked ? "Unlocked" : "Locked";
      }
    }

    sync(state) {
      this.level.textContent = `${state.level} / ${state.lastLevel}`;
      this.score.textContent = String(state.score);
      this.best.textContent = String(state.best);
      this.time.textContent = `${Math.ceil(state.timeLeft)}s`;
      const activeSplitName = state.level === 2 ? ` ${state.activeSplitLane === 0 ? "A" : "B"}` : "";
      this.plasterLabel.textContent = `Plaster${activeSplitName}`;
      if (state.plasterTimeLeft === null) {
        this.plasterTime.textContent = "—";
        this.plasterTime.setAttribute("aria-label", `No active${activeSplitName ? ` Split${activeSplitName}` : ""} plaster timer`);
        this.plasterTime.parentElement.dataset.urgent = "false";
      } else {
        const remaining = Math.ceil(state.plasterTimeLeft);
        this.plasterTime.textContent = `${remaining}s`;
        this.plasterTime.setAttribute("aria-label", `${activeSplitName ? `Split${activeSplitName} ` : ""}plaster drying in ${remaining} seconds`);
        this.plasterTime.parentElement.dataset.urgent = state.plasterTimeLeft <= 3 ? "true" : "false";
      }
      const accuracy = state.sortAttempts
        ? Math.round((state.sorted / state.sortAttempts) * 100)
        : null;
      this.accuracy.textContent = accuracy === null ? "—" : `${accuracy}%`;
      this.accuracy.setAttribute(
        "aria-label",
        accuracy === null
          ? "Sorting accuracy: no attempts yet"
          : `Sorting accuracy: ${accuracy} percent, ${state.sorted} correct out of ${state.sortAttempts} attempts this level`
      );
      this.parts.textContent = `${state.sorted} / ${state.settings.parts}`;
      this.alerts.textContent = String(state.alerts);
      this.noiseWarning.hidden = !state.noiseWarning;
      if (this.noiseWarning.textContent !== state.noiseWarning) {
        this.noiseWarning.textContent = state.noiseWarning;
      }
      this.width.value = String(state.caliper);
      this.widthValue.textContent = `${state.caliper} units`;
      this.width.setAttribute("aria-valuetext", `${state.caliper} units`);
      const isSplitLevel = state.level === 2;
      this.splitSelector.hidden = !isSplitLevel || state.sorted >= state.settings.parts
        || !["playing", "paused"].includes(state.state);
      if (isSplitLevel) {
        const splitControls = [
          { index: 0, name: "A", button: this.splitA, target: this.splitATarget },
          { index: 1, name: "B", button: this.splitB, target: this.splitBTarget }
        ];
        for (const split of splitControls) {
          const part = state.activeParts[split.index];
          split.button.disabled = state.state !== "playing" || !part;
          split.button.setAttribute("aria-pressed", String(split.index === state.activeSplitLane));
          split.button.setAttribute(
            "aria-label",
            part
              ? `Select Split ${split.name}, target ${part.width} units, caliper set to ${state.splitCalipers[split.index]} units`
              : `Split ${split.name} complete`
          );
          split.target.textContent = part
            ? `Target ${part.width} · Set ${state.splitCalipers[split.index]}`
            : "Complete";
        }
      }
      const difference = state.caliper - state.currentTarget;
      const distance = Math.abs(difference);
      const minimum = Math.max(state.minCaliper, state.currentTarget - state.tolerance);
      const maximum = Math.min(state.maxCaliper, state.currentTarget + state.tolerance);
      const withinTolerance = state.caliper >= minimum && state.caliper <= maximum;
      const direction = difference === 0 ? "" : difference > 0 ? " too wide" : " too narrow";
      const adjustment = state.caliper < minimum ? minimum - state.caliper : maximum - state.caliper;
      const measurement = withinTolerance
        ? `Within tolerance (±${state.tolerance} units) — ready to sort.`
        : `Outside tolerance — adjust ${Math.abs(adjustment)} unit${Math.abs(adjustment) === 1 ? "" : "s"} ${adjustment > 0 ? "wider" : "narrower"}.`;
      this.measurementFeedback.textContent = measurement;
      const targetName = state.level === 2 ? `Split ${state.activeSplitLane === 0 ? "A" : "B"} target` : "Incoming mosaic";
      this.measurementDetails.textContent = `${targetName}: ${state.currentTarget} units · Caliper: ${state.caliper} units · Difference: ${distance} units${direction} · Acceptable: ${minimum}–${maximum} units`;
      this.measurementStatus.dataset.state = withinTolerance ? "correct" : "incorrect";
      this.measurementResult.hidden = !state.measurementResult;
      this.measurementResult.textContent = state.measurementResult;
      this.measurementResult.dataset.result = state.measurementResult
        ? state.measurementResult.startsWith("Correct") ? "correct" : "incorrect"
        : "";
      this.width.disabled = state.state !== "playing" || state.sorted >= state.settings.parts || state.dry > 0;
      if (this.caliperMinus) this.caliperMinus.disabled = state.state !== "playing" || state.caliper <= 8 || state.dry > 0;
      if (this.caliperPlus) this.caliperPlus.disabled = state.state !== "playing" || state.caliper >= 20 || state.dry > 0;
      this.lock.textContent = isSplitLevel ? `Sort Split ${state.activeSplitLane === 0 ? "A" : "B"} (Space)` : "Lock Mosaic (Space)";
      this.lock.disabled = state.state !== "playing" || state.sorted >= state.settings.parts
        || (isSplitLevel && !state.activeParts[state.activeSplitLane]);
      this.restart.disabled = !["playing", "paused"].includes(state.state);
      this.pause.disabled = !["playing", "paused"].includes(state.state);
      this.pause.textContent = state.state === "paused" ? "Resume" : "Pause";
      if (this.exit) this.exit.disabled = state.state !== "playing" || state.sorted < state.settings.parts || state.exiting;
    }
  }

  return { UIController };
})();
