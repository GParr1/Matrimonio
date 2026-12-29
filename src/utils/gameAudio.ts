let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new AudioCtor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  endFreq?: number,
  delay = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  } catch {
    // Audio playback is optional and may be blocked by browser policies
  }
}

export function playGameSound(
  kind: 'catch' | 'bonus' | 'jump' | 'hit' | 'gameover' | 'complete',
  muted: boolean
): void {
  if (muted) return;
  switch (kind) {
    case 'catch':
      playTone(580, 0.09, 'triangle', 0.07, 860);
      break;
    case 'bonus':
      playTone(660, 0.09, 'sine', 0.08, 880, 0);
      playTone(990, 0.14, 'sine', 0.08, 1180, 0.07);
      break;
    case 'jump':
      playTone(260, 0.12, 'triangle', 0.06, 520);
      break;
    case 'hit':
      playTone(210, 0.18, 'sawtooth', 0.06, 85);
      break;
    case 'gameover':
      playTone(360, 0.14, 'triangle', 0.07, 290, 0);
      playTone(250, 0.24, 'triangle', 0.07, 150, 0.14);
      break;
    case 'complete':
      playTone(523.25, 0.1, 'sine', 0.07, 523.25, 0);
      playTone(659.25, 0.1, 'sine', 0.07, 659.25, 0.08);
      playTone(783.99, 0.2, 'sine', 0.08, 783.99, 0.16);
      break;
  }
}
