import type { PlacementAnimation } from '@/features/cosmetics/types'
import { motionReduced } from '@/shared/prefs/prefsStore'

/** Same curve as the --ease-spring token; WAAPI cannot read CSS variables. */
export const SPRING_EASING = 'linear(0, 0.16 6%, 0.56 14%, 0.92 22%, 1.08 30%, 1.11 36%, 1.07 44%, 1.01 56%, 0.99 70%, 1)'

interface FlyArgs {
  el: HTMLElement
  /** where the tile starts on screen */
  from: DOMRect
  /** the tile's final drawn rotation, degrees */
  rotation: number
  /** tile unit in px, for the arc height */
  unit: number
  anim: PlacementAnimation
  onLand: () => void
}

/**
 * FLIP flight from `from` to the element's laid-out position: arc up, rotate into place,
 * land with a small squash. Only transform/opacity animate; the element keeps its final
 * layout so an interrupted animation can never leave a tile misplaced.
 */
export function flyIn({ el, from, rotation, unit, anim, onLand }: FlyArgs) {
  if (motionReduced()) {
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' })
    onLand()
    return
  }
  const to = el.getBoundingClientRect()
  const dx = from.left + from.width / 2 - (to.left + to.width / 2)
  const dy = from.top + from.height / 2 - (to.top + to.height / 2)
  // start upright like a tile held in hand
  const startRot = rotation % 180 === 0 ? -90 : 0
  const startScale = Math.max(0.6, Math.min(1.8, Math.max(from.width, from.height) / Math.max(to.width, to.height, 1)))
  const lift = anim.arc * unit
  const spin = anim.spin * 360

  el.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) rotate(${startRot - spin}deg) scale(${startScale})`, offset: 0 },
      { transform: `translate(${dx * 0.4}px, ${dy * 0.4 - lift}px) rotate(${startRot * 0.35}deg) scale(1.14)`, offset: 0.5 },
      { transform: `translate(0, 0) rotate(0deg) scale(${1 - anim.landBounce})`, offset: 0.84 },
      { transform: 'none', offset: 1 },
    ],
    { duration: anim.durationMs, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)' },
  )
  setTimeout(onLand, anim.durationMs * 0.84)
}

/** Face-down to face-up while flying, for tiles played by other seats. */
export function flipIn(el: HTMLElement, durationMs: number) {
  if (motionReduced()) return
  el.animate(
    [{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: 0.25 }, { transform: 'rotateY(0deg)' }],
    { duration: durationMs * 0.8, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' },
  )
}
