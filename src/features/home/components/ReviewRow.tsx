"use client";

import { Quote } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ApiImage } from "@/components/ui/ApiImage";
import { FullscreenDialog } from "@/components/ui/FullscreenDialog";
import { ScrollRow } from "@/components/ui/ScrollRow";
import { cn } from "@/lib/utils";
import type { Testimonial } from "../services";

/**
 * "What our customers say" (owner, 2026-12-30): one card per review the panel added, on a row swiped
 * sideways. A card shows the whole picture (never cropped: usually a chat screenshot), the start of
 * the text, or both, and the name. A tap opens it full screen, where a screenshot is readable.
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
      <ScrollRow previousLabel={t("previousReviews")} nextLabel={t("nextReviews")} className="gap-3 lg:gap-5" arrowsClassName="top-1/2">
        {reviews.map((review) => (
          <li
            key={review.id}
            className="relative flex w-64 shrink-0 snap-start flex-col gap-3 rounded-card border border-border bg-surface p-3 transition-colors hover:border-primary dark:bg-surface-card"
          >
            {review.image ? (
              <ApiImage image={review.image} alt={alt(review)} sizes="256px" className="h-64 w-full rounded-media bg-surface-muted object-contain" />
            ) : (
              <Quote className="size-7 text-brand rtl:-scale-x-100" aria-hidden />
            )}
            {review.text ? (
              <p dir="auto" className={cn("text-sm/6 break-words whitespace-pre-line", review.image ? "line-clamp-3" : "line-clamp-9")}>
                {review.text}
              </p>
            ) : null}
            {review.name ? (
              <p dir="auto" className="mt-auto truncate text-start text-sm font-semibold">
                {review.name}
              </p>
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
                <p dir="auto" className="text-start font-semibold">
                  {shown.name}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </FullscreenDialog>
    </>
  );
}
