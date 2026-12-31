"use client";

import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ApiImage } from "@/components/ui/ApiImage";
import { buttonStyles } from "@/components/ui/button-styles";
import { FullscreenDialog } from "@/components/ui/FullscreenDialog";
import type { Testimonial } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { ReviewRow } from "./ReviewRow";
import { StorePromises } from "./StorePromises";

/** Reviews quoted on the home page itself. */
const QUOTES = 2;

/**
 * "What our customers say" (owner, 2026-12-31): the home page's last section, under the store's promises.
 * It quotes two customers in their own words, as chat messages (that is how the reviews reach the store);
 * written ones first, else the top of the picture. A click anywhere opens all the reviews over the whole
 * screen: the title, the cards, then the promises again. No rating or number of reviews: the store has none to show.
 */
export function ReviewsStrip({ reviews }: { reviews: Testimonial[] }) {
  const t = useTranslations("Home");
  const shell = useTranslations("Shell");
  const [open, setOpen] = useState(false);
  const quotes = [...reviews.filter((review) => review.text), ...reviews.filter((review) => !review.text && review.image)].slice(0, QUOTES);

  return (
    <>
      <section aria-labelledby="reviews-title" className="group relative grid gap-5 lg:grid-cols-[1fr_2fr] lg:gap-10">
        <div className="flex items-center justify-between gap-4 lg:flex-col lg:items-start lg:justify-center lg:gap-6">
          <div className="min-w-0">
            <h2 id="reviews-title" className="text-xl/8 font-bold lg:text-4xl/13">
              {t("reviews")}
            </h2>
            <p className="text-sm/6 lg:text-lg/8">{t("reviewsShort")}</p>
          </div>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
            className={buttonStyles({ variant: "secondary", className: "shrink-0 group-hover:border-primary after:absolute after:inset-0 after:cursor-pointer" })}
          >
            {t("readReviews")}
          </button>
        </div>
        <ul className={cn("grid items-start gap-4 lg:gap-6", quotes.length > 1 && "sm:grid-cols-2")}>
          {quotes.map((review) => (
            <li key={review.id} className="min-w-0">
              <div className="overflow-hidden rounded-banner rounded-ss-none bg-surface shadow-card dark:bg-surface-card dark:shadow-none">
                {review.text ? (
                  <p dir="auto" className="m-4 line-clamp-3 text-base/7 break-words lg:m-6 lg:line-clamp-4 lg:text-lg/8">
                    {review.text.trim()}
                  </p>
                ) : review.image ? (
                  <ApiImage
                    image={review.image}
                    alt={review.name ? t("reviewImageOf", { name: review.name }) : t("reviewImage")}
                    sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                    className="h-36 w-full object-cover object-top lg:h-44"
                  />
                ) : null}
              </div>
              {review.name ? (
                <p className="mt-2 text-sm/6 font-bold lg:mt-3 lg:text-base/7">
                  <bdi>{review.name}</bdi>
                </p>
              ) : null}
            </li>
          ))}
        </ul>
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
