import { useEffect, useRef, useSyncExternalStore } from 'react'
import { getStatus, meter, prefetch, start, subscribe, toggle } from '../audio/sound.js'
import './SoundToggle.css'

// The pre-rendered page has no sound, so no switch either.
const serverStatus = () => 'none'

const LABEL = {
  on: 'Sound on. Press to turn it off.',
  off: 'Sound off. Press to turn it on.',
  waiting: 'Sound waits for a click. Press to turn it on.',
}

/**
 * The page's sound switch, in the header: the same equalizer as the hero's,
 * small, so sound can be turned off (or on) from anywhere on the page. Its bars
 * move with whatever is sounding.
 */
export default function SoundToggle({ className = '' }) {
  const status = useSyncExternalStore(subscribe, getStatus, serverStatus)
  const ref = useRef(null)

  useEffect(() => {
    start()
    return meter((levels) => {
      const bars = ref.current?.firstElementChild
      if (!bars) return
      bars.toggleAttribute('data-live', !!levels)
      ;[...bars.children].forEach((bar, i) => {
        bar.style.transform = levels ? `scaleY(${(0.18 + 0.82 * levels[i]).toFixed(3)})` : ''
      })
    })
  }, [])

  if (status === 'none') return null

  return (
    <button
      ref={ref}
      type="button"
      className={`sound-toggle cursor-target ${className}`.trim()}
      data-state={status}
      data-sound-switch=""
      aria-label="Sound"
      aria-pressed={status === 'on'}
      title={LABEL[status]}
      onClick={toggle}
      onPointerEnter={prefetch}
      onFocus={prefetch}
    >
      <span className="sound-toggle__bars" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
    </button>
  )
}
