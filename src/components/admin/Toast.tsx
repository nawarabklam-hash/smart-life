"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Toast = { id: number; kind: "success" | "error"; text: string; undo?: () => void };
type ToastApi = { show: (toast: Omit<Toast, "id">) => void };

const ToastContext = createContext<ToastApi | null>(null);

/** Short messages after an action (owner's design): rise from the bottom, leave after 4 seconds. */
export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error("useToast needs <ToastProvider>");
  return api;
}

/**
 * Holds the toasts and draws them at the bottom of the screen, newest last. An undoable action
 * passes `undo`, shown as a button. role="status": screen readers read it without moving the focus.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [api] = useState<ToastApi>(() => {
    let next = 1;
    return { show: (toast) => setToasts((list) => [...list.slice(-2), { ...toast, id: next++ }]) };
  });
  const close = (id: number) => setToasts((list) => list.filter((toast) => toast.id !== id));

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onClose={() => close(toast.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  const t = useTranslations("Toast");
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);
  const Icon = toast.kind === "success" ? CircleCheck : CircleAlert;
  return (
    <div
      role="status"
      className="animate-rise pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-xl bg-navy px-4 py-3 text-sm text-white shadow-lg"
    >
      <Icon className={cn("size-5 shrink-0", toast.kind === "success" ? "text-green" : "text-red")} aria-hidden />
      <p className="min-w-0 flex-1">{toast.text}</p>
      {toast.undo ? (
        <button
          type="button"
          onClick={() => {
            toast.undo?.();
            onClose();
          }}
          className="shrink-0 rounded-md px-2 py-1 font-semibold text-nav-text hover:bg-navy-2 hover:text-white"
        >
          {t("undo")}
        </button>
      ) : null}
      <button type="button" onClick={onClose} aria-label={t("close")} className="shrink-0 rounded-md p-1 text-nav-text hover:bg-navy-2 hover:text-white">
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
