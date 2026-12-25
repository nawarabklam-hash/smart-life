import type { AppLocale } from "@/i18n/routing";
import { getStoreUser, isSessionOutdated } from "../session";
import { toSummary, type AccountSummary } from "./account-summary";
import { AccountMenu } from "./AccountMenu";
import { AccountTab } from "./AccountTab";
import { SessionSync } from "./SessionSync";

/**
 * The signed-in account for the shell, per request (reads the cookie, never cached): render it
 * inside <Suspense>. If the check fails (API down), the shell shows the guest buttons rather than
 * an error screen.
 */
async function currentAccount(locale: AppLocale): Promise<AccountSummary | null> {
  try {
    const user = await getStoreUser(locale);
    return user ? toSummary(user) : null;
  } catch {
    return null;
  }
}

export async function HeaderAccount({ locale }: { locale: AppLocale }) {
  const [user, outdated] = await Promise.all([currentAccount(locale), needsSync(locale)]);
  return (
    <>
      <AccountMenu user={user} />
      {outdated ? <SessionSync /> : null}
    </>
  );
}

/** Only on a sure answer from the API (getStoreUser is asked once per request): never when it is down. */
async function needsSync(locale: AppLocale): Promise<boolean> {
  try {
    return await isSessionOutdated(await getStoreUser(locale));
  } catch {
    return false;
  }
}

export async function BottomBarAccount({ locale, itemClassName }: { locale: AppLocale; itemClassName: string }) {
  return <AccountTab user={await currentAccount(locale)} itemClassName={itemClassName} />;
}
