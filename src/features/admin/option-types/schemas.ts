import { z } from "zod";
import type { components } from "@/lib/api/schema";

type Schemas = components["schemas"];
export type AdminOptionType = Schemas["AdminOptionType"];
export type AdminOptionValue = Schemas["AdminOptionValue"];
export type OptionTypeInput = Schemas["AdminOptionTypeInput"];
export type OptionValueInput = Schemas["AdminOptionValueInput"];
export type OptionDisplay = NonNullable<OptionTypeInput["display"]>;

export const optionDisplays: readonly OptionDisplay[] = ["swatch", "button"];

const orNull = (value: string) => (value.trim() === "" ? null : value.trim());

/*
 * The type form and the value form (SRS §6.6). Limits are the backend's; messages are keys under
 * OptionTypes.form.error and OptionTypes.value.error. The server checks everything again and its
 * 422 shows under the field.
 */

export const typeFormSchema = z.object({
  name_ar: z.string().trim().min(1, "nameRequired").max(60, "tooLong"),
  name_en: z.string().trim().max(60, "tooLong"),
  display: z.enum(["swatch", "button"]),
});

export type TypeForm = z.infer<typeof typeFormSchema>;
export type TypeFormField = keyof TypeForm;

export const emptyTypeForm: TypeForm = { name_ar: "", name_en: "", display: "button" };

export function typeToForm(type: AdminOptionType): TypeForm {
  return { name_ar: type.name_ar ?? "", name_en: type.name_en ?? "", display: type.display ?? "button" };
}

export const isTypeFormField = (field: string): field is TypeFormField => Object.hasOwn(emptyTypeForm, field);

/** Form values to the request body, limited to `fields` (the changed ones on edit). */
export function typeFormToInput(form: TypeForm, fields: Iterable<TypeFormField>): OptionTypeInput {
  const all: Required<OptionTypeInput> = { name_ar: form.name_ar.trim(), name_en: orNull(form.name_en), display: form.display };
  const body: Record<string, unknown> = {};
  for (const field of fields) body[field] = all[field];
  return body as OptionTypeInput;
}

export const hexPattern = /^#[0-9A-Fa-f]{6}$/;

/** The value form. A colour is required only for a swatch type, so the schema depends on it. */
export function valueFormSchema(swatch: boolean) {
  return z.object({
    name_ar: z.string().trim().min(1, "nameRequired").max(60, "tooLong"),
    name_en: z.string().trim().max(60, "tooLong"),
    color_hex: swatch
      ? z.string().trim().min(1, "colorRequired").regex(hexPattern, "colorFormat")
      : z.union([z.literal(""), z.string().trim().regex(hexPattern, "colorFormat")]),
    is_hidden: z.boolean(),
  });
}

export type ValueForm = z.infer<ReturnType<typeof valueFormSchema>>;
export type ValueFormField = keyof ValueForm;

export const emptyValueForm: ValueForm = { name_ar: "", name_en: "", color_hex: "", is_hidden: false };

export function valueToForm(value: AdminOptionValue): ValueForm {
  return {
    name_ar: value.name_ar ?? "",
    name_en: value.name_en ?? "",
    color_hex: value.color_hex ?? "",
    is_hidden: value.is_hidden ?? false,
  };
}

export const isValueFormField = (field: string): field is ValueFormField => Object.hasOwn(emptyValueForm, field);

/**
 * Form values to the request body, limited to `fields`. A colour is sent upper case (the API's own
 * values are); an empty colour is left out for a swatch type, where the server never accepts null.
 */
export function valueFormToInput(form: ValueForm, fields: Iterable<ValueFormField>, swatch: boolean): OptionValueInput {
  const color = form.color_hex.trim().toUpperCase();
  const all: Required<OptionValueInput> = {
    name_ar: form.name_ar.trim(),
    name_en: orNull(form.name_en),
    color_hex: color === "" ? null : color,
    is_hidden: form.is_hidden,
  };
  const body: Record<string, unknown> = {};
  for (const field of fields) {
    if (field === "color_hex" && swatch && all.color_hex === null) continue;
    body[field] = all[field];
  }
  return body as OptionValueInput;
}

/** A type no product uses: none of its values is in a product. The server has the last word (409). */
export const typeUnused = (type: AdminOptionType) => type.values.every((value) => (value.products_count ?? 0) === 0);

/** One value as a chip in the type form: a saved value, or one queued on a new type (negative id). */
export type Chip = { id: number; name_ar: string; color_hex: string | null; is_hidden: boolean; products_count: number };

export const valueToChip = (value: AdminOptionValue): Chip => ({
  id: value.id,
  name_ar: value.name_ar ?? "",
  color_hex: value.color_hex ?? null,
  is_hidden: value.is_hidden ?? false,
  products_count: value.products_count ?? 0,
});

/** The same value name, as the server compares them (unique Arabic name within a type). */
export const sameValueName = (a: string, b: string) => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();
