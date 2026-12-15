"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/admin/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/admin/ui/dialog";
import { useLeaveGuard } from "@/hooks/use-leave-guard";

/** What the open tab tells the page: whether it has unsaved changes, and how to save them. */
export type TabHandle = { dirty: boolean; save: () => Promise<boolean> };

const RegisterContext = createContext<(handle: TabHandle) => void>(() => {});

/** Called by each tab's form on every render, so the page always knows its latest state. */
export function useSettingsTab(handle: TabHandle) {
  const register = useContext(RegisterContext);
  useEffect(() => register(handle));
}

/**
 * Holds the open tab of the settings page (owner's design). With unsaved changes, leaving it (another
 * tab, another page, closing the browser tab) asks first: save and go on, discard, or stay.
 */
export function SettingsWorkspace({ children }: { children: ReactNode }) {
  const t = useTranslations("Settings.leave");
  const router = useRouter();
  const handle = useRef<TabHandle>({ dirty: false, save: async () => true });
  const [dirty, setDirty] = useState(false);
  const [target, setTarget] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const register = (next: TabHandle) => {
    handle.current = next;
    setDirty(next.dirty);
  };

  useLeaveGuard(dirty, setTarget);

  function go(href: string) {
    setTarget(null);
    setDirty(false);
    router.push(href);
  }

  async function saveAndGo() {
    if (!target) return;
    setSaving(true);
    const ok = await handle.current.save();
    setSaving(false);
    if (ok) go(target);
    else setTarget(null); // The errors are on the form now.
  }

  return (
    <RegisterContext.Provider value={register}>
      {children}
      <Dialog
        open={target !== null}
        onOpenChange={(open) => {
          if (!open && !saving) setTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t("title")}</DialogTitle>
            <DialogDescription>{t("text")}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:justify-start">
            <Button type="button" className="h-11 rounded-lg px-4" loading={saving} onClick={() => void saveAndGo()}>
              {t("save")}
            </Button>
            <Button type="button" variant="outline" className="h-11 rounded-lg px-4 text-danger hover:text-danger" disabled={saving} onClick={() => target && go(target)}>
              {t("discard")}
            </Button>
            <Button type="button" variant="ghost" className="h-11 rounded-lg px-4" disabled={saving} onClick={() => setTarget(null)}>
              {t("cancel")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </RegisterContext.Provider>
  );
}

/** A white settings card (owner's design for this page: plain white heads, no tint). */
export function PlainCard({ title, hint, children, className }: { title: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-line bg-card p-4 sm:p-5 ${className ?? ""}`}>
      <header className="mb-4">
        <h2 className="text-[0.9375rem]/6 font-semibold">{title}</h2>
        {hint ? <p className="text-sm text-soft-foreground">{hint}</p> : null}
      </header>
      {children}
    </section>
  );
}
