"use strict";

window.FrescoConfig = Object.freeze({
  WIDTH: 960,
  HEIGHT: 540,
  MIN_CALIPER: 8,
  MAX_CALIPER: 20,
  SCORE_KEY: "fresco-caliper-mosaic-rush-best",
  LEVELS: Object.freeze({
    1: { parts: 8, time: 60, tolerance: 3, dryTime: 1, hearingRadius: 95, quickWindow: .8, noise: 7, alertDuration: 4, chaseMultiplier: 1.15,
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
    firstColumnCenter: 34,
    columnStep: 56,
    firstTileY: 407,
    rowStep: 27,
    sourceX: 505,
    sourceY: 276,
    speed: 460,
    minimumTravelTime: .45,
    launchSpacing: .12
  })
});
