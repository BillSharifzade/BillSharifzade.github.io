/**
 * The hero's sounds, synthesized: nothing is downloaded but this file, and it
 * only arrives once the page is up (sound.js imports it on demand).
 *
 * Every cue is a function of (context, bus, start time, level, options, skip)
 * that builds a handful of one-shot nodes and lets them go when they end. The
 * cues know nothing about the page, so the same builders play live and render
 * into an OfflineAudioContext, which is how their levels were measured.
 */

// ---- The knobs ------------------------------------------------------------
// 1 is "as designed", 0 silences a cue, 2 is twice as loud (+6 dB). `master`
// scales everything; `reverb` is how much room the sounds sit in.
export const LEVELS = {
  master: 1,
  reverb: 1,
  strike: 1, // the lightning: leader, crack, zap and the thunder after it
  power: 1, // the processor charging up under the thunder
  kernel: 1, // a kernel line printing
  service: 1, // an [ OK ] line printing
  part: 1, // a part of the board switching on
  up: 1, // Linux is up
  rise: 1, // the ASCII backdrop rising
  print: 1, // the stepper printing the photo
  photo: 1, // the photo is on the chip
  down: 1, // reboot: the power running down
  strip: 1, // reboot: the print coming off
  ui: 1, // the sound switch itself
  probe: 1, // pointing at a part of the board
}

// D major pentatonic: everything with a pitch is taken from it, so cues that
// overlap agree with each other.
const D4 = 293.66
const E5 = 659.26
const FS4 = 369.99
const A4 = 440
const B4 = 493.88
const D5 = 587.33
const FS5 = 739.99
const PARTS = [D4, FS4, A4, B4, D5]

const ZERO = 0.0001 // -80 dB: as far down as an exponential ramp may go

// ---- Building blocks ------------------------------------------------------

const noises = new WeakMap()

// 3.2 s of noise per colour and context, made on first use. Sources start at
// a random offset, so no two cues read the same stretch.
function noise(ctx, colour) {
  let set = noises.get(ctx)
  if (!set) noises.set(ctx, (set = {}))
  if (set[colour]) return set[colour]
  const buf = ctx.createBuffer(1, Math.round(ctx.sampleRate * 3.2), ctx.sampleRate)
  const d = buf.getChannelData(0)
  let [b0, b1, b2, last, sum, max] = [0, 0, 0, 0, 0, 0]
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1
    if (colour === 'brown') {
      last = (last + 0.02 * w) / 1.02
      d[i] = last
    } else if (colour === 'pink') {
      b0 = 0.99765 * b0 + w * 0.099046
      b1 = 0.963 * b1 + w * 0.2965164
      b2 = 0.57 * b2 + w * 1.0526913
      d[i] = b0 + b1 + b2 + w * 0.1848
    } else d[i] = w
    sum += d[i]
  }
  const mean = sum / d.length
  for (let i = 0; i < d.length; i++) max = Math.max(max, Math.abs((d[i] -= mean)))
  for (let i = 0; i < d.length; i++) d[i] /= max
  return (set[colour] = buf)
}

/**
 * Makes one colour of noise for `ctx` ahead of time. sound.js calls it while
 * the page is idle, once per colour, so the first strike does not have to make
 * its noise on the spot.
 */
export const COLOURS = ['white', 'brown', 'pink']
export const warm = (ctx, colour) => void noise(ctx, colour)

function src(ctx, colour, t, dur) {
  const s = ctx.createBufferSource()
  s.buffer = noise(ctx, colour)
  s.start(Math.max(0, t), Math.random() * Math.max(0, s.buffer.duration - dur - 0.1))
  s.stop(Math.max(0, t) + dur + 0.02)
  return s
}

function osc(ctx, type, f, t, dur) {
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(f, Math.max(0, t))
  o.start(Math.max(0, t))
  o.stop(Math.max(0, t) + dur + 0.02)
  return o
}

function filt(ctx, type, f, q = 0.7) {
  const b = ctx.createBiquadFilter()
  b.type = type
  b.frequency.value = f
  b.Q.value = q
  return b
}

function gain(ctx, value) {
  const g = ctx.createGain()
  g.gain.value = value
  return g
}

// A gain that follows [seconds after t, level] points in straight lines; a
// third element 'x' makes the segment that ends there exponential. The first
// point is at 0 seconds. `t` may lie in the past: the shape is then joined
// part of the way through.
function shape(ctx, t, pts) {
  const g = gain(ctx, Math.max(pts[0][1], ZERO))
  g.gain.setValueAtTime(Math.max(pts[0][1], ZERO), Math.max(0, t))
  for (let i = 1; i < pts.length; i++) {
    const [dt, v, x] = pts[i]
    if (x) g.gain.exponentialRampToValueAtTime(Math.max(v, ZERO), Math.max(0, t + dt))
    else g.gain.linearRampToValueAtTime(Math.max(v, ZERO), Math.max(0, t + dt))
  }
  return g
}

// A gain that follows a drawn curve from now on: `curve` covers `dur` seconds
// starting at `t`, and when `t` is already past, only the rest is played, eased
// in from silence.
function follow(ctx, curve, t, dur, now) {
  const g = gain(ctx, 0)
  let c = curve
  let from = t
  if (t < now) {
    c = curve.slice(Math.min(curve.length - 2, Math.floor(((now - t) / dur) * (curve.length - 1))))
    c[0] = 0
    from = now
  }
  g.gain.setValueCurveAtTime(c, from, Math.max(0.05, t + dur - from))
  return g
}

const glide = (param, t, from, to, dur) => {
  param.setValueAtTime(from, Math.max(0, t))
  param.exponentialRampToValueAtTime(to, Math.max(0, t + dur))
}

const chain = (...nodes) => nodes.reduce((a, b) => (a.connect(b), b))

// A cue's way out: its own level and a send into the room. `low` takes away
// what lies under that frequency, 24 dB an octave: rumble no speaker plays,
// which would only eat into the headroom. `until` unhooks it all from the bus
// when the given source (the one that sounds longest) ends.
function voice(ctx, bus, level, wet = 0, low = 0) {
  const out = gain(ctx, level)
  const nodes = [out]
  if (low) nodes.push(filt(ctx, 'highpass', low, 0.54), filt(ctx, 'highpass', low, 1.31))
  const end = chain(...nodes)
  end.connect(bus.dry)
  if (wet) {
    const send = gain(ctx, wet)
    chain(end, send, bus.wet)
    nodes.push(send)
  }
  return {
    out,
    until(node) {
      node.onended = () => nodes.forEach((n) => n.disconnect())
    },
  }
}

const pan = (ctx, amount) => {
  if (!ctx.createStereoPanner) return gain(ctx, 1)
  const p = ctx.createStereoPanner()
  p.pan.value = amount
  return p
}

// A short click through a ringing filter: what every small sound starts with.
function click(ctx, to, t, { f, q = 5, dur = 0.02, level = 1 }) {
  const n = src(ctx, 'white', t, dur + 0.01)
  chain(n, filt(ctx, 'bandpass', f, q), shape(ctx, t, [[0, level], [dur, 0, 'x']]), to)
  return n
}

// A soft note: a triangle with a little of its octave, rounded off.
function note(ctx, to, t, f, { dur = 0.3, level = 1, attack = 0.006, octave = 0.22 } = {}) {
  const lp = filt(ctx, 'lowpass', 2600, 0.5)
  const o = osc(ctx, 'triangle', f, t, dur)
  o.connect(lp)
  if (octave) chain(osc(ctx, 'sine', f * 2, t, dur * 0.6), shape(ctx, t, [[0, 0], [attack, octave], [dur * 0.6, 0, 'x']]), lp)
  chain(lp, shape(ctx, t, [[0, 0], [attack, level], [dur, 0, 'x']]), to)
  return o
}

// ---- The bus: every cue ends here ------------------------------------------

// A room, built from noise: a decay that loses its top as it dies away. One
// per context. It ends at 1.3 s, faded over its last quarter second: by then
// it is 40 dB down, and the convolver's set-up, on the main thread, grows with
// its length.
const ROOM = 1.3
function impulse(ctx) {
  const sr = ctx.sampleRate
  const buf = ctx.createBuffer(2, Math.round(sr * ROOM), sr)
  // The two decays as running products rather than an exp() per sample: it
  // is made while the page is busy, and this way takes a fraction of the time.
  const dark = Math.exp(-1 / (sr * 0.25))
  const fade = Math.exp(-1 / (sr * 0.24))
  const tail = Math.round(sr * 0.25)
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c)
    const pre = Math.round(sr * (0.008 + c * 0.003))
    let [y, a, e] = [0, 1, 1]
    for (let i = pre; i < d.length; i++, a *= dark, e *= fade) {
      y += (0.08 + 0.6 * a) * ((Math.random() * 2 - 1) * e - y)
      d[i] = y
    }
    for (let i = d.length - tail; i < d.length; i++) d[i] *= 0.5 + 0.5 * Math.cos((Math.PI * (i - d.length + tail)) / tail)
  }
  return buf
}

// What leaves the page. Only the strike reaches the compressor's threshold;
// everything else passes under it untouched. A DynamicsCompressor adds make-up
// gain of its own (+4.3 dB at these settings, measured), which TRIM takes back
// out, so a quiet sound leaves exactly as loud as it was built.
const COMP = { threshold: -12, knee: 8, ratio: 6, attack: 0.003, release: 0.22 }
const TRIM = 0.607

// The ceiling, last of all: a curve that leaves everything under -6 dBFS
// exactly as it is and bends anything louder smoothly in under -3 dBFS, so no
// pile-up of cues can ever clip. It costs no latency, unlike a second
// compressor, and at the levels the cues are built to it never engages.
const KNEE = 0.5
const TOP = 0.7
let bend

function ceiling(ctx) {
  if (!bend) {
    bend = new Float32Array(4097)
    for (let i = 0; i < bend.length; i++) {
      const x = i / 2048 - 1
      const a = Math.abs(x)
      bend[i] = a <= KNEE ? x : Math.sign(x) * (KNEE + (TOP - KNEE) * Math.tanh((a - KNEE) / (TOP - KNEE)))
    }
  }
  const shaper = ctx.createWaveShaper()
  shaper.curve = bend
  return shaper
}

export function createBus(ctx, to = ctx.destination) {
  const dry = gain(ctx, 1)
  const wet = gain(ctx, 1)
  // Past the master and the compressor: the switch's own blip. A compressor
  // opens over its first 200 ms, and this must be heard the instant the
  // context is unlocked.
  const direct = gain(ctx, 1)
  const master = gain(ctx, LEVELS.master)
  const room = ctx.createConvolver()
  const comp = ctx.createDynamicsCompressor()
  const top = ceiling(ctx)
  room.buffer = impulse(ctx)
  for (const k in COMP) comp[k].value = COMP[k]
  chain(wet, room, gain(ctx, 0.55 * LEVELS.reverb), master)
  dry.connect(master)
  // Below 25 Hz there is nothing to hear, only drift away from zero.
  chain(master, filt(ctx, 'highpass', 25, 0.71), comp, gain(ctx, TRIM), top, to)
  direct.connect(top)
  return { dry, wet, direct, master }
}

// ---- The cues ---------------------------------------------------------------
// Each returns how long it sounds for, in seconds from `t`.

// Thunder does not die away smoothly: it rolls. `n` points of a quick rise and
// a slow fall (`tau`, as a share of the whole), swelling at random on the way,
// with an `echo` a third of the way in: the sound coming back off the hills.
function roll(n, rise, tau, level = 1, echo = 0) {
  const c = new Float32Array(n)
  let m = 0.8
  let aim = 0.8
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1)
    if (i % 5 === 0) aim = 0.4 + 0.6 * Math.random()
    m += (aim - m) * 0.3
    const back = echo * Math.exp(-(((x - 0.4) / 0.16) ** 2))
    c[i] = (Math.min(1, x / rise) * Math.exp(-x / tau) + back) * m * (1 - x * x) * level
  }
  return c
}

const ROLL = 2.5 // seconds of thunder
const LATE = 0.45 // thunder follows lightning: up to here, a late strike plays whole

// The lightning. `t` is the instant the leader starts down the screen; the
// channel closes on the processor 60 ms later and flickers twice more, which
// is where the bolt and the flash peak on screen (hx-strike, hx-flash in
// Hero.css). Joined later than LATE (`skip`), only the thunder is left.
function lightning(ctx, bus, t, lv, skip = 0) {
  const now = t
  if (skip > LATE) t -= skip
  const hit = t + 0.06
  if (hit + ROLL - now < 0.4) return 0
  const v = voice(ctx, bus, 0.5 * lv, 0.4, 35)

  // The thunder: a deep roll, a body above it that closes as it goes, and
  // the first clatter of the air tearing.
  const rumble = src(ctx, 'brown', Math.max(now, hit + 0.02), hit + 0.02 + ROLL - Math.max(now, hit + 0.02))
  chain(rumble, filt(ctx, 'lowpass', 190, 0.6), follow(ctx, roll(56, 0.02, 0.4, 0.85, 0.3), hit + 0.02, ROLL, now), v.out)
  v.until(rumble)
  const shut = filt(ctx, 'lowpass', 1000, 0.5)
  glide(shut.frequency, hit, 1100, 220, ROLL * 0.8)
  chain(
    src(ctx, 'brown', Math.max(now, hit + 0.02), hit + 0.02 + ROLL * 0.8 - Math.max(now, hit + 0.02)),
    filt(ctx, 'bandpass', 300, 0.5),
    shut,
    follow(ctx, roll(48, 0.02, 0.34, 2.1, 0.3), hit + 0.02, ROLL * 0.8, now),
    v.out,
  )
  if (now > t) return hit + ROLL + 0.04 - now

  chain(src(ctx, 'white', hit + 0.03, 0.8), filt(ctx, 'bandpass', 750, 0.7), follow(ctx, roll(24, 0.05, 0.22, 0.22), hit + 0.03, 0.8, now), v.out)

  // The leader: a thin crackle running ahead of the stroke.
  const lead = filt(ctx, 'bandpass', 2000, 1.2)
  glide(lead.frequency, t, 1500, 3400, 0.06)
  chain(src(ctx, 'white', t, 0.08), lead, shape(ctx, t, [[0, 0], [0.056, 0.1], [0.075, 0]]), v.out)

  // The crack: everything at once, closing down fast.
  const top = filt(ctx, 'lowpass', 6000, 0.6)
  glide(top.frequency, hit, 6000, 900, 0.32)
  chain(src(ctx, 'white', hit, 0.45), filt(ctx, 'highpass', 420, 0.7), top, shape(ctx, hit, [[0, 0], [0.002, 1], [0.045, 0.34, 'x'], [0.42, 0, 'x']]), v.out)

  // The tear: a pitch falling through the whole range in a tenth of a second.
  const tear = osc(ctx, 'triangle', 1700, hit, 0.11)
  tear.frequency.exponentialRampToValueAtTime(80, hit + 0.1)
  chain(tear, shape(ctx, hit, [[0, 0], [0.001, 0.5], [0.11, 0, 'x']]), v.out)

  // The blow: felt more than heard.
  const sub = osc(ctx, 'sine', 110, hit, 1)
  sub.frequency.exponentialRampToValueAtTime(42, hit + 0.55)
  chain(sub, shape(ctx, hit, [[0, 0], [0.006, 0.75], [0.22, 0.34, 'x'], [0.95, 0, 'x']]), v.out)

  // The channel flickers twice more as it discharges.
  for (const [dt, level] of [[0.101, 0.42], [0.22, 0.3]]) {
    const lp = filt(ctx, 'lowpass', 4800, 0.6)
    glide(lp.frequency, hit + dt, 4800, 800, 0.2)
    chain(src(ctx, 'white', hit + dt, 0.26), filt(ctx, 'highpass', 500, 0.7), lp, shape(ctx, hit + dt, [[0, 0], [0.002, level], [0.24, 0, 'x']]), v.out)
  }

  // The zap: noise chopped at twice the mains, lit when the channel is.
  const chop = gain(ctx, 0.5)
  chain(osc(ctx, 'square', 112, hit, 0.4), gain(ctx, 0.5), chop.gain)
  chain(
    src(ctx, 'white', hit, 0.4),
    filt(ctx, 'bandpass', 2300, 0.9),
    chop,
    shape(ctx, hit, [[0, 0.2], [0.095, 0.05, 'x'], [0.101, 0.15], [0.21, 0.04, 'x'], [0.22, 0.11], [0.38, 0, 'x']]),
    v.out,
  )
  return hit + ROLL + 0.04 - now
}

// The processor takes the charge: a whine climbing two octaves through an
// opening filter, a relay closing at the top, and a breath of hum after it.
function charge(ctx, bus, t, lv) {
  const v = voice(ctx, bus, 0.2 * lv, 0.2)
  const D = 0.82

  const open = filt(ctx, 'lowpass', 300, 4)
  glide(open.frequency, t, 260, 2400, D)
  for (const cents of [-6, 7]) {
    const o = osc(ctx, 'sawtooth', 55, t, D)
    o.detune.value = cents
    o.frequency.exponentialRampToValueAtTime(220, t + D)
    o.connect(open)
  }
  chain(open, shape(ctx, t, [[0, 0], [0.12, 0.3], [D * 0.8, 0.55], [D, 0]]), v.out)

  const whine = osc(ctx, 'sine', 480, t, D)
  whine.frequency.exponentialRampToValueAtTime(1900, t + D)
  chain(whine, shape(ctx, t, [[0, 0], [D * 0.5, 0.06], [D * 0.9, 0.1], [D, 0]]), v.out)

  // The relay.
  click(ctx, v.out, t + D, { f: 1300, q: 3, dur: 0.018, level: 1.2 })
  const thud = osc(ctx, 'sine', 170, t + D, 0.08)
  thud.frequency.exponentialRampToValueAtTime(95, t + D + 0.06)
  chain(thud, shape(ctx, t + D, [[0, 0], [0.003, 0.8], [0.08, 0, 'x']]), v.out)

  // Running.
  const hum = shape(ctx, t + D, [[0, 0], [0.06, 0.16], [0.3, 0.1], [0.75, 0, 'x']])
  const last = osc(ctx, 'sine', D4 / 2, t + D, 0.75)
  last.connect(hum)
  osc(ctx, 'sine', A4 / 2, t + D, 0.75).connect(hum)
  hum.connect(v.out)
  v.until(last)
  return D + 0.8
}

// The strike is the lightning and the charge it leaves in the processor.
function strike(ctx, bus, t, lv, opts, skip = 0) {
  if (skip <= LATE && LEVELS.power) charge(ctx, bus, t + 0.1, lv * LEVELS.power)
  return lightning(ctx, bus, t, lv, skip)
}

// A kernel line: a dry tick, never twice the same.
function kernel(ctx, bus, t, lv) {
  const v = voice(ctx, bus, 0.63 * lv, 0.1)
  const side = pan(ctx, Math.random() * 0.5 - 0.25)
  side.connect(v.out)
  v.until(click(ctx, side, t, { f: 1500 + Math.random() * 900, q: 6, dur: 0.03, level: 1 }))
  chain(osc(ctx, 'triangle', 820 + Math.random() * 300, t, 0.03), shape(ctx, t, [[0, 0], [0.002, 0.12], [0.028, 0, 'x']]), side)
  return 0.06
}

// An [ OK ] line: a small wooden knock, a pitch dropping as it lands.
function service(ctx, bus, t, lv) {
  const v = voice(ctx, bus, 0.125 * lv, 0.16)
  const f = 520 * (0.92 + Math.random() * 0.16)
  const o = osc(ctx, 'sine', f * 1.35, t, 0.08)
  o.frequency.exponentialRampToValueAtTime(f, t + 0.028)
  chain(o, shape(ctx, t, [[0, 0], [0.002, 1], [0.07, 0, 'x']]), v.out)
  click(ctx, v.out, t, { f: 1900 + Math.random() * 500, q: 5, dur: 0.014, level: 0.9 })
  v.until(o)
  return 0.1
}

// A part of the board switches on: a relay, and its own note of the scale.
function part(ctx, bus, t, lv, { i = 0 } = {}) {
  const v = voice(ctx, bus, 0.155 * lv, 0.3)
  click(ctx, v.out, t, { f: 1100, q: 4, dur: 0.016, level: 1.4 })
  const thud = osc(ctx, 'sine', 150, t, 0.07)
  thud.frequency.exponentialRampToValueAtTime(85, t + 0.05)
  chain(thud, shape(ctx, t, [[0, 0], [0.003, 0.7], [0.065, 0, 'x']]), v.out)
  v.until(note(ctx, v.out, t + 0.012, PARTS[i % PARTS.length], { dur: 0.32, level: 0.75 }))
  return 0.36
}

// Linux is up: three notes of the chord, one after another.
function up(ctx, bus, t, lv) {
  const v = voice(ctx, bus, 0.17 * lv, 0.5)
  note(ctx, v.out, t, A4, { dur: 0.42, level: 0.8 })
  note(ctx, v.out, t + 0.075, D5, { dur: 0.42, level: 0.8 })
  v.until(note(ctx, v.out, t + 0.15, FS5, { dur: 0.6, level: 0.8 }))
  return 0.78
}

// The backdrop rises: air moving up, glowing in the middle of the climb as
// the symbols do, and gone as they settle. `skip` joins it part of the way.
function rise(ctx, bus, t, lv, { dur = 1.9 } = {}, skip = 0) {
  const t0 = t - skip
  const left = dur - skip
  if (left < 0.3) return 0
  const v = voice(ctx, bus, 0.6 * lv, 0.45, 120)
  const air = src(ctx, 'pink', t, left)
  // A narrow band, so the climb is heard as one: a wide one smears it into a
  // hiss that only gets louder.
  const band = filt(ctx, 'bandpass', 300, 2.4)
  glide(band.frequency, t0, 200, 3600, dur)
  chain(air, band, follow(ctx, Float32Array.of(0, 0.2, 0.42, 0.5, 0.4, 0.22, 0.08, 0), t0, dur, t), v.out)
  v.until(air)
  // The glow: the chord, far away.
  ;[D5, FS5, A4 * 2].forEach((f, k) => {
    chain(osc(ctx, 'sine', f, t, left), follow(ctx, Float32Array.of(0, 0.006, 0.018 + k * 0.0024, 0.03, 0.018, 0.006, 0), t0, dur, t), v.out)
  })
  return left
}

// The steps a print is made of, in seconds from now, without those already
// taken.
const ahead = (steps, skip) => steps.map((ms) => ms / 1000 - skip).filter((s) => s >= 0)

// The stepper prints the photo. `steps` are the exposures in ms after `t`,
// the very table the picture is revealed by, so the motor keeps the print's
// own pace: single ticks at first, a purr once it is up to speed.
function print(ctx, bus, t, lv, { steps = [] } = {}, skip = 0) {
  const todo = ahead(steps, skip)
  if (todo.length < 2) return 0
  const v = voice(ctx, bus, 0.66 * lv, 0.22)
  const from = t + Math.max(0, todo[0] - 0.01)
  const len = t + todo[todo.length - 1] + 0.12 - from

  // The motor: one pulse a step, into a ringing filter.
  const pulses = gain(ctx, 0)
  // The light: a soft hiss at every exposure.
  const light = gain(ctx, 0)
  // The servo under them, its pitch following the pace.
  const servo = osc(ctx, 'sawtooth', 50, from, len)
  todo.forEach((s, k) => {
    const at = t + s
    const gap = (todo[k + 1] ?? s + 0.05) - s
    const turn = (steps.length - todo.length + k) % 6 === 0 // a new row: the carriage turns
    pulses.gain.setValueAtTime(turn ? 1 : 0.7, at)
    pulses.gain.setValueAtTime(0, at + 0.003)
    light.gain.setValueAtTime(0.2 + Math.random() * 0.12, at)
    light.gain.exponentialRampToValueAtTime(ZERO, at + Math.min(0.03, gap - 0.002))
    servo.frequency.setTargetAtTime(Math.min(240, 4 / Math.max(0.02, gap)), at, 0.03)
  })
  const run = src(ctx, 'white', from, len)
  chain(run, pulses, filt(ctx, 'bandpass', E5, 9), v.out)
  chain(src(ctx, 'white', from, len), light, filt(ctx, 'highpass', 2200, 0.7), filt(ctx, 'lowpass', 5200, 0.7), v.out)
  chain(servo, filt(ctx, 'lowpass', 700, 0.7), shape(ctx, from, [[0, 0], [0.05, 0.07], [len - 0.1, 0.09], [len, 0]]), v.out)
  v.until(run)
  return from + len - t
}

// The photo is on the chip: a latch, and the chord opened out.
function photo(ctx, bus, t, lv) {
  const v = voice(ctx, bus, 0.18 * lv, 0.8)
  click(ctx, v.out, t, { f: 900, q: 3, dur: 0.02, level: 0.9 })
  let last
  ;[
    [D4 / 2, 0.25],
    [D4, 0.28],
    [A4, 0.22],
    [FS5, 0.15],
  ].forEach(([f, level], k) => {
    for (const cents of [-3, 3]) {
      last = osc(ctx, 'sine', f, t, 1.9)
      last.detune.value = cents
      chain(last, shape(ctx, t + k * 0.02, [[0, 0], [0.09, level], [1.84, 0, 'x']]), v.out)
    }
  })
  v.until(last)
  return 1.9
}

// Reboot: the power runs down.
function down(ctx, bus, t, lv) {
  const v = voice(ctx, bus, 0.16 * lv, 0.25)
  const D = 0.55
  click(ctx, v.out, t, { f: 1200, q: 3, dur: 0.018, level: 1.3 })
  const close = filt(ctx, 'lowpass', 1800, 3)
  glide(close.frequency, t, 1900, 170, D)
  for (const cents of [-7, 6]) {
    const o = osc(ctx, 'sawtooth', 196, t, D)
    o.detune.value = cents
    o.frequency.exponentialRampToValueAtTime(41, t + D)
    o.connect(close)
  }
  chain(close, shape(ctx, t, [[0, 0], [0.01, 0.5], [D * 0.7, 0.3], [D, 0]]), v.out)
  // The fans.
  const air = src(ctx, 'pink', t, D + 0.2)
  const lp = filt(ctx, 'lowpass', 2200, 0.6)
  glide(lp.frequency, t, 2400, 240, D + 0.2)
  chain(air, lp, shape(ctx, t, [[0, 0], [0.01, 0.22], [D + 0.2, 0, 'x']]), v.out)
  v.until(air)
  return D + 0.22
}

// Reboot: the print comes off, field by field, far faster than it went on.
function strip(ctx, bus, t, lv, { steps = [] } = {}, skip = 0) {
  const todo = ahead(steps, skip)
  if (todo.length < 2) return 0
  const v = voice(ctx, bus, 1.25 * lv, 0.15)
  const len = todo[todo.length - 1] + 0.06
  const pulses = gain(ctx, 0)
  todo.forEach((s, k) => {
    pulses.gain.setValueAtTime(0.9 - (0.5 * k) / todo.length, t + s)
    pulses.gain.setValueAtTime(0, t + s + 0.003)
  })
  const run = src(ctx, 'white', t, len)
  const ring = filt(ctx, 'bandpass', 560, 8)
  glide(ring.frequency, t, 600, 380, len)
  chain(run, pulses, ring, v.out)
  v.until(run)
  return len
}

// The sound switch: two notes up for on, the same two down for off. It goes
// out past the master, so "off" is still heard as everything else fades.
function ui(ctx, bus, t, lv, { on = true } = {}) {
  const v = voice(ctx, { dry: bus.direct, wet: bus.wet }, 0.155 * lv, 0.3)
  const [a, b] = on ? [A4, D5] : [D5, A4]
  note(ctx, v.out, t, a, { dur: 0.16, level: 0.8 })
  v.until(note(ctx, v.out, t + 0.08, b, { dur: 0.24, level: 0.8 }))
  return 0.34
}

// Pointing at a part: the faintest tick.
function probe(ctx, bus, t, lv) {
  const v = voice(ctx, bus, 0.4 * lv, 0.1)
  click(ctx, v.out, t, { f: 1700, q: 4, dur: 0.014, level: 1 })
  const o = osc(ctx, 'triangle', D5 * 1.5, t, 0.03)
  chain(o, shape(ctx, t, [[0, 0], [0.002, 0.1], [0.026, 0, 'x']]), v.out)
  v.until(o)
  return 0.05
}

export const CUES = { strike, kernel, service, part, up, rise, print, photo, down, strip, ui, probe }

// ---- The player --------------------------------------------------------------

// Cues that come in quick runs: never closer than this. Lines that print in
// one frame after a stall are spread out to this pace, and past three or so
// the rest are dropped, so a burst ticks rather than rattles.
const SPACED = { kernel: 0.05, service: 0.05, part: 0.045, probe: 0.11 }
// A cue asked for late (the sound was still loading, or the browser still
// unlocking it after a click) plays whole if it is no later than this...
const WHOLE = { strike: LATE, photo: 0.3, up: 0.25, down: 0.2, ui: 0.3, rise: 0, print: 0, strip: 0 }
// ...and past that, these can be joined part of the way through. The rest
// have nothing left worth hearing.
const JOINED = { strike: 1, rise: 1, print: 1, strip: 1 }

/**
 * The live player for one AudioContext, sounding into `to`. `play` starts a
 * cue now (`late` seconds after its moment on screen, if the sound was not
 * ready then) and returns how long it will sound for, in seconds; 0 if it did
 * not play.
 */
export function createEngine(ctx, to = ctx.destination) {
  const bus = createBus(ctx, to)
  let last = {}
  // Cues sound into a layer of the bus. Hushing fades the layer out and opens
  // a new one, so what was sounding stops without a click while the next cue
  // is already free to start.
  const open = () => {
    const dry = gain(ctx, 1)
    const wet = gain(ctx, 1)
    dry.connect(bus.dry)
    wet.connect(bus.wet)
    return { dry, wet, direct: bus.direct }
  }
  let layer = open()
  return {
    play(name, opts, late = 0) {
      const cue = CUES[name]
      const level = LEVELS[name] ?? 1
      if (!cue || !level) return 0
      const skip = late > (WHOLE[name] ?? 0.12) ? late : 0
      if (skip && !JOINED[name]) return 0
      let t = ctx.currentTime + 0.012
      const gap = SPACED[name]
      if (gap) {
        // A burst is spread out; a run that falls too far behind drops ticks.
        const next = (last[name] ?? 0) + gap
        if (next > t + 0.12) return 0
        t = last[name] = Math.max(t, next)
      }
      const dur = cue(ctx, layer, t, level, opts, skip)
      return dur ? t - ctx.currentTime + dur : 0
    },
    /** Stops whatever is sounding, in a few tens of milliseconds. */
    hush(fade = 0.04) {
      const { dry, wet } = layer
      const now = ctx.currentTime
      for (const g of [dry.gain, wet.gain]) {
        g.cancelScheduledValues(now)
        g.setTargetAtTime(0, now, fade / 3)
      }
      // Unhooked once it has died away, timed on the audio clock: a silent
      // sample played into the old layer says when.
      const timer = ctx.createBufferSource()
      timer.buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
      timer.onended = () => {
        dry.disconnect()
        wet.disconnect()
      }
      timer.connect(dry)
      timer.start(now + fade * 4)
      layer = open()
      last = {}
    },
    /**
     * Fades everything out, or back in, with time constant `tau` (seconds).
     * The switch's blip goes past this.
     */
    mute(off, tau = 0.03) {
      const g = bus.master.gain
      g.cancelScheduledValues(ctx.currentTime)
      g.setTargetAtTime(off ? 0 : LEVELS.master, ctx.currentTime, tau)
    },
  }
}
