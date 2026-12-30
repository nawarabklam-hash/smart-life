import { z } from "zod";
import type { components } from "@/lib/api/schema";

/** TEMPORARY: BACKEND_REQUESTS.md, item 4, until openapi.yaml has them (then the generated types). */
export type ReviewInput = {
  name?: string | null;
  text?: string | null;
  image_path?: string | null;
  is_active?: boolean;
};
export type AdminReview = Required<ReviewInput> & { id: number; sort: number; image: components["schemas"]["Image"] | null };

/*
 * The review form (owner, 2026-12-30): a picture, a text, or both. Messages are keys under
 * Reviews.form.error; the server checks everything again and its 422 shows under the field.
 */
export const reviewFormSchema = z
  .object({
    name: z.string().trim().max(60, "nameTooLong"),
    text: z.string().trim().max(600, "textTooLong"),
    image_path: z.string(),
    is_active: z.boolean(),
  })
  .superRefine((value, context) => {
    if (!value.text && !value.image_path) context.addIssue({ code: "custom", path: ["text"], message: "empty" });
  });

export type ReviewForm = z.infer<typeof reviewFormSchema>;
export type ReviewFormField = keyof ReviewForm;

export const emptyReviewForm: ReviewForm = { name: "", text: "", image_path: "", is_active: true };

export const reviewToForm = (review: AdminReview): ReviewForm => ({
  name: review.name ?? "",
  text: review.text ?? "",
  image_path: review.image_path ?? "",
  is_active: review.is_active,
});

/** Form field and API field have the same names: a 422 lands under the field it names. */
export const isReviewFormField = (field: string): field is ReviewFormField => Object.hasOwn(emptyReviewForm, field);

/** Form values to the request body, limited to `fields` (the changed ones on edit). Empty is null. */
export function formToInput(form: ReviewForm, fields: ReviewFormField[]): ReviewInput {
  const all: Required<ReviewInput> = {
    name: form.name.trim() || null,
    text: form.text.trim() || null,
    image_path: form.image_path || null,
    is_active: form.is_active,
  };
  return Object.fromEntries(fields.map((field) => [field, all[field]]));
}

export const reviewsHref = "/admin/content/reviews";
export const reviewHref = (id: number) => `${reviewsHref}/${id}`;
