"use client";

import { useEffect, useState } from "react";

function isTextField(element: Element | null): boolean {
  if (!element) return false;
  if (element instanceof HTMLTextAreaElement) return true;
  if (element instanceof HTMLInputElement) {
    return !["button", "checkbox", "radio", "submit", "reset", "range", "color", "file"].includes(element.type);
  }
  return element instanceof HTMLElement && element.isContentEditable;
}

/**
 * The keyboard can close without blur, and autofocus can run without opening it at all.
 * Use the visible height as well as focus so neither case strands the bottom bar.
 */
export function useTyping(): boolean {
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    const viewport = window.visualViewport;
    const update = () => {
      const covered = viewport ? window.innerHeight - viewport.height * viewport.scale : 0;
      setTyping(isTextField(document.activeElement) && covered > 100);
    };
    // On focusout the next element is not focused yet: check one frame later.
    let frame = 0;
    const afterBlur = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    viewport?.addEventListener("resize", update);
    window.addEventListener("pageshow", update);
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", afterBlur);
    return () => {
      cancelAnimationFrame(frame);
      viewport?.removeEventListener("resize", update);
      window.removeEventListener("pageshow", update);
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", afterBlur);
    };
  }, []);

  return typing;
}
