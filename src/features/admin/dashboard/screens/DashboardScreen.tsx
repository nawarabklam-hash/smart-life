import { getAdminToken, requireAdmin } from "@/features/admin/auth/session";
import { adminT } from "@/features/admin/i18n";
import { isApiError } from "@/lib/api/errors";
import { PendingCards } from "../components/PendingCards";
import { PeriodPicker } from "../components/PeriodPicker";
import { SalesSection } from "../components/SalesSection";
import { parsePeriod, type PeriodQuery } from "../schemas";
import { getDashboard, type Dashboard } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * Admin home (SRS §6.2): "what needs action" cards for everyone, sales for the owner only.
 * Per request (token, search params), rendered inside the panel's <Suspense> (loading.tsx).
 */
export async function DashboardScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = adminT("Dashboard");
  const user = await requireAdmin();
  const token = await getAdminToken();
  if (!token) return null; // requireAdmin already redirected; keeps the type narrow.

  const period = parsePeriod(await searchParams);
  const { dashboard, rangeError } = await loadDashboard(token, period);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl/8 font-semibold">{t("title")}</h1>
        <p className="mt-1 text-muted-foreground">{t("welcome", { name: user.name })}</p>
      </header>

      <section aria-labelledby="pending-title" className="space-y-3">
        <h2 id="pending-title" className="text-lg/7 font-semibold">
          {t("pendingTitle")}
        </h2>
        <PendingCards pending={dashboard.pending} />
      </section>

      {dashboard.sales ? (
        <section aria-labelledby="sales-title" className="space-y-4">
          <h2 id="sales-title" className="text-lg/7 font-semibold">
            {t("salesTitle")}
          </h2>
          <PeriodPicker current={period} />
          {rangeError ? (
            <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm/6 text-destructive">
              {rangeError}
            </p>
          ) : null}
          <SalesSection sales={dashboard.sales} />
        </section>
      ) : null}
    </div>
  );
}

/**
 * A custom range the server rejects (VALIDATION_FAILED: "to" before "from", over 366 days) shows
 * the server's message, and the figures fall back to the default month so the page still works.
 */
async function loadDashboard(
  token: string,
  period: PeriodQuery,
): Promise<{ dashboard: Dashboard; rangeError?: string }> {
  try {
    return { dashboard: await getDashboard(token, period) };
  } catch (error) {
    if (period.period !== "custom" || !isApiError(error) || error.code !== "VALIDATION_FAILED") throw error;
    const rangeError = Object.values(error.fieldErrors).flat()[0] ?? error.message;
    return { dashboard: await getDashboard(token, { period: "month" }), rangeError };
  }
}
