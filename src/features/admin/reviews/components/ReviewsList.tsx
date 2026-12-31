"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Ellipsis, ImageOff, Pencil, Quote, Trash2 } from "lucide-react";
import { Badge } from "@/components/admin/Badge";
import { SortableList } from "@/components/admin/SortableList";
import { StateSwitch } from "@/components/admin/StateSwitch";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/admin/ui/popover";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useSetReviewActive, useSortReviews } from "../hooks";
import { DeleteReview } from "./DeleteReview";
import { reviewHref, type AdminReview } from "../schemas";

/** A review in the list. `name_ar`: what the drag handle and the buttons call it (built on the server). */
export type ReviewRow = AdminReview & { name_ar: string };

/**
 * The reviews in their order, like the banners' list: a drag handle, the picture, the name and the
 * start of the text, on / off, and ⋯ (edit, delete). The new order shows at once and is saved; if
 * saving fails, the old order comes back.
 */
export function ReviewsList({ reviews }: { reviews: ReviewRow[] }) {
  const t = useTranslations("Reviews");
  const router = useRouter();
  const sort = useSortReviews();
  const [error, setError] = useState<string | undefined>();

  // A local copy, so a drop shows at once; it follows the server's list again after a refresh.
  const [items, setItems] = useState(reviews);
  const [source, setSource] = useState(reviews);
  if (source !== reviews) {
    setSource(reviews);
    setItems(reviews);
  }

  function reorder(ids: number[]) {
    const before = items;
    setItems(ids.map((id) => items.find((b) => b.id === id)).filter((b) => b !== undefined));
    setError(undefined);
    sort.mutate(ids, {
      onError: (failure) => {
        setItems(before);
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        setError(apiError.message || t("sortError"));
        if (apiError.status === 401) router.refresh();
      },
    });
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2.5 text-sm/6 text-destructive">
          {error}
        </p>
      ) : null}
      <SortableList
        items={items}
        onReorder={reorder}
        className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card"
        itemClassName="flex items-stretch bg-card hover:bg-row-hover"
        renderItem={(review, handle) => (
          <>
            {handle}
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2.5 py-3 pe-3">
              <Link
                href={reviewHref(review.id)}
                aria-label={t("edit", { name: review.name_ar })}
                className="flex min-w-0 flex-1 basis-64 items-center gap-3 rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <ReviewThumb review={review} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{review.name_ar}</span>
                  <span dir="auto" className="block truncate text-start text-sm text-soft-foreground">
                    {review.text ?? t("pictureOnly")}
                  </span>
                </span>
              </Link>
              <div className="ms-auto flex items-center gap-3">
                <Badge tone={review.is_active ? "success" : "neutral"} dot>
                  {review.is_active ? t("active") : t("inactive")}
                </Badge>
                <ActiveSwitch review={review} />
                <RowMenu review={review} />
              </div>
            </div>
          </>
        )}
      />
    </div>
  );
}

function ActiveSwitch({ review }: { review: ReviewRow }) {
  const t = useTranslations("Reviews");
  const mutation = useSetReviewActive(review.id);
  return (
    <StateSwitch
      checked={review.is_active}
      label={t("activeLabel", { name: review.name_ar })}
      onText={t("active")}
      offText={t("inactive")}
      errorText={t("activeError")}
      mutation={mutation}
      hideText
    />
  );
}

/** ⋯ on a row: edit, or delete after a confirm. */
function RowMenu({ review }: { review: ReviewRow }) {
  const t = useTranslations("Reviews");
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState(false);
  const item = "flex h-10 w-full items-center gap-2 rounded-md px-2.5 text-start text-sm focus-visible:outline-none";
  return (
    <>
      <Popover open={menu} onOpenChange={setMenu}>
        <PopoverTrigger
          aria-label={t("more", { name: review.name_ar })}
          className="flex size-9 items-center justify-center rounded-lg text-soft-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Ellipsis className="size-5" aria-hidden />
        </PopoverTrigger>
        <PopoverContent align="end" className="w-44 gap-0 p-1.5">
          <Link href={reviewHref(review.id)} onClick={() => setMenu(false)} className={cn(item, "hover:bg-muted focus-visible:bg-muted")}>
            <Pencil className="size-4 text-sec-solid" aria-hidden />
            {t("menuEdit")}
          </Link>
          <button
            type="button"
            onClick={() => {
              setMenu(false);
              setDialog(true);
            }}
            className={cn(item, "text-destructive hover:bg-danger-soft focus-visible:bg-danger-soft")}
          >
            <Trash2 className="size-4" aria-hidden />
            {t("menuDelete")}
          </button>
        </PopoverContent>
      </Popover>
      <DeleteReview id={review.id} open={dialog} onOpenChange={setDialog} />
    </>
  );
}

/** The review's picture, a quote mark for a text without one, or a placeholder when it fails to load. */
function ReviewThumb({ review }: { review: ReviewRow }) {
  const [failed, setFailed] = useState<string>();
  const src = review.image?.sm;
  if (!src || failed === src) {
    const Icon = src ? ImageOff : Quote;
    return (
      <span className="flex size-14 shrink-0 items-center justify-center rounded-md bg-muted">
        <Icon className="size-5 text-muted-foreground" aria-hidden />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading="lazy"
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) setFailed(src);
      }}
      onError={() => setFailed(src)}
      className="size-14 shrink-0 rounded-md bg-muted object-cover object-top ring-1 ring-line"
    />
  );
}
