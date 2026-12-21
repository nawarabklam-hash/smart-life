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
  // REQ13 4: a unit makes the values numbers; it never starts with a digit or a space.
  unit: z.union([z.literal(""), z.string().max(20, "tooLong").regex(/^[^\d\s]/, "unitStart")]),
  unit_en: z.union([z.literal(""), z.string().max(20, "tooLong").regex(/^[^\d\s]/, "unitStart")]),
  unit_spaced: z.boolean(),
  display: z.enum(["swatch", "button"]),
  // REQ14 5: picking one of its values changes the product's pictures (colours: yes by default).
  has_images: z.boolean(),
});

export type TypeForm = z.infer<typeof typeFormSchema>;
export type TypeFormField = keyof TypeForm;

export const emptyTypeForm: TypeForm = { name_ar: "", name_en: "", unit: "", unit_en: "", unit_spaced: false, display: "button", has_images: false };

export function typeToForm(type: AdminOptionType): TypeForm {
  return {
    name_ar: type.name_ar ?? "",
    name_en: type.name_en ?? "",
    unit: type.unit ?? "",
    unit_en: type.unit_en ?? "",
    unit_spaced: type.unit_spaced ?? false,
    display: type.display ?? "button",
    has_images: type.has_images ?? false,
  };
}

export const isTypeFormField = (field: string): field is TypeFormField => Object.hasOwn(emptyTypeForm, field);

/** Form values to the request body, limited to `fields` (the changed ones on edit). */
export function typeFormToInput(form: TypeForm, fields: Iterable<TypeFormField>): OptionTypeInput {
  const all: Required<OptionTypeInput> = {
    name_ar: form.name_ar.trim(),
    name_en: orNull(form.name_en),
    unit: orNull(form.unit),
    unit_en: orNull(form.unit_en),
    unit_spaced: form.unit_spaced,
    display: form.display,
    has_images: form.has_images,
  };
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
export type Chip = {
  id: number;
  name_ar: string;
  /** The server's display text (number with its unit, REQ13 4); a queued chip shows its name. */
  label: string;
  needs_fix: boolean;
  color_hex: string | null;
  is_hidden: boolean;
  products_count: number;
};

export const valueToChip = (value: AdminOptionValue): Chip => ({
  id: value.id,
  name_ar: value.name_ar ?? "",
  label: value.label || (value.name_ar ?? ""),
  needs_fix: value.needs_fix,
  color_hex: value.color_hex ?? null,
  is_hidden: value.is_hidden ?? false,
  products_count: value.products_count ?? 0,
});

/** The same value name, as the server compares them (unique Arabic name within a type). */
export const sameValueName = (a: string, b: string) => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();
