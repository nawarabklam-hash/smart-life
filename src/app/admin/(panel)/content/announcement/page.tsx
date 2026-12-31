import type { Metadata } from "next";
import { AnnouncementScreen } from "@/features/admin/announcement/screens/AnnouncementScreen";
import { adminT } from "@/features/admin/i18n";

export const metadata: Metadata = { title: adminT("Announcement")("title") };

/** /admin/content/announcement: the moving bar at the top of the store. */
export default function AdminAnnouncementPage() {
  return <AnnouncementScreen />;
}
