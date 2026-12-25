export class SoundManager {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private crowd: AudioBufferSourceNode | null = null;
  private enabled: boolean;

  constructor(enabled: boolean) {
    this.enabled = enabled;
    if (enabled) this.init();
  }

  private init() {
    if (this.context) {
      void this.context.resume();
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.context = new AudioCtx();
      this.master = this.context.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.context.destination);
      this.startCrowd();
    } catch {
      this.context = null;
    }
  }

  private startCrowd() {
    if (!this.context || !this.master) return;
    const length = this.context.sampleRate * 3;
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.985 + white * 0.015;
      data[i] = last * 2.8;
    }
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = this.context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 650;
    filter.Q.value = 0.45;
    const gain = this.context.createGain();
    gain.gain.value = 0.075;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start();
    this.crowd = source;
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (enabled) {
      this.init();
      if (this.master && this.context) this.master.gain.setTargetAtTime(0.32, this.context.currentTime, 0.05);
    } else if (this.master && this.context) {
      this.master.gain.setTargetAtTime(0, this.context.currentTime, 0.05);
    }
  }

  private tone(frequency: number, duration: number, type: OscillatorType = "sine", volume = 0.2, endFrequency?: number) {
    if (!this.enabled || !this.context || !this.master) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  kick(power = 0.5) {
    this.tone(105 + power * 35, 0.11, "sine", 0.35, 48);
    this.tone(70, 0.06, "triangle", 0.18, 45);
  }

  pass() {
    this.tone(145, 0.07, "sine", 0.18, 75);
  }

  whistle(long = false) {
    this.tone(2100, long ? 0.75 : 0.28, "sine", 0.12, 2350);
    window.setTimeout(() => this.tone(2250, long ? 0.5 : 0.16, "sine", 0.09, 1900), long ? 220 : 100);
  }

  tackle() {
    this.tone(85, 0.08, "square", 0.09, 45);
  }

  goal() {
    this.tone(392, 0.45, "sawtooth", 0.11, 523);
    window.setTimeout(() => this.tone(523, 0.55, "sawtooth", 0.1, 659), 130);
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(0.48, this.context.currentTime, 0.1);
      this.master.gain.setTargetAtTime(0.32, this.context.currentTime + 1.8, 0.5);
    }
  }

  dispose() {
    try {
      this.crowd?.stop();
      void this.context?.close();
    } catch {
      // Audio may already be closed by the browser.
    }
    this.crowd = null;
    this.context = null;
    this.master = null;
  }
}
