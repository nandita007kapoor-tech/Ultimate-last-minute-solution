let audioCtx: AudioContext | null = null;
let activeSourceNode: AudioScheduledSourceNode | null = null;
let activeGainNode: GainNode | null = null;
let leftOsc: OscillatorNode | null = null;
let rightOsc: OscillatorNode | null = null;
let currentVolume = 0.08;

export function setAmbientVolume(volume: number) {
  currentVolume = volume;
  try {
    if (activeGainNode && audioCtx) {
      activeGainNode.gain.setValueAtTime(currentVolume, audioCtx.currentTime);
    }
  } catch (err) {
    console.error("Error setting volume:", err);
  }
}

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

export function stopAmbientSound() {
  try {
    if (activeSourceNode) {
      activeSourceNode.stop();
      activeSourceNode.disconnect();
      activeSourceNode = null;
    }
    if (leftOsc) {
      leftOsc.stop();
      leftOsc.disconnect();
      leftOsc = null;
    }
    if (rightOsc) {
      rightOsc.stop();
      rightOsc.disconnect();
      rightOsc = null;
    }
    if (activeGainNode) {
      activeGainNode.disconnect();
      activeGainNode = null;
    }
  } catch (err) {
    console.error("Error stopping sound:", err);
  }
}

export function playAmbientSound(type: "beats" | "drone" | "static") {
  stopAmbientSound(); // Clean up any current sounds first
  
  try {
    const ctx = getAudioContext();
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(currentVolume, ctx.currentTime); // keep it soft and background
    gainNode.connect(ctx.destination);
    activeGainNode = gainNode;

    if (type === "beats") {
      // Binaural beats (e.g., 140Hz on Left, 148Hz on Right for an 8Hz Alpha state wave)
      const splitter = ctx.createChannelMerger(2);
      
      const left = ctx.createOscillator();
      left.type = "sine";
      left.frequency.setValueAtTime(140, ctx.currentTime);
      
      const right = ctx.createOscillator();
      right.type = "sine";
      right.frequency.setValueAtTime(148, ctx.currentTime);
      
      left.connect(splitter, 0, 0);
      right.connect(splitter, 0, 1);
      
      splitter.connect(gainNode);
      
      left.start();
      right.start();
      
      leftOsc = left;
      rightOsc = right;
    } else if (type === "drone") {
      // Deep focus drone (deep low hum with a subtle volume oscillation)
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(80, ctx.currentTime); // Low bass drone

      // Add a subtle LFO (Low Frequency Oscillator) to make it wash back and forth
      const lfo = ctx.createOscillator();
      lfo.frequency.setValueAtTime(0.2, ctx.currentTime); // 0.2 Hz wave
      
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(0.03, ctx.currentTime);
      
      lfo.connect(lfoGain);
      lfoGain.connect(gainNode.gain); // Modulate final volume

      osc.connect(gainNode);
      
      lfo.start();
      osc.start();
      
      leftOsc = lfo; // store to clean up later
      activeSourceNode = osc;
    } else if (type === "static") {
      // Custom Brownish noise (warm static rain-like sound)
      const bufferSize = 2 * ctx.sampleRate;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // Warm brown filter approximation:
        output[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = output[i];
        output[i] *= 3.5; // boost amplitude
      }

      const noiseNode = ctx.createBufferSource();
      noiseNode.buffer = noiseBuffer;
      noiseNode.loop = true;
      
      noiseNode.connect(gainNode);
      noiseNode.start();
      
      activeSourceNode = noiseNode;
    }
  } catch (err) {
    console.error("Could not start focus audio synthesizer:", err);
  }
}
