import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { ReviewsScreen } from "@/features/admin/reviews/screens/ReviewsScreen";

export const metadata: Metadata = { title: adminT("Reviews")("title") };

/** /admin/content/reviews: the customer reviews on the home page (owner, 2026-12-30). */
export default function AdminReviewsPage() {
  return <ReviewsScreen />;
}
