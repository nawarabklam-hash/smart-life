import type { Metadata } from "next";
import { PhotoCollage, type CollagePhoto } from "@/components/ui/PhotoCollage";
import { LoginForm } from "@/features/admin/auth/components/LoginForm";
import { adminT } from "@/features/admin/i18n";
import { Wordmark } from "@/features/admin/shell/Wordmark";

const t = adminT("Login");

export const metadata: Metadata = { title: t("title") };

/*
 * Brand panel photos. The panel is half the screen from `lg` up (hidden below), so a cell is about
 * 16vw and a wide cell about 33vw. Below `lg` the panel is hidden: "1px" keeps the preloaded first
 * image tiny on phones instead of a full-size download nobody sees.
 * Nine cells, so the 3x3 grid has no hole: phones wide, desk tall, laptop wide.
 */
const single = "(min-width: 1024px) 16vw, 1px";
const wide = "(min-width: 1024px) 33vw, 1px";
const panelPhotos: CollagePhoto[] = [
  { src: "/images/login/login-phones.webp", span: "wide", sizes: wide },
  { src: "/images/login/login-desk.webp", span: "tall", sizes: single },
  { src: "/images/login/login-earbuds.webp", sizes: single },
  { src: "/images/login/login-watch.webp", sizes: single },
  { src: "/images/login/login-laptop.webp", span: "wide", sizes: wide },
  { src: "/images/login/login-airpods.webp", sizes: single },
];

/**
 * Admin login. Phone first (the owner signs in from the phone, SRS §6): one column, full width.
 * From `lg` up, a brand panel sits on the end side (left in RTL).
 */
export default function AdminLoginPage() {
  return (
    <main className="grid min-h-dvh bg-background lg:grid-cols-2">
      <section className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <Wordmark className="mb-12 text-3xl lg:hidden" />

          <header className="mb-8">
            <h1 className="text-2xl/8 font-semibold text-balance">{t("heading")}</h1>
            <p className="mt-2 text-base/7 text-muted-foreground text-pretty">{t("subheading")}</p>
          </header>

          <LoginForm />
        </div>
      </section>

      <aside className="hidden flex-col justify-between bg-brand p-12 text-brand-foreground lg:flex">
        <Wordmark onBrand className="text-4xl" />
        <PhotoCollage
          photos={panelPhotos}
          className="my-10 min-h-72 flex-1 grid-rows-3"
          itemClassName="ring-brand-foreground/20"
        />
        <div className="max-w-md">
          <p className="text-3xl/[2.75rem] font-semibold text-balance">{t("panelTitle")}</p>
          <p className="mt-4 text-2xl/10 text-pretty">{t("panelText")}</p>
        </div>
      </aside>
    </main>
  );
}
