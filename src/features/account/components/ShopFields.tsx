"use client";

import { useTranslations } from "next-intl";
import { useState, type ChangeEvent } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { SelectField, TextField } from "@/components/ui/Field";
import { compressImage } from "@/lib/image-compress";
import { useDistricts } from "@/features/locations/hooks";
import { OTHER_DISTRICT, type ShopValues } from "../schemas";
import { useFieldError } from "./use-field-error";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** The optional commercial register photo: type checked, then made smaller before upload (phone connections). */
export function useCrImage() {
  const t = useTranslations("Auth.errors");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | undefined>();

  const onChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0] ?? null;
    setError(undefined);
    if (picked && !IMAGE_TYPES.includes(picked.type)) {
      setFile(null);
      setError(t("imageType"));
      event.target.value = "";
      return;
    }
    setFile(picked ? await compressImage(picked) : null);
  };

  return { file, error, setError, onChange };
}

/**
 * The shop's fields (contract ShopInput): name, governorate, district (or "another district" typed),
 * address and the optional commercial register photo. Shared by the sign-up form and the trader
 * application. Governorates come from the server page (cached), districts through the store BFF.
 */
export function ShopFields<T extends ShopValues>({
  form: anyForm,
  governorates,
  crImage,
}: {
  form: UseFormReturn<T>;
  governorates: { id: number; name: string }[];
  crImage: ReturnType<typeof useCrImage>;
}) {
  // Every form that uses these fields has them with these names (ShopValues).
  const form = anyForm as unknown as UseFormReturn<ShopValues>;
  const t = useTranslations("Auth");
  const fieldError = useFieldError();
  const { errors } = form.formState;
  const [governorateId, district] = useWatch({ control: form.control, name: ["governorate_id", "district"] });
  const districts = useDistricts(governorateId ? Number(governorateId) : undefined);

  return (
    <>
      <TextField label={t("fields.shopName")} autoComplete="organization" error={fieldError(errors.shop_name)} {...form.register("shop_name")} />
      <SelectField
        label={t("fields.governorate")}
        error={fieldError(errors.governorate_id)}
        {...form.register("governorate_id", { onChange: () => form.setValue("district", "") })}
      >
        <option value="">{t("fields.choose")}</option>
        {governorates.map((governorate) => (
          <option key={governorate.id} value={governorate.id}>
            {governorate.name}
          </option>
        ))}
      </SelectField>
      {governorateId ? (
        <SelectField
          label={t("fields.district")}
          disabled={districts.isPending}
          error={fieldError(errors.district) ?? (districts.isError ? t("errors.generic") : undefined)}
          {...form.register("district")}
        >
          <option value="">{districts.isPending ? t("fields.loadingDistricts") : t("fields.choose")}</option>
          {districts.data?.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
          <option value={OTHER_DISTRICT}>{t("fields.otherDistrict")}</option>
        </SelectField>
      ) : null}
      {district === OTHER_DISTRICT ? (
        <TextField label={t("fields.districtOther")} error={fieldError(errors.district_other)} {...form.register("district_other")} />
      ) : null}
      <TextField label={t("fields.address")} autoComplete="street-address" error={fieldError(errors.address)} {...form.register("address")} />
      <TextField
        label={t("fields.crImage")}
        optionalLabel={t("fields.optional")}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        hint={t("fields.crImageHint")}
        error={crImage.error}
        onChange={crImage.onChange}
        className="h-auto py-2 text-sm file:me-3 file:rounded-full file:border-0 file:bg-surface-muted file:px-4 file:py-1.5 file:font-semibold file:text-fg"
      />
    </>
  );
}

/**
 * The server's VALIDATION_FAILED onto the form's fields (`district_id` is our `district`, the photo
 * has its own error). Returns false when no field took a message, so the form shows it on top.
 */
export function applyServerErrors<T extends Record<string, unknown>>(
  form: UseFormReturn<T>,
  fieldErrors: Record<string, string[]> | undefined,
  fields: Set<string>,
  setImageError: (message: string) => void,
): boolean {
  let shown = false;
  for (const [field, messages] of Object.entries(fieldErrors ?? {})) {
    const name = field === "district_id" ? "district" : field;
    if (fields.has(name)) {
      (form as unknown as UseFormReturn<Record<string, unknown>>).setError(name, { type: "server", message: messages[0] }, { shouldFocus: !shown });
      shown = true;
    } else if (field === "cr_image") {
      setImageError(messages[0] ?? "");
      shown = true;
    }
  }
  return shown;
}
