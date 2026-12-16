import { requireAdmin } from "../auth/session";
import { visibleNav } from "../nav";
import { AdminErrorState, type QuickLink } from "./AdminErrorState";

const quick = ["orders", "products", "customers"] as const;

/** The panel's 404 for a wrong link (owner's design): quick links only to what this account may open. */
export async function NotFoundView() {
  const user = await requireAdmin();
  const links: QuickLink[] = visibleNav(user.abilities)
    .filter((item) => quick.some((key) => key === item.key))
    .map((item) => ({ key: item.key, href: item.href, section: item.section }));
  return <AdminErrorState variant="not-found" links={links} />;
}
