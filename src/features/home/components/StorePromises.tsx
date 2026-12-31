import { Headset, PackageCheck, ShieldCheck, Truck } from "lucide-react";
import { useTranslations } from "next-intl";

const promises = [
  { key: "packaging", icon: PackageCheck },
  { key: "support", icon: Headset },
  { key: "shipping", icon: Truck },
  { key: "warranty", icon: ShieldCheck },
] as const;

/**
 * What the store promises (owner, 2026-12-31, confirmed with the client): always one row, on a solid dark
 * blue band. The lines between them lean like the strokes of the logo. On phones the icon sits above its words.
 */
export function StorePromises() {
  const t = useTranslations("Home.promises");
  return (
    <ul
      aria-label={t("label")}
      className="grid grid-cols-4 rounded-gallery bg-primary-on-soft px-1 py-5 text-on-primary lg:rounded-banner lg:px-4 lg:py-9 dark:bg-brand-soft dark:text-fg"
    >
      {promises.map(({ key, icon: Icon }) => (
        <li
          key={key}
          className="relative flex flex-col items-center gap-2 px-1.5 text-center not-first:before:absolute not-first:before:start-0 not-first:before:top-0 not-first:before:h-9 not-first:before:w-px not-first:before:rotate-18 not-first:before:bg-current not-first:before:opacity-30 lg:flex-row lg:justify-center lg:gap-4 lg:px-5 lg:text-start lg:not-first:before:h-full"
        >
          <Icon className="size-7 shrink-0 lg:size-9" strokeWidth={1.75} aria-hidden />
          <p className="min-w-0 text-[11px]/4 lg:text-sm/6">
            <span className="block text-xs/5 font-bold lg:text-lg/7">{t(`${key}.title`)}</span>
            <span className="opacity-85">{t(`${key}.text`)}</span>
          </p>
        </li>
      ))}
    </ul>
  );
}
