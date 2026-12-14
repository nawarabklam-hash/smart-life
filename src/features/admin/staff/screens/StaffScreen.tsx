import { UserCog } from "lucide-react";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { adminT } from "@/features/admin/i18n";
import { StaffList } from "../components/StaffList";
import { staffToken } from "../load";
import { listStaff } from "../services";

/** /admin/staff (SRS §4.5, §6.12, the owner's): the staff accounts, add, disable, enable, invite again. */
export async function StaffScreen() {
  const t = adminT("Staff");
  const token = await staffToken();
  const staff = await listStaff(token);

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <SectionHeader icon={UserCog} title={t("title")} description={t("intro")} />
      <StaffList staff={staff} />
    </div>
  );
}
