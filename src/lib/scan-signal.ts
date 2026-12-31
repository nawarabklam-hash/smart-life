/**
 * What the visitor hears and feels when a barcode is read (the client's request, 2026-12-31): the short
 * beep of a shop's till and, where the phone can, a small vibration. Shared by the store's barcode search
 * and the panel's scan button, browser only. The beep is made with the Web Audio API: no file to download.
 */

/** The till's beep: one high, dry note. */
const PITCH_HZ = 2600;
const SECONDS = 0.12;
const VOLUME = 0.35;

let audio: AudioContext | null = null;

/**
 * Call it in the tap that opens the camera: iPhones only allow sound that was made ready by a tap, and
 * the barcode is read later, on its own.
 */
export function prepareScanSignal() {
  try {
    audio ??= new AudioContext();
    if (audio.state !== "running") void audio.resume().catch(() => undefined);
  } catch {
    // No Web Audio: the vibration alone.
  }
}

/** Once per barcode read. A silent phone, or a browser that refuses sound, never stops the scan. */
export function signalScan() {
  navigator.vibrate?.(80);
  prepareScanSignal();
  if (!audio) return;
  const context = audio;
  const start = context.currentTime;
  const end = start + SECONDS;
  const note = context.createOscillator();
  const volume = context.createGain();
  note.type = "triangle";
  note.frequency.value = PITCH_HZ;
  // A few milliseconds in and out, or the speaker clicks.
  volume.gain.setValueAtTime(0, start);
  volume.gain.linearRampToValueAtTime(VOLUME, start + 0.005);
  volume.gain.setValueAtTime(VOLUME, end - 0.02);
  volume.gain.linearRampToValueAtTime(0, end);
  note.connect(volume).connect(context.destination);
  // Asleep until the next scan, so an open page keeps no sound device busy.
  note.onended = () => void context.suspend().catch(() => undefined);
  note.start(start);
  note.stop(end);
}
