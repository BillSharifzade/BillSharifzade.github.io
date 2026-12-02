import { useEffect, useRef, useSyncExternalStore } from 'react'
import { getStatus, meter, onMiss, prefetch, subscribe, toggle } from '../../audio/sound.js'

// The pre-rendered page has no sound, so no switch either.
const serverStatus = () => 'none'

/**
 * The hero's sound switch: an equalizer at the end of the prompt line. Its
 * bars stand still while nothing sounds and move with the sound when
 * something does, read off what actually leaves the page. Lit when on, flat
 * when off, and dim while the browser waits for a click (or a tap, or a key)
 * before it lets the page sound at all; its label then says how to hear it.
 * Everything it says sits on its own line, so it never covers the name.
 * `onOn` runs when the visitor turns sound on.
 */
export default function SoundSwitch({ onOn }) {
  const status = useSyncExternalStore(subscribe, getStatus, serverStatus)
  const ref = useRef(null)

  useEffect(() => {
    // Written straight into the bars: a level every frame has no reason to
    // go through React.
    const stopMeter = meter((levels) => {
      const bars = ref.current?.firstElementChild
      if (!bars) return
      bars.toggleAttribute('data-live', !!levels)
      ;[...bars.children].forEach((bar, i) => {
        bar.style.transform = levels ? `scaleY(${(0.16 + 0.84 * levels[i]).toFixed(3)})` : ''
      })
    })
    // A strike the browser kept silent: the switch lights up for a moment to
    // point at itself.
    let hint = 0
    const stopMiss = onMiss((name) => {
      if (name !== 'strike' || !ref.current) return
      ref.current.setAttribute('data-hint', '')
      clearTimeout(hint)
      hint = setTimeout(() => ref.current?.removeAttribute('data-hint'), 4200)
    })
    return () => {
      stopMeter()
      stopMiss()
      clearTimeout(hint)
    }
  }, [])

  if (status === 'none') return null

  return (
    <button
      ref={ref}
      type="button"
      className="hx-sound cursor-target"
      data-state={status}
      data-sound-switch=""
      aria-label="Sound"
      aria-pressed={status === 'on'}
      aria-describedby={status === 'waiting' ? 'hx-sound-tip' : undefined}
      onClick={() => {
        ref.current?.removeAttribute('data-hint')
        if (toggle() !== 'off') onOn?.()
      }}
      onPointerEnter={prefetch}
      onFocus={prefetch}
    >
      <span className="hx-sound__bars" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span aria-hidden="true">
        {status === 'waiting' ? (
          <>
            <span className="hx-sound__click">click</span>
            <span className="hx-sound__tap">tap</span> for sound
          </>
        ) : status === 'on' ? (
          'sound on'
        ) : (
          'sound off'
        )}
      </span>
      {status === 'waiting' && (
        <span className="sr-only" id="hx-sound-tip">
          The browser holds sound until you press something. Press this to turn it on.
        </span>
      )}
    </button>
  )
}
