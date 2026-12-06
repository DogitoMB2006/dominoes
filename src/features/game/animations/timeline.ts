import type { GameDelta } from '../engine/types'
import { pushFloat, useViewStore } from '../stores/viewStore'
import { motionReduced, usePrefs } from '@/shared/prefs/prefsStore'
import { sfx } from '../audio/sfx'

/**
 * Turns one official delta into a local sequence of visual beats:
 * the tile lands, then each pass, then bonuses, then the hand summary.
 */
const timers = new Set<ReturnType<typeof setTimeout>>()

function at(ms: number, fn: () => void) {
  const id = setTimeout(() => {
    timers.delete(id)
    fn()
  }, ms)
  timers.add(id)
}

export function clearTimeline() {
  timers.forEach(clearTimeout)
  timers.clear()
}

export function playDelta(d: GameDelta, placementMs: number) {
  const fast = motionReduced()
  const beat = fast ? 160 : 420
  const effects = usePrefs.getState().effects
  let t = d.ev.some((e) => e.k === 'play') ? (fast ? 120 : placementMs) : 0

  for (const e of d.ev) {
    if (e.k === 'pass') {
      const seat = e.seat
      at(t, () => {
        useViewStore.setState((s) => ({ passNonce: { ...s.passNonce, [seat]: (s.passNonce[seat] ?? 0) + 1 } }))
        sfx.play('pass')
      })
      t += beat
    } else if (e.k === 'pase_corrido') {
      const { seat, bonus } = e
      at(t, () => {
        pushFloat(seat, `Pase corrido +${bonus}`)
        sfx.play('bonus')
      })
      t += beat * 1.5
    } else if (e.k === 'hand_end') {
      const result = e
      at(t, () => {
        if (effects) useViewStore.setState({ boardMood: result.matchOver ? 'win' : result.capicua ? 'capicua' : result.reason === 'tranca' ? 'tranca' : 'normal' })
        if (result.capicua && result.winnerSeat !== null) pushFloat(result.winnerSeat, `Capicúa +${result.bonus}`)
        sfx.play(result.matchOver ? 'win' : 'bonus')
      })
      t += result.matchOver || result.capicua || result.reason === 'tranca' ? (fast ? 400 : 1500) : beat * 2
      at(t, () => useViewStore.setState({ summaryVisible: true }))
    }
  }
  at(t, () => {
    useViewStore.setState({ displayTurn: d.turn })
    if (d.turn !== null) sfx.play('turn')
  })
}
