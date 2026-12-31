import { Headset, PackageCheck, ShieldCheck, Truck } from "lucide-react";
import { useTranslations } from "next-intl";

const promises = [
  { key: "packaging", icon: PackageCheck },
  { key: "support", icon: Headset },
  { key: "shipping", icon: Truck },
  { key: "warranty", icon: ShieldCheck },
] as const;

/** What the store promises (owner, 2026-12-31, confirmed with the client): two by two on phones, one row on desktop. */
export function StorePromises() {
  const t = useTranslations("Home.promises");
  return (
    <ul
      aria-label={t("label")}
      className="grid grid-cols-2 gap-x-3 gap-y-5 rounded-gallery border border-border bg-surface p-4 shadow-card lg:grid-cols-4 lg:rounded-banner lg:p-6 dark:bg-surface-card dark:shadow-none"
    >
      {promises.map(({ key, icon: Icon }) => (
        <li key={key} className="flex items-center gap-2.5 lg:justify-center lg:gap-4">
          <Icon className="size-8 shrink-0 text-primary lg:size-10" strokeWidth={1.5} aria-hidden />
          <p className="min-w-0 text-xs/5 text-fg-muted lg:text-sm/6">
            <span className="block text-sm font-bold text-fg lg:text-base">{t(`${key}.title`)}</span>
            {t(`${key}.text`)}
          </p>
        </li>
      ))}
    </ul>
  );
}
