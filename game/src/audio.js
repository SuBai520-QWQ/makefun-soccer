export function createAudio() {
  let audioContext;
  function tone(frequency, duration, shape = 'sine', volume = 0.06) {
    if (!audioContext) audioContext = new AudioContext();
    if (audioContext.state === 'suspended') audioContext.resume();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  }
  function play(event) {
    if (event.type === 'shot') tone(150, 0.11, 'triangle', 0.08);
    if (event.type === 'pass') tone(320, 0.06, 'sine', 0.035);
    if (event.type === 'goal') {
      tone(520, 0.23, 'triangle', 0.08);
      setTimeout(() => tone(690, 0.35, 'triangle', 0.07), 110);
      setTimeout(() => tone(830, 0.48, 'sine', 0.055), 240);
    }
    if (event.type === 'whistle') {
      tone(1040, 0.42, 'square', 0.028);
      setTimeout(() => tone(830, 0.55, 'square', 0.026), 350);
    }
  }
  return { play };
}
