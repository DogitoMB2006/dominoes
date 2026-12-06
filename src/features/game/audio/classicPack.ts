import type { SoundPack } from '@/features/cosmetics/types'

// Synthesized so the default pack ships zero audio files.

function noiseBuffer(ctx: AudioContext) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3
  return buf
}

let cachedNoise: AudioBuffer | null = null

function clack(ctx: AudioContext, at: number, gain = 0.5, freq = 2200) {
  cachedNoise ??= noiseBuffer(ctx)
  const src = ctx.createBufferSource()
  src.buffer = cachedNoise
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = freq
  band.Q.value = 1.4
  const g = ctx.createGain()
  g.gain.setValueAtTime(gain, at)
  g.gain.exponentialRampToValueAtTime(0.001, at + 0.1)
  src.connect(band).connect(g).connect(ctx.destination)
  src.start(at)
  // low body of the table
  const o = ctx.createOscillator()
  const og = ctx.createGain()
  o.frequency.setValueAtTime(180, at)
  o.frequency.exponentialRampToValueAtTime(70, at + 0.08)
  og.gain.setValueAtTime(gain * 0.6, at)
  og.gain.exponentialRampToValueAtTime(0.001, at + 0.09)
  o.connect(og).connect(ctx.destination)
  o.start(at)
  o.stop(at + 0.1)
}

function tone(ctx: AudioContext, at: number, freq: number, dur: number, gain = 0.12, type: OscillatorType = 'sine') {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.value = freq
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(gain, at + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  o.connect(g).connect(ctx.destination)
  o.start(at)
  o.stop(at + dur + 0.02)
}

export const classicSoundPack: SoundPack = {
  id: 'classic',
  sounds: {
    place: (ctx, at) => clack(ctx, at),
    pass: (ctx, at) => tone(ctx, at, 330, 0.12, 0.06, 'triangle'),
    turn: (ctx, at) => tone(ctx, at, 880, 0.08, 0.03),
    deal: (ctx, at) => { for (let i = 0; i < 7; i++) clack(ctx, at + i * 0.05, 0.15, 3000) },
    bonus: (ctx, at) => { tone(ctx, at, 660, 0.18); tone(ctx, at + 0.09, 990, 0.26) },
    win: (ctx, at) => [523, 659, 784, 1047].forEach((f, i) => tone(ctx, at + i * 0.11, f, 0.4, 0.1)),
  },
}
