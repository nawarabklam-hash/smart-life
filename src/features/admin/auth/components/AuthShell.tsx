import type { ReactNode } from "react";
import { Logo } from "@/components/ui/Logo";
import { enterAnimation } from "@/lib/motion";
import { AuthTexts } from "./AuthTexts";

/**
 * The frame of the panel's pages for someone not signed in yet (forgot password, set a password):
 * one centred column with the colour logo, like the login page on a phone.
 */
export function AuthShell({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-12 sm:px-8">
      <div className="w-full max-w-sm">
        <Logo className={`mb-10 h-20 ${enterAnimation}`} />
        <header className="mb-8">
          <h1 className="text-2xl/8 font-semibold text-balance">{title}</h1>
          <p className="mt-2 text-base/7 text-muted-foreground text-pretty">{text}</p>
        </header>
        <AuthTexts>{children}</AuthTexts>
      </div>
    </main>
  );
}
