import { getTranslations } from "next-intl/server";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { getPublicSettings } from "@/features/settings/services";
import type { AppLocale } from "@/i18n/routing";
import { whatsappLink } from "@/lib/links";

/**
 * The floating WhatsApp button in the page's corner (owner, 2026-12-30): a contact link, never a way
 * to order. It grows and shrinks gently, and rests under the mouse or for "reduce motion". Its words
 * show for a few seconds when the store opens, then under the mouse, so they do not cover the products.
 * The start corner: the product cards' "+" button sits at the end one.
 * Where it steps aside (product page, cart, checkout, typing): globals.css, data-whatsapp-button.
 * Not shown while the store has no WhatsApp number.
 */
export async function WhatsappButton({ locale }: { locale: AppLocale }) {
  const [t, settings] = await Promise.all([getTranslations("Shell"), getPublicSettings(locale)]);
  const whatsapp = whatsappLink(settings.store.whatsapp);
  if (!whatsapp) return null;

  return (
    <a
      data-whatsapp-button
      href={whatsapp}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("whatsappFloatLabel")}
      className="group fixed start-4 bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] z-30 flex items-center gap-2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:start-6 lg:bottom-6 print:hidden"
    >
      <span className="grid size-13 place-items-center rounded-full bg-social-whatsapp text-social-glyph shadow-float group-hover:[animation-play-state:paused] group-focus-visible:[animation-play-state:paused] motion-safe:animate-breathe lg:size-14">
        <BrandIcon name="whatsapp" className="size-7 lg:size-8" />
      </span>
      <span className="invisible animate-opening-words rounded-full border border-border bg-surface px-3 py-1.5 text-sm font-semibold text-fg opacity-0 shadow-float transition-opacity group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100">
        {t("whatsappFloat")}
      </span>
    </a>
  );
}
