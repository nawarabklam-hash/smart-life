import { getAdminToken, requireAdmin } from "@/features/admin/auth/session";
import { adminT } from "@/features/admin/i18n";
import { isApiError } from "@/lib/api/errors";
import { PendingList } from "../components/PendingList";
import { SalesCard } from "../components/SalesCard";
import { TopProductsCard } from "../components/TopProductsCard";
import { parsePeriod, type PeriodQuery } from "../schemas";
import { getDashboard, type Dashboard } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * Admin home (SRS §6.2): "what needs action" for everyone; sales and best sellers for the owner only.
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
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl/8 font-semibold">{t("title")}</h1>
        <p className="mt-1 text-soft-foreground">{t("welcome", { name: user.name })}</p>
      </header>

      <PendingList pending={dashboard.pending} />

      {/* Owner only. Side by side from lg: sales on the start side, best sellers beside it. */}
      {dashboard.sales ? (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <SalesCard sales={dashboard.sales} current={period} rangeError={rangeError} />
          <TopProductsCard products={dashboard.sales.top_products ?? []} />
        </div>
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
