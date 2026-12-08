import { useTranslations } from "next-intl";

/** Temporary home: only proves language, direction, font and colours work. Built properly in the home feature. */
export default function HomePage() {
  const t = useTranslations("Home");

  return (
    <main className="mx-auto max-w-5xl px-4 py-16">
      <h1 className="text-3xl font-bold text-primary">{t("title")}</h1>
    </main>
  );
}
