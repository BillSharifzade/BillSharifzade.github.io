/**
 * The site's sound. The hero calls `cue(name)` at its events, `hush()` on a
 * reboot and `setShown()` as it comes and goes from view; the rest of the page
 * calls `sfx(name)` (a window opening, a figure counting), and pointing,
 * pressing and typing anywhere are heard through listeners set up here. The synth itself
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
let debug = false // localStorage 'sound-debug': every sound is logged to the console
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
    debug = localStorage.getItem('sound-debug') !== null
  } catch {
    /* storage blocked: sound is on, as by default */
  }
  publish()
  if (!AC) return
  listen()
  if (still || !wanted) return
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
  // strike does not stop to make it; then the guitar's strings.
  lib.COLOURS.forEach((colour) => idle(() => lib.warm(ctx, colour)))
  Object.values(lib.NOTES).forEach((f) => idle(() => lib.tune(ctx, f)))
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

function play(name, opts, late, onPage = false) {
  // The switch's blip sounds past the master, so it never lifts the mute:
  // "off" is heard while everything else fades.
  wake(name !== 'ui')
  const dur = engine.play(name, opts, late, onPage)
  if (debug) console.debug('[sound]', name, dur ? 'played' : 'skipped', opts ?? '')
  if (!dur) return
  if (late < 0.3) played.add(name)
  busyUntil = Math.max(busyUntil, performance.now() + dur * 1000)
  rest(IDLE)
  measure()
}

function flush() {
  if (lock !== 'open' || !engine || !held.length) return
  const now = performance.now()
  // The switch's blip is heard wherever the switch was pressed (the header's
  // is far from the hero).
  for (const [name, opts, at] of held.splice(0)) if (wanted && (shown || name === 'ui')) play(name, opts, (now - at) / 1000)
}

/**
 * Something happened on the page (not in the hero's opening): `name` is one of
 * engine.js's page sounds. Heard anywhere on the page while sound is on; never
 * held for later, since a late click is worse than none.
 */
export function sfx(name, opts) {
  if (!started || still || !AC || !wanted || lock !== 'open' || !engine) return
  if (document.hidden) return
  play(name, opts, 0, true)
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

/**
 * The hero is on screen and its tab visible; off, its opening falls silent.
 * The rest of the page keeps its sounds.
 */
export function setShown(on) {
  if (shown === on) return
  shown = on
  if (on) return
  hush()
  rest(IDLE)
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
  if (lock === 'open' && engine) play('ui', { on: true }, 0)
  else if (lock === 'opening' || !engine) held.push(['ui', { on: true }, performance.now()])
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

// ---- Pointing, pressing, typing ------------------------------------------------
// Heard on anything a visitor can use, from one set of listeners on the page:
// a component needs nothing to sound like the rest. `data-sound="off"` on an
// element (or around it) keeps it quiet; `data-sound="own"` leaves its hover
// and focus to the component (a tab that plays its note as it is pointed at),
// and only its press is heard from here.

const USABLE =
  'a[href],button:not([disabled]),[role="button"],[role="tab"],[role="option"],[role="menuitem"],' +
  '[role="switch"],summary,select,input:not([type="hidden"]):not([disabled]),textarea,[data-sound-hover]'

let listening = false
let over = null // what the mouse is on
let scrolledAt = -1e9
let touchedAt = -1e9
let pointedAt = -1e9

const usable = (target) => (target instanceof Element ? target.closest(USABLE) : null)
const quiet = (el) => el.closest('[data-sound="off"]') !== null
const own = (el) => el.closest('[data-sound="own"]') !== null

function listen() {
  if (listening) return
  listening = true
  const opts = { capture: true, passive: true }
  window.addEventListener('pointerover', onOver, opts)
  window.addEventListener('pointerdown', onDown, opts)
  window.addEventListener('click', onClick, opts)
  window.addEventListener('keydown', onKey, opts)
  window.addEventListener('keyup', onKeyUp, opts)
  window.addEventListener('input', onInput, opts)
  window.addEventListener('focusin', onFocus, opts)
  // Content sliding under a still mouse is not the visitor pointing at it.
  window.addEventListener('scroll', () => (scrolledAt = performance.now()), opts)
}

function onOver(e) {
  if (e.pointerType !== 'mouse') return
  const el = usable(e.target)
  if (el === over) return
  over = el
  if (!el || quiet(el) || own(el) || performance.now() - scrolledAt < 160) return
  sfx('hover', { x: e.clientX / innerWidth })
}

function onDown(e) {
  pointedAt = performance.now()
  // A finger may be starting a scroll: a tap is heard on its click instead.
  if (e.pointerType === 'touch') {
    touchedAt = pointedAt
    return
  }
  if (e.button === 0) pressed(e.target, e.clientX / innerWidth)
}

function onClick(e) {
  if (performance.now() - touchedAt < 1000) pressed(e.target, e.clientX / innerWidth)
}

function pressed(target, x) {
  const el = usable(target)
  // The switch is heard through its own blip.
  if (!el || quiet(el) || el.closest('[data-sound-switch]')) return
  sfx('press', { x })
}

// Text fields sound like a mechanical keyboard: each key as it goes down and
// as it comes back up, known by its place on the board. A phone's keyboard
// sends no usable keys, so there the field's input is heard instead, the key
// going down and coming up in one.
const FIELD =
  'textarea,[contenteditable]:not([contenteditable="false"]),input:not([type]),input[type="text"],' +
  'input[type="search"],input[type="email"],input[type="url"],input[type="tel"],input[type="password"],input[type="number"]'
const TYPED = new Set(['insertText', 'insertCompositionText', 'insertLineBreak', 'insertParagraph', 'deleteContentBackward', 'deleteContentForward'])
const keysDown = new Set() // heard going down, not yet up
let keyedAt = -1e9

function onKey(e) {
  const el = document.activeElement
  if (!(el instanceof Element) || quiet(el)) return
  if (el.matches(FIELD)) {
    // An input method composing sends no real keys: what it types is heard instead.
    if (e.isComposing || e.keyCode === 229 || e.key === 'Unidentified') return
    keyedAt = performance.now()
    // A key held down repeats without moving.
    if (e.repeat) return
    keysDown.add(e.code || e.key)
    sfx(e.key === 'Enter' ? 'enter' : 'type', { code: e.code, key: e.key })
    return
  }
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  if ((e.key === 'Enter' || e.key === ' ') && usable(el) && !el.closest('[data-sound-switch]')) sfx('press')
}

function onKeyUp(e) {
  if (keysDown.delete(e.code || e.key)) sfx('release', { code: e.code, key: e.key })
}

function onInput(e) {
  const el = e.target
  if (!(el instanceof Element) || quiet(el) || !el.matches(FIELD)) return
  // Its key was heard already (or is held down, repeating); a paste is not typing.
  if (performance.now() - keyedAt < 150 || (e.inputType && !TYPED.has(e.inputType))) return
  const key = e.inputType?.startsWith('delete')
    ? 'Backspace'
    : e.inputType === 'insertLineBreak' || e.inputType === 'insertParagraph'
      ? 'Enter'
      : (e.data ?? '').slice(-1)
  sfx(key === 'Enter' ? 'enter' : 'type', { key, hold: 0.06 + Math.random() * 0.03 })
}

// The keyboard's focus arriving somewhere: the hover's tick, softer.
function onFocus(e) {
  const el = e.target
  if (!(el instanceof Element) || quiet(el) || own(el) || performance.now() - pointedAt < 400) return
  if (el.matches(':focus-visible')) sfx('hover', { soft: true })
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
