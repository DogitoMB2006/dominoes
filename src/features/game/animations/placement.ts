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
  // the chain may be gliding to a new zoom: work in its own scale
  const zoom = to.width / el.offsetWidth || 1
  const dx = (from.left + from.width / 2 - (to.left + to.width / 2)) / zoom
  const dy = (from.top + from.height / 2 - (to.top + to.height / 2)) / zoom
  // start upright like a tile held in hand
  const startRot = rotation % 180 === 0 ? -90 : 0
  const startScale = Math.max(0.6, Math.min(1.8, Math.max(from.width, from.height) / Math.max(el.offsetWidth, el.offsetHeight, 1)))
  const lift = anim.arc * unit
  const spin = anim.spin * 360

  const flight = el.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) rotate(${startRot - spin}deg) scale(${startScale})`, offset: 0, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
      { transform: `translate(${dx * 0.4}px, ${dy * 0.4 - lift}px) rotate(${startRot * 0.35}deg) scale(1.14)`, offset: 0.5, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' },
      { transform: `translate(0, 0) rotate(0deg) scale(${1 - anim.landBounce})`, offset: 0.84, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
      { transform: 'none', offset: 1 },
    ],
    { duration: anim.durationMs },
  )
  // over its neighbours until it lands
  const slot = el.parentElement!
  slot.style.zIndex = '1'
  setTimeout(() => { slot.style.zIndex = '' }, anim.durationMs)
  setTimeout(onLand, anim.durationMs * 0.84)
  settle(flight, anim.durationMs)
}

/**
 * Face-down to face-up while flying, for tiles played by other seats. A 2D squash (scaleX) with the
 * back laid over the face: Firefox kept stale mirrored layers from a 3D rotateY flip.
 */
export function flipIn(el: HTMLElement, back: HTMLElement, durationMs: number) {
  if (motionReduced()) {
    back.style.opacity = '0'
    return
  }
  const d = durationMs * 0.8
  const flip = el.animate(
    [
      { transform: 'scaleX(1)' },
      { transform: 'scaleX(1)', offset: 0.25, easing: 'ease-in' },
      { transform: 'scaleX(0)', offset: 0.6, easing: 'ease-out' },
      { transform: 'scaleX(1)' },
    ],
    { duration: d },
  )
  // the back hides at the edge-on moment; it stays hidden until the tile drops it
  back.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0, offset: 0.6 }, { opacity: 0 }], { duration: d, fill: 'forwards' })
  settle(flip, d)
}

/** Eases `el` from an offset and zoom back to its resting place. */
export function glide(el: HTMLElement, x: number, y: number, scale: number) {
  const ms = 420
  settle(el.animate([{ transform: `translate(${x}px, ${y}px) scale(${scale})` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' }), ms)
}

/** Firefox can leave a throttled (unfocused/occluded window) animation frozen mid-way; drop it once it should be done. */
function settle(a: Animation, durationMs: number) {
  setTimeout(() => a.cancel(), durationMs + 100)
}
