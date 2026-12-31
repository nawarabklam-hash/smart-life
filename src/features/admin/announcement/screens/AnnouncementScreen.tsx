import { Megaphone } from "lucide-react";
import { Badge } from "@/components/admin/Badge";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { adminT } from "@/features/admin/i18n";
import { AnnouncementForm } from "../components/AnnouncementForm";
import { announcementState } from "../schemas";
import { loadAnnouncement } from "../services";

const tones = { live: "success", scheduled: "info", ended: "neutral", empty: "warning", off: "neutral" } as const;

/** /admin/content/announcement (owner, 2026-12-30): the moving bar above the store's header, the owner's only. */
export async function AnnouncementScreen() {
  const t = adminT("Announcement");
  const settings = await loadAnnouncement();
  const state = announcementState(settings, new Date());

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <SectionHeader
        icon={Megaphone}
        title={t("title")}
        description={t("intro")}
        meta={
          <Badge tone={tones[state]} dot>
            {t(`state.${state}`)}
          </Badge>
        }
      />
      <FreshOnVisit>
        <AnnouncementForm settings={settings} />
      </FreshOnVisit>
    </div>
  );
}
