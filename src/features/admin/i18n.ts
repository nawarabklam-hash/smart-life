import { createTranslator, type NamespaceKeys, type NestedKeyOf } from "next-intl";
import messages from "@/messages/admin/ar.json";

/**
 * Admin texts. The admin is Arabic only (TD §8.3, owner's decision) and keeps its own messages
 * file, so admin strings never ship with the store and store strings never ship with the admin.
 */
export const adminLocale = "ar";
export const adminMessages = messages;

type AdminNamespace = NamespaceKeys<typeof messages, NestedKeyOf<typeof messages>>;

/** For Server Components and server actions: `adminT("Login")`, or a nested one like `adminT("Order.customer")`. */
export function adminT<N extends AdminNamespace>(namespace: N) {
  return createTranslator({ locale: adminLocale, messages, namespace });
}
