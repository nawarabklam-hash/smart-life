import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { OptionTypeScreen } from "@/features/admin/option-types/screens/OptionTypeScreen";

export const metadata: Metadata = { title: adminT("OptionTypes")("title") };

/** /admin/option-types/{id}: one option type and its values (SRS §6.6). */
export default function AdminOptionTypePage({ params, searchParams }: PageProps<"/admin/option-types/[id]">) {
  return <OptionTypeScreen params={params} searchParams={searchParams} />;
}
