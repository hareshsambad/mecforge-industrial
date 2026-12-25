/**
 * Shape definitions for every 3D piston on the site. All sizes are in millimetres.
 *
 *   D        outside diameter          H     overall height
 *   KH       crown to pin centre       pin   pin bore diameter
 *   grooves  [distance from crown, groove height, groove depth]
 *   fine     thin heat-dam grooves on the top land (same format)
 *   ringGrooves  how many of the grooves carry a ring (the rest are lower oil grooves)
 *   step     relieved band under the rings [distance from crown, height, depth]
 *   drains   rows of oil holes [distance from crown, how many, radius, first angle]
 *   bowl     { type: 'sphere' | 'cone' | 'omega' | 'round' | 'flat', r, depth }
 *   valves   [x, z, radius, depth] pockets in the crown
 *   window   flat recess beside the pin bore { x: from centre, w: half width, top: from crown }
 *   coat     graphite skirt { from, to: distances from crown, x: half width }
 *
 * k76 to k144 were measured from the workshop photos: the diameter is the client's
 * figure and the rest was solved from the picture, so allow about 1 to 2 mm.
 * k95 uses the same photos as k102, scaled to 95 mm.
 * The others were drawn from product photos, so their sizes are representative.
 * After editing, run:  npm run models
 */
export const specs = {
  k76: {
    D: 76, H: 90, KH: 58.5, pin: 30,
    fine: [[3, 0.9, 0.7], [4.9, 0.9, 0.7], [6.8, 0.9, 0.7], [8.7, 0.9, 0.7], [10.6, 0.9, 0.7]],
    grooves: [[14, 2.6, 3.6], [21, 2.6, 3.6], [28.4, 4.4, 3.8], [79, 4.6, 3]],
    ringGrooves: 3,
    skirtChamfer: [32.8, 4, 0.5],
    bowl: { type: 'cone', r: 22, depth: 23 },
    drainNotch: true,
  },
  k80: {
    D: 80, H: 106, KH: 63.7, pin: 28,
    grooves: [[14.6, 2.5, 3.6], [22.3, 2.5, 3.6], [30, 2.7, 3.6], [83.2, 5.5, 3.4]],
    ringGrooves: 3, step: [32.7, 4.1, 0.6],
    bowl: { type: 'sphere', r: 25, depth: 20.5 },
    valves: [[19, -8, 18.3, 1.5], [-19, -8, 18.3, 1.5]],
    drains: [[35.4, 10, 1.3, 18], [85.9, 10, 1.4, 0]],
  },
  k85: {
    D: 85, H: 103, KH: 60.5, pin: 28.5,
    grooves: [[13.1, 2.6, 3.8], [19.6, 2.5, 3.8], [25.8, 2.7, 3.8], [79.6, 5.3, 3.6]],
    ringGrooves: 3, step: [28.5, 3.7, 0.6],
    bowl: { type: 'sphere', r: 25.2, depth: 20.5 },
    valves: [[20.5, -8.5, 18, 1.6], [-20.5, -8.5, 18, 1.6]],
    drains: [[31, 10, 1.4, 18], [82.3, 10, 1.4, 0]],
  },
  k87: {
    D: 87.5, H: 104, KH: 61.8, pin: 28.5,
    grooves: [[13.8, 2.5, 3.9], [20, 2.5, 3.9], [26.3, 2.7, 3.9], [82.1, 5.2, 3.7]],
    ringGrooves: 3, step: [29.1, 3.9, 0.6],
    bowl: { type: 'sphere', r: 26.8, depth: 21.5 },
    valves: [[23, -8.5, 18.1, 1.6], [-23, -8.5, 18.1, 1.6]],
    drains: [[31.8, 10, 1.4, 18], [84.7, 10, 1.4, 0]],
  },
  k95: {
    D: 95, H: 106.5, KH: 60.5, pin: 31,
    grooves: [[15.8, 2.6, 4.1], [21.6, 2.6, 4.1], [27.4, 2.6, 4.1], [33, 4.5, 4.3], [83.9, 5, 3.8]],
    ringGrooves: 4, step: [37.5, 3.2, 0.7],
    bowl: { type: 'sphere', r: 28.7, depth: 23 },
    drains: [[35.4, 10, 1.4, 18], [40, 10, 1.4, 0], [86.4, 10, 1.4, 18]],
  },
  k102: {
    D: 102, H: 114.5, KH: 65, pin: 33,
    grooves: [[17, 2.8, 4.4], [23.2, 2.8, 4.4], [29.4, 2.8, 4.4], [35.5, 4.8, 4.6], [90.1, 5.3, 4]],
    ringGrooves: 4, step: [40.3, 3.4, 0.7],
    bowl: { type: 'sphere', r: 30.9, depth: 25 },
    drains: [[38, 10, 1.5, 18], [43, 10, 1.5, 0], [92.7, 10, 1.5, 18]],
  },
  k144: {
    D: 114.3, H: 116.7, KH: 63.6, pin: 29.5,
    grooves: [[12.7, 3.3, 4.6], [20.7, 3.3, 4.6], [28, 3.3, 4.6], [35.3, 5, 4.8], [88, 5.4, 4.2]],
    ringGrooves: 4, step: [40.3, 3.9, 0.7],
    bowl: { type: 'sphere', r: 33, depth: 25.5 },
    drains: [[37.9, 12, 1.5, 15], [43.4, 12, 1.5, 0], [90.7, 12, 1.5, 15]],
  },
  "graphite-skirt": {
    D: 104, H: 112, KH: 68, pin: 38,
    grooves: [[17, 3, 4.6], [25, 2.6, 4.6], [33, 4, 4.6]],
    bowl: { type: 'omega', r: 27, depth: 18, lip: 4 },
    window: { x: 42, w: 22, top: 46 },
    coat: { from: 44, to: 109, x: 40 },
  },
  "four-valve": {
    D: 84, H: 72, KH: 46, pin: 30,
    grooves: [[9, 2.2, 3.6], [15.5, 2, 3.6], [21.5, 3, 3.6]],
    bowl: { type: 'omega', r: 23, depth: 13, lip: 2.5 },
    valves: [[21, 21, 13, 1.6], [-21, 21, 13, 1.6], [21, -21, 13, 1.6], [-21, -21, 13, 1.6]],
    window: { x: 27, w: 60, top: 31, round: 7 },
    coat: { from: 30, to: 69, x: 25 },
    arch: { a: 26, b: 5 },
  },
  "deep-bowl": {
    D: 102, H: 122, KH: 76, pin: 36,
    grooves: [[22, 3, 4.6], [30, 3, 4.6], [38, 4.6, 4.6]],
    bowl: { type: 'round', r: 29, depth: 27 },
    valves: [[-30, 17, 24, 1.8]],
  },
  "two-valve": {
    D: 100, H: 104, KH: 62, pin: 34,
    grooves: [[13, 2.8, 4.4], [21, 2.6, 4.4], [29, 4, 4.4]],
    bowl: { type: 'round', r: 28, depth: 22 },
    valves: [[0, 33, 24, 2.6], [31, -14, 22, 2.6]],
    coat: { from: 36, to: 101, x: 60 },
  },
  "wide-bowl": {
    D: 128, H: 118, KH: 72, pin: 46,
    grooves: [[19, 4, 5.4], [29, 3.4, 5.4], [39, 5, 5.4]],
    bowl: { type: 'omega', r: 48, depth: 17, lip: 0, peak: 0.72 },
    window: { x: 50, w: 27, top: 50 },
    arch: { a: 30, b: 10 },
  },
  "four-ring": {
    D: 95, H: 116, KH: 72, pin: 34,
    grooves: [[15, 2.6, 4.2], [22, 2.6, 4.2], [29, 2.6, 4.2], [36, 4.6, 4.2], [98, 4.6, 4.2]],
    ringGrooves: 5,
    bowl: { type: 'cone', r: 28, depth: 28 },
  },
  "flat-top": {
    D: 88, H: 80, KH: 46, pin: 25,
    grooves: [[9, 3, 4], [17, 3, 4], [25, 4.6, 4]],
    bowl: { type: 'flat' },
    window: { x: 37, w: 19, top: 34 },
    arch: { a: 22, b: 5 },
  },
};
