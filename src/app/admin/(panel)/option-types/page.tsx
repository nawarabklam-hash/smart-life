import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { OptionTypesScreen } from "@/features/admin/option-types/screens/OptionTypesScreen";

export const metadata: Metadata = { title: adminT("OptionTypes")("title") };

/** /admin/option-types: the option types list (SRS §6.6). */
export default function AdminOptionTypesPage() {
  return <OptionTypesScreen />;
}
