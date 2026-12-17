import type { ReactNode } from "react";

/** The frame of every sign-in page: one narrow card, centred, the same on phone and desktop. */
export function AuthCard({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 lg:py-12">
      <div className="rounded-2xl border border-border bg-surface p-5 sm:p-8">
        <h1 className="text-2xl font-bold text-fg">{title}</h1>
        {subtitle ? <p className="mt-1 text-fg-muted">{subtitle}</p> : null}
        <div className="mt-6">{children}</div>
      </div>
      {footer ? <div className="mt-5 text-center text-sm text-fg-muted">{footer}</div> : null}
    </div>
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
