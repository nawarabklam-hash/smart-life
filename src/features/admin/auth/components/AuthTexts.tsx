import type { ReactNode } from "react";
import { adminMessages } from "../../i18n";
import { AuthTextsProvider } from "./AuthTextsProvider";

/**
 * The texts of the pages for someone not signed in yet (sign in, forgot and set a password). Picked on
 * the server, so these pages do not download the whole panel's texts.
 */
export function AuthTexts({ children }: { children: ReactNode }) {
  const { Login, Password } = adminMessages;
  return <AuthTextsProvider messages={{ Login, Password }}>{children}</AuthTextsProvider>;
}
