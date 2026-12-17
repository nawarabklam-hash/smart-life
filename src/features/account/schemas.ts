import { z } from "zod";

/**
 * Store sign-in and sign-up forms (openapi: LoginRequest, RegisterRequest, ResetPasswordRequest).
 * Error texts are keys under "Auth.errors" in messages/*.json, translated by the forms. The server
 * checks everything again and its messages are shown as they come.
 */
const email = z.string().trim().min(1, "emailRequired").max(190, "tooLong").pipe(z.email("emailInvalid"));
/** The contract's only password rule: at least 8 characters. */
const newPassword = z.string().min(8, "passwordMin");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "passwordRequired"),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const forgotSchema = z.object({ email });
export type ForgotInput = z.infer<typeof forgotSchema>;

export const resetSchema = z.object({ password: newPassword, confirm: z.string() }).refine((value) => value.password === value.confirm, {
  path: ["confirm"],
  message: "mismatch",
});
export type ResetInput = z.infer<typeof resetSchema>;

/** "Another district" in the district list: the name is typed instead (RegisterRequest.district_other). */
export const OTHER_DISTRICT = "other";

/**
 * One form for both account types (owner, 2026-12-17). A customer needs name, email and password,
 * the phone is optional. A trader adds a phone (required), the shop, governorate, district and
 * address; the commercial register photo stays optional (contract RegisterRequest).
 */
export const registerSchema = z
  .object({
    type: z.enum(["customer", "trader"]),
    name: z.string().trim().min(1, "nameRequired").max(120, "tooLong"),
    email,
    password: newPassword,
    phone: z
      .string()
      .trim()
      .max(20, "tooLong")
      .regex(/^\+?[\d\s-]*$/, "phoneInvalid"),
    shop_name: z.string().trim().max(150, "tooLong"),
    governorate_id: z.string(),
    district: z.string(),
    district_other: z.string().trim().max(120, "tooLong"),
    address: z.string().trim().max(255, "tooLong"),
  })
  .superRefine((value, context) => {
    if (value.type !== "trader") return;
    const require = (path: keyof typeof value, message: string) => {
      if (!value[path]) context.addIssue({ code: "custom", path: [path], message });
    };
    require("phone", "phoneRequired");
    require("shop_name", "shopRequired");
    require("governorate_id", "governorateRequired");
    if (value.governorate_id) require("district", "districtRequired");
    if (value.district === OTHER_DISTRICT) require("district_other", "districtOtherRequired");
    require("address", "addressRequired");
  });
export type RegisterInput = z.infer<typeof registerSchema>;

export const emptyRegister: RegisterInput = {
  type: "customer",
  name: "",
  email: "",
  password: "",
  phone: "",
  shop_name: "",
  governorate_id: "",
  district: "",
  district_other: "",
  address: "",
};

/**
 * The multipart body for POST /auth/register: only the fields of the chosen type, and the photo
 * when one was picked. Built in the browser, so the server action receives one FormData.
 */
export function registerFormData(input: RegisterInput, locale: string, crImage: File | null): FormData {
  const data = new FormData();
  data.set("type", input.type);
  data.set("name", input.name.trim());
  data.set("email", input.email.trim());
  data.set("password", input.password);
  data.set("locale", locale);
  if (input.phone.trim()) data.set("phone", input.phone.trim());
  if (input.type === "trader") {
    data.set("shop_name", input.shop_name.trim());
    data.set("governorate_id", input.governorate_id);
    if (input.district === OTHER_DISTRICT) data.set("district_other", input.district_other.trim());
    else data.set("district_id", input.district);
    data.set("address", input.address.trim());
    if (crImage) data.set("cr_image", crImage);
  }
  return data;
}
