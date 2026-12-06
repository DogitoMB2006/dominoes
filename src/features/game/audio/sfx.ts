import type { SoundEvent, SoundPack } from '@/features/cosmetics/types'
import { usePrefs } from '@/shared/prefs/prefsStore'
import { classicSoundPack } from './classicPack'

let ctx: AudioContext | null = null
const buffers = new Map<string, Promise<AudioBuffer>>()

// Browsers only allow audio after a gesture; create the context on the first one.
window.addEventListener('pointerdown', () => { ctx ??= new AudioContext() }, { once: true })

function fetchBuffer(c: AudioContext, url: string) {
  if (!buffers.has(url)) buffers.set(url, fetch(url).then((r) => r.arrayBuffer()).then((b) => c.decodeAudioData(b)))
  return buffers.get(url)!
}

export const sfx = {
  play(event: SoundEvent, pack: SoundPack = classicSoundPack) {
    if (!ctx || !usePrefs.getState().sound) return
    if (ctx.state === 'suspended') void ctx.resume()
    const sound = pack.sounds[event] ?? classicSoundPack.sounds[event]
    if (!sound) return
    if (typeof sound === 'function') return sound(ctx, ctx.currentTime)
    const c = ctx
    void fetchBuffer(c, sound).then((buf) => {
      const src = c.createBufferSource()
      src.buffer = buf
      src.connect(c.destination)
      src.start()
    })
  },
}
