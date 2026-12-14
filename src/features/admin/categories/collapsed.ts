import { useSyncExternalStore } from "react";

/**
 * Which parent categories are folded in the tree (owner's request). A view preference, not data:
 * kept in this browser's localStorage as a list of ids, per device.
 */
const STORAGE_KEY = "sl_admin_categories_folded";
const listeners = new Set<() => void>();

function read(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function parse(raw: string): number[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((id): id is number => typeof id === "number") : [];
  } catch {
    return [];
  }
}

export function setFolded(id: number, folded: boolean) {
  const ids = new Set(parse(read()));
  if (folded) ids.add(id);
  else ids.delete(id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // Storage blocked (private mode): nothing is remembered.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** The folded parent ids: none on the server, the saved ones in the browser. */
export function useFolded(): number[] {
  return parse(useSyncExternalStore(subscribe, read, () => "[]"));
}
