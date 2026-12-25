import "server-only";
import type { Messages } from "next-intl";
import { getMessages } from "next-intl/server";

/** Texts only the server reads: sending them would add them to every page's HTML for nothing. */
const SERVER_ONLY: ReadonlySet<string> = new Set(["Emails", "Metadata", "StaticPage"] satisfies Array<keyof Messages>);

/**
 * The store's texts for client components (NextIntlClientProvider). Using one of the SERVER_ONLY
 * namespaces with `useTranslations` in a client component: take it off that list first.
 */
export async function getClientMessages(): Promise<Partial<Messages>> {
  const messages = await getMessages();
  return Object.fromEntries(Object.entries(messages).filter(([namespace]) => !SERVER_ONLY.has(namespace)));
}
