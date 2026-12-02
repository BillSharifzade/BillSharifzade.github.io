import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import './VisitorCounter.css'

const API = 'https://abacus.jasoncameron.dev'
const NAMESPACE = 'billsharifzade-github-io'
// Local runs count on their own key, so testing never inflates the real number.
// That covers the dev server and a production build previewed on this machine
// (`vite preview`, a headless browser): the build mode alone does not tell them apart.
const LIVE_KEY = 'unique-visitors'
const LOCAL_KEY = 'unique-visitors-dev'
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]']

function counterKey() {
  return import.meta.env.DEV || LOCAL_HOSTS.includes(window.location.hostname) ? LOCAL_KEY : LIVE_KEY
}

const VISITED_FLAG = 'bs_uv_counted_v1'

const formatter = new Intl.NumberFormat('en-US')

function readVisitedFlag() {
  try {
    return localStorage.getItem(VISITED_FLAG) === '1'
  } catch {
    return null
  }
}

function markVisited() {
  try {
    localStorage.setItem(VISITED_FLAG, '1')
  } catch {
    // Private mode — this visit may count again next time; acceptable.
  }
}

async function fetchValue(action, signal) {
  const res = await fetch(`${API}/${action}/${NAMESPACE}/${counterKey()}`, { signal })
  if (!res.ok) throw new Error(`abacus ${action}: ${res.status}`)
  const value = Number((await res.json())?.value)
  if (!Number.isFinite(value)) throw new Error('abacus: bad payload')
  return value
}

export default function VisitorCounter() {
  const [count, setCount] = useState(null)
  const [display, setDisplay] = useState(0)
  const rootRef = useRef(null)

  useEffect(() => {
    const action = readVisitedFlag() === false ? 'hit' : 'get'
    let cancelled = false
    let active = null

    ;(async () => {
      for (let i = 0; i < 2; i++) {
        const controller = new AbortController()
        active = controller
        const timer = setTimeout(() => controller.abort(), 5000)
        try {
          const value = await fetchValue(action, controller.signal)
          clearTimeout(timer)
          if (action === 'hit') markVisited()
          if (cancelled) return
          setCount(value)
          return
        } catch {
          clearTimeout(timer)
          if (cancelled) return
          await new Promise((r) => setTimeout(r, 700))
          if (cancelled) return
        }
      }
    })()

    return () => {
      cancelled = true
      active?.abort()
    }
  }, [])

  useEffect(() => {
    if (count === null) return
    const el = rootRef.current
    if (!el) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(count)
      return
    }
    let raf = 0
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        io.disconnect()
        const duration = 1100
        const start = performance.now()
        const tick = (now) => {
          const t = Math.min(1, (now - start) / duration)
          const eased = 1 - Math.pow(1 - t, 3)
          setDisplay(Math.round(count * eased))
          if (t < 1) raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
      },
      { threshold: 0.4 }
    )
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [count])

  if (count === null) return null

  return (
    <div
      className="visitor-counter"
      ref={rootRef}
      role="status"
      aria-label={`${formatter.format(count)} unique visitors`}
    >
      <span className="vc-dot" aria-hidden="true" />
      <Icon name="eye" />
      <span className="vc-count" aria-hidden="true">{formatter.format(display)}</span>
      <span className="vc-label" aria-hidden="true">unique visitors</span>
    </div>
  )
}
