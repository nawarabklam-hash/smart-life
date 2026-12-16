import { Mail } from "lucide-react";
import { Badge } from "@/components/admin/Badge";
import { InitialAvatar } from "@/components/admin/InitialAvatar";
import type { AdminUser } from "@/features/admin/auth/session";
import { adminT } from "@/features/admin/i18n";
import { formatDate, formatDateTime, formatRelativeTime } from "@/lib/format";
import { staffState, type StaffMember } from "../schemas";
import { EmailText } from "./EmailText";
import { StaffRowActions } from "./StaffRowActions";

const stateTone = { pending: "warning", active: "success", disabled: "neutral" } as const;

/** The owner's own row, always first: every ability, no actions (the owner cannot disable itself). */
export function OwnerRow({ owner }: { owner: AdminUser }) {
  const t = adminT("Staff");
  return (
    <li className="flex items-center gap-3 bg-row-hover px-4 py-3.5">
      <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-semibold text-white">
        {[...owner.name.trim()][0] ?? "?"}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="truncate font-bold">{owner.name}</span>
          <Badge tone="home">{t("owner.badge")}</Badge>
          <span className="text-xs text-soft-foreground">{t("owner.you")}</span>
        </p>
        <EmailText email={owner.email} />
        <p className="text-xs/5 text-soft-foreground">{t("owner.all")}</p>
      </div>
    </li>
  );
}

/** One staff account: initial, name, state, email, when, and the actions its state allows. */
export function StaffRow({ member, now }: { member: StaffMember; now: Date }) {
  const t = adminT("Staff");
  const state = staffState(member);
  const added = (
    <time dateTime={member.created_at} title={formatDateTime(member.created_at)}>
      {formatDate(member.created_at)}
    </time>
  );

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5">
      <div className="flex min-w-0 flex-1 basis-64 items-start gap-3">
        <InitialAvatar name={member.name} className="size-9" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate font-bold">{member.name}</span>
            <Badge tone={stateTone[state]}>
              {state === "pending" ? <Mail className="size-3.5" aria-hidden /> : null}
              {t(`state.${state}`)}
            </Badge>
          </p>
          <EmailText email={member.email} />
          <p className="text-xs/5 text-soft-foreground">
            {state === "pending" ? (
              member.invite_sent_at ? (
                // When the current link was made, and when it stops working (REQ13 21).
                <>
                  {t("inviteSent", { when: formatRelativeTime(member.invite_sent_at, now, "ar") })}
                  {member.invite_expires_at ? (
                    new Date(member.invite_expires_at).getTime() < now.getTime() ? (
                      <span className="font-medium text-warning"> · {t("inviteExpired")}</span>
                    ) : (
                      <> · {t("inviteExpires", { date: formatDateTime(member.invite_expires_at) })}</>
                    )
                  ) : null}
                </>
              ) : (
                t.rich("addedOnly", { date: () => added })
              )
            ) : member.last_login_at ? (
              t.rich("lastLogin", {
                when: () => (
                  <time dateTime={member.last_login_at ?? undefined} title={formatDateTime(member.last_login_at ?? "")}>
                    {formatRelativeTime(member.last_login_at ?? "", now, "ar")}
                  </time>
                ),
                date: () => added,
              })
            ) : (
              t.rich("neverLoggedIn", { date: () => added })
            )}
          </p>
        </div>
      </div>
      <StaffRowActions id={member.id} name={member.name} email={member.email} state={state} />
    </li>
  );
}
