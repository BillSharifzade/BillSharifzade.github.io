// Painters for the Words & Thought figure: the pages of an open book of poems,
// and a candle with its flame. Each draws once into a canvas; CSS moves what
// is laid over them. Loaded on demand by HobbyWords (see useFigure).

import { seeded } from './rand.js'

const TAU = Math.PI * 2
const FONT = "'JetBrains Mono', monospace"

// ---- The book ----------------------------------------------------------------

/** A page, in stage units (HobbyWords.css has the same numbers). */
const PAGE_W = 128

// William Blake, "Auguries of Innocence" (c. 1803): the quatrain it opens with.
const POEM = {
  title: 'AUGURIES OF INNOCENCE',
  lines: [
    'To see a World in a Grain of Sand',
    'And a Heaven in a Wild Flower,',
    'Hold Infinity in the palm of your hand',
    'And Eternity in an hour.',
  ],
  by: '— William Blake',
}

// The turning leaf carries copies of both pages, so each side is painted once
// at a given size and the copies are drawn from it.
const pages = new Map()

export function page(ctx, W, H, { side = 'r' }) {
  const kept = pages.get(side)
  if (kept && kept.width === W && kept.height === H) {
    ctx.clearRect(0, 0, W, H)
    ctx.drawImage(kept, 0, 0)
    return
  }
  paintPage(ctx, W, H, side === 'l')
  const copy = document.createElement('canvas')
  copy.width = W
  copy.height = H
  copy.getContext('2d').drawImage(ctx.canvas, 0, 0)
  pages.set(side, copy)
}

function paintPage(ctx, W, H, left) {
  const rand = seeded(left ? 31 : 37)
  const u = W / PAGE_W
  ctx.setTransform(1, 0, 0, 1, 0, 0)

  // Paper: a tooth of light and dark specks, and a few fibres.
  ctx.fillStyle = '#d7d7d7'
  ctx.fillRect(0, 0, W, H)
  for (let i = 0; i < 2600; i++) {
    const dark = rand() < 0.55
    ctx.fillStyle = dark ? `rgba(0,0,0,${0.02 + rand() * 0.05})` : `rgba(255,255,255,${0.05 + rand() * 0.12})`
    const s = u * (0.25 + rand() * 0.5)
    ctx.fillRect(rand() * W, rand() * H, s, s)
  }
  ctx.lineCap = 'round'
  ctx.lineWidth = u * 0.16
  for (let i = 0; i < 46; i++) {
    const x = rand() * W
    const y = rand() * H
    const a = rand() * TAU
    const l = u * (2 + rand() * 6)
    ctx.strokeStyle = `rgba(0,0,0,${0.04 + rand() * 0.06})`
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + (Math.cos(a + 0.7) * l) / 2, y + (Math.sin(a + 0.7) * l) / 2, x + Math.cos(a) * l, y + Math.sin(a) * l)
    ctx.stroke()
  }

  // The type, a little uneven in its inking.
  ctx.textBaseline = 'alphabetic'
  const ink = (alpha) => `rgba(20,20,20,${alpha})`
  if (left) {
    const x0 = 14 * u
    ctx.font = `500 ${3.3 * u}px ${FONT}`
    ctx.fillStyle = ink(0.75)
    ctx.fillText(POEM.title, x0, 47 * u)
    ctx.font = `400 ${4.2 * u}px ${FONT}`
    POEM.lines.forEach((line, i) => {
      ctx.fillStyle = ink(0.82 + rand() * 0.1)
      ctx.fillText(line, x0, (61 + i * 7.6) * u)
    })
    ctx.font = `400 ${3.5 * u}px ${FONT}`
    ctx.fillStyle = ink(0.7)
    ctx.textAlign = 'right'
    ctx.fillText(POEM.by, W - 14 * u, (61 + 4 * 7.6 + 3) * u)
  }
  ctx.textAlign = 'center'
  ctx.font = `400 ${3.3 * u}px ${FONT}`
  ctx.fillStyle = ink(0.55)
  ctx.fillText(left ? '42' : '43', W / 2, H - 9 * u)
  ctx.textAlign = 'left'

  // The page's shape in the light: it curves down into the gutter, away from
  // the lamp, catches the light on its crest, and rolls over at the fore-edge.
  const spine = left ? W : 0
  const into = left ? -1 : 1
  const band = (from, to, stops) => {
    const paint = ctx.createLinearGradient(spine + into * from * W, 0, spine + into * to * W, 0)
    for (const [at, colour] of stops) paint.addColorStop(at, colour)
    ctx.fillStyle = paint
    ctx.fillRect(0, 0, W, H)
  }
  band(0, 0.24, [[0, 'rgba(0,0,0,0.62)'], [0.18, 'rgba(0,0,0,0.34)'], [0.55, 'rgba(0,0,0,0.1)'], [1, 'rgba(0,0,0,0)']])
  band(0.12, 0.46, [[0, 'rgba(255,255,255,0)'], [0.45, 'rgba(255,255,255,0.12)'], [1, 'rgba(255,255,255,0)']])
  band(1, 0.9, [[0, 'rgba(0,0,0,0.3)'], [1, 'rgba(0,0,0,0)']])

  // One lamp, up and to the left of the book: the spread falls off from it.
  const ox = left ? 0 : W
  const lamp = ctx.createRadialGradient(-0.3 * W - ox, -0.55 * H, 0.5 * W, -0.3 * W - ox, -0.55 * H, 2.9 * W)
  lamp.addColorStop(0, 'rgba(0,0,0,0)')
  lamp.addColorStop(0.45, 'rgba(0,0,0,0.22)')
  lamp.addColorStop(1, 'rgba(0,0,0,0.62)')
  ctx.fillStyle = lamp
  ctx.fillRect(0, 0, W, H)
}

// ---- The candle ----------------------------------------------------------------

// Drawn in its own units, 60 × 104, lit by its own flame; the wick stands at
// (30, 38) and the dish rests on the desk at y 98.
const CANDLE_W = 60
const CANDLE_H = 104

export function candle(ctx, W, H) {
  ctx.setTransform(W / CANDLE_W, 0, 0, H / CANDLE_H, 0, 0)
  ctx.clearRect(0, 0, CANDLE_W, CANDLE_H)
  ctx.lineCap = 'round'

  // Its shadow where the dish stands.
  ctx.save()
  ctx.translate(30, 99)
  ctx.scale(1, 0.24)
  let paint = ctx.createRadialGradient(0, 0, 4, 0, 0, 30)
  paint.addColorStop(0, 'rgba(0,0,0,0.9)')
  paint.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = paint
  ctx.beginPath()
  ctx.arc(0, 0, 30, 0, TAU)
  ctx.fill()
  ctx.restore()

  // The dish: its side, then its face, brightest by the candle's foot.
  ctx.beginPath()
  ctx.ellipse(30, 95.5, 23, 5.8, 0, 0, Math.PI)
  ctx.lineTo(7, 93)
  ctx.ellipse(30, 93, 23, 5.8, 0, Math.PI, 0, true)
  ctx.closePath()
  paint = ctx.createLinearGradient(7, 0, 53, 0)
  paint.addColorStop(0, '#1a1a1a')
  paint.addColorStop(0.4, '#6a6a6a')
  paint.addColorStop(0.55, '#4a4a4a')
  paint.addColorStop(1, '#111')
  ctx.fillStyle = paint
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(30, 93, 23, 5.8, 0, 0, TAU)
  paint = ctx.createRadialGradient(30, 91, 2, 30, 93, 24)
  paint.addColorStop(0, '#9a9a9a')
  paint.addColorStop(0.45, '#4c4c4c')
  paint.addColorStop(1, '#1c1c1c')
  ctx.fillStyle = paint
  ctx.fill()
  ctx.lineWidth = 0.7
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'
  ctx.beginPath()
  ctx.ellipse(30, 93, 22.4, 5.4, 0, Math.PI * 1.05, Math.PI * 1.95)
  ctx.stroke()

  // The socket the candle stands in.
  ctx.beginPath()
  ctx.moveTo(22.5, 92)
  ctx.lineTo(22.5, 86.5)
  ctx.ellipse(30, 86.5, 7.5, 1.9, 0, Math.PI, 0)
  ctx.lineTo(37.5, 92)
  ctx.ellipse(30, 92, 7.5, 1.9, 0, 0, Math.PI)
  ctx.closePath()
  ctx.fillStyle = cylinder(ctx, 22.5, 37.5, 0.9)
  ctx.fill()

  // The candle: wax, glowing where the flame is close and dimming downward.
  const wax = () => {
    ctx.beginPath()
    ctx.moveTo(24.5, 87)
    ctx.lineTo(24.5, 40)
    ctx.quadraticCurveTo(25, 38.6, 27, 38.8)
    ctx.lineTo(33, 38.8)
    ctx.quadraticCurveTo(35, 38.6, 35.5, 40)
    ctx.lineTo(35.5, 87)
    ctx.ellipse(30, 87, 5.5, 1.4, 0, 0, Math.PI)
    ctx.closePath()
  }
  wax()
  ctx.fillStyle = cylinder(ctx, 24.5, 35.5, 1.25)
  ctx.fill()
  ctx.save()
  wax()
  ctx.clip()
  paint = ctx.createLinearGradient(0, 38, 0, 88)
  paint.addColorStop(0, 'rgba(255,255,255,0.55)')
  paint.addColorStop(0.18, 'rgba(255,255,255,0.12)')
  paint.addColorStop(0.5, 'rgba(0,0,0,0.2)')
  paint.addColorStop(1, 'rgba(0,0,0,0.72)')
  ctx.fillStyle = paint
  ctx.fillRect(20, 36, 20, 54)
  ctx.restore()

  // Drips down its sides.
  for (const [x, from, to, w] of [[25.4, 40, 55, 1.6], [34.7, 40, 47.5, 1.4], [29, 40, 43.5, 1.1]]) {
    ctx.strokeStyle = 'rgba(235,235,235,0.6)'
    ctx.lineWidth = w
    ctx.beginPath()
    ctx.moveTo(x, from)
    ctx.lineTo(x, to)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'
    ctx.lineWidth = w * 0.35
    ctx.beginPath()
    ctx.moveTo(x - w * 0.15, from + 1)
    ctx.lineTo(x - w * 0.15, to - 0.6)
    ctx.stroke()
  }

  // The pool at the top, and the wick standing in it.
  ctx.beginPath()
  ctx.ellipse(30, 39.6, 5, 1.3, 0, 0, TAU)
  ctx.fillStyle = 'rgba(255,255,255,0.75)'
  ctx.fill()
  ctx.strokeStyle = '#151515'
  ctx.lineWidth = 0.75
  ctx.beginPath()
  ctx.moveTo(30, 39.8)
  ctx.quadraticCurveTo(29.9, 36.5, 30.6, 34.6)
  ctx.stroke()
}

// A lathe-turned or poured cylinder, lit from in front and a little left.
function cylinder(ctx, x0, x1, light) {
  const paint = ctx.createLinearGradient(x0, 0, x1, 0)
  const g = (v) => {
    const c = Math.min(255, Math.round(v * light))
    return `rgb(${c},${c},${c})`
  }
  paint.addColorStop(0, g(60))
  paint.addColorStop(0.3, g(150))
  paint.addColorStop(0.45, g(172))
  paint.addColorStop(0.75, g(110))
  paint.addColorStop(1, g(48))
  return paint
}

/** The flame, alone, to be moved by CSS: 12 × 30 units, its foot at (6, 27). */
export function flame(ctx, W) {
  const k = W / 12
  ctx.setTransform(k, 0, 0, k, 0, 0)
  ctx.clearRect(0, 0, 12, 30)
  const tongue = (w, top, bottom) => {
    ctx.beginPath()
    ctx.moveTo(6, top)
    ctx.bezierCurveTo(6 + w * 0.25, top + (bottom - top) * 0.32, 6 + w, bottom - (bottom - top) * 0.32, 6 + w * 0.82, bottom - w * 0.5)
    ctx.bezierCurveTo(6 + w * 0.6, bottom + w * 0.12, 6 - w * 0.6, bottom + w * 0.12, 6 - w * 0.82, bottom - w * 0.5)
    ctx.bezierCurveTo(6 - w, bottom - (bottom - top) * 0.32, 6 - w * 0.25, top + (bottom - top) * 0.32, 6, top)
    ctx.closePath()
  }
  // A halo, the outer flame, its bright body, and the dim root by the wick.
  ctx.shadowColor = 'rgba(255,255,255,0.8)'
  ctx.shadowBlur = 4 * k
  tongue(3.6, 1.5, 27)
  let paint = ctx.createLinearGradient(0, 1.5, 0, 27)
  paint.addColorStop(0, 'rgba(255,255,255,0)')
  paint.addColorStop(0.25, 'rgba(255,255,255,0.75)')
  paint.addColorStop(0.7, 'rgba(240,240,240,0.9)')
  paint.addColorStop(1, 'rgba(150,150,150,0.55)')
  ctx.fillStyle = paint
  ctx.fill()
  ctx.shadowColor = 'transparent'
  tongue(2.3, 7, 25.5)
  paint = ctx.createRadialGradient(6, 18, 0.5, 6, 18, 9)
  paint.addColorStop(0, '#ffffff')
  paint.addColorStop(1, 'rgba(255,255,255,0.6)')
  ctx.fillStyle = paint
  ctx.fill()
  tongue(1.5, 19.5, 27)
  ctx.fillStyle = 'rgba(70,70,70,0.65)'
  ctx.fill()
}
