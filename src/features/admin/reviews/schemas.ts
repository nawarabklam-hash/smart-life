import { z } from "zod";
import type { components } from "@/lib/api/schema";

type Schemas = components["schemas"];

/** TEMPORARY: `city`, `product_id` and `product` are BACKEND_REQUESTS.md, item 2, until openapi.yaml has them. */
type FromCustomer = { city?: string | null; product_id?: number | null };
/** Partial: an edit sends only the changed fields. */
export type ReviewInput = Partial<Schemas["AdminTestimonialInput"]> & FromCustomer;
export type AdminReview = Schemas["AdminTestimonial"] & FromCustomer & { product?: { id: number; name: string } | null };

/*
 * The review form (owner, 2026-12-30): a picture, a text, or both. Messages are keys under
 * Reviews.form.error; the server checks everything again and its 422 shows under the field.
 */
export const reviewFormSchema = z
  .object({
    name: z.string().trim().max(60, "nameTooLong"),
    city: z.string().trim().max(60, "cityTooLong"),
    /** The product the customer bought, "" for none. */
    product_id: z.string(),
    text: z.string().trim().max(600, "textTooLong"),
    image_path: z.string(),
    is_active: z.boolean(),
  })
  .superRefine((value, context) => {
    if (!value.text && !value.image_path) context.addIssue({ code: "custom", path: ["text"], message: "empty" });
  });

export type ReviewForm = z.infer<typeof reviewFormSchema>;
export type ReviewFormField = keyof ReviewForm;

export const emptyReviewForm: ReviewForm = { name: "", city: "", product_id: "", text: "", image_path: "", is_active: true };

export const reviewToForm = (review: AdminReview): ReviewForm => ({
  name: review.name ?? "",
  city: review.city ?? "",
  product_id: review.product ? String(review.product.id) : "",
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
    city: form.city.trim() || null,
    product_id: form.product_id ? Number(form.product_id) : null,
    text: form.text.trim() || null,
    image_path: form.image_path || null,
    is_active: form.is_active,
  };
  return Object.fromEntries(fields.map((field) => [field, all[field]]));
}

export const reviewsHref = "/admin/content/reviews";
export const reviewHref = (id: number) => `${reviewsHref}/${id}`;
