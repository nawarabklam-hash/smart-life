"use client";

import type { ReactNode } from "react";
import { NextIntlClientProvider, type Messages } from "next-intl";

/** Gives client components the texts AuthTexts picked. The language is written here: importing i18n.ts would bring every text. */
export function AuthTextsProvider({ messages, children }: { messages: Partial<Messages>; children: ReactNode }) {
  return (
    <NextIntlClientProvider locale="ar" messages={messages} timeZone="Asia/Damascus">
      {children}
    </NextIntlClientProvider>
  );
}
