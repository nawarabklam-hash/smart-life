import { MessageSquareQuote } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { Badge } from "@/components/admin/Badge";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { adminT } from "@/features/admin/i18n";
import { DeleteReview } from "../components/DeleteReview";
import { ReviewForm } from "../components/ReviewForm";
import { reviewsHref } from "../schemas";
import { loadReview } from "../services";

/** /admin/content/reviews/{id}: edit one customer review, or delete it. */
export async function ReviewScreen({ params }: { params: Promise<{ id: string }> }) {
  const t = adminT("Reviews");
  const review = await loadReview(params);

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <SectionHeader
        icon={MessageSquareQuote}
        title={review.name ?? t("noName", { id: review.id })}
        back={<BackLink list={reviewsHref} label={t("back")} />}
        meta={review.is_active ? null : <Badge tone="neutral">{t("inactive")}</Badge>}
        actions={<DeleteReview id={review.id} />}
      />
      <FreshOnVisit>
        <ReviewForm review={review} />
      </FreshOnVisit>
    </div>
  );
}
