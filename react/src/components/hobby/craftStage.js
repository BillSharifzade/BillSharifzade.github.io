// The geometry the Craft & Sound figure is laid out in, shared by the painter
// and the elements that move over the painting.
//
// Everything is in "stage" units: the plate at its desktop size, 390 × 296.

/** The guitar: its sound hole's centre, the angle of its strings, and the size of a centimetre. */
export const GUITAR = { x: 118, y: 158, angle: -31, cm: 5.6 }

/** Along the strings, in cm from the sound hole: where they leave the saddle and reach the nut. */
export const SADDLE = -17.5
export const NUT = 47.5

/** The six strings, treble first: [across at the saddle, across at the nut, thickness], in cm. */
export const STRINGS = [
  [-2.9, -2.15, 0.09],
  [-1.74, -1.29, 0.105],
  [-0.58, -0.43, 0.125],
  [0.58, 0.43, 0.14],
  [1.74, 1.29, 0.17],
  [2.9, 2.15, 0.2],
]

/** The knitting: where the top left stitch hangs, and the angle the work lies at. */
export const KNIT = { x: 222, y: 152, angle: -8, cols: 13, rows: 22, stitch: 6, row: 5 }
