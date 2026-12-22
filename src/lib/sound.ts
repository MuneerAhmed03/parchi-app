let audio: AudioContext | undefined;
let muted = false;

export function unlockAudio() {
  if (muted || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume().catch(() => {});
  } catch {
    return;
  }
}

export function setMuted(value: boolean) {
  muted = value;
  if (!value) unlockAudio();
}

export function isMuted() {
  return muted;
}

export function sound(effect: "paper" | "turn" | "slap") {
  const context = audio;
  if (muted || context?.state !== "running") return;
  const now = context.currentTime;
  const tone = (frequency: number, delay: number, volume: number) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, now + delay);
    gain.gain.exponentialRampToValueAtTime(.0001, now + delay + .18);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(now + delay);
    oscillator.stop(now + delay + .2);
  };
  if (effect === "turn") {
    tone(660, .08, .055);
    tone(880, .17, .05);
    return;
  }
  const slap = effect === "slap";
  if (slap) tone(105, 0, .3);
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * .32), context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index++) {
    const time = index / context.sampleRate;
    const envelope = slap ? .65 * Math.exp(-35 * time)
      : .085 * Math.sin(time * 32) ** 2 * Math.exp(-6 * time);
    samples[index] = (Math.random() * 2 - 1) * envelope;
  }
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  filter.type = slap ? "lowpass" : "bandpass";
  filter.frequency.value = slap ? 2400 : 3800;
  source.buffer = buffer;
  source.connect(filter).connect(context.destination);
  source.start();
}
