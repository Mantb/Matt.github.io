export interface StudioAudioController {
  unlockAndStart: () => void;
  playClick: () => void;
  playPianoKey: (keyIndex: number) => void;
  setMuted: (muted: boolean) => void;
  isMuted: () => boolean;
  dispose: () => void;
}

const PIANO_BASE_MIDI = 48; // C3

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Minimal, zero-asset Web Audio engine:
 * - Warm, understated ambient studio pad (filtered sine/triangle chord)
 * - Subtle electronic UI click micro-tone
 * - Clean studio Rhodes/sine synth for the 24-key desk keyboard
 */
export function createStudioAudio(): StudioAudioController {
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let ambientGain: GainNode | null = null;
  let ambientStarted = false;
  let muted = false;
  const ambientOscs: OscillatorNode[] = [];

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

  const startAmbientPad = (): void => {
    if (ambientStarted) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;
    ambientStarted = true;

    ambientGain = audioCtx.createGain();
    ambientGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    ambientGain.gain.exponentialRampToValueAtTime(
      0.045,
      audioCtx.currentTime + 2.2,
    );

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    filter.Q.value = 0.7;

    ambientGain.connect(filter);
    filter.connect(masterGain);

    // Minimalist Dm9 studio pad (D3, A3, E4, F4)
    const freqs = [146.83, 220.0, 329.63, 349.23];
    freqs.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (idx - 1.5) * 4;
      osc.connect(ambientGain!);
      osc.start();
      ambientOscs.push(osc);
    });
  };

  const unlockAndStart = (): void => {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    if (!muted) {
      startAmbientPad();
    }
  };

  const playClick = (): void => {
    if (muted) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.035);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  };

  const playPianoKey = (keyIndex: number): void => {
    if (muted) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;

    const now = audioCtx.currentTime;
    const freq = midiToFreq(PIANO_BASE_MIDI + keyIndex);

    const osc = audioCtx.createOscillator();
    const harmonic = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.65);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);

    const harmonicGain = audioCtx.createGain();
    harmonicGain.gain.value = 0.25;

    osc.connect(filter);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 0.78);
    harmonic.stop(now + 0.78);
  };

  const setMuted = (nextMuted: boolean): void => {
    muted = nextMuted;
    const audioCtx = ctx;
    if (audioCtx && masterGain) {
      masterGain.gain.setTargetAtTime(
        muted ? 0 : 1,
        audioCtx.currentTime,
        0.04,
      );
    }
    if (!muted && audioCtx) {
      startAmbientPad();
    }
  };

  const isMuted = (): boolean => muted;

  const dispose = (): void => {
    ambientOscs.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already stopped oscillators
      }
    });
    ambientOscs.length = 0;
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
