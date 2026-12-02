// All sound is synthesised with WebAudio — no audio files. The engine hum
// follows speed, the skid is filtered noise, and the countdown and finish
// are short beeps. Nothing plays until the player first interacts, so the
// title screen and the screenshot staging stay silent.
export function makeAudio() {
  const audio = {
    ctx: null,
    muted: false,
    engineOsc: null,
    engineGain: null,
    skidSrc: null,
    skidGain: null,
    ensure() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') void this.ctx.resume();
        return;
      }
      const Ctx = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      // Engine: two detuned saws through a low-pass, gain by throttle.
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 70;
      const osc2 = this.ctx.createOscillator();
      osc2.type = 'sawtooth';
      osc2.frequency.value = 71;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(filter);
      osc2.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();
      osc2.start();
      this.engineOsc2 = osc2;
      // Skid: looped noise through a band-pass.
      const len = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.skidSrc = this.ctx.createBufferSource();
      this.skidSrc.buffer = buf;
      this.skidSrc.loop = true;
      const band = this.ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 900;
      this.skidGain = this.ctx.createGain();
      this.skidGain.gain.value = 0;
      this.skidSrc.connect(band);
      band.connect(this.skidGain);
      this.skidGain.connect(this.ctx.destination);
      this.skidSrc.start();
    },
    /** Call every frame with the player car's speed and drift state. */
    update(speed, drifting, racing) {
      if (!this.ctx || this.muted) return;
      const top = 660;
      const f = 60 + (Math.abs(speed) / top) * 220;
      this.engineOsc.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.05);
      this.engineOsc2.frequency.setTargetAtTime(f * 1.01 + 1, this.ctx.currentTime, 0.05);
      this.engineGain.gain.setTargetAtTime(racing ? 0.05 : 0, this.ctx.currentTime, 0.1);
      this.skidGain.gain.setTargetAtTime(drifting ? 0.06 : 0, this.ctx.currentTime, 0.05);
    },
    beep(freq, seconds, when = 0) {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime + when;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + seconds + 0.02);
    },
    countdown(step) {
      // step 3, 2, 1: low beep; step 0 (GO): high beep.
      this.beep(step === 0 ? 880 : 440, step === 0 ? 0.5 : 0.22);
    },
    fanfare() {
      this.beep(523, 0.18, 0);
      this.beep(659, 0.18, 0.16);
      this.beep(784, 0.18, 0.32);
      this.beep(1047, 0.45, 0.48);
    },
    toggleMute() {
      this.muted = !this.muted;
      if (this.ctx) {
        this.engineGain.gain.value = 0;
        this.skidGain.gain.value = 0;
      }
      return this.muted;
    },
  };
  return audio;
}
