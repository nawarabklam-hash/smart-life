import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A whole-page message inside the panel (owner's design, 2026-12-16): "not found" and "could not
 * load". One white card in the middle: the icon on a soft square (the section's colour, or danger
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
    <div role={role} className="animate-page-in mx-auto flex min-h-[60vh] max-w-md items-center px-1 py-10">
      <div className="grid w-full justify-items-center gap-1 rounded-xl border border-line bg-card px-6 py-10 text-center">
        <span
          className={cn(
            "flex size-16 items-center justify-center rounded-2xl",
            tone === "danger" ? "bg-danger-soft text-danger" : "bg-sec-tint text-sec-solid",
          )}
        >
          <Icon className="size-8" aria-hidden />
        </span>
        <h1 className="mt-4 text-xl/8 font-bold text-title">{title}</h1>
        <p className="max-w-xs text-sm/6 text-soft-foreground">{text}</p>
        <div className="mt-5 flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:justify-center">{actions}</div>
        {note ? <p className="mt-4 text-xs text-soft-foreground">{note}</p> : null}
      </div>
    </div>
  );
}
