/**
 * Edward Lasker – George Thomas, London 1912: the king hunt.
 *
 * White gives up the queen and drives the black king down the whole board,
 * g8 to g1, with a check on every move; the eighth is mate. The position is
 * the one after 10...Qe7. Every move here was checked against the rules by a
 * script before it was written down: each is legal, each check is real (move
 * 12 is a double check) and the last leaves Black no reply.
 */
export const KING_HUNT = {
  white: 'Lasker',
  black: 'Thomas',
  event: 'London 1912',
  // The number of White's first move below.
  firstMove: 11,
  // Where the pieces stand (the first field of a FEN), White at the bottom.
  placement: 'rn3rk1/pbppq1pp/1p2pb2/4N2Q/3PN3/3B4/PPP2PPP/R3K2R',
  // What each side had taken in the ten moves before: the piece letters.
  taken: { white: ['p', 'n'], black: ['p', 'b'] },
  // [from, to, notation, annotation]
  moves: [
    ['h5', 'h7', 'Qxh7+', '!!'],
    ['g8', 'h7', 'Kxh7'],
    ['e4', 'f6', 'Nxf6+'],
    ['h7', 'h6', 'Kh6'],
    ['e5', 'g4', 'Neg4+'],
    ['h6', 'g5', 'Kg5'],
    ['h2', 'h4', 'h4+'],
    ['g5', 'f4', 'Kf4'],
    ['g2', 'g3', 'g3+'],
    ['f4', 'f3', 'Kf3'],
    ['d3', 'e2', 'Be2+'],
    ['f3', 'g2', 'Kg2'],
    ['h1', 'h2', 'Rh2+'],
    ['g2', 'g1', 'Kg1'],
    ['e1', 'd2', 'Kd2#'],
  ],
}

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9 }
const byValue = (a, b) => VALUE[a] - VALUE[b] || (a < b ? -1 : a > b ? 1 : 0)

/** A square's place on a board seen from White's side: [column, row from the top]. */
export const squareXY = (square) => [square.charCodeAt(0) - 97, 8 - Number(square[1])]

/**
 * Plays a game through once and returns everything a viewer has to draw:
 *
 *   pieces  every piece on the board at the start: { id, type, white }
 *   frames  the position before the first move and after each one:
 *             at     where each piece stands, by id (a taken piece keeps the
 *                    square it was taken on)
 *             gone   which pieces have been taken, by id
 *             from, to, mover   the move that led here (null at the start)
 *             mark   its annotation ('!!'), if it has one
 *             check  the square of the king it checks, if it does
 *             mate   whether that check is mate
 *             taken  what each side has taken so far, cheapest first
 *             lead   the material balance in pawns, positive for White
 *   rows    the notation, one row per move number: [number, white, black]
 */
export function replay(game) {
  const pieces = []
  const at = []
  game.placement.split('/').forEach((row, i) => {
    let column = 0
    for (const ch of row) {
      if (ch >= '1' && ch <= '8') {
        column += Number(ch)
        continue
      }
      const type = ch.toLowerCase()
      pieces.push({ id: pieces.length, type, white: ch !== type })
      at.push(String.fromCharCode(97 + column) + (8 - i))
      column += 1
    }
  })
  const gone = pieces.map(() => false)
  const taken = { white: [...game.taken.white], black: [...game.taken.black] }
  const king = { white: pieces.find((p) => p.type === 'k' && p.white).id, black: pieces.find((p) => p.type === 'k' && !p.white).id }
  const sum = (list) => list.reduce((n, type) => n + VALUE[type], 0)
  const snapshot = (move) => ({
    at: [...at],
    gone: [...gone],
    taken: { white: [...taken.white].sort(byValue), black: [...taken.black].sort(byValue) },
    lead: sum(taken.white) - sum(taken.black),
    from: null,
    to: null,
    mover: null,
    mark: null,
    check: null,
    mate: false,
    ...move,
  })

  const frames = [snapshot()]
  game.moves.forEach(([from, to, notation, mark = null], i) => {
    const mover = at.findIndex((square, id) => square === from && !gone[id])
    const victim = at.findIndex((square, id) => square === to && !gone[id])
    const side = pieces[mover].white ? 'white' : 'black'
    if (victim >= 0) {
      gone[victim] = true
      taken[side].push(pieces[victim].type)
    }
    at[mover] = to
    const checks = /[+#]/.test(notation)
    frames.push(snapshot({
      from,
      to,
      mover,
      mark,
      check: checks ? at[side === 'white' ? king.black : king.white] : null,
      mate: notation.endsWith('#'),
      ply: i + 1,
    }))
  })

  const rows = []
  for (let i = 0; i < game.moves.length; i += 2) {
    rows.push([game.firstMove + i / 2, game.moves[i][2], game.moves[i + 1]?.[2] ?? null])
  }
  return { pieces, frames, rows }
}
