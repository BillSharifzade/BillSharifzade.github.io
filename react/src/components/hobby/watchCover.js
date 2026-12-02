/**
 * Watches whether the card stacked after the one holding `root` has slid up
 * over it. The stack's cards pin to the top of the screen and each later one
 * slides up over the one before, so a figure can sit hidden under the next
 * card while the browser still counts it as in view. `onChange(covered)` is
 * called when that flips; covered means the next card's top edge has passed
 * the top 30% of `root`.
 *
 * It reads two boxes on every scroll, so `start()` it only while `root` is in
 * or near view and `stop()` it when it leaves. The last card is never covered.
 */
export function watchCover(root, onChange) {
  const card = root.closest('.scroll-stack-card')
  const next = card?.nextElementSibling?.matches('.scroll-stack-card') ? card.nextElementSibling : null
  let covered = false
  let watching = false
  const check = () => {
    const box = root.getBoundingClientRect()
    const now = next.getBoundingClientRect().top < box.top + box.height * 0.3
    if (now === covered) return
    covered = now
    onChange(covered)
  }
  return {
    start() {
      if (!next || watching) return
      watching = true
      window.addEventListener('scroll', check, { passive: true })
      check()
    },
    stop() {
      watching = false
      window.removeEventListener('scroll', check)
    },
  }
}
