"use strict";
    (() => {
      const config = window.FrescoConfig;
      const W = config.WIDTH, H = config.HEIGHT;
      const PATROL_MIN_X = 130, PATROL_MAX_X = W - 135;
      const LEVELS = config.LEVELS;
      const LAST_LEVEL = Math.max(...Object.keys(LEVELS).map(Number));
      const MOSAIC_WIDTHS = config.MOSAIC_WIDTHS;
      const LEVEL_ONE_PART_WIDTHS = config.LEVEL_ONE_PART_WIDTHS;
      const SORT_LANES = config.SORT_LANES;
      const LANE_LAYOUT = config.SORT_LANE_LAYOUT;
      const MOSAIC_PALETTES = [
        { base: "#9f4d3e", glaze: "#c47858", accent: "#f0d4a0" },
        { base: "#a7772e", glaze: "#d4ad58", accent: "#f4e3b4" },
        { base: "#496b76", glaze: "#7296a0", accent: "#d9e3ca" },
        { base: "#61734c", glaze: "#96a273", accent: "#e6d5aa" },
        { base: "#744b56", glaze: "#a16a6e", accent: "#e6c997" },
        { base: "#8a7251", glaze: "#b69a6b", accent: "#efe0bd" }
      ];
      const MOSAIC_PATTERNS = ["vein", "diamond", "cross", "sun"];
      const SCORE_KEY = config.SCORE_KEY;
      const UNLOCK_KEY = "fresco-caliper-unlocked-level";
      const SELECTABLE_LAST_LEVEL = Math.min(2, LAST_LEVEL);
      const SOUND_MUTED_KEY = "fresco-caliper-sound-muted";
      const canvas = document.getElementById("game");
      const renderer = new window.FrescoRenderer.Renderer(canvas);
      renderer.initialize();
      const ui = new window.FrescoUI.UIController();
      window.addEventListener("resize", () => renderer.initialize());
      let state = "title";
      let level = 1, settings = LEVELS[level], partWidths = MOSAIC_WIDTHS.slice(0, settings.parts);
      let mosaicParts = createMosaicParts(partWidths), sortedParts = [];
      let movingParts = [];
      let score = 0, levelStartScore = 0, best = readBest(), timeLeft = settings.time, sorted = 0, sortAttempts = 0;
      let plasterTimeLeft = null;
      let caliper = 14, dry = 0, noise = 0, alerts = 0, lastAdjustAt = -Infinity;
      let noiseAlertActive = false;
      let currentTarget = MOSAIC_WIDTHS[0], playerX = 112, exiting = false, exitProgress = 0;
      let transitionTime = 0, pendingLevel = 0;
      let lastFrame = 0, elapsed = 0, message = "", messageTime = 0, measurementResult = "", particles = [];
      let sentries = [];
      let activeSplitLane = 0;
      let splitActiveParts = [null, null], splitNextPartIndices = [0, 1];
      let splitCalipers = [14, 14], splitDry = [0, 0], splitPlasterTimers = [null, null];
      let splitLastAdjustAt = [-Infinity, -Infinity];
      const movementKeys = new Set();
      let playerVelocity = 0;
      let touchTargetX = null;
      let caliperDrag = null, caliperWheelRemainder = 0;
      let caliperVisual = 14;
      let muted = readSoundMuted(), audioContext = null, audioUnavailable = false;
      let unlockedLevel = readUnlockedLevel(), selectedLevel = 1;

      function readSoundMuted() {
        try { return window.localStorage.getItem(SOUND_MUTED_KEY) === "true"; }
        catch (error) { console.warn("Could not read the sound preference.", error); return false; }
      }
      function saveSoundMuted() {
        try { window.localStorage.setItem(SOUND_MUTED_KEY, String(muted)); }
        catch (error) { console.warn("Could not save the sound preference.", error); }
      }
      function getAudioContext() {
        if (audioContext || audioUnavailable) return audioContext;
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;
        try { audioContext = new AudioContextClass(); }
        catch (error) {
          audioUnavailable = true;
          console.warn("Could not initialize game audio.", error);
        }
        return audioContext;
      }
      function activateAudio() {
        if (muted) return;
        const context = getAudioContext();
        if (context && context.state === "suspended") {
          context.resume().catch((error) => console.warn("Could not resume game audio.", error));
        }
      }
      function playTone(frequency, delay, duration, type = "sine", volume = .06) {
        if (muted) return;
        const context = getAudioContext();
        if (!context) return;
        activateAudio();
        const start = context.currentTime + delay;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(.0001, start);
        gain.gain.exponentialRampToValueAtTime(volume, start + .012);
        gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.onended = () => {
          oscillator.disconnect();
          gain.disconnect();
        };
        oscillator.start(start);
        oscillator.stop(start + duration);
      }
      function playAdjustmentSound() {
        playTone(440, 0, .055, "triangle", .035);
        playTone(660, .025, .045, "sine", .02);
      }
      function playSortSound(correct) {
        if (correct) {
          playTone(660, 0, .12, "triangle");
          playTone(880, .09, .16, "sine");
        } else {
          playTone(220, 0, .16, "triangle", .07);
          playTone(165, .11, .2, "sawtooth", .045);
        }
      }
      function playOutcomeSound(success) {
        const notes = success ? [523, 659, 784, 1047] : [392, 330, 262, 196];
        notes.forEach((note, index) => playTone(note, index * .14, .28, "triangle", .055));
      }

      function createMosaicParts(widths) {
        return widths.map((width, index) => ({
          id: index + 1,
          width,
          height: [34, 38, 32, 36, 40][index % 5],
          ...MOSAIC_PALETTES[index % MOSAIC_PALETTES.length],
          pattern: MOSAIC_PATTERNS[index % MOSAIC_PATTERNS.length],
          wear: [0.04, 0.1, 0.06, 0.13][index % 4]
        }));
      }

      function readBest() {
        try { return Number(localStorage.getItem(SCORE_KEY)) || 0; }
        catch (error) { console.warn("Could not read the saved high score.", error); return 0; }
      }
      function readUnlockedLevel() {
        try {
          const savedLevel = Number(window.localStorage.getItem(UNLOCK_KEY));
          return Number.isFinite(savedLevel)
            ? Math.max(1, Math.min(SELECTABLE_LAST_LEVEL, Math.floor(savedLevel)))
            : 1;
        } catch (error) {
          console.warn("Could not read unlocked levels.", error);
          return 1;
        }
      }
      function saveUnlockedLevel() {
        try { window.localStorage.setItem(UNLOCK_KEY, String(unlockedLevel)); }
        catch (error) { console.warn("Could not save unlocked levels.", error); }
      }
      function saveBest() {
        if (score <= best) return;
        best = score;
        try { localStorage.setItem(SCORE_KEY, String(best)); }
        catch (error) { console.warn("Could not save the high score.", error); }
      }
      function syncHud() {
        const displayedCaliper = caliperDrag ? caliperDrag.preview : caliper;
        ui.sync({
          level,
          score,
          best,
          timeLeft,
          sorted,
          sortAttempts,
          lastLevel: LAST_LEVEL,
          settings,
          plasterTimeLeft,
          alerts,
          noiseWarning: getNoiseWarning(),
          caliper: displayedCaliper,
          dry,
          state,
          exiting,
          currentTarget,
          tolerance: settings.tolerance,
          minCaliper: config.MIN_CALIPER,
          maxCaliper: config.MAX_CALIPER,
          measurementResult,
          activeSplitLane,
          activeParts: splitActiveParts,
          splitCalipers,
          splitPlasterTimers
        });
      }
      function setMessage(text, duration = 1.1) { message = text; messageTime = duration; }
      function getMeasurement() {
        const difference = caliper - currentTarget;
        const minimum = Math.max(config.MIN_CALIPER, currentTarget - settings.tolerance);
        const maximum = Math.min(config.MAX_CALIPER, currentTarget + settings.tolerance);
        const withinTolerance = caliper >= minimum && caliper <= maximum;
        const adjustment = withinTolerance ? 0 : caliper < minimum ? minimum - caliper : maximum - caliper;
        return { difference, minimum, maximum, adjustment, withinTolerance };
      }
      function rectanglesOverlap(first, second) {
        return first.x < second.x + second.width && first.x + first.width > second.x
          && first.y < second.y + second.height && first.y + first.height > second.y;
      }
      function rectangleContains(outer, inner) {
        return inner.x >= outer.x && inner.y >= outer.y
          && inner.x + inner.width <= outer.x + outer.width
          && inner.y + inner.height <= outer.y + outer.height;
      }
      function findLaneSlot(part, laneIndex, splitLane = null) {
        const area = {
          x: LANE_LAYOUT.starts[laneIndex],
          y: LANE_LAYOUT.tileAreaTop,
          width: LANE_LAYOUT.width,
          height: LANE_LAYOUT.tileAreaHeight
        };
        const capacity = LANE_LAYOUT.columns * LANE_LAYOUT.rows;
        for (let slotIndex = 0; slotIndex < capacity; slotIndex++) {
          if (splitLane !== null && slotIndex % LANE_LAYOUT.columns !== splitLane) continue;
          const candidate = LANE_LAYOUT.getTileBounds(laneIndex, slotIndex, part.width);
          if (!rectangleContains(area, candidate)) continue;
          const occupied = sortedParts.some((placed) => {
            const existing = LANE_LAYOUT.getTileBounds(placed.laneIndex, placed.slotIndex, placed.width);
            return rectanglesOverlap(candidate, existing);
          });
          if (!occupied) return slotIndex;
        }
        throw new Error(`No collision-free sorting slot is available for mosaic width ${part.width}.`);
      }
      function createPartTransfer(part, laneIndex, slotIndex) {
        const target = LANE_LAYOUT.getTileBounds(laneIndex, slotIndex, part.width);
        const targetX = target.x + target.width / 2;
        const targetY = target.y + target.height / 2;
        const sourceX = level === 2
          ? LANE_LAYOUT.sourceX + (part.splitLane === 0 ? -90 : 90)
          : LANE_LAYOUT.sourceX;
        const startY = LANE_LAYOUT.sourceY + part.height / 2;
        const distance = Math.abs(targetX - sourceX) + Math.abs(targetY - startY);
        return {
          part,
          laneIndex,
          slotIndex,
          sourceX,
          progress: 0,
          delay: movingParts.length * LANE_LAYOUT.launchSpacing,
          duration: Math.max(LANE_LAYOUT.minimumTravelTime, distance / LANE_LAYOUT.speed),
          enteredLane: false
        };
      }
      function canMoveTransfer(transfer, progress, earlierTransfers, movingPartsSet) {
        const bounds = LANE_LAYOUT.getTransferBounds(transfer.part, transfer.laneIndex, transfer.slotIndex, progress, transfer.sourceX);
        for (let laneIndex = 0; laneIndex < SORT_LANES.length; laneIndex++) {
          if (laneIndex !== transfer.laneIndex && rectanglesOverlap(bounds, LANE_LAYOUT.getLaneBounds(laneIndex))) return false;
        }
        for (const placed of sortedParts) {
          if (placed === transfer.part || movingPartsSet.has(placed)) continue;
          const placedBounds = LANE_LAYOUT.getTileBounds(placed.laneIndex, placed.slotIndex, placed.width);
          if (rectanglesOverlap(bounds, placedBounds)) return false;
        }
        for (const earlier of earlierTransfers) {
          const earlierBounds = LANE_LAYOUT.getTransferBounds(earlier.part, earlier.laneIndex, earlier.slotIndex, earlier.progress, earlier.sourceX);
          if (rectanglesOverlap(bounds, earlierBounds)) return false;
        }
        return true;
      }
      function updatePartTransfers(dt) {
        const collisionStep = 4;
        const steps = Math.max(1, Math.ceil(LANE_LAYOUT.speed * 1.5 * dt / collisionStep));
        const stepTime = dt / steps;
        const movingPartsSet = new Set(movingParts.map((transfer) => transfer.part));
        const earlierTransfers = movingParts.map((transfer, index) => movingParts.slice(0, index));
        for (let step = 0; step < steps; step++) {
          for (let index = 0; index < movingParts.length; index++) {
            const transfer = movingParts[index];
            if (transfer.delay > 0) {
              transfer.delay = Math.max(0, transfer.delay - stepTime);
              continue;
            }
            const progress = Math.min(1, transfer.progress + stepTime / transfer.duration);
            if (!canMoveTransfer(transfer, progress, earlierTransfers[index], movingPartsSet)) continue;
            transfer.progress = progress;
            const bounds = LANE_LAYOUT.getTransferBounds(transfer.part, transfer.laneIndex, transfer.slotIndex, progress, transfer.sourceX);
            if (rectanglesOverlap(bounds, LANE_LAYOUT.getLaneBounds(transfer.laneIndex))) {
              transfer.enteredLane = true;
            }
          }
        }
        movingParts = movingParts.filter((transfer) => transfer.progress < 1 || !transfer.enteredLane);
      }

      function startRun(startLevel = 1) {
        score = 0;
        loadLevel(startLevel);
      }
      function selectLevel(levelToSelect) {
        if (state !== "title" || levelToSelect < 1 || levelToSelect > unlockedLevel || levelToSelect > SELECTABLE_LAST_LEVEL) return;
        selectedLevel = levelToSelect;
        ui.setLevelSelection(unlockedLevel, selectedLevel);
        ui.primary.textContent = `Begin Level ${selectedLevel}`;
      }
      function selectSplitLane(splitLane) {
        if (state !== "playing" || level !== 2 || !splitActiveParts[splitLane]) return;
        if (caliperDrag) cancelCaliperDrag();
        activeSplitLane = splitLane;
        currentTarget = splitActiveParts[splitLane].width;
        caliper = splitCalipers[splitLane];
        dry = splitDry[splitLane];
        plasterTimeLeft = splitPlasterTimers[splitLane];
        measurementResult = "";
        syncHud();
      }
      function getOutcomeAccuracy() {
        return sortAttempts ? Math.round((sorted / sortAttempts) * 100) : 0;
      }
      function setOutcomeSummary() {
        ui.summary.hidden = false;
        ui.summary.innerHTML = `
          <div><span>Final score</span><strong>${score}</strong></div>
          <div><span>High score</span><strong>${best}</strong></div>
          <div><span>Accuracy</span><strong>${getOutcomeAccuracy()}%</strong></div>
          <div><span>Parts sorted</span><strong>${sorted} / ${settings.parts}</strong></div>
          <div><span>Sentry alerts</span><strong>${alerts}</strong></div>
          <div><span>Time left</span><strong>${Math.max(0, Math.ceil(timeLeft))}s</strong></div>`;
      }
      function loadLevel(nextLevel) {
        level = nextLevel;
        settings = LEVELS[level];
        levelStartScore = score;
        state = "playing";
        ui.overlay.dataset.outcome = "playing";
        transitionTime = 0; pendingLevel = 0;
        timeLeft = settings.time; sorted = 0; sortAttempts = 0; caliper = 14;
        partWidths = (level === 1 ? LEVEL_ONE_PART_WIDTHS : MOSAIC_WIDTHS).slice(0, settings.parts);
        mosaicParts = createMosaicParts(partWidths);
        activeSplitLane = 0;
        splitActiveParts = [null, null];
        splitNextPartIndices = [0, 1];
        splitCalipers = [caliper, caliper];
        splitDry = [0, 0];
        splitPlasterTimers = [null, null];
        splitLastAdjustAt = [-Infinity, -Infinity];
        plasterTimeLeft = config.PLASTER_DRY_LIMIT;
        if (level === 2) {
          mosaicParts.forEach((part, index) => { part.splitLane = index % 2; });
          for (let splitLane = 0; splitLane < 2; splitLane++) {
            const partIndex = splitLane;
            splitActiveParts[splitLane] = mosaicParts[partIndex] || null;
            splitNextPartIndices[splitLane] = partIndex + 2;
            splitPlasterTimers[splitLane] = splitActiveParts[splitLane] ? config.PLASTER_DRY_LIMIT : null;
          }
          currentTarget = splitActiveParts[0].width;
          plasterTimeLeft = splitPlasterTimers[0];
        } else {
          currentTarget = partWidths[0];
        }
        sortedParts = [];
        movingParts = [];
        dry = 0; noise = 0; alerts = 0; noiseAlertActive = false;
        caliperDrag = null; caliperWheelRemainder = 0;
        lastAdjustAt = -Infinity; playerX = 112; exiting = false; exitProgress = 0; measurementResult = "";
        caliperVisual = caliper;
        elapsed = 0;
        movementKeys.clear();
        playerVelocity = 0;
        touchTargetX = null;
        sentries = settings.sentries.map((guard, index) => ({
          ...guard, home: guard.x, velocity: guard.direction * guard.speed,
          alert: 0, heard: false, phase: index * 2
        }));
        particles = [];
        ui.eyebrow.textContent = `✦ Shift ${level} · ${level === 1 ? "First Fresco" : level === 2 ? "Rising Challenge" : level === 3 ? "Upper Dome" : level === 4 ? "Louder Workshop" : "Grand Fresco"} ✦`;
        ui.title.textContent = `Shift ${level}: ${["", "The First Fresco", "The Sentry Walk", "Mosaic Rush", "The Workshop Gets Louder", "The Grand Fresco"][level]}`;
        ui.lead.textContent = `Sort ${settings.parts} mosaics with a ±${settings.tolerance} unit tolerance and reach the exit within ${settings.time} seconds.`;
        ui.instructions.hidden = true;
        ui.levelSelect.hidden = true;
        ui.summary.hidden = true;
        ui.primary.hidden = false;
        ui.primary.textContent = "Begin Shift";
        ui.secondary.hidden = true;
        ui.overlay.hidden = true;
        ui.hint.textContent = level === 2
          ? "Select Split A/B · adjust its caliper · Space sorts that part · finish both queues, then reach the exit"
          : "Drag/wheel caliper · click crossbar to sort · arrows/+− adjust · A/D move · E exit · P/Esc pause";
        syncHud();
      }
      function showLoss(reason) {
        if (state === "win" || state === "complete" || state === "level1complete" || state === "loss" || state === "transition") return;
        playOutcomeSound(false);
        state = "loss";
        exiting = false;
        saveBest();
        ui.overlay.dataset.outcome = "failure";
        ui.eyebrow.textContent = "✦ Shift Failed ✦";
        ui.title.textContent = "Shift Failed";
        ui.lead.textContent = reason;
        ui.instructions.hidden = true;
        ui.levelSelect.hidden = true;
        setOutcomeSummary();
        ui.primary.hidden = false;
        ui.primary.textContent = "Retry Level";
        ui.secondary.hidden = false;
        ui.secondary.textContent = "Replay from Level 1";
        ui.overlay.hidden = false;
        syncHud();
      }
      function showTimeUp() {
        if (state !== "playing") return;
        playOutcomeSound(false);
        state = "loss";
        exiting = false;
        saveBest();
        ui.overlay.dataset.outcome = "failure";
        ui.eyebrow.textContent = "✦ Shift Failed ✦";
        ui.title.textContent = "Time Up";
        ui.lead.textContent = `Time ran out before you completed Shift ${level}.`;
        ui.instructions.hidden = true;
        ui.levelSelect.hidden = true;
        setOutcomeSummary();
        ui.primary.hidden = false;
        ui.primary.textContent = "Retry Level";
        ui.secondary.hidden = false;
        ui.secondary.textContent = "Replay from Level 1";
        ui.overlay.hidden = false;
        syncHud();
      }
      function showTransition() {
        if (state !== "playing" || sorted < settings.parts || timeLeft <= 0) return;
        playOutcomeSound(true);
        score += Math.max(0, Math.floor(timeLeft)) * 2;
        saveBest();
        if (level === 1) {
          state = "level1complete";
          ui.overlay.dataset.outcome = "victory";
          ui.eyebrow.textContent = "✦ First Fresco Complete ✦";
          ui.title.textContent = "Level 1 Complete!";
          ui.lead.textContent = unlockedLevel < 2
            ? "Excellent work! Your mosaics are sorted and Level 2 is ready to unlock."
            : "Excellent work! Your mosaics are sorted. Continue to Level 2 or replay it later.";
          ui.instructions.hidden = true;
          ui.levelSelect.hidden = true;
          setOutcomeSummary();
          ui.primary.hidden = false;
          ui.primary.textContent = unlockedLevel < 2 ? "Unlock Level 2" : "Continue to Level 2";
          ui.secondary.hidden = true;
        } else if (level === LAST_LEVEL) {
          state = "win";
          ui.overlay.dataset.outcome = "victory";
          ui.eyebrow.textContent = "✦ Workshop Complete ✦";
          ui.title.textContent = "Victory!";
          ui.lead.textContent = `You completed all ${LAST_LEVEL} shifts and escaped the workshop.`;
          ui.instructions.hidden = true;
          setOutcomeSummary();
          ui.primary.hidden = false;
          ui.primary.textContent = "Play Again";
          ui.secondary.hidden = false;
          ui.secondary.textContent = "Replay Level 5";
        } else {
          pendingLevel = level + 1;
          state = "transition";
          ui.overlay.dataset.outcome = "victory";
          ui.eyebrow.textContent = "✦ Shift Complete ✦";
          ui.title.textContent = `Level ${level} Complete`;
          ui.lead.textContent = "The next shift is ready.";
          ui.instructions.hidden = true;
          ui.levelSelect.hidden = true;
          ui.summary.hidden = true;
          ui.primary.hidden = true;
          ui.secondary.hidden = true;
          transitionTime = 2;
        }
        exiting = false;
        ui.overlay.hidden = false;
        syncHud();
      }
      function showPause() {
        if (state === "playing") {
          if (caliperDrag) cancelCaliperDrag();
          state = "paused";
          ui.eyebrow.textContent = "✦ Shift Paused ✦";
          ui.title.textContent = "Take a breath";
          ui.lead.textContent = "The sentries are waiting. Resume when you are ready.";
          ui.instructions.hidden = true; ui.levelSelect.hidden = true; ui.summary.hidden = true;
          ui.primary.textContent = "Resume Shift"; ui.overlay.hidden = false;
        } else if (state === "paused") {
          state = "playing"; ui.overlay.hidden = true;
        }
        syncHud();
      }
      function alertSentries(reason) {
        let fresh = false;
        const hearingMultiplier = reason === "fast" ? 1.5 : reason === "wrong" ? 2 : 1;
        const hearingRange = reason === "excessive" ? Infinity : settings.hearingRadius * hearingMultiplier;
        for (const guard of sentries) {
          if (Math.abs(guard.x - 505) > hearingRange) continue;
          guard.alert = Math.max(guard.alert, settings.alertDuration);
          if (!guard.heard) { fresh = true; guard.heard = true; }
        }
        if (fresh) {
          alerts++;
          score -= 15;
          if (reason !== "excessive") {
            noise = Math.min(100, noise + (reason === "wrong" ? settings.noise * 2 : settings.noise));
          }
          setMessage(reason === "excessive" ? "TOO MUCH NOISE — SENTRIES ALERTED!" : "SENTRIES ALERTED  -15", 2);
          syncHud();
        }
      }
      function getNoiseWarning() {
        if (noiseAlertActive) return "Excessive noise! The sentries are investigating.";
        if (noise >= config.NOISE_WARNING_THRESHOLD) return "Noise is high. Slow down before the sentries hear you.";
        return "";
      }
      function updateNoiseDetection() {
        if (noiseAlertActive && noise <= config.NOISE_ALERT_RESET) noiseAlertActive = false;
        if (!noiseAlertActive && noise >= config.NOISE_ALERT_THRESHOLD) {
          noiseAlertActive = true;
          alertSentries("excessive");
          setMessage("TOO MUCH NOISE — SENTRIES ALERTED!", 2);
        }
      }
      function adjust(delta, fromSlider = false) {
        if (caliperDrag) cancelCaliperDrag();
        if (state !== "playing" || sorted >= settings.parts) return;
        if (dry > 0) {
          alertSentries("fast");
          setMessage(`PLASTER DRYING  ${dry.toFixed(1)}s`, .8);
          updateNoiseDetection();
          syncHud();
          return;
        }
        const next = fromSlider ? Number(ui.width.value) : Math.max(8, Math.min(20, caliper + delta));
        if (next === caliper) return;
        measurementResult = "";
        caliper = next;
        if (level === 2) splitCalipers[activeSplitLane] = caliper;
        playAdjustmentSound();
        dry = settings.dryTime;
        if (level === 2) splitDry[activeSplitLane] = dry;
        const previousAdjustAt = level === 2 ? splitLastAdjustAt[activeSplitLane] : lastAdjustAt;
        const quick = elapsed - previousAdjustAt < settings.quickWindow;
        lastAdjustAt = elapsed;
        if (level === 2) splitLastAdjustAt[activeSplitLane] = elapsed;
        noise = Math.min(100, noise + settings.noise);
        const wrong = !getMeasurement().withinTolerance;
        alertSentries(quick ? "fast" : wrong ? "wrong" : "sound");
        setMessage(quick ? "A hurried scrape rings out!" : "Lime plaster setting...", 1.0);
        updateNoiseDetection();
        syncHud();
      }
      function lockPart() {
        if (caliperDrag) cancelCaliperDrag();
        if (state !== "playing" || sorted >= settings.parts) return;
        const part = level === 2 ? splitActiveParts[activeSplitLane] : mosaicParts[sorted];
        if (!part) return;
        sortAttempts++;
        const measurement = getMeasurement();
        const calibratedWidth = caliper;
        playSortSound(measurement.withinTolerance);
        if (measurement.withinTolerance) {
          score += 10;
          const laneIndex = SORT_LANES.findIndex((lane) => part.width >= lane.min && part.width <= lane.max);
          if (laneIndex < 0) throw new RangeError(`No sorting lane accepts mosaic width ${part.width}.`);
          const slotIndex = findLaneSlot(part, laneIndex, level === 2 ? activeSplitLane : null);
          part.laneIndex = laneIndex;
          part.slotIndex = slotIndex;
          movingParts.push(createPartTransfer(part, laneIndex, slotIndex));
          sortedParts.push(part);
          sorted++;
          if (level === 2) {
            const completedSplit = activeSplitLane;
            splitActiveParts[completedSplit] = mosaicParts[splitNextPartIndices[completedSplit]] || null;
            splitNextPartIndices[completedSplit] += 2;
            splitPlasterTimers[completedSplit] = splitActiveParts[completedSplit]
              ? config.PLASTER_DRY_LIMIT
              : null;
            if (!splitActiveParts[activeSplitLane] && splitActiveParts[1 - activeSplitLane]) {
              activeSplitLane = 1 - activeSplitLane;
            }
            if (splitActiveParts[activeSplitLane]) {
              currentTarget = splitActiveParts[activeSplitLane].width;
              caliper = splitCalipers[activeSplitLane];
              dry = splitDry[activeSplitLane];
              plasterTimeLeft = splitPlasterTimers[activeSplitLane];
            } else {
              currentTarget = part.width;
              plasterTimeLeft = null;
            }
          } else {
            plasterTimeLeft = sorted < settings.parts ? config.PLASTER_DRY_LIMIT : null;
            if (sorted < settings.parts) currentTarget = partWidths[sorted];
          }
          noise = Math.max(0, noise - 8);
          const splitLabel = level === 2 ? ` on Split ${part.splitLane === 0 ? "A" : "B"}` : "";
          measurementResult = `Correct — ${part.width}-unit mosaic sorted${splitLabel} with a ${calibratedWidth}-unit caliper (${measurement.minimum}–${measurement.maximum} allowed). +10 points.`;
          setMessage("CORRECT — MOSAIC SET  +10", 1.0);
          burst(200, 307, "#d5a548");
          if (sorted >= settings.parts) {
            setMessage("ALL MOSAICS SORTED — REACH THE EXIT", 2);
            ui.hint.textContent = "All mosaics sorted! Press E or click the glowing exit at the far right.";
          }
        } else {
          alertSentries("wrong");
          const direction = measurement.adjustment > 0 ? "wider" : "narrower";
          const splitLabel = level === 2 ? ` on Split ${part.splitLane === 0 ? "A" : "B"}` : "";
          measurementResult = `Incorrect${splitLabel} — caliper ${caliper} is outside ${measurement.minimum}–${measurement.maximum} units; move ${Math.abs(measurement.adjustment)} unit${Math.abs(measurement.adjustment) === 1 ? "" : "s"} ${direction}.`;
          setMessage(`INCORRECT — CALIPER ${caliper}; RANGE ${measurement.minimum}–${measurement.maximum}`, 1.4);
        }
        updateNoiseDetection();
        syncHud();
      }
      function beginExit() {
        if (state !== "playing" || sorted < settings.parts || exiting) return;
        exiting = true; exitProgress = 0;
        setMessage("Keep moving!", 1.2);
      }
      function restartCurrentLevel() {
        score = levelStartScore;
        loadLevel(level);
      }
      function burst(x, y, color) {
        for (let i = 0; i < 13; i++) {
          particles.push({ x, y, vx: (Math.random() - .5) * 100, vy: -30 - Math.random() * 85, life: .65 + Math.random() * .35, color });
        }
      }
      function endAfterUpdate() {
        if (timeLeft <= 0) { timeLeft = 0; showTimeUp(); return true; }
        return false;
      }
      function update(dt) {
        elapsed += dt;
        if (state === "transition") {
          updatePartTransfers(dt);
          transitionTime -= dt;
          if (transitionTime <= 0) {
            loadLevel(pendingLevel);
          }
          return;
        }
        if (state !== "playing") return;
        timeLeft -= dt;
        if (endAfterUpdate()) return;
        if (level === 2) {
          for (let splitLane = 0; splitLane < 2; splitLane++) {
            if (splitPlasterTimers[splitLane] === null) continue;
            splitPlasterTimers[splitLane] = Math.max(0, splitPlasterTimers[splitLane] - dt);
            if (splitPlasterTimers[splitLane] === 0) {
              activeSplitLane = splitLane;
              if (splitActiveParts[splitLane]) currentTarget = splitActiveParts[splitLane].width;
              caliper = splitCalipers[splitLane];
              dry = splitDry[splitLane];
              plasterTimeLeft = 0;
              showLoss(`The plaster dried on Split ${splitLane === 0 ? "A" : "B"} before its mosaic was sorted.`);
              return;
            }
          }
          plasterTimeLeft = splitPlasterTimers[activeSplitLane];
        } else if (plasterTimeLeft !== null) {
          plasterTimeLeft = Math.max(0, plasterTimeLeft - dt);
          if (plasterTimeLeft === 0) {
            showLoss("The plaster dried before you could sort the mosaic.");
            return;
          }
        }
        updatePartTransfers(dt);
        if (level === 2) {
          for (let splitLane = 0; splitLane < 2; splitLane++) {
            splitDry[splitLane] = Math.max(0, splitDry[splitLane] - dt);
          }
          dry = splitDry[activeSplitLane];
        } else {
          dry = Math.max(0, dry - dt);
        }
        noise = Math.max(0, noise - 6 * dt);
        updateNoiseDetection();
        if (exiting) {
          exitProgress += dt;
          const desiredVelocity = 155;
          playerVelocity += (desiredVelocity - playerVelocity) * Math.min(1, dt * 8);
          playerX = Math.min(870, playerX + playerVelocity * dt);
          touchTargetX = null;
        } else {
          let direction = 0;
          if (movementKeys.has("a")) direction -= 1;
          if (movementKeys.has("d")) direction += 1;

          if (touchTargetX !== null) {
            const distance = touchTargetX - playerX;
            if (Math.abs(distance) < 3) {
              touchTargetX = null;
              direction = 0;
            } else {
              direction = Math.sign(distance);
            }
          }

          const desiredVelocity = direction * 190;
          playerVelocity += (desiredVelocity - playerVelocity) * Math.min(1, dt * 10);
          if (direction === 0 && Math.abs(playerVelocity) < 1) playerVelocity = 0;
          playerX = Math.max(112, Math.min(830, playerX + playerVelocity * dt));
        }
        if (exiting && playerX >= 850) { showTransition(); return; }
        for (const guard of sentries) {
          guard.phase += dt * 2;
          const wasAlerted = guard.alert > 0;
          let targetVelocity;
          if (wasAlerted) {
            guard.alert = Math.max(0, guard.alert - dt);
            const targetX = exiting ? playerX : 505;
            const speed = exiting ? guard.speed * settings.chaseMultiplier : guard.speed * 1.05;
            targetVelocity = Math.sign(targetX - guard.x) * speed;
            if (guard.alert === 0) guard.heard = false;
          } else {
            const turnDistance = guard.speed * .25;
            if (guard.direction > 0 && guard.x >= PATROL_MAX_X - turnDistance) guard.direction = -1;
            else if (guard.direction < 0 && guard.x <= PATROL_MIN_X + turnDistance) guard.direction = 1;
            targetVelocity = guard.direction * guard.speed;
          }
          const acceleration = guard.speed * (wasAlerted ? 8 : 4);
          const velocityChange = Math.max(-acceleration * dt, Math.min(acceleration * dt, targetVelocity - guard.velocity));
          guard.velocity += velocityChange;
          guard.x += guard.velocity * dt;
          if (!wasAlerted && (guard.x < PATROL_MIN_X || guard.x > PATROL_MAX_X)) {
            guard.x = Math.max(PATROL_MIN_X, Math.min(PATROL_MAX_X, guard.x));
            guard.velocity = 0;
          }
          if (wasAlerted && exiting && Math.abs(guard.x - playerX) < 30) {
            showLoss("A sentry caught you on the way to the exit.");
            return;
          }
        }
        for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; p.life -= dt; }
        particles = particles.filter((p) => p.life > 0);
        if (messageTime > 0) messageTime -= dt;
        syncHud();
      }

      function draw() {
        const displayedCaliper = caliperDrag ? caliperDrag.preview : caliper;
        renderer.draw({
          state, level, settings, score, best, timeLeft, sorted, caliper: displayedCaliper, dry,
          noise, alerts, noiseWarning: getNoiseWarning(), elapsed, message, messageTime, particles, sentries,
          playerX, playerVelocity, currentTarget,
          currentPart: mosaicParts[sorted], nextPart: mosaicParts[sorted + 1],
          activeParts: splitActiveParts, activeSplitLane, splitPlasterTimers, sortedParts, movingParts
        });
      }
      function frame(now) {
        const dt = Math.min(.05, lastFrame ? (now - lastFrame) / 1000 : 0);
        lastFrame = now; update(dt); draw();
        requestAnimationFrame(frame);
      }
      function canvasPoint(event) {
        const rect = canvas.getBoundingClientRect();
        return {
          x: (event.clientX - rect.left) * W / rect.width,
          y: (event.clientY - rect.top) * H / rect.height
        };
      }
      function isCaliperHit(point) {
        return point.y >= 356 && point.y <= 426
          && Math.abs(point.x - 505) <= caliper * 4 + 12;
      }
      function canvasClick(event, point = canvasPoint(event)) {
        const { x, y } = point;
        if (sorted === settings.parts && x > 845 && y > 165 && y < 300) {
          beginExit();
        } else if (state === "playing" && !exiting && y >= 250 && y <= 324) {
          touchTargetX = Math.max(112, Math.min(830, x));
        }
      }
      function canvasPointerDown(event) {
        if (event.button !== 0 || caliperDrag) return;
        const point = canvasPoint(event);
        if (state !== "playing" || exiting || sorted >= settings.parts || !isCaliperHit(point)) {
          canvasClick(event, point);
          return;
        }
        event.preventDefault();
        if (point.y >= 414) {
          lockPart();
          return;
        }
        const side = point.x < 505 ? -1 : 1;
        if (dry > 0) {
          adjust(side);
          return;
        }
        caliperDrag = {
          pointerId: event.pointerId,
          startX: point.x,
          startWidth: caliper,
          preview: caliper,
          side,
          moved: false
        };
        measurementResult = "";
        canvas.style.cursor = "ew-resize";
        canvas.setPointerCapture?.(event.pointerId);
        syncHud();
      }
      function canvasPointerMove(event) {
        const point = canvasPoint(event);
        if (!caliperDrag || event.pointerId !== caliperDrag.pointerId) {
          const canAdjustCaliper = state === "playing" && !exiting && sorted < settings.parts;
          canvas.style.cursor = canAdjustCaliper && isCaliperHit(point) ? point.y >= 414 ? "pointer" : "ew-resize" : "";
          if (!isCaliperHit(point)) caliperWheelRemainder = 0;
          return;
        }
        event.preventDefault();
        const distance = point.x - caliperDrag.startX;
        caliperDrag.moved = caliperDrag.moved || Math.abs(distance) >= 3;
        if (!caliperDrag.moved) return;
        const steps = Math.round(distance * caliperDrag.side / 4);
        const preview = Math.max(config.MIN_CALIPER, Math.min(config.MAX_CALIPER, caliperDrag.startWidth + steps));
        if (preview === caliperDrag.preview) return;
        caliperDrag.preview = preview;
        syncHud();
      }
      function finishCaliperDrag(event, commit) {
        if (!caliperDrag || event.pointerId !== caliperDrag.pointerId) return;
        const drag = caliperDrag;
        caliperDrag = null;
        canvas.style.cursor = "";
        if (commit) {
          const target = drag.moved ? drag.preview : Math.max(config.MIN_CALIPER, Math.min(config.MAX_CALIPER, caliper + drag.side));
          const delta = target - caliper;
          if (delta) adjust(delta);
          else syncHud();
        } else {
          syncHud();
        }
      }
      function canvasWheel(event) {
        const point = canvasPoint(event);
        if (state !== "playing" || exiting || sorted >= settings.parts || !isCaliperHit(point) || caliperDrag) {
          caliperWheelRemainder = 0;
          return;
        }
        event.preventDefault();
        if (dry > 0) {
          caliperWheelRemainder = 0;
          setMessage(`PLASTER DRYING  ${dry.toFixed(1)}s`, .8);
          return;
        }
        const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? H : 1;
        caliperWheelRemainder += event.deltaY * scale;
        const steps = Math.trunc(caliperWheelRemainder / 100);
        if (!steps) return;
        caliperWheelRemainder -= steps * 100;
        adjust(-steps);
      }
      function cancelCaliperDrag() {
        if (!caliperDrag) return;
        caliperDrag = null;
        canvas.style.cursor = "";
        syncHud();
      }

      ui.primary.addEventListener("click", () => {
        activateAudio();
        if (state === "paused") { showPause(); return; }
        if (state === "loss") { restartCurrentLevel(); return; }
        if (state === "level1complete") {
          if (unlockedLevel < 2) {
            unlockedLevel = 2;
            saveUnlockedLevel();
          }
          selectedLevel = 2;
          ui.setLevelSelection(unlockedLevel, selectedLevel);
          loadLevel(2);
          return;
        }
        if (state === "title") { startRun(selectedLevel); return; }
        if (state === "win" || state === "complete") startRun();
      });
      ui.setLevelSelection(unlockedLevel, selectedLevel);
      ui.primary.textContent = `Begin Level ${selectedLevel}`;
      ui.levelOne.addEventListener("click", () => selectLevel(1));
      ui.levelTwo.addEventListener("click", () => selectLevel(2));
      ui.splitA.addEventListener("click", () => selectSplitLane(0));
      ui.splitB.addEventListener("click", () => selectSplitLane(1));
      ui.secondary.addEventListener("click", () => {
        if (state === "loss") { startRun(); return; }
        if (state === "win" && level === LAST_LEVEL) {
          const replayLevelStartScore = levelStartScore;
          score = replayLevelStartScore;
          loadLevel(LAST_LEVEL);
          return;
        }
        if (state !== "complete") return;
        if (level < LAST_LEVEL) { loadLevel(level + 1); return; }
        startRun();
      });
      ui.width.addEventListener("input", () => adjust(0, true));
      ui.soundToggle.addEventListener("click", () => {
        muted = !muted;
        saveSoundMuted();
        ui.setSoundMuted(muted);
        activateAudio();
      });
      ui.lock.addEventListener("click", lockPart);
      ui.restart.addEventListener("click", restartCurrentLevel);
      ui.pause.addEventListener("click", showPause);
      ui.exit.addEventListener("click", beginExit);
      ui.moveLeft.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        movementKeys.add("a");
        ui.moveLeft.setPointerCapture?.(event.pointerId);
      });
      ui.moveRight.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        movementKeys.add("d");
        ui.moveRight.setPointerCapture?.(event.pointerId);
      });
      const releaseMovement = (key) => () => movementKeys.delete(key);
      ui.moveLeft.addEventListener("pointerup", releaseMovement("a"));
      ui.moveLeft.addEventListener("pointercancel", releaseMovement("a"));
      ui.moveRight.addEventListener("pointerup", releaseMovement("d"));
      ui.moveRight.addEventListener("pointercancel", releaseMovement("d"));
      canvas.addEventListener("pointerdown", canvasPointerDown);
      canvas.addEventListener("pointermove", canvasPointerMove);
      canvas.addEventListener("pointerup", (event) => finishCaliperDrag(event, true));
      canvas.addEventListener("pointercancel", (event) => finishCaliperDrag(event, false));
      canvas.addEventListener("lostpointercapture", (event) => finishCaliperDrag(event, false));
      canvas.addEventListener("pointerleave", () => {
        if (!caliperDrag) canvas.style.cursor = "";
      });
      canvas.addEventListener("wheel", canvasWheel, { passive: false });
      window.addEventListener("keydown", (event) => {
        if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
        const key = event.key.toLowerCase();
        const rangeArrow = event.target === ui.width
          && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key);
        if (rangeArrow) return;
        if (event.code === "Space") {
          if (state === "playing") {
            event.preventDefault();
            if (!event.repeat) lockPart();
          }
        } else if (["ArrowLeft", "ArrowDown", "-", "_"].includes(event.key) || event.code === "NumpadSubtract") {
          event.preventDefault();
          if (!event.repeat) adjust(-1);
        } else if (["ArrowRight", "ArrowUp", "+", "="].includes(event.key) || event.code === "NumpadAdd") {
          event.preventDefault();
          if (!event.repeat) adjust(1);
        } else if (key === "a") {
          if (state === "playing" && !exiting) {
            event.preventDefault();
            movementKeys.add("a");
          }
        } else if (key === "d") {
          if (state === "playing" && !exiting) {
            event.preventDefault();
            movementKeys.add("d");
          }
        } else if (key === "e") {
          event.preventDefault();
          if (!event.repeat) beginExit();
        } else if (key === "p" || event.key === "Escape") {
          event.preventDefault();
          if (!event.repeat && ["playing", "paused"].includes(state)) showPause();
        } else if (event.key === "Enter" && ["title", "paused", "win", "complete", "level1complete", "loss", "timeup"].includes(state)) {
          event.preventDefault();
          if (!event.repeat) ui.primary.click();
        }
      });
      window.addEventListener("keyup", (event) => {
        if (event.key.toLowerCase() === "a") movementKeys.delete("a");
        if (event.key.toLowerCase() === "d") movementKeys.delete("d");
      });
      window.addEventListener("blur", () => {
        movementKeys.clear();
        cancelCaliperDrag();
      });

      ui.best.textContent = String(best);
      ui.setSoundMuted(muted);
      syncHud();
      requestAnimationFrame(frame);
    })();
  