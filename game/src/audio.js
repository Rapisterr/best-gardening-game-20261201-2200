// Tiny synthesised sound effects: no audio files, everything is an oscillator
// or filtered noise through the Web Audio API, created on first use.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      try {
        context = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(frequency, duration, type = 'sine', volume = 0.12, slideTo = null) {
    const audio = ensure();
    if (!audio || muted) return;
    const start = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + duration);
  }

  function noise(duration, volume = 0.08, lowpass = 1200) {
    const audio = ensure();
    if (!audio || muted) return;
    const start = audio.currentTime;
    const length = Math.max(1, Math.floor(audio.sampleRate * duration));
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter).connect(gain).connect(audio.destination);
    source.start(start);
  }

  return {
    setMuted(value) {
      muted = value;
    },
    isMuted() {
      return muted;
    },
    plant() {
      tone(320, 0.12, 'triangle', 0.14, 520);
    },
    water() {
      noise(0.35, 0.1, 900);
      tone(220, 0.2, 'sine', 0.05, 140);
    },
    harvest() {
      tone(660, 0.1, 'triangle', 0.14);
      setTimeout(() => tone(880, 0.14, 'triangle', 0.14), 70);
    },
    coin() {
      tone(990, 0.09, 'square', 0.06);
      setTimeout(() => tone(1320, 0.16, 'square', 0.06), 80);
    },
    error() {
      tone(160, 0.16, 'sawtooth', 0.07, 110);
    },
    clear() {
      noise(0.15, 0.09, 2000);
    },
    day() {
      tone(523, 0.14, 'triangle', 0.1);
      setTimeout(() => tone(659, 0.14, 'triangle', 0.1), 120);
      setTimeout(() => tone(784, 0.22, 'triangle', 0.1), 240);
    },
    win() {
      [523, 659, 784, 1047].forEach((freq, i) => setTimeout(() => tone(freq, 0.25, 'triangle', 0.12), i * 130));
    },
  };
}
