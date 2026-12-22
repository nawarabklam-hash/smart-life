import { locale as rootLocale } from "next/root-params";
import { CategoriesLoading } from "@/features/categories/screens/CategoriesScreen";
import type { AppLocale } from "@/i18n/routing";

/** /categories while it loads (owner's spec): the column and the grid in grey. */
export default async function Loading() {
  return <CategoriesLoading locale={(await rootLocale()) as AppLocale} />;
}
