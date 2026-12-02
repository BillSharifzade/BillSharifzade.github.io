import { useEffect } from 'react'
import { watchCover } from './watchCover.js'

/**
 * Brings a hobby figure to life: paints it once, and stops it while it is out
 * of view.
 *
 * The figures are drawn once and then only moved, the way the galaxy is.
 * Every `canvas[data-paint]` inside `ref` is painted by the painter of that
 * name, which gets the context, the canvas's size in pixels and its dataset.
 * `load` imports the painters, so their code stays out of the first bundle; it
 * is called when the figure comes within a screen or so of the viewport, and
 * the painting itself waits for an idle moment. A canvas is painted again only
 * for a real change of size, not for every pixel of a resize. Once painted,
 * `ref` gets `data-painted`, which the CSS fades in on.
 *
 * The section's own mark stops its animations once it is off screen, but the
 * cards in it are stacked: a figure can be below the fold, or under the next
 * card, while the section shows. Then `ref` gets `data-offscreen` too, which
 * pauses everything in it the same way (index.css). Every animation that
 * runs costs a little on each frame the page draws for any reason, so a
 * figure runs only while it can be seen.
 *
 * `load` must be the same function on every render.
 */
export function useFigure(ref, load) {
  useEffect(() => {
    const root = ref.current
    if (!root || typeof IntersectionObserver === 'undefined') return undefined
    let dead = false
    let painters = null
    let task = 0
    const sizes = new WeakMap()
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 200))
    const cancelIdle = window.cancelIdleCallback ?? clearTimeout

    const paint = () => {
      if (dead || !painters) return
      // Twice the CSS size at least: these are small pictures full of fine
      // lines, and the extra samples are what keeps them from shimmering.
      const density = Math.min(Math.max(window.devicePixelRatio || 1, 2), 2.5)
      root.querySelectorAll('canvas[data-paint]').forEach((canvas) => {
        const css = canvas.clientWidth
        const was = sizes.get(canvas) ?? 0
        if (!css || Math.abs(css - was) < css * 0.15) return
        sizes.set(canvas, css)
        canvas.width = Math.round(css * density)
        canvas.height = Math.round(canvas.clientHeight * density)
        painters[canvas.dataset.paint]?.(canvas.getContext('2d'), canvas.width, canvas.height, canvas.dataset)
      })
      root.setAttribute('data-painted', '')
    }
    const schedule = () => {
      cancelIdle(task)
      task = idle(paint, { timeout: 1200 })
    }

    const resize = new ResizeObserver(schedule)
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        near.disconnect()
        // Some painters set type, so the site's font must be in first.
        const font = document.fonts?.load("400 12px 'JetBrains Mono'").catch(() => {})
        Promise.all([load(), font]).then(([mod]) => {
          if (dead) return
          painters = mod
          resize.observe(root)
        })
      },
      { rootMargin: '900px 0px' }
    )
    // In view, and not covered by the card stacked after this one (which
    // slides up over it as the page scrolls).
    let inView = false
    let covered = false
    const mark = () => root.toggleAttribute('data-offscreen', !inView || covered)
    const cover = watchCover(root, (now) => {
      covered = now
      mark()
    })
    const seen = new IntersectionObserver(
      (entries) => {
        inView = entries[entries.length - 1].isIntersecting
        if (inView) cover.start()
        else cover.stop()
        mark()
      },
      { rootMargin: '100px 0px' }
    )
    near.observe(root)
    seen.observe(root)

    return () => {
      dead = true
      near.disconnect()
      seen.disconnect()
      resize.disconnect()
      cancelIdle(task)
      cover.stop()
      root.removeAttribute('data-offscreen')
    }
  }, [ref, load])
}
