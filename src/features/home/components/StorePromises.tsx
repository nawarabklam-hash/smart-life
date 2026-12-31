import { Headset, PackageCheck, ShieldCheck, Truck } from "lucide-react";
import { useTranslations } from "next-intl";

const promises = [
  { key: "packaging", icon: PackageCheck },
  { key: "support", icon: Headset },
  { key: "shipping", icon: Truck },
  { key: "warranty", icon: ShieldCheck },
] as const;

/** What the store promises (owner, 2026-12-31, confirmed with the client): always one row, split by thin lines; on phones the icon sits above its words. */
export function StorePromises() {
  const t = useTranslations("Home.promises");
  return (
    <ul
      aria-label={t("label")}
      className="grid grid-cols-4 divide-x divide-field-border rounded-gallery border border-border bg-surface px-1 py-4 shadow-card rtl:divide-x-reverse lg:rounded-banner lg:px-2 lg:py-6 dark:bg-surface-card dark:shadow-none"
    >
      {promises.map(({ key, icon: Icon }) => (
        <li key={key} className="flex flex-col items-center gap-1.5 px-1 text-center lg:flex-row lg:justify-center lg:gap-4 lg:px-3 lg:text-start">
          <Icon className="size-7 shrink-0 text-primary lg:size-10" strokeWidth={1.5} aria-hidden />
          <p className="min-w-0 text-[11px]/4 text-fg-muted lg:text-sm/6">
            <span className="block text-xs/5 font-bold text-fg lg:text-base">{t(`${key}.title`)}</span>
            {t(`${key}.text`)}
          </p>
        </li>
      ))}
    </ul>
  );
}
