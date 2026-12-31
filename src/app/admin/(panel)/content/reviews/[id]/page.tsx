import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { ReviewScreen } from "@/features/admin/reviews/screens/ReviewScreen";

export const metadata: Metadata = { title: adminT("Reviews")("title") };

/** /admin/content/reviews/{id}: edit or delete a customer review. */
export default function AdminReviewPage({ params }: PageProps<"/admin/content/reviews/[id]">) {
  return <ReviewScreen params={params} />;
}
