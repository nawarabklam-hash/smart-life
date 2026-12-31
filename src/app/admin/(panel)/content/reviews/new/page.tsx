import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { NewReviewScreen } from "@/features/admin/reviews/screens/NewReviewScreen";

export const metadata: Metadata = { title: adminT("Reviews")("new") };

/** /admin/content/reviews/new: a new customer review. */
export default function AdminNewReviewPage() {
  return <NewReviewScreen />;
}
