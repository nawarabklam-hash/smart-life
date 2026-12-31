import { CirclePlay } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { buttonStyles } from "@/components/ui/button-styles";

/**
 * "Watch the video" (owner, 2026-12-30): opens the product's video (YouTube or any other site) in a
 * new tab. A link, not a player: nothing from another site loads on the product page. Only https.
 */
export async function ProductVideoLink({ url }: { url: string | null | undefined }) {
  if (!url?.startsWith("https://")) return null;
  const t = await getTranslations("Product");
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={buttonStyles({ variant: "secondary", className: "mb-4 w-full" })}>
      <CirclePlay className="size-5" aria-hidden />
      {t("watchVideo")}
    </a>
  );
}
