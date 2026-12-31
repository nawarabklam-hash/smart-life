"use client";

import { ChevronLeft, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { FullscreenDialog } from "@/components/ui/FullscreenDialog";
import type { Testimonial } from "@/lib/api/types";
import { ReviewerInitial } from "./ReviewerInitial";
import { ReviewRow } from "./ReviewRow";
import { StorePromises } from "./StorePromises";

/** Customers shown as circles on the strip. */
const FACES = 3;

/**
 * "What our customers say" (owner, 2026-12-31, from the client's pictures): the home page's last strip,
 * under the store's promises. It opens the reviews over the whole screen: the title, the cards, then
 * the promises again. No rating, stars or number of reviews: the store has none to show.
 */
export function ReviewsStrip({ reviews }: { reviews: Testimonial[] }) {
  const t = useTranslations("Home");
  const shell = useTranslations("Shell");
  const [open, setOpen] = useState(false);

  return (
    <>
      <section
        aria-labelledby="reviews-title"
        className="relative flex items-center gap-3 rounded-gallery border border-border bg-surface p-4 shadow-card transition-colors hover:border-primary lg:gap-6 lg:rounded-banner lg:px-8 lg:py-6 dark:bg-surface-card dark:shadow-none"
      >
        <Star className="size-8 shrink-0 fill-star text-star lg:size-11" aria-hidden />
        <div className="min-w-0 flex-1">
          <h2 id="reviews-title" className="text-base/6 font-bold lg:text-2xl/8">
            {t("reviews")}
          </h2>
          <p className="text-xs/5 text-fg-muted lg:text-base/7">{t("reviewsShort")}</p>
        </div>
        <ul className="flex shrink-0 -space-x-2.5 rtl:space-x-reverse" aria-hidden>
          {reviews.slice(0, FACES).map((review) => (
            <li key={review.id}>
              <ReviewerInitial name={review.name} className="size-9 ring-2 ring-surface lg:size-13 lg:text-xl dark:ring-surface-card" />
            </li>
          ))}
        </ul>
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-11 shrink-0 items-center gap-0.5 rounded-full text-sm font-bold text-primary-on-soft after:absolute after:inset-0 after:cursor-pointer after:rounded-gallery focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-primary lg:after:rounded-banner"
        >
          <span className="max-sm:sr-only">{t("readReviews")}</span>
          <ChevronLeft className="size-5 ltr:rotate-180" aria-hidden />
        </button>
      </section>

      <FullscreenDialog open={open} onOpenChange={setOpen} title={t("reviews")} closeLabel={shell("close")}>
        <div className="flex-1 overflow-y-auto overscroll-contain bg-linear-to-b from-brand-soft to-page dark:from-page">
          <div className="mx-auto flex min-h-full w-full max-w-7xl flex-col justify-center gap-6 px-4 pt-[calc(4.5rem+env(safe-area-inset-top,0px))] pb-10 lg:gap-9 lg:px-12">
            <div className="text-center">
              <p className="flex items-center justify-center gap-2.5 text-2xl/9 font-bold lg:text-4xl/13" aria-hidden>
                <Star className="size-7 fill-star text-star lg:size-10" />
                {t("reviews")}
              </p>
              <p className="mt-1 text-sm/6 lg:text-lg/8">{t("reviewsLine")}</p>
            </div>
            <ReviewRow reviews={reviews} />
            <StorePromises />
          </div>
        </div>
      </FullscreenDialog>
    </>
  );
}
