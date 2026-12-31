"use client";

import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ApiImage } from "@/components/ui/ApiImage";
import { FullscreenDialog } from "@/components/ui/FullscreenDialog";
import { Logo } from "@/components/ui/Logo";
import type { Testimonial } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { ReviewRow } from "./ReviewRow";
import { StorePromises } from "./StorePromises";

/** Reviews quoted on the home page itself. */
const QUOTES = 2;

/** The reviews to quote: written ones first, then pictures. The shorter text comes first, on the large tile. */
function pickQuotes(reviews: Testimonial[]) {
  const written = reviews.filter((review) => review.text?.trim());
  const pictures = reviews.filter((review) => !review.text?.trim() && review.image);
  const length = (review: Testimonial) => review.text?.trim().length || Infinity;
  return [...written, ...pictures].slice(0, QUOTES).sort((a, b) => (length(a) < length(b) ? -1 : length(a) > length(b) ? 1 : 0));
}

/**
 * "What our customers say" (owner, 2026-12-31): the home page's last section, under the store's promises.
 * Three tiles of different sizes: the title on the brand blue with the logo mark cropped large, then two
 * customers in their own words. A click anywhere opens all the reviews over the whole screen: the title,
 * the cards, then the promises again. No rating or number of reviews: the store has none to show.
 */
export function ReviewsStrip({ reviews }: { reviews: Testimonial[] }) {
  const t = useTranslations("Home");
  const shell = useTranslations("Shell");
  const [open, setOpen] = useState(false);
  const quotes = pickQuotes(reviews);

  return (
    <>
      <section
        aria-labelledby="reviews-title"
        className={cn(
          "relative grid gap-3 lg:min-h-72 lg:gap-4",
          quotes.length === 2 && "lg:grid-cols-[4fr_5fr_3fr]",
          quotes.length === 1 && "lg:grid-cols-[4fr_8fr]",
        )}
      >
        {/* The mark and the words share one grid cell. The words' box is not `relative`, so the button's click area covers the whole section. */}
        <div className="grid overflow-hidden rounded-gallery bg-brand text-on-brand lg:rounded-banner">
          <div className="relative col-start-1 row-start-1 overflow-hidden text-on-brand-inverse opacity-28" aria-hidden>
            <Logo variant="mono" withText={false} title="" className="absolute -end-15 -bottom-10 h-58 max-w-none lg:-end-30 lg:-bottom-15 lg:h-82" />
          </div>
          <div className="z-10 col-start-1 row-start-1 flex flex-col items-start justify-between gap-5 p-5.5 lg:p-8">
            <div>
              <h2 id="reviews-title" className="text-[2rem]/10 font-bold lg:text-[2.75rem]/14">
                {t("reviews")}
              </h2>
              <p className="mt-1 text-sm/6 lg:text-lg/8">{t("reviewsShort")}</p>
            </div>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setOpen(true)}
              className="inline-flex min-h-11 items-center rounded-full bg-on-brand px-6 text-sm font-semibold text-on-brand-inverse after:absolute after:inset-0 after:cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-brand"
            >
              {t("readReviews")}
            </button>
          </div>
        </div>

        {quotes.map((review, index) => (
          <figure
            key={review.id}
            className={cn(
              "flex min-w-0 flex-col justify-between gap-5 overflow-hidden rounded-gallery p-5.5 lg:rounded-banner lg:p-8",
              index === 0 ? "bg-surface dark:bg-surface-card" : "bg-brand-soft-hover",
            )}
          >
            {review.text?.trim() ? (
              <blockquote
                dir="auto"
                className={cn("line-clamp-4 break-words", index === 0 ? "text-[1.375rem]/9 font-semibold lg:text-3xl/12" : "text-base/7 font-medium lg:line-clamp-5 lg:text-xl/9")}
              >
                {review.text.trim()}
              </blockquote>
            ) : review.image ? (
              <ApiImage
                image={review.image}
                alt={review.name ? t("reviewImageOf", { name: review.name }) : t("reviewImage")}
                sizes="(min-width: 1024px) 480px, 100vw"
                className="h-40 w-full rounded-thumb object-cover object-top"
              />
            ) : null}
            {review.name || review.city ? (
              <figcaption>
                {review.name ? <bdi className="block font-bold">{review.name}</bdi> : null}
                {review.city ? <bdi className="block text-sm text-fg-muted">{review.city}</bdi> : null}
              </figcaption>
            ) : null}
          </figure>
        ))}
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
            <ReviewRow reviews={reviews} onLeave={() => setOpen(false)} />
            <StorePromises />
          </div>
        </div>
      </FullscreenDialog>
    </>
  );
}
