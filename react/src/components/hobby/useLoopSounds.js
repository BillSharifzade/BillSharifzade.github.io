import { useEffect } from 'react'
import { sfx } from '../../audio/sound.js'

// The hobby cards are stacked, so two or three can show at once: only one is
// heard, the one nearest the middle of the window (where the visitor looks).
// Every figure that could sound is in here; `elect` picks the one that does.
const figures = new Set()
let poll = 0

function elect() {
  let lead = null
  let best = Infinity
  const mid = window.innerHeight * 0.45
  for (const f of figures) {
    if (!f.wants) continue
    const r = f.root.getBoundingClientRect()
    const d = Math.abs((r.top + r.bottom) / 2 - mid)
    if (d < best) {
      best = d
      lead = f
    }
  }
  for (const f of figures) f.lead(f === lead)
  // While any could sound, look again now and then: the cards slide over one
  // another as the page scrolls, without crossing an observer's threshold.
  const any = [...figures].some((f) => f.wants)
  if (any && !poll) poll = setInterval(elect, 400)
  else if (!any && poll) {
    clearInterval(poll)
    poll = 0
  }
}

/** Is the figure at `root` the one being heard? */
export const heardHere = (root) => [...figures].some((f) => f.root === root && f.on)

/**
 * Plays a figure's sounds in time with its CSS loop, while it is the card
 * being looked at.
 *
 * `plan` is a list of [ms into the loop, sound, options] (see audio/engine.js),
 * or a function of the figure's root that returns one (read off its keyframes,
 * say). The loop's clock is the animation `name` of the first element matching
 * `clock`, `loop` ms long: sounds are scheduled from where it is now, and again
 * each time it comes round. The figure can sound while a good part of it shows
 * and it is not covered (useFigure marks that with `data-offscreen`), and does
 * while it is also the one nearest the middle of the window, for `turns` turns
 * of the loop each time it becomes so: it should not play on for as long as
 * someone reads the card.
 *
 * The arguments must be the same on every render (module constants).
 */
export function useLoopSounds(ref, { clock, name, loop, plan, turns = 2 }) {
  useEffect(() => {
    const root = ref.current
    if (!root || typeof IntersectionObserver === 'undefined') return undefined
    let timers = []
    let left = 0
    let showing = false
    let steps = null

    const stop = () => {
      timers.forEach(clearTimeout)
      timers = []
    }
    const schedule = (from) => {
      stop()
      if (left-- <= 0) return
      steps ??= typeof plan === 'function' ? plan(root) : plan
      for (const [ms, sound, opts] of steps) {
        if (ms >= from) timers.push(setTimeout(() => sfx(sound, opts), ms - from))
      }
    }
    const animation = () =>
      root
        .querySelector(clock)
        ?.getAnimations?.()
        .find((a) => a.animationName === name)

    const me = {
      root,
      wants: false,
      on: false,
      lead(now) {
        if (now === me.on) return
        me.on = now
        if (!now) return stop()
        left = turns
        const anim = animation()
        if (anim) schedule(Number(anim.currentTime ?? 0) % loop)
      },
    }
    figures.add(me)

    const update = () => {
      const painted = !root.querySelector('canvas[data-paint]') || root.hasAttribute('data-painted')
      me.wants = showing && painted && !root.hasAttribute('data-offscreen')
      elect()
    }
    const onTurn = (e) => {
      if (me.on && e.animationName === name && e.target === root.querySelector(clock)) schedule(0)
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        showing = entry.isIntersecting && entry.intersectionRatio >= 0.35
        update()
      },
      { threshold: [0, 0.35] }
    )
    const marks = new MutationObserver(update)
    io.observe(root)
    marks.observe(root, { attributes: true, attributeFilter: ['data-offscreen', 'data-painted'] })
    root.addEventListener('animationiteration', onTurn)
    return () => {
      stop()
      figures.delete(me)
      elect()
      io.disconnect()
      marks.disconnect()
      root.removeEventListener('animationiteration', onTurn)
    }
  }, [ref, clock, name, loop, plan, turns])
}
