// EMBER RING — every sound the game makes, synthesized live with WebAudio.
// No audio files are shipped: each effect is a tiny oscillator/noise recipe.
export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.unlocked = false;
  }

  // Browsers only let audio start after a gesture; call from the first key/click.
  unlock() {
    if (this.unlocked) return;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.context = new Ctor();
      this.master = this.context.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.context.destination);
      this.unlocked = true;
    } catch {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.32;
    return this.muted;
  }

  ready() {
    return this.unlocked && this.context && this.context.state === 'running' && !this.muted;
  }

  tone(freqStart, freqEnd, duration, type, volume) {
    if (!this.ready()) return;
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noiseBurst(duration, volume, lowFreq) {
    if (!this.ready()) return;
    const now = this.context.currentTime;
    const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
  }

  // A collect blip that climbs in pitch as the combo grows.
  collect(combo) {
    const step = Math.min(combo, 24);
    const base = 520 * Math.pow(2, step / 24);
    this.tone(base, base * 1.5, 0.09, 'sine', 0.5);
    this.tone(base * 2, base * 2.4, 0.07, 'triangle', 0.18);
  }

  // A close shave: a bright shimmer.
  graze() {
    this.tone(1180, 1760, 0.16, 'triangle', 0.3);
    this.tone(1760, 2350, 0.14, 'sine', 0.16);
  }

  // A rock hit: low thud plus grit.
  hit() {
    this.tone(160, 42, 0.28, 'sawtooth', 0.5);
    this.noiseBurst(0.22, 0.4, 900);
  }

  // A wave begins: a short rising arpeggio.
  waveFanfare() {
    const notes = [392, 523, 659, 784];
    notes.forEach((freq, i) => {
      setTimeout(() => this.tone(freq, freq, 0.12, 'triangle', 0.3), i * 70);
    });
  }

  // A dash: a quick whoosh up.
  dash() {
    this.tone(300, 900, 0.12, 'sine', 0.16);
  }

  // An extra lantern earned.
  lifeBonus() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((freq, i) => {
      setTimeout(() => this.tone(freq, freq, 0.14, 'sine', 0.3), i * 80);
    });
  }

  // The lantern dies: a slow fall.
  gameOver() {
    const notes = [392, 330, 262, 196];
    notes.forEach((freq, i) => {
      setTimeout(() => this.tone(freq, freq * 0.94, 0.3, 'triangle', 0.32), i * 160);
    });
  }

  // Title-screen blip when play starts.
  start() {
    this.tone(262, 523, 0.14, 'triangle', 0.3);
    setTimeout(() => this.tone(523, 784, 0.14, 'triangle', 0.26), 90);
  }
}
