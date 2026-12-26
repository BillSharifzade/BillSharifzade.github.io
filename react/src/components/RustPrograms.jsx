import { useState } from 'react'
import { rustPrograms } from '../data/rustPrograms.js'
import './RustPrograms.css'

// The part of the sky the map shows: hours across, degrees down.
const RA = [2, 23.6]
const DEC = [68, -72]
const place = ({ ra, dec }) => ({
  left: `${(((ra - RA[0]) / (RA[1] - RA[0])) * 100).toFixed(2)}%`,
  top: `${(((dec - DEC[0]) / (DEC[1] - DEC[0])) * 100).toFixed(2)}%`,
})

/**
 * The body of the "~/rust" window: a map of the sky with every program at its
 * namesake's real place, and a card for each. Pointing at a card lights its
 * star. The map repeats what the cards say, so it is hidden from assistive
 * technology, and from narrow screens, where the names would collide.
 */
export default function RustPrograms() {
  const [lit, setLit] = useState(null)
  return (
    <div className="plive prust">
      <p className="plive__head">
        Each named after something in the sky <span className="prust__note">measured on one laptop</span>
      </p>
      <div className="prust__sky" data-lit={lit ? '' : undefined} aria-hidden="true">
        {rustPrograms.map((p) => (
          <span
            key={p.repo}
            className={`prust__star prust__star--${p.label}${p.shadow ? ' prust__star--shadow' : ''}`}
            data-lit={lit === p.repo ? '' : undefined}
            style={{ ...place(p), '--size': `${p.mag}px` }}
          >
            <i />
            <b>{p.repo}</b>
          </span>
        ))}
      </div>
      <ul className="plive__list">
        {rustPrograms.map((p, k) => (
          <li key={p.repo} style={{ '--k': k }}>
            <a
              className="plive__site prust__card"
              href={p.href}
              target="_blank"
              rel="noopener noreferrer"
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') setLit(p.repo)
              }}
              onPointerLeave={() => setLit(null)}
              onFocus={() => setLit(p.repo)}
              onBlur={() => setLit(null)}
            >
              <span className="prust__top">
                <span className="plive__title">{p.repo}</span>
                <span className="plive__kind">{p.kind}</span>
              </span>
              <span className="plive__blurb">{p.blurb}</span>
              <span className="plive__host prust__proof">
                {p.proof} <span aria-hidden="true">↗</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
