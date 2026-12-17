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
 * True while a text field has focus, which on a phone means the on-screen keyboard is open.
 * The store's bottom bar hides then, so it does not sit on top of the keyboard.
 */
export function useTyping(): boolean {
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    const update = () => setTyping(isTextField(document.activeElement));
    // On focusout the next element is not focused yet: check one frame later.
    const afterBlur = () => requestAnimationFrame(update);
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", afterBlur);
    return () => {
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", afterBlur);
    };
  }, []);

  return typing;
}
