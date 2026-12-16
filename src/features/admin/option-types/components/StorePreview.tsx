"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { hexPattern, type Chip, type OptionDisplay } from "../schemas";

/**
 * "This is how it shows in the store" (owner's design): the type's name and its values as colour
 * circles or text buttons, the first one selected. Hidden values are left out (they are not offered
 * for new products). A sketch for the owner, not the store's own component.
 */
export function StorePreview({ name, display, chips }: { name: string; display: OptionDisplay; chips: Chip[] }) {
  const t = useTranslations("OptionTypes.preview");
  const shown = chips.filter((chip) => !chip.is_hidden);
  const first = shown[0];

  return (
    <div className="grid gap-2.5 rounded-lg bg-row-hover p-3.5 ring-1 ring-foreground/5" aria-label={t("title")} role="group">
      <p className="text-xs font-semibold text-soft-foreground">{t("title")}</p>
      {first ? (
        <>
          <p className="text-sm">
            <span className="font-semibold">{name.trim() || t("noName")}:</span> <bdi>{first.label}</bdi>
          </p>
          <div className="flex flex-wrap gap-2" aria-hidden>
            {shown.map((chip, index) =>
              display === "swatch" ? (
                <span key={chip.id} className={cn("rounded-full p-0.5 ring-2", index === 0 ? "ring-primary" : "ring-transparent")}>
                  {chip.color_hex && hexPattern.test(chip.color_hex) ? (
                    <span className="block size-8 rounded-full ring-1 ring-foreground/15" style={{ backgroundColor: chip.color_hex }} />
                  ) : (
                    <span className="block size-8 rounded-full border-2 border-dashed border-warning" />
                  )}
                </span>
              ) : (
                <span
                  key={chip.id}
                  className={cn(
                    "inline-flex h-9 items-center rounded-lg bg-card px-3.5 text-sm",
                    index === 0 ? "font-semibold text-primary ring-2 ring-primary" : "ring-1 ring-input",
                  )}
                >
                  <bdi>{chip.label}</bdi>
                </span>
              ),
            )}
          </div>
        </>
      ) : (
        <p className="text-sm text-soft-foreground">{t("empty")}</p>
      )}
    </div>
  );
}
