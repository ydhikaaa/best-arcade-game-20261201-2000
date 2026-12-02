// Procedural sound: every effect is synthesised with WebAudio oscillators
// and filtered noise, so the game carries no audio files at all. The kit
// stays silent until the player's first key press or click (browser rule),
// and stays silent forever in staged screenshot scenes.

export class SoundKit {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicTimer = 0;
  }

  // Create the context on the first user gesture; safe to call every frame.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.ctx = new AudioCtor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.42;
    this.master.connect(this.ctx.destination);
  }

  tone(freqA, freqB, seconds, type = 'square', volume = 0.5, delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  noise(seconds, volume = 0.4, cutoff = 1200, delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(this.master);
    source.start(t0);
  }

  // A comet smashed: a bright blip that climbs with the save multiplier.
  smash(mult) {
    this.noise(0.12, 0.35, 2600);
    this.tone(320 + mult * 90, 880 + mult * 120, 0.14, 'square', 0.32);
  }

  // A gilded comet smashed: a little two-note sparkle on top of the blip.
  gilded() {
    this.smash(3);
    this.tone(1180, 1180, 0.09, 'triangle', 0.3, 0.05);
    this.tone(1560, 1560, 0.12, 'triangle', 0.3, 0.12);
  }

  // A comet reached the planet: low thud plus a falling alarm note.
  impact() {
    this.noise(0.3, 0.6, 300);
    this.tone(160, 40, 0.35, 'sawtooth', 0.5);
    this.tone(620, 300, 0.2, 'square', 0.2, 0.02);
  }

  // The moon cracked on a shard: glassy crack and a knocked-back wobble.
  crack() {
    this.noise(0.18, 0.5, 4200);
    this.tone(900, 220, 0.22, 'sawtooth', 0.3);
  }

  surge() {
    this.noise(0.2, 0.25, 900);
    this.tone(220, 660, 0.18, 'sine', 0.25);
  }

  waveStart() {
    this.tone(392, 392, 0.1, 'square', 0.28);
    this.tone(523, 523, 0.1, 'square', 0.28, 0.1);
    this.tone(784, 784, 0.16, 'square', 0.3, 0.2);
  }

  gameOver() {
    this.tone(523, 523, 0.16, 'triangle', 0.35);
    this.tone(440, 440, 0.16, 'triangle', 0.35, 0.17);
    this.tone(349, 349, 0.16, 'triangle', 0.35, 0.34);
    this.tone(262, 196, 0.42, 'triangle', 0.4, 0.51);
  }

  // A slow ambient two-note pad that loops under play; called every frame
  // with dt and schedules the next chord a little ahead of its turn.
  music(dt, playing) {
    if (!this.ctx || !playing) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 2.4;
    const roots = [110, 87.3, 130.8, 98];
    const root = roots[Math.floor(Math.random() * roots.length)];
    this.tone(root, root, 2.3, 'sine', 0.16);
    this.tone(root * 1.5, root * 1.5, 2.3, 'sine', 0.1, 0.05);
    this.tone(root * 2, root * 2, 1.8, 'triangle', 0.05, 0.1);
  }
}
