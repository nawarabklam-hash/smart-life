import { useSyncExternalStore } from "react";

/**
 * New-order sound (SRS §6.3): each user can turn it off from the icon next to the bell.
 * The contract has no field for this preference, so it is kept in this browser's localStorage
 * (not a secret, only "on" / "off"): it applies per device, not across the user's devices.
 */
const STORAGE_KEY = "sl_admin_sound";
const listeners = new Set<() => void>();

export function isSoundOn(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    // Storage blocked (private mode): the choice lasts until the page closes.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changed it.
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** The sound preference, read safely on the server (on) and in the browser (localStorage). */
export function useSoundOn(): boolean {
  return useSyncExternalStore(subscribe, isSoundOn, () => true);
}

let audioContext: AudioContext | null = null;

/**
 * A short two-note chime, made with the Web Audio API (no sound file to download).
 * Browsers only allow sound after the user has interacted with the page once (a click or a key);
 * before that the chime is silently skipped.
 */
export function playChime() {
  if (!isSoundOn()) return;
  try {
    audioContext ??= new AudioContext();
    const context = audioContext;
    if (context.state === "suspended") void context.resume();

    const start = context.currentTime;
    [880, 1320].forEach((frequency, index) => {
      const at = start + index * 0.18;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.3, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.35);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(at);
      oscillator.stop(at + 0.4);
    });
  } catch {
    // No Web Audio support: no sound.
  }
}
