import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { NewOptionTypeScreen } from "@/features/admin/option-types/screens/NewOptionTypeScreen";

export const metadata: Metadata = { title: adminT("OptionTypes")("new") };

/** /admin/option-types/new: a new option type (SRS §6.6). */
export default function AdminNewOptionTypePage() {
  return <NewOptionTypeScreen />;
}
