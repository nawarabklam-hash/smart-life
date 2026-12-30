"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { getBarcodeReader, imageToCanvas, openCamera, type CameraProblem } from "@/lib/barcode";

/** Time between two reads of the camera picture. */
const FRAME_GAP_MS = 200;

/**
 * Reads a box barcode with the back camera, from mount to unmount (SRS §2.7, §6.5): put `videoRef`
 * on a <video>. `onDetected` is called once, `onProblem` when the camera cannot be used. Used by the
 * store's barcode search and the panel's scan button.
 */
export function useBarcodeCamera({ onDetected, onProblem }: { onDetected: (code: string) => void; onProblem: (problem: CameraProblem) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const found = useEffectEvent(onDetected);
  const failed = useEffectEvent(onProblem);

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | undefined;
    let timer: number | undefined;
    const release = () => stream?.getTracks().forEach((track) => track.stop());

    async function start() {
      const opened = await openCamera();
      if (typeof opened === "string") {
        if (!stopped) failed(opened);
        return;
      }
      stream = opened;
      const video = videoRef.current;
      if (stopped || !video) return release();
      try {
        video.srcObject = opened;
        await video.play();
        if (stopped) return;
        setReady(true);
        // The reader may have to be downloaded: a camera that reads nothing is of no use.
        const read = await getBarcodeReader();
        const tick = async () => {
          if (stopped) return;
          const code = video.readyState >= 2 ? await read(video) : null;
          if (stopped) return;
          if (code) found(code);
          else timer = window.setTimeout(tick, FRAME_GAP_MS);
        };
        void tick();
      } catch {
        release();
        if (!stopped) failed("failed");
      }
    }

    void start();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      release();
    };
  }, []);

  return { videoRef, ready };
}

/** Reads a box barcode from a photo, on the device: the photo is never sent (SRS §9). */
export function useBarcodePhoto(onDetected: (code: string) => void) {
  const [photo, setPhoto] = useState<"idle" | "reading" | "failed">("idle");
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function readPhoto(file: File | undefined) {
    if (!file) return;
    setPhoto("reading");
    const code = await getBarcodeReader()
      .then(async (read) => read(await imageToCanvas(file)))
      .catch(() => null);
    // The window was closed meanwhile: nothing to open any more.
    if (!mounted.current) return;
    setPhoto(code ? "idle" : "failed");
    if (code) onDetected(code);
  }

  return { photo, readPhoto };
}
