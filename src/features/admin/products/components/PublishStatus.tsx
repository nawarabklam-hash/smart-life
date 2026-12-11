import { EyeOff, TriangleAlert } from "lucide-react";
import { adminT } from "@/features/admin/i18n";
import type { AdminProductDetail } from "../schemas";

/**
 * Top of the product form (SRS §6.5, §2.3): what keeps the product out of the store. The missing
 * publish conditions come from the server; a hidden but complete product gets a short note.
 */
export async function PublishStatus({ product }: { product: AdminProductDetail }) {
  const t = adminT("Products.missing");
  const missing = product.missing_requirements;

  if (missing.length) {
    return (
      <div role="status" className="rounded-xl bg-warning-soft px-4 py-3 text-warning">
        <p className="flex items-center gap-2 font-semibold">
          <TriangleAlert className="size-4.5 shrink-0" aria-hidden />
          {t("title")}
        </p>
        <ul className="mt-1.5 list-disc space-y-0.5 ps-9 text-sm/6">
          {missing.map((item) => (
            <li key={item}>{t(item)}</li>
          ))}
        </ul>
      </div>
    );
  }
  if (!product.is_visible) {
    return (
      <p role="status" className="flex items-center gap-2 rounded-xl bg-muted px-4 py-3 text-sm/6 text-soft-foreground">
        <EyeOff className="size-4.5 shrink-0" aria-hidden />
        {t("hiddenNote")}
      </p>
    );
  }
  return null;
}
