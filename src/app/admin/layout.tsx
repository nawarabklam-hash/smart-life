import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { AdminProviders } from "@/features/admin/shell/AdminProviders";
import { bodyFont, latinFont, monoFont } from "@/lib/fonts";
import "@/styles/admin.css";

const t = adminT("Meta");

export const metadata: Metadata = {
  title: { default: `${t("title")} | ${t("siteName")}`, template: `%s | ${t("siteName")}` },
  // Never in search engines (CLAUDE.md, Admin panel). robots.ts also disallows /admin.
  robots: { index: false, follow: false, nocache: true },
};

/** Admin root layout: Arabic only, right to left (TD §8.3). Separate from the store's layout. */
export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="ar" dir="rtl" className={`${bodyFont.variable} ${latinFont.variable} ${monoFont.variable}`}>
      <body className="min-h-dvh">
        <AdminProviders>{children}</AdminProviders>
      </body>
    </html>
  );
}
