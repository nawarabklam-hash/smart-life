import { MessageSquareQuote } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { requireAbility } from "@/features/admin/auth/session";
import { adminT } from "@/features/admin/i18n";
import { ReviewForm } from "../components/ReviewForm";
import { reviewsHref } from "../schemas";

/** /admin/content/reviews/new: a new customer review. */
export async function NewReviewScreen() {
  const t = adminT("Reviews");
  await requireAbility("content.manage");

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <SectionHeader icon={MessageSquareQuote} title={t("new")} back={<BackLink list={reviewsHref} label={t("back")} />} />
      <FreshOnVisit>
        <ReviewForm />
      </FreshOnVisit>
    </div>
  );
}
