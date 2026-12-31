import Link from "next/link";
import { MessageSquareQuote, Plus } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { buttonVariants } from "@/components/admin/ui/button";
import { adminT } from "@/features/admin/i18n";
import { cn } from "@/lib/utils";
import { ReviewsList } from "../components/ReviewsList";
import { reviewsHref } from "../schemas";
import { loadReviews } from "../services";

/** /admin/content/reviews (owner, 2026-12-30): the home page's customer reviews in their order. */
export async function ReviewsScreen() {
  const t = adminT("Reviews");
  const reviews = await loadReviews();
  const add = (text: string) => (
    <Link href={`${reviewsHref}/new`} className={cn(buttonVariants(), "h-10 gap-1.5 rounded-lg px-4")}>
      <Plus className="size-4.5" aria-hidden />
      {text}
    </Link>
  );

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <SectionHeader
        icon={MessageSquareQuote}
        title={t("title")}
        count={t("count", { count: reviews.length })}
        description={reviews.length > 1 ? t("sortHint") : t("intro")}
        // An empty list says it in its own box, with the button there (one primary per page).
        actions={reviews.length === 0 ? undefined : add(t("new"))}
      />
      {reviews.length === 0 ? (
        <EmptyState icon={MessageSquareQuote} title={t("emptyTitle")} text={t("empty")} action={add(t("emptyAction"))} />
      ) : (
        <ReviewsList reviews={reviews.map((review) => ({ ...review, name_ar: review.name ?? t("noName", { id: review.id }) }))} />
      )}
    </div>
  );
}
