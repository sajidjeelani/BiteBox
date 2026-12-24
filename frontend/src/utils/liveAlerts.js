let sharedAudioCtx = null;

function getAudioContext() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new Ctx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function unlockAudio() {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

const playedSoundKeys = new Set();

/**
 * Play a crisp synthesized chime using Web Audio API (zero external audio files needed).
 * - variant = 'admin': bright 3-note ascending alert chime
 * - variant = 'vendor': warm 2-note kitchen bell chime
 */
export function playOrderSound(variant = 'admin') {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes =
    variant === 'vendor'
      ? [
          { freq: 880, start: 0, dur: 0.22, gain: 0.25 },
          { freq: 1174.66, start: 0.22, dur: 0.38, gain: 0.28 },
        ]
      : [
          { freq: 659.25, start: 0, dur: 0.16, gain: 0.22 },
          { freq: 880, start: 0.16, dur: 0.18, gain: 0.24 },
          { freq: 1046.5, start: 0.34, dur: 0.35, gain: 0.28 },
        ];

  notes.forEach(({ freq, start, dur, gain }) => {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + start);
    amp.gain.setValueAtTime(0.0001, now + start);
    amp.gain.exponentialRampToValueAtTime(gain, now + start + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now + start);
    osc.stop(now + start + dur + 0.05);
  });
}

/**
 * Ensure the notification sound plays at most ONCE per unique order key
 * (survives StrictMode double-mounts, overlapping polls, and re-renders).
 */
export function playOrderSoundOnce(orderKeys, variant = 'admin') {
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
  for (const id of orderKeys) {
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
