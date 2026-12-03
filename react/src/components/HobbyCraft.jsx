import { useRef } from 'react'
import { NUT, SADDLE, STRINGS } from './hobby/craftStage.js'
import { useFigure } from './hobby/useFigure.js'
import { useLoopSounds } from './hobby/useLoopSounds.js'
import { GUITAR } from '../audio/guitar.js'
import './HobbyCraft.css'

// ---- Craft & Sound: a guitar played, and a scarf growing row by row ---------
//
// The guitar, the scarf, the needles and the ball of yarn are painted once
// (hobby/craftPaint.js, loaded when the card comes near). What moves is laid
// over them: a blur where a plucked string sounds, the scarf sliding out from
// under its needle a row at a time, the working needle, the ball turning.

const loadPainters = () => import('./hobby/craftPaint.js')

// The six strings, treble first, each with what it needs to sound: where it
// runs halfway along, and how it leans toward the nut. What each plays, and
// when, is in its keyframes (HobbyCraft.css).
const RINGS = STRINGS.map(([atSaddle, atNut], string) => ({
  '--string': string,
  '--across': ((atSaddle + atNut) / 2).toFixed(3),
  '--lean': `${Math.atan2(atNut - atSaddle, NUT - SADDLE).toFixed(5)}rad`,
}))

// Both loops are 7.2 s (HobbyCraft.css). A string is heard the moment its
// blur flashes on, read off its keyframes, so the CSS stays the one score;
// the needle makes a stitch every 1/13 of the loop, at the bottom of its dip.
const LOOP = 7200
const STITCHES = Array.from({ length: 13 }, (_, k) => [Math.round((3.85 + k * 7.69) * 72), 'knit'])
function score(root) {
  const plan = [...STITCHES]
  root.querySelectorAll('.craft-ring').forEach((ring, string) => {
    const frames = ring.getAnimations?.()[0]?.effect?.getKeyframes?.() ?? []
    let was = 0
    for (const frame of frames) {
      const level = Number(frame.opacity ?? 0)
      if (level >= 0.5 && was < 0.5) plan.push([Math.round(frame.computedOffset * LOOP), 'pluck', { f: GUITAR[string], level }])
      was = level
    }
  })
  return plan
}
const SOUNDS = { clock: '.craft-ring--0', name: 'craft-string-0', loop: LOOP, plan: score }

export function CraftArt() {
  const ref = useRef(null)
  useFigure(ref, loadPainters)
  useLoopSounds(ref, SOUNDS)
  return (
    <div className="hobby-bg hobby-bg--craft" aria-hidden="true" ref={ref}>
      <div className="craft-stage">
        <canvas className="craft-guitar" data-paint="guitar" />
        <span className="craft-hum" />
        <div className="craft-strings">
          {RINGS.map((style, string) => (
            <i key={string} className={`craft-ring craft-ring--${string}`} style={style} />
          ))}
        </div>
        <div className="craft-knit">
          <span className="knit-scarf">
            <canvas className="knit-fabric" data-paint="fabric" />
          </span>
          <canvas className="knit-rig" data-paint="rig" />
          <span className="knit-needle">
            <canvas data-paint="needle" />
          </span>
          <span className="knit-ball">
            <canvas data-paint="ball" />
          </span>
        </div>
      </div>
    </div>
  )
}
