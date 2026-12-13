export function createAudio() {
  let ctx = null;
  let masterGain = null;
  let windFilter = null;
  let windGain = null;
  let muted = false;
  let unlocked = false;

  const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  let noteIndex = 0;

  function unlock() {
    if (unlocked) {
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : 0.7;
    masterGain.connect(ctx.destination);

    // Procedural gentle wind whoosh (filtered noise buffer)
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Soft pink/brownish noise for cozy wind
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 320;
    windFilter.Q.value = 0.85;

    windGain = ctx.createGain();
    windGain.gain.value = 0.08;

    noise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(masterGain);
    noise.start();

    unlocked = true;
  }

  function updateWind(boostRatio, isPlaying) {
    if (!unlocked || !ctx) return;
    const now = ctx.currentTime;
    const targetFreq = isPlaying ? 280 + boostRatio * 460 : 210;
    const targetGain = isPlaying ? 0.09 + boostRatio * 0.14 : 0.04;
    windFilter.frequency.setTargetAtTime(targetFreq, now, 0.12);
    windGain.gain.setTargetAtTime(targetGain, now, 0.12);
  }

  function playChime() {
    if (!unlocked || !ctx || muted) return;
    const now = ctx.currentTime;
    const baseFreq = pentatonic[noteIndex % pentatonic.length];
    noteIndex++;

    // Warm two-note harmonic chime
    [baseFreq, baseFreq * 1.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);

      gain.gain.setValueAtTime(0.001, now + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.16 : 0.07, now + idx * 0.045 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.85);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.9);
    });
  }

  function setMuted(nextMuted) {
    muted = nextMuted;
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.7, ctx.currentTime, 0.05);
    }
  }

  function isMuted() {
    return muted;
  }

  return { unlock, updateWind, playChime, setMuted, isMuted };
}
