import { adminT } from "@/features/admin/i18n";
import { emailTypo } from "../email-typos";

/**
 * A member's email, left to right. A common slip in its domain (".vom", "gmial") is marked red with
 * a wavy line, with a line under it: the invite will not arrive.
 */
export function EmailText({ email }: { email: string }) {
  const t = adminT("Staff");
  const typo = emailTypo(email);

  return (
    <>
      <bdi dir="ltr" className="block truncate text-xs/5 text-soft-foreground">
        {typo ? (
          <>
            {typo.before}
            <span className="text-danger underline decoration-danger decoration-wavy underline-offset-2">{typo.wrong}</span>
            {typo.after}
          </>
        ) : (
          email
        )}
      </bdi>
      {typo ? <p className="text-[0.6875rem]/4 font-medium text-danger">{t("typo.list", { part: typo.label })}</p> : null}
    </>
  );
}
