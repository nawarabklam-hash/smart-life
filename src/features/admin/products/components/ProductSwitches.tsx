"use client";

import { useTranslations } from "next-intl";
import { useSetProductVisibility } from "../hooks";
import { StateSwitch } from "@/components/admin/StateSwitch";

/** Show or hide a product in the store (SRS §6.5). */
export function VisibilitySwitch({ id, name, visible, disabled }: { id: number; name: string; visible: boolean; disabled?: boolean }) {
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
      disabled={disabled}
    />
  );
}
