"use client";

import { Quote } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ApiImage } from "@/components/ui/ApiImage";
import { FullscreenDialog } from "@/components/ui/FullscreenDialog";
import { ScrollRow } from "@/components/ui/ScrollRow";
import { cn } from "@/lib/utils";
import type { Testimonial } from "@/lib/api/types";
import { ReviewerInitial } from "./ReviewerInitial";

/**
 * The review cards inside the opened reviews (owner, 2026-12-31): the customer's name, the words, then
 * the picture (usually a chat screenshot), or any of them alone. A row swiped sideways, three a row on
 * desktop. The card shows the top of the picture at its full width; a tap opens the whole review full screen, where a screenshot is readable.
 * The text stays as the customer wrote it, in either language of the store.
 */
export function ReviewRow({ reviews }: { reviews: Testimonial[] }) {
  const t = useTranslations("Home");
  const shell = useTranslations("Shell");
  const [open, setOpen] = useState(false);
  // Kept while the dialog closes, so it does not go empty during its fade.
  const [shown, setShown] = useState<Testimonial>();
  const alt = (review: Testimonial) => (review.name ? t("reviewImageOf", { name: review.name }) : t("reviewImage"));

  return (
    <>
      <ScrollRow previousLabel={t("previousReviews")} nextLabel={t("nextReviews")} className="gap-3 py-1 lg:gap-5" arrowsClassName="top-1/2">
        {reviews.map((review) => (
          <li
            key={review.id}
            className="relative flex w-[85%] max-w-88 shrink-0 snap-start flex-col gap-3 rounded-gallery border border-border bg-surface p-4 shadow-card transition-colors hover:border-primary lg:w-[calc((100%-2.5rem)/3)] lg:max-w-none lg:p-5 dark:bg-surface-card dark:shadow-none"
          >
            {review.name ? (
              <p className="flex items-center gap-3 text-base font-bold lg:text-lg">
                <ReviewerInitial name={review.name} className="size-12 text-lg lg:size-14 lg:text-xl" />
                <bdi className="min-w-0 truncate">{review.name}</bdi>
              </p>
            ) : null}
            {review.text ? (
              <div className="flex items-start gap-2.5">
                <Quote className="size-6 shrink-0 fill-primary text-primary rtl:-scale-x-100" aria-hidden />
                <p dir="auto" className="line-clamp-5 min-w-0 flex-1 text-sm/6 break-words whitespace-pre-line lg:text-base/7">
                  {review.text}
                </p>
              </div>
            ) : null}
            {review.image ? (
              <ApiImage
                image={review.image}
                alt={alt(review)}
                sizes="(min-width: 1024px) 360px, 85vw"
                className={cn("mt-auto w-full rounded-media bg-brand-soft object-cover object-top", review.text ? "h-40 lg:h-44" : "h-60")}
              />
            ) : null}
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={review.name ? t("openReviewOf", { name: review.name }) : t("openReview")}
              onClick={() => {
                setShown(review);
                setOpen(true);
              }}
              className="absolute inset-0 cursor-pointer rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            />
          </li>
        ))}
      </ScrollRow>
      <FullscreenDialog open={open} onOpenChange={setOpen} title={t("reviews")} closeLabel={shell("close")}>
        {shown ? (
          <div className="flex-1 overflow-y-auto overscroll-contain">
            <div className="mx-auto flex min-h-full max-w-lg flex-col justify-center gap-4 px-4 pt-[calc(4.5rem+env(safe-area-inset-top,0px))] pb-10">
              {shown.image ? (
                <ApiImage image={shown.image} alt={alt(shown)} priority sizes="(min-width: 512px) 480px, 100vw" className="h-auto w-full rounded-media" />
              ) : null}
              {shown.text ? (
                <p dir="auto" className="text-base/7 break-words whitespace-pre-line">
                  {shown.text}
                </p>
              ) : null}
              {shown.name ? (
                <p className="font-semibold">
                  <bdi>{shown.name}</bdi>
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </FullscreenDialog>
    </>
  );
}
