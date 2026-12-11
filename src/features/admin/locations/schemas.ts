import { z } from "zod";
import type { components } from "@/lib/api/schema";

type Schemas = components["schemas"];
export type AdminGovernorate = Schemas["AdminGovernorate"];
export type AdminDistrict = Schemas["AdminDistrict"];
export type AdminDistrictInput = Schemas["AdminDistrictInput"];
export type CustomDistrict = Schemas["CustomDistrict"];

/*
 * The district form (SRS §6.10). Limits are the contract's; messages are keys under
 * Locations.district.error. The server checks again and its 422 shows under the field.
 */
export const districtFormSchema = z.object({
  name_ar: z.string().trim().min(1, "nameRequired").max(120, "tooLong"),
  name_en: z.string().trim().max(120, "tooLong"),
  is_hidden: z.boolean(),
});

export type DistrictForm = z.infer<typeof districtFormSchema>;

export function districtToForm(district: AdminDistrict | undefined): DistrictForm {
  return { name_ar: district?.name_ar ?? "", name_en: district?.name_en ?? "", is_hidden: district ? !district.is_visible : false };
}

export function districtFormToInput(form: DistrictForm): AdminDistrictInput {
  return { name_ar: form.name_ar.trim(), name_en: form.name_en.trim() || null, is_visible: !form.is_hidden };
}
