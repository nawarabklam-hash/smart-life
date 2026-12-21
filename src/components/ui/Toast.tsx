"use client";

import { Toast as BaseToast } from "@base-ui/react/toast";
import { CircleAlert, CircleCheck } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Short messages at the bottom of the screen ("Added to cart · View cart", an error). One at a time,
 * gone after 4 s, read out by screen readers. `toast.add({ title, type: "error", actionProps })` works
 * from anywhere (hooks, mutations): the manager lives outside React.
 */
export const toast = BaseToast.createToastManager();

export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <BaseToast.Provider toastManager={toast} limit={1} timeout={4000}>
      {children}
      <BaseToast.Portal>
        {/* Phones: above the bottom bar (64px) and the iPhone home line. Desktop: the bottom end corner. */}
        <BaseToast.Viewport className="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] z-60 lg:inset-x-auto lg:end-6 lg:bottom-6 lg:w-90">
          <ToastList />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
}

function ToastList() {
  const { toasts } = BaseToast.useToastManager();
  return toasts.map((item) => (
    <BaseToast.Root
      key={item.id}
      toast={item}
      className="absolute inset-x-0 bottom-0 rounded-card bg-fg text-surface shadow-header transition-[translate,opacity] duration-250 ease-out select-none data-ending-style:translate-y-4 data-ending-style:opacity-0 data-limited:opacity-0 data-starting-style:translate-y-4 data-starting-style:opacity-0 motion-reduce:transition-none"
    >
      <BaseToast.Content className="flex min-h-12 items-center gap-3 px-4 py-2.5">
        {item.type === "error" ? (
          <CircleAlert className="size-5 shrink-0 text-danger-soft" aria-hidden />
        ) : (
          <CircleCheck className="size-5 shrink-0 text-success-soft" aria-hidden />
        )}
        <BaseToast.Title className="min-w-0 flex-1 text-sm/5 font-medium" />
        {item.actionProps ? (
          <BaseToast.Action className="-me-2 min-h-11 shrink-0 rounded-full px-3 text-sm font-bold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-surface" />
        ) : null}
      </BaseToast.Content>
    </BaseToast.Root>
  ));
}
