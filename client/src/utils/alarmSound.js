let audioContext = null;
let alarmIntervalId = null;

function getAudioContext() {
  if (typeof window === "undefined") {
    return null;
  }
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    return null;
  }
  if (!audioContext) {
    audioContext = new AudioCtx();
  }
  return audioContext;
}

export async function unlockAlarmAudio() {
  const ctx = getAudioContext();
  if (!ctx) {
    return false;
  }
  if (ctx.state === "suspended") {
    await ctx.resume().catch(() => {});
  }
  return ctx.state === "running";
}

function playToneAt(ctx, frequency, startOffsetSeconds, durationSeconds) {
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();
  const startTime = ctx.currentTime + startOffsetSeconds;

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency, startTime);

  gainNode.gain.setValueAtTime(0.001, startTime);
  gainNode.gain.exponentialRampToValueAtTime(0.18, startTime + 0.02);
  gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + durationSeconds);

  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);

  oscillator.start(startTime);
  oscillator.stop(startTime + durationSeconds + 0.02);
}

export async function playSingleBeepPair() {
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }
  if (ctx.state === "suspended") {
    await ctx.resume().catch(() => {});
  }
  playToneAt(ctx, 880, 0, 0.18);
  playToneAt(ctx, 1046.5, 0.22, 0.24);
}

export function startAlarmSound() {
  if (alarmIntervalId !== null) {
    return;
  }
  playSingleBeepPair();
  alarmIntervalId = window.setInterval(() => {
    playSingleBeepPair();
  }, 1400);
}

export function stopAlarmSound() {
  if (alarmIntervalId !== null) {
    window.clearInterval(alarmIntervalId);
    alarmIntervalId = null;
  }
}