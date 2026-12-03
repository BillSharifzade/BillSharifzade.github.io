import { Fragment, memo, useEffect, useReducer, useRef, useState } from 'react'
import { ICON_PATHS } from '../data/icons.js'
import { watchCover } from './hobby/watchCover.js'
import { KING_HUNT, replay, squareXY } from '../data/kingHunt.js'
import { sfx } from '../audio/sound.js'
import { heardHere, useLoopSounds } from './hobby/useLoopSounds.js'
import './HobbyStrategy.css'

// ---- Strategy & Play: a famous king hunt replayed, and a hand of cards -----
//
// The board is a game viewer in the manner of chess.com's: White at the
// bottom, the last move lit on the two squares it joined, the "!!" of a
// brilliant move on the queen sacrifice, the players above and below with
// what they have taken, and the moves in notation beside it. The game is
// Lasker – Thomas, London 1912 (data/kingHunt.js).
//
// Everything is drawn once. A move changes one piece's transform, which the
// browser slides; one timer steps the game, and stops while the card is out
// of view or the tab is hidden. Only what a move changes renders again: the
// board, the cards and the shared drawings are memoised. The cards are a CSS
// loop.
//
// Nothing here touches window or document outside an effect: the page is
// pre-rendered in Node.

const GAME = replay(KING_HUNT)
const LAST = GAME.frames.length - 1

// What each move sounds like: a capture knocks the taken piece first, a check
// rings, the mate rings on.
const taken = (frame) => frame.gone.filter(Boolean).length
const MOVE_SOUND = GAME.frames.map((frame, i) =>
  i ? { capture: taken(frame) > taken(GAME.frames[i - 1]), check: !!frame.check && !frame.mate, mate: frame.mate } : null
)
// A piece is heard as it lands: its slide (0.34 s, easing out) is mostly done by then.
const LANDS = 230
// The hand's loop (HobbyStrategy.css, 11 s): it fans out, the cards turn over
// one after another, turn back, and gather. Times in ms from the loop's start.
const HAND_LOOP = {
  clock: '.deck-slot',
  name: 'deck-fan',
  loop: 11000,
  plan: [
    [660, 'fan', { n: 5 }],
    ...[0, 1, 2, 3, 4].map((i) => [2310 + i * 130, 'card']),
    ...[0, 1, 2, 3, 4].map((i) => [8030 + i * 130, 'card', { soft: true }]),
    [9240, 'fan', { n: 5, shut: true }],
  ],
}

// How long each position stays up, in ms.
const WAIT = { ready: 90, start: 1700, move: 1250, brilliant: 2300, mate: 4800, fade: 420, set: 90 }

const PIECE_ICON = { k: 'chess-king', q: 'chess-queen', r: 'chess-rook', b: 'chess-bishop', n: 'chess-knight', p: 'chess-pawn' }
// Where a piece stands in its square (of 100): on a common base line, the
// pawns a head shorter.
const PIECE_BOX = { x: 14, y: 9, width: 72, height: 78 }
const PAWN_BOX = { x: 21, y: 21, width: 58, height: 66 }

// The 32 dark squares as one path, a8 (top left) being light.
const DARK_SQUARES = (() => {
  let d = ''
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) if ((row + col) % 2) d += `M${col * 100} ${row * 100}h100v100h-100z`
  }
  return d
})()

// The square the check light sits on at each frame: the last king checked,
// so that it fades where it was lit instead of jumping away first.
const CHECK_AT = GAME.frames.map((_, i) => {
  for (let k = i; k > 0; k--) if (GAME.frames[k].check) return GAME.frames[k].check
  return null
})

// The badges a viewer pins to a square's corner: the annotated moves and the mate.
const BADGES = GAME.frames
  .map((frame, i) => (frame.mark ? { i, at: frame.to, text: frame.mark, kind: 'brilliant' } : frame.mate ? { i, at: frame.check, text: '#', kind: 'mate' } : null))
  .filter(Boolean)

// The hunted king is the one the last move mates. Its walk is drawn behind
// it, step by step: a dot on the square it left and a line to the next, which
// grows as the king slides (a scale, so the compositor draws it).
const PREY = GAME.pieces.findIndex((piece) => piece.type === 'k' && GAME.frames[LAST].at[piece.id] === GAME.frames[LAST].check)
const TRAIL = GAME.frames
  .filter((frame) => frame.mover === PREY)
  .map((frame) => {
    const [x, y] = squareXY(frame.from)
    const [toX, toY] = squareXY(frame.to)
    return {
      i: frame.ply,
      from: frame.from,
      len: Math.hypot(toX - x, toY - y),
      angle: `${Math.round((Math.atan2(toY - y, toX - x) * 180) / Math.PI)}deg`,
    }
  })

const place = (square) => {
  if (!square) return undefined
  const [x, y] = squareXY(square)
  return { transform: `translate(${x * 100}%, ${y * 100}%)` }
}

// ---- The cards --------------------------------------------------------------

const SPADE =
  'M50 4C38 22 12 38 12 60C12 73 22 83 35 83C41 83 46 80 49 76C48 85 44 92 37 96H63C56 92 52 85 51 76C54 80 59 83 65 83C78 83 88 73 88 60C88 38 62 22 50 4Z'

// The hand, from the bottom card to the top one, and the angle between two
// neighbours in the fan.
const HAND = ['10', 'J', 'Q', 'K', 'A']
const FAN_STEP = 9

// The back's lattice: diagonals both ways, cut to the panel they fill.
const LATTICE = (() => {
  const [x0, y0, x1, y1, gap] = [8, 8, 92, 132, 8]
  let d = ''
  for (let c = y0 - x1; c <= y1 - x0; c += gap) {
    const from = Math.max(x0, y0 - c)
    const to = Math.min(x1, y1 - c)
    if (to > from) d += `M${from} ${from + c}L${to} ${to + c}`
  }
  for (let c = x0 + y0; c <= x1 + y1; c += gap) {
    const from = Math.max(x0, c - y1)
    const to = Math.min(x1, c - y0)
    if (to > from) d += `M${from} ${c - from}L${to} ${c - to}`
  }
  return d
})()

// A ten's pips: [x, y, upside down].
const TEN = [
  [31, 31], [69, 31], [50, 44], [31, 57], [69, 57],
  [31, 83, true], [69, 83, true], [50, 96, true], [31, 109, true], [69, 109, true],
]

const Pip = ({ x, y, size, flip }) => (
  <use href="#deck-spade" x={x - size / 2} y={y - size / 2} width={size} height={size} transform={flip ? `rotate(180 ${x} ${y})` : undefined} />
)

function CardFront({ rank }) {
  const index = (
    <>
      <text className={rank.length > 1 ? 'deck-rank deck-rank--wide' : 'deck-rank'} x="13.5" y="24">{rank}</text>
      <Pip x={13.5} y={35} size={13} />
    </>
  )
  return (
    <svg className="deck-face" viewBox="0 0 100 140">
      <rect className="deck-paper" x="0.75" y="0.75" width="98.5" height="138.5" rx="8" fill="url(#deck-paper)" />
      {index}
      <g transform="rotate(180 50 70)">{index}</g>
      {rank === 'A' && (
        <>
          <Pip x={50} y={70} size={50} />
          <use className="deck-ace" href="#deck-spade" x="39" y="59" width="22" height="22" />
        </>
      )}
      {rank === '10' && TEN.map(([x, y, flip]) => <Pip key={`${x}-${y}`} x={x} y={y} size={15} flip={flip} />)}
      {rank.length === 1 && rank !== 'A' && (
        <>
          <rect className="deck-frame" x="26" y="23" width="48" height="94" rx="3" />
          <path className="deck-frame" d="M26 117L74 23" />
          <text className="deck-court" x="39" y="56">{rank}</text>
          <text className="deck-court" x="39" y="56" transform="rotate(180 50 70)">{rank}</text>
        </>
      )}
    </svg>
  )
}

const Cards = memo(function Cards() {
  return (
    <div className="deck">
      {HAND.map((rank, i) => (
        <span key={rank} className="deck-slot" style={{ '--i': i, '--a': `${(i - (HAND.length - 1) / 2) * FAN_STEP}deg` }}>
          <span className="deck-card">
            <CardFront rank={rank} />
            <svg className="deck-face deck-face--back" viewBox="0 0 100 140">
              <use href="#deck-back" />
            </svg>
          </span>
        </span>
      ))}
    </div>
  )
})

/** The spade on the "Card games" chip, in the measure of the site's icons. */
export function SpadeIcon() {
  return (
    <svg className="icon" viewBox="0 0 100 100" style={{ width: '1em' }} aria-hidden="true" focusable="false">
      <path d={SPADE} />
    </svg>
  )
}

// ---- The game ---------------------------------------------------------------

// Everything drawn more than once, kept in one place: the six pieces, their
// two colours, the cards' suit and back.
const Defs = memo(function Defs() {
  return (
    <svg className="kh-defs" width="0" height="0" focusable="false">
      <defs>
        <linearGradient id="kh-white" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#c2c2c2" />
        </linearGradient>
        <linearGradient id="kh-black" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5c5c5c" />
          <stop offset="1" stopColor="#0b0b0b" />
        </linearGradient>
        <linearGradient id="kh-sheen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.12" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id="deck-paper" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d2d2d2" />
        </linearGradient>
        {Object.entries(PIECE_ICON).map(([type, name]) => {
          const [width, height, d] = ICON_PATHS[name]
          // Room around the art for the outline, which is drawn outside it.
          return (
            <symbol key={type} id={`kh-${type}`} viewBox={`-24 -24 ${width + 48} ${height + 48}`} preserveAspectRatio="xMidYMax meet">
              <path d={d} vectorEffect="non-scaling-stroke" />
            </symbol>
          )
        })}
        <symbol id="deck-spade" viewBox="0 0 100 100">
          <path d={SPADE} />
        </symbol>
        <symbol id="deck-back" viewBox="0 0 100 140">
          <rect className="deck-paper" x="0.75" y="0.75" width="98.5" height="138.5" rx="8" fill="url(#deck-paper)" />
          <rect x="8" y="8" width="84" height="124" rx="4" fill="#161616" />
          <path d={LATTICE} fill="none" stroke="#d6d6d6" strokeWidth="0.8" opacity="0.5" />
          <rect x="8" y="8" width="84" height="124" rx="4" fill="none" stroke="#161616" strokeWidth="2.4" />
          <circle cx="50" cy="70" r="14" fill="#161616" stroke="#e4e4e4" strokeWidth="1.2" />
          <use href="#deck-spade" x="41" y="60.5" width="18" height="18" fill="#ececec" />
        </symbol>
      </defs>
    </svg>
  )
})

// The squares and their coordinates: the rank down the a-file, the file
// along the first rank, each in the colour of the squares it isn't on.
const Squares = memo(function Squares() {
  return (
    <svg className="kh-squares" viewBox="0 0 800 800">
      <rect className="kh-light" width="800" height="800" />
      <path className="kh-dark" d={DARK_SQUARES} />
      <rect width="800" height="800" fill="url(#kh-sheen)" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <Fragment key={i}>
          <text className={i % 2 ? 'kh-light' : 'kh-dark'} x="7" y={i * 100 + 25}>{8 - i}</text>
          <text className={i % 2 ? 'kh-dark' : 'kh-light'} x={i * 100 + 93} y="792" textAnchor="end">{'abcdefgh'[i]}</text>
        </Fragment>
      ))}
    </svg>
  )
})

function Piece({ type, white, className, style }) {
  return (
    <svg className={`${className} ${className}--${white ? 'w' : 'b'}`} viewBox="0 0 100 100" style={style}>
      <use href={`#kh-${type}`} {...(type === 'p' ? PAWN_BOX : PIECE_BOX)} fill={`url(#kh-${white ? 'white' : 'black'})`} />
    </svg>
  )
}

// A piece on the board renders again only when it moves, is taken or leads.
const BoardPiece = memo(function BoardPiece({ type, white, square, gone, moving }) {
  return (
    <Piece
      type={type}
      white={white}
      className="kh-piece"
      style={{ ...place(square), opacity: gone ? 0 : undefined, zIndex: moving ? 2 : undefined }}
    />
  )
})

// One side of the table: who, what they have taken (piece letters, cheapest
// first) and by how much they lead.
const Player = memo(function Player({ name, white, taken, lead }) {
  return (
    <div className="kh-player">
      <span className={`kh-avatar kh-avatar--${white ? 'w' : 'b'}`}>
        <Piece type="p" white={white} className="kh-mini" />
      </span>
      <span className="kh-name">{name}</span>
      <span className="kh-taken">
        {[...taken].map((type, i) => (
          <Piece key={`${type}${i}`} type={type} white={!white} className="kh-mini" />
        ))}
      </span>
      {lead > 0 && <span className="kh-lead">+{lead}</span>}
    </div>
  )
})

// A row of the notation: the move number, White's move and Black's (or the
// result). `at` is the ply on the board; the row renders again only when it
// holds the current move or has just stopped holding it.
const MoveRow = memo(function MoveRow({ row, at }) {
  const [number, white, black] = GAME.rows[row]
  const turn = (i) => (at === i ? ' is-now' : at > i ? ' is-done' : '')
  const mark = GAME.frames[row * 2 + 1].mark
  return (
    <>
      <span className="kh-number">{number}.</span>
      <span className={`kh-move${turn(row * 2 + 1)}`}>
        {white}
        {mark && <i>{mark}</i>}
      </span>
      {black
        ? <span className={`kh-move${turn(row * 2 + 2)}`}>{black}</span>
        : <span className={`kh-move kh-result${at === LAST ? ' is-now' : ''}`}>1–0</span>}
    </>
  )
}, (a, b) => {
  // Equal when the row looks the same at both plies: both before it, both
  // past it, or the same ply inside it.
  const first = a.row * 2 + 1
  const last = Math.min(first + 1, LAST)
  const where = (at) => (at < first ? -1 : at > last ? 1 : at)
  return a.row === b.row && where(a.at) === where(b.at)
})

// The phases: 'still' is the mate and nothing moving; 'ready' the pieces set
// up, put there without sliding; 'play' the game; 'fade' the board going dark
// on the mate; 'set' the pieces put back while it is dark.
function step(state, action) {
  if (action === 'still') return state.phase === 'still' ? state : { ply: LAST, phase: 'still' }
  if (action === 'begin') return state.phase === 'still' ? { ply: 0, phase: 'ready' } : state
  // Out of sight: whoever comes back gets the game from its first move.
  if (action === 'rewind') return state.phase === 'still' || state.phase === 'ready' ? state : { ply: 0, phase: 'ready' }
  // A tick of the clock: the next move, or the turn of the loop.
  if (state.phase === 'fade') return { ply: 0, phase: 'set' }
  if (state.phase === 'set' || state.phase === 'ready') return { ply: 0, phase: 'play' }
  if (state.ply < LAST) return { ply: state.ply + 1, phase: 'play' }
  return { ply: LAST, phase: 'fade' }
}

const waitFor = ({ ply, phase }) => {
  if (phase !== 'play') return WAIT[phase]
  if (ply === 0) return WAIT.start
  if (ply === LAST) return WAIT.mate
  return GAME.frames[ply].mark ? WAIT.brilliant : WAIT.move
}

/**
 * The game's clock. The page is pre-rendered, and stays for reduced motion,
 * as a still of the mate; with motion allowed the pieces are set up as soon
 * as the page is live, and the game plays while `ref` is on screen and not
 * under the next card of the stack. While it can't be seen, `ref` also gets
 * `data-offscreen`, which pauses its CSS loops (the hand of cards).
 */
function useGame(ref) {
  const [state, dispatch] = useReducer(step, { ply: LAST, phase: 'still' })
  const [running, setRunning] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    // Starts once a good part of the card shows, and runs until none does or
    // the next card covers it; whoever comes back gets it from the first move.
    let seen = false
    let covered = false
    let showing = false
    const update = () => {
      const now = seen && !covered
      if (showing && !now) dispatch('rewind')
      showing = now
      el.toggleAttribute('data-offscreen', !now)
      setRunning(now && !document.hidden && !still.matches)
    }
    const onMotion = () => {
      dispatch(still.matches ? 'still' : 'begin')
      update()
    }
    const cover = watchCover(el, (now) => {
      covered = now
      update()
    })
    const io = new IntersectionObserver(
      ([entry]) => {
        seen = entry.isIntersecting && (seen || entry.intersectionRatio >= 0.35)
        if (entry.isIntersecting) cover.start()
        else cover.stop()
        update()
      },
      { threshold: [0, 0.35] }
    )
    io.observe(el)
    document.addEventListener('visibilitychange', update)
    still.addEventListener('change', onMotion)
    onMotion()
    return () => {
      io.disconnect()
      cover.stop()
      el.removeAttribute('data-offscreen')
      document.removeEventListener('visibilitychange', update)
      still.removeEventListener('change', onMotion)
    }
  }, [ref])

  useEffect(() => {
    if (!running || state.phase === 'still') return undefined
    const timer = setTimeout(() => dispatch('tick'), waitFor(state))
    return () => clearTimeout(timer)
  }, [running, state])

  return state
}

export function StrategyArt() {
  const ref = useRef(null)
  const { ply, phase } = useGame(ref)
  const frame = GAME.frames[ply]

  useEffect(() => {
    if (phase !== 'play' || !ply) return undefined
    const t = setTimeout(() => {
      if (heardHere(ref.current)) sfx('move', MOVE_SOUND[ply])
    }, LANDS)
    return () => clearTimeout(t)
  }, [ply, phase])

  useLoopSounds(ref, HAND_LOOP)

  return (
    <div ref={ref} className="hobby-bg hobby-bg--strategy" aria-hidden="true">
      <Defs />
      <div className="kh">
        <div className="kh-game">
          <Player name={KING_HUNT.black} white={false} taken={frame.taken.black.join('')} lead={-frame.lead} />
          <div className="kh-board">
            <Squares />
            <div className={`kh-live${phase === 'fade' || phase === 'set' ? ' is-away' : ''}${phase === 'set' || phase === 'ready' ? ' is-set' : ''}`}>
              <span className={`kh-mark${frame.from ? ' is-on' : ''}`} style={place(frame.from)} />
              <span className={`kh-mark${frame.to ? ' is-on' : ''}`} style={place(frame.to)} />
              <span className={`kh-check${frame.check ? ' is-on' : ''}${frame.mate ? ' is-mate' : ''}`} style={place(CHECK_AT[ply])} />
              {TRAIL.map((leg) => (
                <span key={leg.i} className={`kh-step${ply >= leg.i ? ' is-on' : ''}`} style={place(leg.from)}>
                  <i style={{ '--len': leg.len, '--angle': leg.angle }} />
                </span>
              ))}
              {GAME.pieces.map((piece) => (
                <BoardPiece
                  key={piece.id}
                  type={piece.type}
                  white={piece.white}
                  square={frame.at[piece.id]}
                  gone={frame.gone[piece.id]}
                  moving={frame.mover === piece.id}
                />
              ))}
              {BADGES.map((badge) => (
                <span key={badge.i} className={`kh-badge kh-badge--${badge.kind}${ply === badge.i ? ' is-on' : ''}`} style={place(badge.at)}>
                  <b>{badge.text}</b>
                </span>
              ))}
            </div>
          </div>
          <Player name={KING_HUNT.white} white taken={frame.taken.white.join('')} lead={frame.lead} />
        </div>

        <div className="kh-side">
          <div className="kh-moves">
            <span className="kh-event">{KING_HUNT.event}</span>
            {GAME.rows.map((_, row) => (
              <MoveRow key={row} row={row} at={ply} />
            ))}
          </div>
          <Cards />
        </div>
      </div>
    </div>
  )
}
