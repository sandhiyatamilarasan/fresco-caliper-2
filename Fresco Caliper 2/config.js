"use strict";

window.FrescoConfig = Object.freeze({
  WIDTH: 960,
  HEIGHT: 540,
  MIN_CALIPER: 8,
  MAX_CALIPER: 20,
  PLASTER_DRY_LIMIT: 12,
  NOISE_WARNING_THRESHOLD: 40,
  NOISE_ALERT_THRESHOLD: 60,
  NOISE_ALERT_RESET: 30,
  SCORE_KEY: "fresco-caliper-mosaic-rush-best",
  LEVELS: Object.freeze({
    1: { parts: 8, time: 90, tolerance: 3, dryTime: 1, hearingRadius: 95, quickWindow: .8, noise: 7, alertDuration: 4, chaseMultiplier: 1.15,
      sentries: [{ x: 300, direction: 1, speed: 48 }] },
    2: { parts: 10, time: 50, tolerance: 2, dryTime: 1.25, hearingRadius: 150, quickWindow: 1.5, noise: 10, alertDuration: 4.5, chaseMultiplier: 1.3,
      sentries: [{ x: 310, direction: 1, speed: 65 }, { x: 700, direction: -1, speed: 70 }] },
    3: { parts: 12, time: 80, tolerance: 2, dryTime: 1.5, hearingRadius: 180, quickWindow: 2.2, noise: 12, alertDuration: 4.8, chaseMultiplier: 1.42,
      sentries: [{ x: 300, direction: 1, speed: 82 }, { x: 670, direction: -1, speed: 90 }] },
    4: { parts: 14, time: 75, tolerance: 1, dryTime: 2, hearingRadius: 205, quickWindow: 2.8, noise: 14, alertDuration: 5.2, chaseMultiplier: 1.55,
      sentries: [{ x: 260, direction: 1, speed: 98 }, { x: 505, direction: -1, speed: 108 }, { x: 750, direction: 1, speed: 116 }] },
    5: { parts: 16, time: 200, tolerance: 2, dryTime: 2.25, hearingRadius: 220, quickWindow: 3.2, noise: 16, alertDuration: 5.5, chaseMultiplier: 1.7,
      sentries: [{ x: 280, direction: 1, speed: 125 }, { x: 510, direction: -1, speed: 135 }, { x: 760, direction: 1, speed: 145 }] }
  }),
  LEVEL_ONE_PART_WIDTHS: Object.freeze([9, 12, 15, 18, 10, 13, 16, 19]),
  MOSAIC_WIDTHS: Object.freeze([10, 16, 13, 19, 11, 15, 18, 12, 17, 14, 20, 9, 8, 15, 12, 18]),
  SORT_LANES: Object.freeze([
    Object.freeze({ min: 8, max: 10 }),
    Object.freeze({ min: 11, max: 13 }),
    Object.freeze({ min: 14, max: 16 }),
    Object.freeze({ min: 17, max: 20 })
  ]),
  SORT_LANE_LAYOUT: Object.freeze({
    starts: Object.freeze([118, 318, 518, 718]),
    width: 124,
    tileScale: 2.1,
    tileHeight: 20,
    columns: 2,
    rows: 3,
    firstColumnCenter: 34,
    columnStep: 56,
    firstTileY: 407,
    rowStep: 27,
    laneTop: 357,
    laneHeight: 137,
    tileAreaTop: 405,
    tileAreaHeight: 92,
    sourceX: 505,
    sourceY: 276,
    speed: 460,
    minimumTravelTime: .45,
    launchSpacing: .12,
    getLaneBounds(laneIndex) {
      return {
        x: this.starts[laneIndex] - 8,
        y: this.laneTop,
        width: this.width + 16,
        height: this.laneHeight
      };
    },
    getTileBounds(laneIndex, slotIndex, partWidth) {
      const column = slotIndex % this.columns;
      const row = this.rows - 1 - Math.floor(slotIndex / this.columns);
      const width = partWidth * this.tileScale;
      return {
        x: this.starts[laneIndex] + this.firstColumnCenter + column * this.columnStep - width / 2,
        y: this.firstTileY + row * this.rowStep,
        width,
        height: this.tileHeight
      };
    },
    getTransferBounds(part, laneIndex, slotIndex, progress, sourceX = this.sourceX) {
      const target = this.getTileBounds(laneIndex, slotIndex, part.width);
      const startX = sourceX;
      const startY = this.sourceY + part.height / 2;
      const targetX = target.x + target.width / 2;
      const targetY = target.y + target.height / 2;
      const horizontalDistance = Math.abs(targetX - startX);
      const verticalDistance = Math.abs(targetY - startY);
      const totalDistance = horizontalDistance + verticalDistance;
      const boundedProgress = Math.max(0, Math.min(1, progress));
      const eased = boundedProgress < .5
        ? 4 * boundedProgress * boundedProgress * boundedProgress
        : 1 - Math.pow(-2 * boundedProgress + 2, 3) / 2;
      const travelled = eased * totalDistance;
      const horizontalProgress = horizontalDistance === 0
        ? 1
        : Math.min(1, travelled / horizontalDistance);
      const centerX = startX + (targetX - startX) * horizontalProgress;
      const centerY = startY + Math.sign(targetY - startY) * Math.max(0, travelled - horizontalDistance);
      const width = part.width * (8 + (this.tileScale - 8) * horizontalProgress);
      const height = part.height + (this.tileHeight - part.height) * horizontalProgress;
      return { x: centerX - width / 2, y: centerY - height / 2, width, height };
    }
  })
});
