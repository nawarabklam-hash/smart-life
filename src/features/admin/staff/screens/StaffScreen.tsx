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
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl/8 font-semibold">{t("title")}</h1>
        <p className="text-sm text-soft-foreground">{t("intro")}</p>
      </header>
      <StaffList staff={staff} />
    </div>
  );
}
