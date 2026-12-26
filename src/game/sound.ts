let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtor) {
      audioCtx = new AudioCtor();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSound(
  effect: 'plant' | 'harvest' | 'buy' | 'chemical' | 'reward' | 'expand',
  enabled: boolean
) {
  if (!enabled) return;
  try {
    switch (effect) {
      case 'plant':
        playTone(290, 0.1, 'triangle', 0.07, 0);
        playTone(390, 0.12, 'sine', 0.06, 0.06);
        break;
      case 'buy':
        playTone(520, 0.09, 'sine', 0.06, 0);
        playTone(680, 0.12, 'sine', 0.06, 0.07);
        break;
      case 'chemical':
        playTone(440, 0.12, 'sine', 0.05, 0);
        playTone(587, 0.14, 'sine', 0.05, 0.07);
        playTone(880, 0.18, 'triangle', 0.05, 0.14);
        break;
      case 'harvest':
        playTone(523.25, 0.12, 'triangle', 0.08, 0);
        playTone(659.25, 0.14, 'triangle', 0.08, 0.07);
        playTone(783.99, 0.2, 'sine', 0.09, 0.14);
        break;
      case 'expand':
      case 'reward':
        playTone(440, 0.12, 'triangle', 0.07, 0);
        playTone(554.37, 0.12, 'triangle', 0.07, 0.08);
        playTone(659.25, 0.14, 'triangle', 0.08, 0.16);
        playTone(880, 0.28, 'sine', 0.09, 0.24);
        break;
    }
  } catch {
    // Ignore audio context errors on restricted devices
  }
}
