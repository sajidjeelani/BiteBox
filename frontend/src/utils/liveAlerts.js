let sharedAudioCtx = null;

function getAudioContext() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new Ctx();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function unlockAudio() {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  // Play a 1-sample silent buffer on user gesture to reliably unlock Safari/Chrome
  try {
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // ignore
  }
}

// Auto-unlock audio on the user's first interaction anywhere in the app
if (typeof window !== 'undefined') {
  const handleFirstGesture = () => {
    unlockAudio();
  };
  ['pointerdown', 'keydown', 'touchstart', 'click'].forEach((evt) => {
    window.addEventListener(evt, handleFirstGesture, { once: true, passive: true });
  });
}

const playedSoundKeys = new Set();

function scheduleNotes(ctx, variant) {
  const now = ctx.currentTime + 0.02;
  const notes =
    variant === 'vendor'
      ? [
          { freq: 880, start: 0, dur: 0.24, gain: 0.35 },
          { freq: 1174.66, start: 0.22, dur: 0.42, gain: 0.38 },
        ]
      : variant === 'driver'
      ? [
          { freq: 783.99, start: 0, dur: 0.18, gain: 0.35 },
          { freq: 1046.5, start: 0.18, dur: 0.2, gain: 0.35 },
          { freq: 1318.51, start: 0.36, dur: 0.36, gain: 0.38 },
        ]
      : [
          { freq: 659.25, start: 0, dur: 0.18, gain: 0.32 },
          { freq: 880, start: 0.18, dur: 0.2, gain: 0.34 },
          { freq: 1046.5, start: 0.36, dur: 0.38, gain: 0.38 },
        ];

  notes.forEach(({ freq, start, dur, gain }) => {
    try {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + start);
      amp.gain.setValueAtTime(0.0001, now + start);
      amp.gain.exponentialRampToValueAtTime(gain, now + start + 0.02);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.06);
    } catch {
      // ignore individual oscillator errors
    }
  });
}

/**
 * Play a crisp synthesized chime using Web Audio API (zero external audio files needed).
 * Resumes suspended AudioContext before scheduling notes so Chrome/Edge/Firefox always play it.
 * - variant = 'admin': bright 3-note ascending alert chime
 * - variant = 'vendor': warm 2-note kitchen bell chime
 * - variant = 'driver': crisp 3-note dispatch chime
 */
export function playOrderSound(variant = 'admin') {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => {
        scheduleNotes(ctx, variant);
      })
      .catch(() => {});
  } else {
    scheduleNotes(ctx, variant);
  }
}

/**
 * Ensure the notification sound plays at most ONCE per unique order key
 * (survives StrictMode double-mounts, overlapping polls, and re-renders).
 * Accepts an array of keys or a single key. Returns true if a new order triggered the sound.
 */
export function playOrderSoundOnce(orderKeys, variant = 'admin') {
  const keys = Array.isArray(orderKeys) ? orderKeys : [orderKeys];
  if (keys.length === 0) return false;

  const storageKey = `bb_sound_played_${variant}`;
  let stored = [];
  try {
    stored = JSON.parse(sessionStorage.getItem(storageKey) || '[]');
    if (Array.isArray(stored)) {
      stored.forEach((k) => playedSoundKeys.add(`${variant}:${k}`));
    }
  } catch {
    // ignore storage errors
  }

  let hasNew = false;
  for (const id of keys) {
    if (id === null || id === undefined || id === '') continue;
    const fullKey = `${variant}:${id}`;
    if (!playedSoundKeys.has(fullKey)) {
      playedSoundKeys.add(fullKey);
      stored.push(id);
      hasNew = true;
    }
  }

  if (hasNew) {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(stored.slice(-200)));
    } catch {
      // ignore storage errors
    }
    playOrderSound(variant);
  }

  return hasNew;
}

export function getNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function enableLiveAlerts() {
  unlockAudio();
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function showWindowsNotification(title, body, onClick) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    const n = new Notification(title, {
      body,
      tag: `${title}-${Date.now()}`,
      requireInteraction: false,
    });
    n.onclick = () => {
      window.focus();
      if (typeof onClick === 'function') onClick();
      n.close();
    };
  } catch {
    // ignore browser notification errors silently
  }
}
