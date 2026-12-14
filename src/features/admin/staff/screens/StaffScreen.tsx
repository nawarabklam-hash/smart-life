import { UserCog, UserRound } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { Tabs } from "@/components/admin/Tabs";
import { adminT } from "@/features/admin/i18n";
import { PermissionsCard } from "../components/PermissionsCard";
import { AddStaffButton } from "../components/AddStaffButton";
import { OwnerRow, StaffRow } from "../components/StaffRow";
import { staffAccess } from "../load";
import { parseStaffTab, staffHref, staffState, staffTabs, type StaffState } from "../schemas";
import { listStaff } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * /admin/staff (SRS §4.5, §6.1, §6.12, the owner's): the team's accounts. The owner's own row first,
 * then each staff account with its state (waiting invite, active, disabled) and its actions.
 */
export async function StaffScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = adminT("Staff");
  const { token, owner } = await staffAccess();
  const [staff, params] = await Promise.all([listStaff(token), searchParams]);
  const tab = parseStaffTab(params.tab);
  const now = new Date();

  const counts: Record<StaffState, number> = { pending: 0, active: 0, disabled: 0 };
  for (const member of staff) counts[staffState(member)] += 1;
  const shown = tab === "all" ? staff : staff.filter((member) => staffState(member) === tab);

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <SectionHeader
        icon={UserCog}
        title={t("title")}
        count={counts.pending > 0 ? `${t("count", { count: counts.active })} · ${t("pendingCount", { count: counts.pending })}` : t("count", { count: counts.active })}
        description={t("intro")}
        actions={<AddStaffButton />}
      />

      <PermissionsCard />

      <div className="grid gap-3">
        <Tabs
          label={t("tabsLabel")}
          active={tab}
          items={staffTabs.map((name) => ({
            key: name,
            label: t(`tabs.${name}`),
            href: staffHref(name),
            count: name === "all" ? staff.length : counts[name],
            tone: name === "pending" ? "warning" : undefined,
          }))}
        />

        {tab === "all" || shown.length > 0 ? (
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
            {tab === "all" ? <OwnerRow owner={owner} /> : null}
            {shown.map((member) => (
              <StaffRow key={member.id} member={member} now={now} />
            ))}
          </ul>
        ) : (
          <EmptyState icon={UserRound} title={t(`none.${tab}`)} />
        )}
        {tab === "all" && staff.length === 0 ? <EmptyState icon={UserRound} title={t("empty")} text={t("emptyText")} /> : null}
      </div>
    </div>
  );
}
