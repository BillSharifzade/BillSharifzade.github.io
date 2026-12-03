import { useRef } from 'react'
import { useFigure } from './hobby/useFigure.js'
import { useLoopSounds } from './hobby/useLoopSounds.js'
import './HobbyWords.css'

// ---- Words & Thought: a book of poems by candlelight -------------------------
//
// The pages and the candle are painted once (hobby/wordsPaint.js, loaded when
// the card comes near). What moves is laid over them: the line typed onto the
// right-hand page, the leaf that turns it over, and the flame with the light
// it throws.

const loadPainters = () => import('./hobby/wordsPaint.js')

// The line, as it is set on the page.
const LINES = ['Love can save', 'the universe']

/** The line on a page: typed out with a caret, or (on the leaf) already there. */
function Typed({ live = false }) {
  return (
    <span className={live ? 'book-type book-type--live' : 'book-type book-type--copy'}>
      {LINES.map((line, i) => {
        // The live copy's parts are named by line, which is what times them.
        const part = (name) => (live ? `${name} ${name}--${i + 1}` : name)
        return (
          <span key={line} className="type-line">
            <span className={part('type-win')} style={{ '--n': line.length }}>
              <span className={part('type-ink')}>{line}</span>
            </span>
          </span>
        )
      })}
      {live && <i className="type-caret" />}
    </span>
  )
}

/**
 * One part of the turning leaf: a window onto the right-hand page, `at` page
 * widths along, so the parts line up into one page while it lies flat. On
 * top, mirrored, is its back: the matching strip of the left-hand page,
 * `back` page widths along, shown once the part has turned its back to the
 * viewer (a swap timed in the CSS rather than left to backface-visibility,
 * which WebKit did not honour here).
 */
function LeafPart({ part, at, back }) {
  return (
    <span className="leaf-face">
      <span className="leaf-sheet" style={{ '--at': at }}>
        <canvas data-paint="page" data-side="r" />
        <Typed />
      </span>
      <i className="leaf-shade" />
      <span className={`leaf-back leaf-back--${part}`}>
        <span className="leaf-sheet" style={{ '--at': back }}>
          <canvas data-paint="page" data-side="l" />
        </span>
      </span>
    </span>
  )
}

// The loop is 13 s (HobbyWords.css): the first line typed from 5% to 22% of
// it, a letter a step, the second from 27% to 43%, and the leaf turned over
// from 74% to 86%. Times in ms.
const LOOP = 13000
const keys = (from, to, n) => Array.from({ length: n }, (_, k) => [Math.round((from + ((to - from) * (k + 1)) / n) * 130), 'type'])
const SOUNDS = {
  clock: '.book-shade',
  name: 'book-shade',
  loop: LOOP,
  plan: [...keys(5, 22, LINES[0].length), [Math.round(25.5 * 130), 'enter'], ...keys(27, 43, LINES[1].length), [9620, 'page', { dur: 1.4 }]],
}

export function WordsArt() {
  const ref = useRef(null)
  useFigure(ref, loadPainters)
  useLoopSounds(ref, SOUNDS)
  return (
    <div className="hobby-bg hobby-bg--words" aria-hidden="true" ref={ref}>
      <div className="words-stage">
        <div className="candle">
          <canvas data-paint="candle" />
          <span className="candle-flame">
            <canvas data-paint="flame" />
          </span>
        </div>

        <div className="words-scene">
          <div className="book">
            <span className="book-cover" />
            <span className="book-block book-block--l">
              <span className="book-page">
                <canvas data-paint="page" data-side="l" />
              </span>
              <i className="book-edge" />
            </span>
            <span className="book-block book-block--r">
              <span className="book-page">
                <canvas data-paint="page" data-side="r" />
                <i className="book-shade" />
              </span>
              <i className="book-edge" />
            </span>
            {/* The leaf lies on the right-hand page, which it looks just like,
                and bends as it turns: two parts hinged at the spine and at 42%
                of the page. */}
            <span className="book-leaf">
              <span className="leaf-in">
                <LeafPart part="in" at={0} back={-0.58} />
                <span className="leaf-out">
                  <LeafPart part="out" at={-0.42} back={0} />
                </span>
              </span>
            </span>
            {/* The line is typed just above the leaf, which takes a copy of it
                when it turns. */}
            <span className="book-live">
              <Typed live />
            </span>
          </div>
        </div>

        <span className="candle-light" />
      </div>
    </div>
  )
}
