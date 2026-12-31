import { X } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { card } from "@/components/ui/card-styles";
import { Link } from "@/i18n/navigation";
import { links } from "@/lib/links";

/** The frame of every sign-in page: one narrow card, centred, the same on phone and desktop. */
export function AuthCard({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 lg:py-12">
      <div className={`${card} relative p-5 sm:p-8`}>
        <h1 className="pe-10 text-2xl font-bold text-fg">{title}</h1>
        {subtitle ? <p className="mt-1 text-fg-muted">{subtitle}</p> : null}
        <div className="mt-6">{children}</div>
      </div>
      {footer ? <div className="mt-5 text-center text-sm text-fg-muted">{footer}</div> : null}
    </div>
  );
}

/**
 * The X in the card's corner (owner, 2026-12-17): closes the page and goes back to where the
 * customer was (`next`), so nobody needs the browser's back button.
 */
export async function AuthClose({ href }: { href: string }) {
  const t = await getTranslations("Shell");
  // A guest cannot return to a protected page without being sent straight back to login.
  const path = href.split(/[?#]/)[0];
  const target = path === links.checkout() || path.startsWith("/checkout/")
    ? links.cart()
    : path === links.account() || path.startsWith("/account/") ? links.home() : href;
  return (
    <Link
      href={target}
      replace
      aria-label={t("close")}
      className="absolute end-3 top-3 grid size-11 place-items-center rounded-full text-fg-muted hover:bg-surface-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-primary sm:end-4 sm:top-4"
    >
      <X className="size-5" aria-hidden />
    </Link>
  );
}

/** While the form waits for the URL (Cache Components): grey blocks in the form's shape. */
export function AuthFormSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div className="flex animate-pulse flex-col gap-5 motion-reduce:animate-none" aria-hidden>
      {Array.from({ length: fields }, (_, index) => (
        <div key={index} className="flex flex-col gap-1.5">
          <div className="h-4 w-24 rounded bg-surface-muted" />
          <div className="h-11 rounded-xl bg-surface-muted" />
        </div>
      ))}
      <div className="h-11 rounded-full bg-surface-muted" />
    </div>
  );
}
