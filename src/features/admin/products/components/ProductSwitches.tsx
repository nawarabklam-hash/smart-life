"use client";

import { useTranslations } from "next-intl";
import { useSetProductVisibility, useSetVariantAvailability } from "../hooks";
import { StateSwitch } from "@/components/admin/StateSwitch";

/** Show or hide a product in the store (SRS §6.5). */
export function VisibilitySwitch({ id, name, visible }: { id: number; name: string; visible: boolean }) {
  const t = useTranslations("Products.visibility");
  const mutation = useSetProductVisibility(id);
  return (
    <StateSwitch
      checked={visible}
      label={visible ? t("hideLabel", { name }) : t("showLabel", { name })}
      onText={t("visible")}
      offText={t("hidden")}
      errorText={t("error")}
      mutation={mutation}
    />
  );
}

/** Available or not, for a product with one active variant (SRS §6.5: from the list). */
export function AvailabilitySwitch({ variantId, name, available }: { variantId: number; name: string; available: boolean }) {
  const t = useTranslations("Products.availability");
  const mutation = useSetVariantAvailability(variantId);
  return (
    <StateSwitch
      checked={available}
      label={t("label", { name })}
      onText={t("available")}
      offText={t("unavailable")}
      errorText={t("error")}
      mutation={mutation}
    />
  );
}
