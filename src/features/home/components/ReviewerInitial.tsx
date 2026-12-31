import { MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/** A reviewer as a circle with the first letter of the name, never a face the store does not have. */
export function ReviewerInitial({ name, className }: { name: string | null; className?: string }) {
  const letter = name?.trim().charAt(0);
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-full bg-brand-soft font-bold text-primary-on-soft", className)} aria-hidden>
      {letter ? letter.toLocaleUpperCase() : <MessageCircle className="size-1/2" />}
    </span>
  );
}
