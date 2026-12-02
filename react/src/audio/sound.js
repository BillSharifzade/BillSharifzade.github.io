/**
 * The hero's sound, as the hero sees it: `cue(name)` at its events, `hush()`
 * on a reboot, `setShown()` as it comes and goes from view. The synth itself
 * (engine.js) is imported once the page is quiet, or at once where the browser
 * already allows sound, and the AudioContext is made the first time the
 * browser lets the page play: never before, so a refusal prints nothing.
 *
 * Browsers keep a page silent until the visitor clicks, taps or presses a key,
 * so a first visit usually sees its strike in silence. Sound is tried at load
 * anyway (a browser that knows the visitor may allow it) and unlocked by the
 * first gesture. A cue that fires while the sound is locked is dropped, never
 * saved up to sound later on top of everything else.
 *
 * Nothing here runs before start(): the page is pre-rendered in Node, which
 * has no window, and hydrates before any of this matters.
 */

const KEY = 'hero-sound'
// What counts as the visitor's own gesture (HTML's activation-triggering
// events, as far as they matter here).
const GESTURES = ['pointerdown', 'pointerup', 'keydown', 'touchend']
// Quiet for this long, the context sleeps (ms): it keeps the audio device
// awake while it runs, even with nothing to play.
const IDLE = 8000
// The switch's equalizer: four bands, and the levels (dB) its bars span.
const BANDS = [
  [60, 250],
  [250, 1000],
  [1000, 4000],
  [4000, 12000],
]
const FLOOR = -92
const CEIL = -34

let started = false
let wanted = true // the visitor's choice, kept in localStorage
let still = false // reduced motion: no sound at all
let AC = null
let ctx = null
let out = null // where the engine sounds: the speakers, and the meter
let analyser = null
let lib = null // engine.js, once loaded
let loading = null
let engine = null
// 'locked' until the browser allows sound, 'opening' while it is being
// unlocked, 'open' from then on.
let lock = 'locked'
let armed = false
let shown = true // the hero is on screen and the tab visible
let muted = false
let asleep = false // suspended by us, not by the browser
// Cues asked for while the synth was loading or the browser unlocking after a
// click: [name, options, when]. They play late, as far as engine.js allows.
let held = []
let busyUntil = 0 // performance.now() when the last cue stops sounding
let sleepTimer = 0
let openTimer = 0
let frame = 0
let status = 'none'
const played = new Set()
const watchers = new Set()
const meters = new Set()
const misses = new Set()

// Work that can wait for a quiet moment (Safari has no requestIdleCallback).
const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 300))

// ---- State, for the switch ----------------------------------------------------

function publish() {
  const next = !started || still || !AC ? 'none' : !wanted ? 'off' : lock === 'open' ? 'on' : 'waiting'
  if (next === status) return
  status = next
  watchers.forEach((fn) => fn())
}

/** 'none' (no switch: not started, reduced motion, no Web Audio), 'off', 'waiting' (for a click) or 'on'. */
export const getStatus = () => status

export function subscribe(fn) {
  watchers.add(fn)
  return () => watchers.delete(fn)
}

/** Did this cue sound, on time, since the page loaded? */
export const heard = (name) => played.has(name)

/** Calls `fn(name)` for each cue the locked sound swallows. */
export function onMiss(fn) {
  misses.add(fn)
  return () => misses.delete(fn)
}

// ---- Starting up ----------------------------------------------------------------

/** Reads the visitor's choice and gets the sound ready. Safe to call more than once. */
export function start() {
  if (started || typeof window === 'undefined') return
  started = true
  AC = window.AudioContext || window.webkitAudioContext || null
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  still = !!motion?.matches
  motion?.addEventListener?.('change', (e) => {
    still = e.matches
    if (still) silence()
    else if (wanted && lock !== 'open') arm()
    publish()
  })
  try {
    wanted = localStorage.getItem(KEY) !== 'off'
  } catch {
    /* storage blocked: sound is on, as by default */
  }
  publish()
  if (!AC || still || !wanted) return
  arm()
  // Where the browser allows sound now, the synth is fetched straight away:
  // the strike is 420 ms off and must not wait for it. Otherwise it comes
  // once the page is quiet, ready for the first click.
  allowed().then((yes) => (yes ? unlock(false) : idle(load)))
}

// May this page sound before any gesture? A browser that has seen the visitor
// interact with the site before, or is set to allow it, says yes.
async function allowed() {
  if (navigator.userActivation?.hasBeenActive) return true
  if (navigator.getAutoplayPolicy) {
    try {
      return navigator.getAutoplayPolicy('audiocontext') === 'allowed'
    } catch {
      /* an older form of the API: ask the media element below */
    }
  }
  // Elsewhere a silent media element answers: the rules are the same for it
  // as for Web Audio, and a refusal prints nothing to the console, where a
  // refused AudioContext prints a warning. Allowed, it waits for a source
  // that never comes.
  try {
    const probe = new Audio()
    const answer = await Promise.race([
      probe.play().then(
        () => true,
        (e) => e?.name !== 'NotAllowedError',
      ),
      new Promise((ok) => setTimeout(() => ok(true), 80)),
    ])
    probe.pause()
    return answer
  } catch {
    return false
  }
}

function arm() {
  if (armed) return
  armed = true
  GESTURES.forEach((type) => window.addEventListener(type, onGesture, { capture: true, passive: true }))
}

function disarm() {
  if (!armed) return
  armed = false
  GESTURES.forEach((type) => window.removeEventListener(type, onGesture, { capture: true }))
}

function onGesture(event) {
  // Only what the browser counts as the visitor's own gesture can unlock;
  // trying on anything else (a scroll's touchend, Escape) prints a warning.
  if (navigator.userActivation && !navigator.userActivation.isActive) return
  // A press on the switch is the switch's own (toggle() unlocks inside its
  // click). Unlocking here first, on the pointerdown, would have that click
  // find the sound already on, and turn it off.
  if (event.target instanceof Element && event.target.closest('[data-sound-switch]')) return
  unlock(true)
}

function make() {
  try {
    ctx = new AC({ latencyHint: 'interactive' })
  } catch {
    return false
  }
  out = ctx.createGain()
  analyser = ctx.createAnalyser()
  analyser.fftSize = 1024
  analyser.smoothingTimeConstant = 0.6
  out.connect(ctx.destination)
  out.connect(analyser)
  ctx.onstatechange = settle
  // Built once the click that made the context has painted: the room takes
  // the main thread for a moment, and the click answers first. What is asked
  // for meanwhile is held, and plays as soon as it is built.
  requestAnimationFrame(() => setTimeout(build, 0))
  return true
}

function unlock(gesture) {
  if (!wanted || still || lock === 'open') return
  if (!ctx && !make()) return
  load()
  if (ctx.state === 'running') {
    settle()
    return
  }
  lock = 'opening'
  publish()
  ctx.resume().then(settle, settle)
  // iOS only unlocks for a sound started inside the gesture itself.
  if (gesture) {
    const blank = ctx.createBufferSource()
    blank.buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
    blank.connect(ctx.destination)
    blank.start()
  }
  // A browser that refuses leaves resume() hanging: back to waiting.
  clearTimeout(openTimer)
  openTimer = setTimeout(() => {
    if (lock !== 'opening') return
    lock = 'locked'
    held = []
    publish()
  }, 1500)
}

// The context changed state, or a resume() settled.
function settle() {
  if (!ctx) return
  if (ctx.state === 'running') {
    asleep = false
    if (lock !== 'open') {
      lock = 'open'
      clearTimeout(openTimer)
      disarm()
      publish()
    }
    flush()
  } else if (lock === 'open' && !asleep) {
    // Something else took the sound away (a call, another app): the next
    // gesture brings it back.
    lock = 'locked'
    arm()
    publish()
  }
}

function load() {
  if (!loading && wanted && !still && AC) {
    loading = import('./engine.js').then(
      (m) => {
        lib = m
        build()
      },
      () => {
        loading = null // offline for a moment: the next try fetches it again
      },
    )
  }
  return loading
}

function build() {
  if (engine || !lib || !ctx) return
  engine = lib.createEngine(ctx, out)
  flush()
  // The noise the cues are cut from, a colour per quiet moment, so the first
  // strike does not stop to make it.
  lib.COLOURS.forEach((colour) => idle(() => lib.warm(ctx, colour)))
}

/** Starts fetching the synth now: the switch is about to be pressed. */
export const prefetch = () => {
  if (started) load()
}

// ---- Playing ----------------------------------------------------------------------

/**
 * The hero's event `name` has just happened on screen, or happened at `at`
 * (performance.now() time) when the page could only tell late.
 */
export function cue(name, opts, at = performance.now()) {
  if (!started || still || !AC || !wanted || !shown) return
  if (lock === 'locked') {
    misses.forEach((fn) => fn(name))
    return
  }
  if (lock === 'opening' || !engine) {
    if (held.length < 32) held.push([name, opts, at])
    return
  }
  play(name, opts, Math.max(0, (performance.now() - at) / 1000))
}

function play(name, opts, late) {
  // The switch's blip sounds past the master, so it never lifts the mute:
  // "off" is heard while everything else fades.
  wake(name !== 'ui')
  const dur = engine.play(name, opts, late)
  if (!dur) return
  if (late < 0.3) played.add(name)
  busyUntil = Math.max(busyUntil, performance.now() + dur * 1000)
  rest(IDLE)
  measure()
}

function flush() {
  if (lock !== 'open' || !engine || !held.length) return
  const now = performance.now()
  for (const [name, opts, at] of held.splice(0)) if (wanted && shown) play(name, opts, (now - at) / 1000)
}

/** Stops whatever is sounding now; the next cue plays as usual. */
export function hush() {
  held = held.filter(([name]) => name === 'ui')
  engine?.hush()
}

// Everything out, and the context to sleep once it has faded.
function silence() {
  hush()
  if (engine && !muted) engine.mute(true)
  muted = true
  rest(300)
}

function wake(unmute) {
  clearTimeout(sleepTimer)
  if (unmute && muted) {
    engine?.mute(false, 0.004)
    muted = false
  }
  if (asleep && ctx?.state === 'suspended') ctx.resume().then(settle, settle)
}

// The context sleeps `after` ms once the last cue has stopped sounding.
function rest(after) {
  clearTimeout(sleepTimer)
  sleepTimer = setTimeout(
    () => {
      if (!ctx || ctx.state !== 'running') return
      if (performance.now() < busyUntil) return rest(after)
      asleep = true
      ctx.suspend()
    },
    Math.max(0, busyUntil - performance.now()) + after,
  )
}

/** The hero is on screen and its tab visible; off, it falls silent. */
export function setShown(on) {
  if (shown === on) return
  shown = on
  if (!on) silence()
}

/** The switch was pressed. Returns the new status. */
export function toggle() {
  if (status === 'none') return status
  if (status === 'on') {
    silence()
    wanted = false
    if (engine) {
      wake(false)
      busyUntil = Math.max(busyUntil, performance.now() + engine.play('ui', { on: false }) * 1000)
      rest(300)
    }
    disarm()
    save(false)
    publish()
    return status
  }
  wanted = true
  save(true)
  publish()
  // Inside the click: the gesture that unlocks.
  unlock(true)
  cue('ui', { on: true })
  return status
}

function save(on) {
  try {
    if (on) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, 'off')
  } catch {
    /* storage blocked: the choice lasts as long as the page */
  }
}

// ---- The switch's equalizer ------------------------------------------------------

/**
 * Calls `fn(levels)` every frame while anything sounds, four numbers from 0 to
 * 1 (low to high), read off what actually leaves the page; then `fn(null)`.
 */
export function meter(fn) {
  meters.add(fn)
  return () => meters.delete(fn)
}

function measure() {
  if (frame || !meters.size || !analyser) return
  const bins = new Float32Array(analyser.frequencyBinCount)
  const hz = ctx.sampleRate / analyser.fftSize
  const tick = () => {
    frame = 0
    if (!meters.size) return
    if (muted || performance.now() > busyUntil) {
      meters.forEach((fn) => fn(null))
      return
    }
    analyser.getFloatFrequencyData(bins)
    const levels = BANDS.map(([lo, hi]) => {
      let top = -Infinity
      for (let i = Math.round(lo / hz); i <= Math.round(hi / hz); i++) top = Math.max(top, bins[i])
      return Math.min(1, Math.max(0, (top - FLOOR) / (CEIL - FLOOR)))
    })
    meters.forEach((fn) => fn(levels))
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
}
