import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/admin/ui/card";
import { LoginForm } from "@/features/admin/auth/components/LoginForm";
import { adminT } from "@/features/admin/i18n";

const t = adminT("Login");
const meta = adminT("Meta");

export const metadata: Metadata = { title: t("title") };

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          {/* Store name until the logo SVG arrives. */}
          <CardTitle className="text-2xl font-bold" dir="ltr">
            {meta("siteName")}
          </CardTitle>
          <CardDescription>{t("title")}</CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm />
        </CardContent>
      </Card>
    </main>
  );
}
