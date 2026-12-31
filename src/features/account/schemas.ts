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

/** What the reset action accepts: only the contract's fields (ResetPasswordRequest). The email comes from the link. */
export const resetRequestSchema = z.object({ token: z.string().min(1), email: z.string().min(1), password: z.string().min(8) });

/** "Another district" in the district list: the name is typed instead (RegisterRequest.district_other). */
export const OTHER_DISTRICT = "other";

const phone = z
  .string()
  .trim()
  .max(20, "tooLong")
  .regex(/^\+?[\d\s-]*$/, "phoneInvalid");

/** The shop's fields (contract ShopInput), shared by the sign-up form and the trader application. */
const shopFields = {
  shop_name: z.string().trim().max(150, "tooLong"),
  governorate_id: z.string(),
  district: z.string(),
  district_other: z.string().trim().max(120, "tooLong"),
  address: z.string().trim().max(255, "tooLong"),
};
export type ShopValues = { phone: string } & { [K in keyof typeof shopFields]: string };

/** The shop's required fields, and the phone (a trader needs one to be reached). */
function checkShop(value: ShopValues, context: z.RefinementCtx) {
  const require = (path: keyof ShopValues, message: string) => {
    if (!value[path]) context.addIssue({ code: "custom", path: [path], message });
  };
  require("phone", "phoneRequired");
  require("shop_name", "shopRequired");
  require("governorate_id", "governorateRequired");
  if (value.governorate_id) require("district", "districtRequired");
  if (value.district === OTHER_DISTRICT) require("district_other", "districtOtherRequired");
  require("address", "addressRequired");
}

/** Shop fields into the multipart body (district_id, or district_other as text). */
function appendShop(data: FormData, input: ShopValues, crImage: File | null) {
  data.set("shop_name", input.shop_name.trim());
  data.set("governorate_id", input.governorate_id);
  if (input.district === OTHER_DISTRICT) data.set("district_other", input.district_other.trim());
  else data.set("district_id", input.district);
  data.set("address", input.address.trim());
  if (crImage) data.set("cr_image", crImage);
}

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
    phone,
    ...shopFields,
  })
  .superRefine((value, context) => {
    if (value.type === "trader") checkShop(value, context);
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
  if (input.type === "trader") appendShop(data, input, crImage);
  return data;
}

/**
 * A customer applies to become a trader, or a rejected trader applies again (POST
 * /me/trader-application). The phone is asked only when the account has none.
 */
export const traderApplicationSchema = z.object({ phone, ...shopFields }).superRefine(checkShop);
export type TraderApplicationInput = z.infer<typeof traderApplicationSchema>;

export function traderApplicationFormData(input: TraderApplicationInput, crImage: File | null, askPhone: boolean): FormData {
  const data = new FormData();
  if (askPhone) data.set("phone", input.phone.trim());
  appendShop(data, input, crImage);
  return data;
}

/** Ask for a missing product (POST /product-requests); the photo lives outside the form (a file). */
export const PRODUCT_REQUEST_MAX = 500;
export const productRequestSchema = (askPhone: boolean) =>
  z.object({
    description: z.string().trim().max(PRODUCT_REQUEST_MAX, "tooLong"),
    phone: askPhone ? phone.min(1, "phoneRequired") : z.string(),
  });
export type ProductRequestInput = z.infer<ReturnType<typeof productRequestSchema>>;

/** "My details" (PATCH /me): name, phone (optional, empty clears it) and the language of emails. */
export const profileSchema = z.object({
  name: z.string().trim().min(1, "nameRequired").max(120, "tooLong"),
  phone,
  locale: z.enum(["ar", "en"]),
});
export type ProfileInput = z.infer<typeof profileSchema>;

/** PUT /me/email, with the current password. */
export const emailSchema = z.object({
  email,
  current_password: z.string().min(1, "passwordRequired"),
});
export type EmailInput = z.infer<typeof emailSchema>;

/** PUT /me/password: the contract asks for 8 characters. */
export const passwordSchema = z
  .object({ current_password: z.string().min(1, "passwordRequired"), password: newPassword, confirm: z.string() })
  .refine((value) => value.password === value.confirm, { path: ["confirm"], message: "mismatch" });
export type PasswordInput = z.infer<typeof passwordSchema>;
