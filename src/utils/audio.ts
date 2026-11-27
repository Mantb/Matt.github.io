export interface StudioAudioController {
  unlockAndStart: () => void;
  playClick: () => void;
  playPianoKey: (keyIndex: number) => void;
  setMuted: (muted: boolean) => void;
  isMuted: () => boolean;
  dispose: () => void;
}

/**
 * Optional custom ambient track path.
 * Drop an `.mp3` at `public/audio/ambient.mp3` to override the built-in soft room tone.
 */
const CUSTOM_AMBIENT_URL = `${import.meta.env.BASE_URL}audio/ambient.mp3`;
const PIANO_BASE_MIDI = 48; // C3

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Minimal studio audio engine:
 * - Starts muted by default so entry is never jarring.
 * - Plays ultra-subtle tactile UI micro-clicks on interaction.
 * - When unmuted, plays `public/audio/ambient.mp3` if present, or falls back to
 *   a very soft, low-pass filtered warm room tone (never a repetitive synth loop).
 */
export function createStudioAudio(): StudioAudioController {
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let roomNoiseSource: AudioBufferSourceNode | null = null;
  let roomGain: GainNode | null = null;
  let customAudioEl: HTMLAudioElement | null = null;
  let customAudioChecked = false;
  let ambientActive = false;
  let muted = true;

  const ensureContext = (): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 1;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    return ctx;
  };

  const startSoftRoomTone = (): void => {
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain || roomNoiseSource) return;

    // 4-second seamless warm brown-noise buffer filtered at 260 Hz
    const sampleRate = audioCtx.sampleRate;
    const length = sampleRate * 4;
    const buffer = audioCtx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      data[i] = lastOut * 2.4;
    }
    // Crossfade edges for click-free looping
    const fadeSamples = Math.floor(sampleRate * 0.15);
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      data[i] *= t;
      data[length - 1 - i] *= t;
    }

    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const lowpass = audioCtx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 260;
    lowpass.Q.value = 0.5;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.035, audioCtx.currentTime + 1.8);

    source.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(masterGain);
    source.start();

    roomNoiseSource = source;
    roomGain = gain;
  };

  const startAmbient = async (): Promise<void> => {
    if (ambientActive || muted) return;
    ambientActive = true;

    if (!customAudioChecked) {
      customAudioChecked = true;
      try {
        const res = await fetch(CUSTOM_AMBIENT_URL, { method: 'HEAD' });
        if (res.ok) {
          customAudioEl = new Audio(CUSTOM_AMBIENT_URL);
          customAudioEl.loop = true;
          customAudioEl.volume = 0.16;
        }
      } catch {
        customAudioEl = null;
      }
    }

    if (muted) return;

    if (customAudioEl) {
      try {
        await customAudioEl.play();
        return;
      } catch {
        // Fallback to soft room tone if browser blocks or codec fails
      }
    }

    startSoftRoomTone();
  };

  const unlockAndStart = (): void => {
    if (muted) return;
    void startAmbient();
  };

  const playClick = (): void => {
    if (muted) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.022);

    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.03);
  };

  const playPianoKey = (keyIndex: number): void => {
    if (muted) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;

    const now = audioCtx.currentTime;
    const freq = midiToFreq(PIANO_BASE_MIDI + keyIndex);

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(380, now + 0.55);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    osc.stop(now + 0.68);
  };

  const setMuted = (nextMuted: boolean): void => {
    muted = nextMuted;
    const audioCtx = ensureContext();
    if (audioCtx && masterGain) {
      masterGain.gain.setTargetAtTime(
        muted ? 0 : 1,
        audioCtx.currentTime,
        0.06,
      );
    }

    if (customAudioEl) {
      if (muted) {
        customAudioEl.pause();
      } else {
        void customAudioEl.play().catch(() => undefined);
      }
    }

    if (!muted) {
      void startAmbient();
    }
  };

  const isMuted = (): boolean => muted;

  const dispose = (): void => {
    if (roomNoiseSource) {
      try {
        roomNoiseSource.stop();
        roomNoiseSource.disconnect();
      } catch {
        // Ignore already stopped source
      }
      roomNoiseSource = null;
    }
    if (roomGain) {
      roomGain.disconnect();
      roomGain = null;
    }
    if (customAudioEl) {
      customAudioEl.pause();
      customAudioEl.src = '';
      customAudioEl = null;
    }
    if (ctx) {
      void ctx.close();
      ctx = null;
    }
  };

  return {
    unlockAndStart,
    playClick,
    playPianoKey,
    setMuted,
    isMuted,
    dispose,
  };
}
