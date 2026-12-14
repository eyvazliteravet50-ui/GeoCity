/**
 * Procedural Web Audio API sound effects (zero external audio files / zero 404s).
 * Safely gated by user sound setting.
 */

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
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
  volume = 0.09,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playClick(enabled: boolean) {
  if (!enabled) return;
  playTone(540, 0.07, 'triangle', 0.06);
}

export function playCorrect(enabled: boolean) {
  if (!enabled) return;
  playTone(523.25, 0.14, 'triangle', 0.09, 0);
  playTone(659.25, 0.16, 'triangle', 0.09, 0.09);
  playTone(783.99, 0.24, 'triangle', 0.1, 0.18);
}

export function playTryAgain(enabled: boolean) {
  if (!enabled) return;
  // Gentle encouraging marimba nudge (never harsh buzzer)
  playTone(349.23, 0.16, 'sine', 0.07, 0);
  playTone(311.13, 0.22, 'sine', 0.06, 0.12);
}

export function playHint(enabled: boolean) {
  if (!enabled) return;
  playTone(440, 0.12, 'sine', 0.07, 0);
  playTone(587.33, 0.16, 'sine', 0.07, 0.1);
}

export function playMissionComplete(enabled: boolean) {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    playTone(n, 0.26, 'triangle', 0.1, idx * 0.1);
  });
}

export function playBuildPop(enabled: boolean) {
  if (!enabled) return;
  playTone(293.66, 0.1, 'triangle', 0.08, 0);
  playTone(440, 0.15, 'triangle', 0.09, 0.07);
}

export function playCoin(enabled: boolean) {
  if (!enabled) return;
  playTone(987.77, 0.1, 'sine', 0.08, 0);
  playTone(1318.51, 0.22, 'sine', 0.09, 0.08);
}

export function speakAz(text: string, enabled: boolean) {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'az-AZ';
    utter.rate = 0.98;
    utter.pitch = 1.08;
    window.speechSynthesis.speak(utter);
  } catch {
    // Gracefully ignore if browser lacks speech synthesis voices
  }
}
