import { Check, Info, X } from "lucide-react";
import { adminT } from "@/features/admin/i18n";
import { shownAbilities, staffCan } from "../abilities";

/**
 * What a staff account can and cannot do (SRS §6.1), built from the abilities list in code so it
 * stays right when the matrix changes: ✓ in success green, ✗ in danger red.
 */
export function PermissionsCard() {
  const t = adminT("Staff");
  const allowed = shownAbilities.filter(staffCan);
  const refused = shownAbilities.filter((ability) => !staffCan(ability));

  return (
    <section aria-labelledby="staff-abilities" className="rounded-xl border border-line bg-card px-4 py-3.5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <h2 id="staff-abilities" className="font-semibold">
          {t("abilities.title")}
        </h2>
        <ul className="flex flex-wrap gap-x-3 gap-y-1.5">
          {allowed.map((ability) => (
            <li key={ability} className="flex items-center gap-1 text-success">
              <Check className="size-4 shrink-0" aria-hidden />
              <span className="sr-only">{t("abilities.can")}</span>
              {t(`abilities.names.${ability}`)}
            </li>
          ))}
          {refused.map((ability) => (
            <li key={ability} className="flex items-center gap-1 text-danger">
              <X className="size-4 shrink-0" aria-hidden />
              <span className="sr-only">{t("abilities.cannot")}</span>
              {t(`abilities.names.${ability}`)}
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-2 flex items-start gap-1.5 text-xs/5 text-soft-foreground">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        {t("abilities.note")}
      </p>
    </section>
  );
}
