import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The "could not load" page inside the panel (owner's design, 2026-12-16), the same card as
 * AdminErrorState (not found, owner only). One white card in the middle: the icon on a soft square (the section's colour, or danger
 * for an error), the title in --title, one sentence, the actions, and an optional small note
 * (an error's reference code). The sidebar stays, so the user can keep going.
 */
export function StatusView({
  icon: Icon,
  tone = "section",
  title,
  text,
  actions,
  note,
  role,
}: {
  icon: LucideIcon;
  tone?: "section" | "danger";
  title: string;
  text: string;
  actions: ReactNode;
  note?: ReactNode;
  role?: "alert";
}) {
  return (
    <div role={role} data-page="themed" className="animate-page-in flex min-h-[70vh] items-center justify-center py-8">
      <div className="grid w-full max-w-105 justify-items-center gap-1 rounded-2xl border border-line bg-card p-5.5 text-center">
        <span
          className={cn(
            "flex size-15 items-center justify-center rounded-2xl",
            tone === "danger" ? "bg-danger-soft text-danger" : "bg-sec-tint text-sec-solid",
          )}
        >
          <Icon className="size-7" aria-hidden />
        </span>
        <h1 className="mt-4 text-lg/7 font-bold text-title">{title}</h1>
        <p className="text-[0.8125rem]/6 text-soft-foreground">{text}</p>
        <div className="mt-5 flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:justify-center">{actions}</div>
        {note ? <p className="mt-4 text-xs text-soft-foreground">{note}</p> : null}
      </div>
    </div>
  );
}
