// Painters for the Craft & Sound figure: a classical guitar lit from the top
// left, and a piece of knitting beside it. Each draws once into a canvas; CSS
// moves the results. Loaded on demand by HobbyCraft (see useFigure).

import { GUITAR, KNIT, NUT, SADDLE, STRINGS } from './craftStage.js'
import { seeded } from './rand.js'

const TAU = Math.PI * 2
const STAGE_W = 390
const STAGE_H = 296

// ---- Guitar ------------------------------------------------------------------

/** The guitar's canvas overhangs the stage by this much on every side. */
const BLEED = 0.14

export function guitar(ctx, W, H) {
  const rand = seeded(1912)
  const k = W / (STAGE_W * (1 + 2 * BLEED))
  const angle = (GUITAR.angle * Math.PI) / 180
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)

  // Two frames to draw in: the stage, and the guitar's own, in centimetres
  // from the sound hole with x running up the neck.
  const stage = () => ctx.setTransform(k, 0, 0, k, STAGE_W * BLEED * k, STAGE_H * BLEED * k)
  const local = () => {
    stage()
    ctx.translate(GUITAR.x, GUITAR.y)
    ctx.rotate(angle)
    ctx.scale(GUITAR.cm, GUITAR.cm)
  }
  // A stage-space offset, as the guitar's frame sees it.
  const toLocal = (dx, dy) => [(dx * cos + dy * sin) / GUITAR.cm, (-dx * sin + dy * cos) / GUITAR.cm]
  // Shadows fall down and to the right; canvas shadows ignore the transform.
  const shadow = (blur, dx, dy, alpha = 0.8) => {
    ctx.shadowColor = `rgba(0,0,0,${alpha})`
    ctx.shadowBlur = blur * k
    ctx.shadowOffsetX = dx * k
    ctx.shadowOffsetY = dy * k
  }
  const noShadow = () => {
    ctx.shadowColor = 'transparent'
  }
  const line = (x0, y0, x1, y1) => {
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    ctx.lineTo(x1, y1)
    ctx.stroke()
  }
  const box = (x, y, w, h, r) => {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
  }

  ctx.clearRect(0, 0, W, H)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  // The body's outline: shoulders, upper bout, waist, lower bout, and back.
  const body = () => {
    ctx.beginPath()
    ctx.moveTo(15, -3.2)
    ctx.bezierCurveTo(15, -11, 11, -14, 5, -14)
    ctx.bezierCurveTo(0.5, -14, -1, -11.75, -5, -11.75)
    ctx.bezierCurveTo(-11, -11.75, -13.5, -18.5, -21, -18.5)
    ctx.bezierCurveTo(-29, -18.5, -33.5, -10.5, -33.5, 0)
    ctx.bezierCurveTo(-33.5, 10.5, -29, 18.5, -21, 18.5)
    ctx.bezierCurveTo(-13.5, 18.5, -11, 11.75, -5, 11.75)
    ctx.bezierCurveTo(-1, 11.75, 0.5, 14, 5, 14)
    ctx.bezierCurveTo(11, 14, 15, 11, 15, 3.2)
    ctx.closePath()
  }

  // Its shadow on the table.
  local()
  body()
  shadow(18, 7, 10, 0.9)
  ctx.fillStyle = '#000'
  ctx.fill()
  noShadow()

  // The soundboard: spruce under a single lamp.
  ctx.save()
  body()
  ctx.clip()
  stage()
  let paint = ctx.createRadialGradient(96, 104, 8, 96, 104, 290)
  paint.addColorStop(0, '#949494')
  paint.addColorStop(0.3, '#686868')
  paint.addColorStop(0.68, '#363636')
  paint.addColorStop(1, '#1a1a1a')
  ctx.fillStyle = paint
  ctx.fillRect(-80, -80, 560, 460)

  // Grain, running the length of the top: dark winter lines, a few pale ones.
  local()
  for (let y = -19; y < 19; y += 0.14 + rand() * 0.2) {
    const drift = (rand() - 0.5) * 0.5
    ctx.beginPath()
    ctx.moveTo(-34, y)
    ctx.bezierCurveTo(-18, y + drift, -2, y - drift, 16, y + drift * 0.4)
    const pale = rand() < 0.22
    ctx.strokeStyle = pale ? `rgba(255,255,255,${0.03 + rand() * 0.06})` : `rgba(0,0,0,${0.05 + rand() * 0.2})`
    ctx.lineWidth = 0.035 + rand() * 0.07
    ctx.stroke()
  }
  // The seam where the two halves of the top are joined.
  ctx.strokeStyle = 'rgba(0,0,0,0.22)'
  ctx.lineWidth = 0.05
  line(-34, 0, 16, 0)

  // The lacquer catching the lamp: a soft band across the upper bout.
  stage()
  paint = ctx.createLinearGradient(20, 50, 190, 250)
  paint.addColorStop(0.2, 'rgba(255,255,255,0)')
  paint.addColorStop(0.36, 'rgba(255,255,255,0.13)')
  paint.addColorStop(0.5, 'rgba(255,255,255,0)')
  ctx.fillStyle = paint
  ctx.fillRect(-80, -80, 560, 460)

  // The top darkens toward its edge, where the lacquer pools and the plate
  // rolls over: soft strokes on the outline, of which the clip keeps the
  // inner half.
  local()
  body()
  for (const [width, alpha] of [[9, 0.05], [6.5, 0.06], [4.4, 0.07], [2.8, 0.09], [1.7, 0.12]]) {
    ctx.lineWidth = width
    ctx.strokeStyle = `rgba(0,0,0,${alpha})`
    ctx.stroke()
  }

  // Binding and purfling, the same way, laid widest first so each stroke
  // leaves a line of the one before.
  for (const [width, colour] of [[1.04, '#0b0b0b'], [0.86, '#d6d6d6'], [0.72, '#0f0f0f'], [0.54, '#ededed']]) {
    ctx.lineWidth = width
    ctx.strokeStyle = colour
    ctx.stroke()
  }
  ctx.restore()

  // The rosette: line borders around a mosaic band.
  local()
  const ring = (r0, r1, colour) => {
    ctx.beginPath()
    ctx.arc(0, 0, (r0 + r1) / 2, 0, TAU)
    ctx.lineWidth = r1 - r0
    ctx.strokeStyle = colour
    ctx.stroke()
  }
  ctx.lineCap = 'butt'
  ring(4.4, 6.95, '#151515')
  ring(4.52, 4.66, '#d2d2d2')
  ring(4.76, 4.84, '#bdbdbd')
  ring(6.5, 6.58, '#bdbdbd')
  ring(6.68, 6.82, '#d2d2d2')
  const TILES = 60
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < TILES; i++) {
      const from = ((i + row * 0.5) / TILES) * TAU
      ctx.beginPath()
      ctx.arc(0, 0, 5.2 + row * 0.47, from, from + (TAU / TILES) * 0.5)
      ctx.lineWidth = 0.4
      ctx.strokeStyle = row === 1 ? '#f0f0f0' : '#a9a9a9'
      ctx.stroke()
    }
  }

  // The sound hole, and the thickness of the top where the lamp reaches in.
  ctx.beginPath()
  ctx.arc(0, 0, 4.25, 0, TAU)
  ctx.fillStyle = '#020202'
  ctx.fill()
  const [lx, ly] = toLocal(0.6, 0.8)
  const lit = Math.atan2(ly, lx)
  ctx.beginPath()
  ctx.arc(0, 0, 4.12, lit - 1.15, lit + 1.15)
  ctx.lineWidth = 0.22
  ctx.strokeStyle = 'rgba(255,255,255,0.2)'
  ctx.stroke()
  // A brace seen through the hole, barely.
  ctx.save()
  ctx.beginPath()
  ctx.arc(0, 0, 4.0, 0, TAU)
  ctx.clip()
  ctx.fillStyle = 'rgba(255,255,255,0.035)'
  ctx.fillRect(-2.2, -5, 1.1, 10)
  ctx.restore()
  ctx.lineCap = 'round'

  // The bridge: wings, the block the strings are tied to, and the bone saddle.
  shadow(5, 2.2, 3, 0.75)
  box(-19.55, -9.4, 2.35, 18.8, 0.7)
  paint = ctx.createLinearGradient(-19.55, 0, -17.2, 0)
  paint.addColorStop(0, '#242424')
  paint.addColorStop(1, '#101010')
  ctx.fillStyle = paint
  ctx.fill()
  box(-19.9, -4.5, 3.05, 9, 0.25)
  ctx.fillStyle = '#1b1b1b'
  ctx.fill()
  noShadow()
  // The lamp on the wings' near edge.
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'
  ctx.lineWidth = 0.07
  line(-19.4, -8.8, -19.4, 8.8)
  box(-19.9, -4.35, 1.35, 8.7, 0.15)
  ctx.fillStyle = '#2c2c2c'
  ctx.fill()
  ctx.strokeStyle = 'rgba(235,235,235,0.75)'
  ctx.lineWidth = 0.09
  line(-19.82, -4.25, -19.82, 4.25)
  line(-18.62, -4.25, -18.62, 4.25)
  box(-17.68, -4.05, 0.36, 8.1, 0.12)
  ctx.fillStyle = '#eeeeee'
  ctx.fill()

  // The fingerboard, raised off the top, its frets, the nut and the head.
  const half = (x) => 3.3 - ((x - 4.25) * 0.7) / (NUT - 4.25)
  const board = () => {
    ctx.beginPath()
    ctx.moveTo(4.25, -3.3)
    ctx.lineTo(NUT, -2.6)
    ctx.lineTo(NUT, 2.6)
    ctx.lineTo(4.25, 3.3)
    ctx.closePath()
  }

  // The head first, so the board and nut lie over its root.
  shadow(8, 3, 5, 0.8)
  ctx.beginPath()
  ctx.moveTo(NUT + 0.4, -2.7)
  ctx.bezierCurveTo(NUT + 1.6, -2.8, NUT + 2, -3.7, NUT + 3.4, -3.7)
  ctx.lineTo(NUT + 18, -3.7)
  ctx.bezierCurveTo(NUT + 19.6, -3.7, NUT + 19.4, -1.4, NUT + 20.4, 0)
  ctx.bezierCurveTo(NUT + 19.4, 1.4, NUT + 19.6, 3.7, NUT + 18, 3.7)
  ctx.lineTo(NUT + 3.4, 3.7)
  ctx.bezierCurveTo(NUT + 2, 3.7, NUT + 1.6, 2.8, NUT + 0.4, 2.7)
  ctx.closePath()
  paint = ctx.createLinearGradient(NUT, -3.7, NUT, 3.7)
  paint.addColorStop(0, '#3a3a3a')
  paint.addColorStop(1, '#161616')
  ctx.fillStyle = paint
  ctx.fill()
  noShadow()
  for (const side of [-1, 1]) {
    box(NUT + 4.2, side * 1.65 - 0.75, 12.6, 1.5, 0.75)
    ctx.fillStyle = '#030303'
    ctx.fill()
    for (let n = 0; n < 3; n++) {
      const x = NUT + 6 + n * 4.1
      // The roller in the slot, the peg through the side, and its button.
      ctx.strokeStyle = '#d9d9d9'
      ctx.lineWidth = 0.55
      line(x, side * 1.05, x, side * 2.25)
      ctx.strokeStyle = '#8f8f8f'
      ctx.lineWidth = 0.28
      line(x, side * 3.7, x, side * 4.9)
      ctx.beginPath()
      ctx.ellipse(x, side * 5.5, 0.95, 0.7, 0, 0, TAU)
      ctx.fillStyle = '#cfcfcf'
      ctx.fill()
    }
  }

  shadow(6, 2.6, 3.6, 0.8)
  board()
  paint = ctx.createLinearGradient(4.25, 0, NUT, 0)
  paint.addColorStop(0, '#1c1c1c')
  paint.addColorStop(0.5, '#141414')
  paint.addColorStop(1, '#101010')
  ctx.fillStyle = paint
  ctx.fill()
  noShadow()
  // The board's lit edge.
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'
  ctx.lineWidth = 0.08
  line(4.25, -3.3, NUT, -2.6)

  const [sx, sy] = toLocal(0.6, 0.8)
  for (let n = 1; n <= 18; n++) {
    const x = NUT - 65 * (1 - 2 ** (-n / 12))
    const h = half(x) - 0.04
    ctx.strokeStyle = 'rgba(0,0,0,0.7)'
    ctx.lineWidth = 0.3
    line(x + sx * 0.5, -h + 0.1, x + sx * 0.5, h - 0.1)
    ctx.strokeStyle = '#9d9d9d'
    ctx.lineWidth = 0.24
    line(x, -h, x, h)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 0.08
    line(x - sx * 0.25, -h, x - sx * 0.25, h)
  }
  box(NUT - 0.1, -2.68, 0.6, 5.36, 0.1)
  ctx.fillStyle = '#e9e9e9'
  ctx.fill()

  // The strings: tied at the block, over the saddle, up the board to the
  // rollers. Each lays a shadow first, a short way off on the board and
  // further on the top, and none over the hole.
  const across = (i, x) => {
    const [atSaddle, atNut] = STRINGS[i]
    return atSaddle + ((atNut - atSaddle) * (x - SADDLE)) / (NUT - SADDLE)
  }
  STRINGS.forEach(([, , thick], i) => {
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'
    ctx.lineWidth = thick + 0.05
    for (const [from, to, drop] of [[SADDLE + 0.4, -6.9, 1.1], [4.3, NUT, 0.45]]) {
      line(from + sx * drop, across(i, from) + sy * drop, to + sx * drop, across(i, to) + sy * drop)
    }
  })
  STRINGS.forEach(([atSaddle, atNut, thick], i) => {
    const wound = i > 2
    const roller = NUT + 6 + (wound ? i - 3 : 2 - i) * 4.1
    const path = () => {
      ctx.beginPath()
      ctx.moveTo(-19.2, atSaddle)
      ctx.lineTo(SADDLE, atSaddle)
      ctx.lineTo(NUT + 0.2, atNut)
      ctx.lineTo(roller, (wound ? 1 : -1) * 1.65)
    }
    // Wound basses are silver and round; the trebles are clear nylon.
    if (wound) {
      ctx.strokeStyle = '#6f6f6f'
      ctx.lineWidth = thick + 0.05
      path()
      ctx.stroke()
    }
    paint = ctx.createLinearGradient(SADDLE, 0, NUT, 0)
    const dim = wound ? 0.72 : 0.5
    paint.addColorStop(0, `rgba(255,255,255,${dim})`)
    paint.addColorStop(0.1, 'rgba(255,255,255,1)')
    paint.addColorStop(0.2, `rgba(255,255,255,${dim})`)
    paint.addColorStop(1, `rgba(255,255,255,${dim * 0.75})`)
    ctx.strokeStyle = paint
    ctx.lineWidth = wound ? thick * 0.7 : thick
    path()
    ctx.stroke()
    // The knot on the tie block.
    ctx.strokeStyle = 'rgba(240,240,240,0.85)'
    ctx.lineWidth = thick + 0.06
    line(-19.75, atSaddle, -18.7, atSaddle)
  })

  // One lamp, up and to the left: everything falls off into the dark from it.
  stage()
  ctx.globalCompositeOperation = 'source-atop'
  paint = ctx.createRadialGradient(100, 104, 70, 100, 104, 330)
  paint.addColorStop(0, 'rgba(0,0,0,0)')
  paint.addColorStop(0.45, 'rgba(0,0,0,0.34)')
  paint.addColorStop(0.8, 'rgba(0,0,0,0.74)')
  paint.addColorStop(1, 'rgba(0,0,0,0.92)')
  ctx.fillStyle = paint
  ctx.fillRect(-80, -80, 560, 460)

  // Where the canvas overhangs a plate wider or taller than the stage, the
  // guitar fades out instead of ending at the canvas's edge.
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalCompositeOperation = 'destination-out'
  const fade = (x0, y0, x1, y1) => {
    paint = ctx.createLinearGradient(x0, y0, x1, y1)
    paint.addColorStop(0, 'rgba(0,0,0,1)')
    paint.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = paint
    ctx.fillRect(0, 0, W, H)
  }
  const edge = (BLEED / (1 + 2 * BLEED)) * 0.85
  fade(0, 0, W * edge, 0)
  fade(W, 0, W * (1 - edge), 0)
  fade(0, 0, 0, H * edge)
  fade(0, H, 0, H * (1 - edge))
  ctx.globalCompositeOperation = 'source-over'
}

// ---- Knitting ----------------------------------------------------------------

// Yarn: a dark stroke under a grey one under a pale one, which reads as round.
function yarn(ctx, draw, width, tone = 190) {
  const passes = [
    [width * 1.5, 'rgba(0,0,0,0.85)', 0],
    [width, `rgb(${tone * 0.78},${tone * 0.78},${tone * 0.78})`, 0],
    [width * 0.55, `rgb(${tone},${tone},${tone})`, -0.14],
    [width * 0.2, `rgb(${Math.min(255, tone + 55)},${Math.min(255, tone + 55)},${Math.min(255, tone + 55)})`, -0.26],
  ]
  for (const [w, colour, lift] of passes) {
    ctx.save()
    ctx.translate(lift * width, lift * width)
    ctx.lineWidth = w
    ctx.strokeStyle = colour
    ctx.beginPath()
    draw()
    ctx.stroke()
    ctx.restore()
  }
}

/**
 * The scarf: stockinette, a V per stitch, each V's point tucked into the one
 * below it. Row 0 is the newest, at the top; the cast-on edge is at the bottom.
 */
export function fabric(ctx, W, H) {
  const rand = seeded(77)
  const { cols, rows } = KNIT
  const sw = W / cols
  const sh = H / rows
  const thick = sw * 0.36
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#0d0d0d'
  ctx.fillRect(0, 0, W, H)
  ctx.lineCap = 'round'

  // Two darker stripes across a pale scarf.
  const tone = (row) => {
    const fromEdge = rows - 1 - row
    return (fromEdge >= 4 && fromEdge <= 5) || (fromEdge >= 9 && fromEdge <= 10) ? 118 : 196
  }

  for (let row = rows; row >= -1; row--) {
    for (let col = 0; col < cols; col++) {
      const x = col * sw
      const y = row * sh
      const jx = (rand() - 0.5) * sw * 0.07
      const shade = tone(Math.max(0, Math.min(rows - 1, row))) + (rand() - 0.5) * 16
      for (const side of [-1, 1]) {
        yarn(
          ctx,
          () => {
            ctx.moveTo(x + sw / 2 + side * sw * 0.36 + jx, y - sh * 0.3)
            ctx.quadraticCurveTo(x + sw / 2 + side * sw * 0.34, y + sh * 0.45, x + sw / 2 + side * sw * 0.04, y + sh * 1.12)
          },
          thick,
          shade
        )
      }
    }
  }

  // The cast-on edge: a row of small bumps.
  for (let col = 0; col < cols; col++) {
    yarn(
      ctx,
      () => {
        ctx.moveTo(col * sw + sw * 0.12, H - thick * 0.6)
        ctx.lineTo(col * sw + sw * 0.88, H - thick * 0.6)
      },
      thick * 0.9,
      176
    )
  }

  // Stockinette rolls at its sides: the edges turn away from the light.
  ctx.globalCompositeOperation = 'source-atop'
  let paint = ctx.createLinearGradient(0, 0, W, 0)
  paint.addColorStop(0, 'rgba(0,0,0,0.75)')
  paint.addColorStop(0.1, 'rgba(0,0,0,0.12)')
  paint.addColorStop(0.3, 'rgba(0,0,0,0)')
  paint.addColorStop(0.78, 'rgba(0,0,0,0.1)')
  paint.addColorStop(1, 'rgba(0,0,0,0.8)')
  ctx.fillStyle = paint
  ctx.fillRect(0, 0, W, H)
  paint = ctx.createLinearGradient(0, 0, 0, H)
  paint.addColorStop(0, 'rgba(0,0,0,0)')
  paint.addColorStop(1, 'rgba(0,0,0,0.45)')
  ctx.fillStyle = paint
  ctx.fillRect(0, 0, W, H)
  ctx.globalCompositeOperation = 'source-over'
}

// A needle: polished metal, pointed at one end and capped at the other.
function drawNeedle(ctx, tipX, tipY, capX, capY, thick) {
  const length = Math.hypot(capX - tipX, capY - tipY)
  ctx.save()
  ctx.translate(tipX, tipY)
  ctx.rotate(Math.atan2(capY - tipY, capX - tipX))
  const r = thick / 2
  const metal = ctx.createLinearGradient(0, -r, 0, r)
  metal.addColorStop(0, '#5c5c5c')
  metal.addColorStop(0.28, '#fbfbfb')
  metal.addColorStop(0.55, '#b5b5b5')
  metal.addColorStop(1, '#4a4a4a')
  ctx.shadowColor = 'rgba(0,0,0,0.75)'
  ctx.shadowBlur = thick * 1.2
  ctx.shadowOffsetX = thick * 0.5
  ctx.shadowOffsetY = thick * 0.8
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(thick * 1.6, -r, thick * 3.4, -r)
  ctx.lineTo(length, -r)
  ctx.lineTo(length, r)
  ctx.lineTo(thick * 3.4, r)
  ctx.quadraticCurveTo(thick * 1.6, r, 0, 0)
  ctx.closePath()
  ctx.fillStyle = metal
  ctx.fill()
  const cap = ctx.createRadialGradient(length - thick * 0.35, -thick * 0.4, thick * 0.1, length, 0, thick * 1.2)
  cap.addColorStop(0, '#ffffff')
  cap.addColorStop(0.45, '#bcbcbc')
  cap.addColorStop(1, '#4e4e4e')
  ctx.beginPath()
  ctx.arc(length, 0, thick * 1.15, 0, TAU)
  ctx.fillStyle = cap
  ctx.fill()
  ctx.restore()
}

/** The working needle on its own, lying left to right, to be turned by CSS. */
export function needle(ctx, W, H) {
  ctx.clearRect(0, 0, W, H)
  const thick = H * 0.3
  drawNeedle(ctx, H * 0.3, H / 2, W - H * 0.5, H / 2, thick)
}

/**
 * What stays put over the scarf: the needle that holds the stitches, the loops
 * on it, and the strand running off to the ball. Drawn in the knitting's own
 * frame, with the canvas overhanging it by RIG.x and RIG.y.
 */
export const RIG = { x: 24, y: 30, w: 190, h: 150 }

export function rig(ctx, W, H) {
  const k = W / RIG.w
  const { cols, stitch } = KNIT
  ctx.clearRect(0, 0, W, H)
  ctx.setTransform(k, 0, 0, k, RIG.x * k, RIG.y * k)
  ctx.lineCap = 'round'

  // The strand to the ball, under everything.
  yarn(
    ctx,
    () => {
      ctx.moveTo(cols * stitch + 1, -2)
      ctx.bezierCurveTo(cols * stitch + 24, -12, cols * stitch + 38, 18, cols * stitch + 24, 50)
      ctx.bezierCurveTo(cols * stitch + 16, 68, cols * stitch + 20, 80, cols * stitch + 32, 92)
    },
    2.1,
    184
  )

  drawNeedle(ctx, cols * stitch + 30, -2, -11, -2, 3.3)

  // A loop over the needle for every column.
  for (let col = 0; col < cols; col++) {
    const x = col * stitch + stitch / 2
    yarn(
      ctx,
      () => {
        ctx.moveTo(x - stitch * 0.4, 1.6)
        ctx.bezierCurveTo(x - stitch * 0.42, -4.6, x + stitch * 0.3, -5.2, x + stitch * 0.34, 1.4)
      },
      2.1,
      200
    )
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0)
}

/** The ball, as wound: bands of parallel turns laid over one another. */
export function ball(ctx, W) {
  const rand = seeded(42)
  const R = W / 2
  const thick = W * 0.036
  ctx.clearRect(0, 0, W, W)
  ctx.save()
  ctx.translate(R, R)
  ctx.beginPath()
  ctx.arc(0, 0, R - 0.5, 0, TAU)
  ctx.clip()
  ctx.fillStyle = '#3d3d3d'
  ctx.fillRect(-R, -R, W, W)
  ctx.lineCap = 'butt'
  for (let band = 0; band < 30; band++) {
    const turn = rand() * TAU
    const lean = 0.06 + rand() * 0.72
    const turns = 4 + Math.floor(rand() * 5)
    const tone = 168 + rand() * 46
    for (let n = 0; n < turns; n++) {
      const squash = Math.min(0.985, lean + n * 0.052)
      yarn(ctx, () => ctx.ellipse(0, 0, R, R * squash, turn, 0, Math.PI), thick, tone)
    }
  }
  ctx.restore()
}
