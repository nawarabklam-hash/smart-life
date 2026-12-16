import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { NotFoundView } from "@/features/admin/shell/NotFoundView";

export const metadata: Metadata = { title: adminT("AdminError")("notFound.title") };

/**
 * Any /admin URL that matches no page lands here, inside the protected panel layout, so it shows
 * the panel's Arabic 404 instead of Next's default English page. It renders the view directly
 * rather than calling notFound(): the panel streams, so the status would be 200 either way, and
 * a page that always throws cannot be checked by the dev-time instant-navigation validation.
 */
export default function AdminUnknownPage() {
  return <NotFoundView />;
}
