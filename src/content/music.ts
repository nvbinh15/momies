// ─── Procedural chiptune music using Web Audio API ───────────────────────────
//
// Two tracks:
//   1. Flappy Momos  – bouncy, upbeat melody
//   2. Review Apocalypse – intense, dramatic melody
//
// All synthesis is done via oscillators — no audio files required.

let audioCtx: AudioContext | null = null
let masterGain: GainNode | null = null
let currentTrack: 'flappy' | 'runner' | null = null
let loopTimer: number | null = null
let noteTimers: number[] = []

function getCtx(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext()
    masterGain = audioCtx.createGain()
    masterGain.gain.value = 0.18
    masterGain.connect(audioCtx.destination)
  }
  if (audioCtx.state === 'suspended') audioCtx.resume()
  return audioCtx
}

// ─── Note helpers ─────────────────────────────────────────────────────────────

/** MIDI note → frequency */
function freq(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12)
}

function playNote(
  f: number,
  startTime: number,
  duration: number,
  type: OscillatorType = 'square',
  volume = 1.0
): void {
  const ctx = getCtx()
  if (!masterGain) return

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = type
  osc.frequency.value = f

  gain.gain.setValueAtTime(volume * 0.5, startTime)
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration * 0.95)

  osc.connect(gain)
  gain.connect(masterGain)

  osc.start(startTime)
  osc.stop(startTime + duration)
}

function playDrum(startTime: number, volume = 0.4): void {
  const ctx = getCtx()
  if (!masterGain) return

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'triangle'
  osc.frequency.setValueAtTime(150, startTime)
  osc.frequency.exponentialRampToValueAtTime(30, startTime + 0.08)

  gain.gain.setValueAtTime(volume, startTime)
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.1)

  osc.connect(gain)
  gain.connect(masterGain)

  osc.start(startTime)
  osc.stop(startTime + 0.12)
}

function playHihat(startTime: number, volume = 0.15): void {
  const ctx = getCtx()
  if (!masterGain) return

  // White noise burst for hi-hat
  const bufferSize = ctx.sampleRate * 0.04
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1

  const noise = ctx.createBufferSource()
  noise.buffer = buffer

  // High-pass filter
  const filter = ctx.createBiquadFilter()
  filter.type = 'highpass'
  filter.frequency.value = 8000

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(volume, startTime)
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.04)

  noise.connect(filter)
  filter.connect(gain)
  gain.connect(masterGain!)

  noise.start(startTime)
  noise.stop(startTime + 0.05)
}

// ─── Flappy Momos track ──────────────────────────────────────────────────────
// Bouncy, cheerful loop in C major

const FLAPPY_MELODY = [
  // bar 1
  72, 72, 74, 76, 76, -1, 79, 77,
  // bar 2
  76, 74, 72, 74, 76, 72, -1, -1,
  // bar 3
  74, 74, 76, 77, 77, -1, 79, 81,
  // bar 4
  79, 77, 76, 74, 72, -1, -1, -1,
  // bar 5
  72, 76, 79, 79, 77, 76, 74, 76,
  // bar 6
  77, 76, 74, 72, 74, -1, -1, -1,
  // bar 7
  79, 77, 76, 77, 79, 81, 79, 77,
  // bar 8
  76, -1, 72, -1, -1, -1, -1, -1,
]

const FLAPPY_BASS = [
  60, -1, -1, -1, 64, -1, -1, -1,
  65, -1, -1, -1, 60, -1, -1, -1,
  62, -1, -1, -1, 65, -1, -1, -1,
  67, -1, -1, -1, 64, -1, -1, -1,
  60, -1, -1, -1, 64, -1, -1, -1,
  65, -1, -1, -1, 60, -1, -1, -1,
  67, -1, -1, -1, 65, -1, -1, -1,
  60, -1, -1, -1, -1, -1, -1, -1,
]

function playFlappyLoop(): void {
  const ctx = getCtx()
  const now = ctx.currentTime + 0.05
  const bpm = 160
  const step = 60 / bpm / 2 // 16th notes

  const totalSteps = FLAPPY_MELODY.length
  const loopDuration = totalSteps * step

  for (let i = 0; i < totalSteps; i++) {
    const t = now + i * step

    // Melody
    const note = FLAPPY_MELODY[i]
    if (note > 0) playNote(freq(note), t, step * 0.9, 'square', 0.5)

    // Bass
    const bass = FLAPPY_BASS[i]
    if (bass > 0) playNote(freq(bass), t, step * 1.8, 'triangle', 0.6)

    // Drums
    if (i % 8 === 0) playDrum(t, 0.5)
    if (i % 8 === 4) playDrum(t, 0.3)
    if (i % 4 === 0) playHihat(t, 0.12)
    if (i % 4 === 2) playHihat(t, 0.08)
  }

  loopTimer = window.setTimeout(() => {
    if (currentTrack === 'flappy') playFlappyLoop()
  }, loopDuration * 1000 - 50)
}

// ─── Review Apocalypse track ─────────────────────────────────────────────────
// Intense, dramatic loop in D minor

const RUNNER_MELODY = [
  // bar 1 – driving minor riff
  74, -1, 74, 77, 79, -1, 77, 74,
  // bar 2
  72, -1, 74, 72, 70, -1, -1, 70,
  // bar 3
  74, -1, 74, 77, 79, 81, 79, 77,
  // bar 4
  74, -1, -1, -1, 72, -1, 70, -1,
  // bar 5 – tension build
  77, 77, 79, 81, 82, -1, 81, 79,
  // bar 6
  77, -1, 74, -1, 72, 74, 77, 74,
  // bar 7 – climax
  79, 81, 82, 84, 82, 81, 79, 77,
  // bar 8
  74, -1, -1, -1, -1, -1, -1, -1,
]

const RUNNER_BASS = [
  50, -1, 50, -1, 53, -1, 53, -1,
  48, -1, 48, -1, 46, -1, 46, -1,
  50, -1, 50, -1, 53, -1, 55, -1,
  50, -1, 50, -1, 48, -1, 46, -1,
  53, -1, 53, -1, 55, -1, 55, -1,
  53, -1, 50, -1, 48, -1, 50, -1,
  55, -1, 57, -1, 58, -1, 55, -1,
  50, -1, -1, -1, -1, -1, -1, -1,
]

function playRunnerLoop(): void {
  const ctx = getCtx()
  const now = ctx.currentTime + 0.05
  const bpm = 180
  const step = 60 / bpm / 2

  const totalSteps = RUNNER_MELODY.length
  const loopDuration = totalSteps * step

  for (let i = 0; i < totalSteps; i++) {
    const t = now + i * step

    // Melody (sawtooth for edgier sound)
    const note = RUNNER_MELODY[i]
    if (note > 0) playNote(freq(note), t, step * 0.85, 'sawtooth', 0.35)

    // Bass
    const bass = RUNNER_BASS[i]
    if (bass > 0) playNote(freq(bass), t, step * 1.6, 'square', 0.45)

    // Aggressive drums
    if (i % 4 === 0) playDrum(t, 0.6)
    if (i % 4 === 2) playDrum(t, 0.4)
    if (i % 2 === 0) playHihat(t, 0.15)
    if (i % 2 === 1) playHihat(t, 0.08)
  }

  loopTimer = window.setTimeout(() => {
    if (currentTrack === 'runner') playRunnerLoop()
  }, loopDuration * 1000 - 50)
}

// ─── Public API ──────────────────────────────────────────────────────────────

export function startFlappyMusic(): void {
  stopMusic()
  currentTrack = 'flappy'
  playFlappyLoop()
}

export function startRunnerMusic(): void {
  stopMusic()
  currentTrack = 'runner'
  playRunnerLoop()
}

export function stopMusic(): void {
  currentTrack = null
  if (loopTimer !== null) {
    clearTimeout(loopTimer)
    loopTimer = null
  }
  for (const t of noteTimers) clearTimeout(t)
  noteTimers = []

  // Fade out gracefully
  if (masterGain && audioCtx) {
    masterGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.15)
    // Restore volume for next play
    setTimeout(() => {
      if (masterGain) masterGain.gain.value = 0.18
    }, 200)
  }
}
