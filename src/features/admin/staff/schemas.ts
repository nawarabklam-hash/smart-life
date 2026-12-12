import { z } from "zod";
import type { components } from "@/lib/api/schema";

export type StaffMember = components["schemas"]["StaffMember"];

/** The new-staff form (POST /admin/staff). Messages are keys under Staff.form; the server checks again. */
export const staffFormSchema = z.object({
  name: z.string().trim().min(1, "nameRequired").max(120, "tooLong"),
  email: z.string().trim().min(1, "emailRequired").max(190, "tooLong").pipe(z.email("emailInvalid")),
});
export type StaffForm = z.infer<typeof staffFormSchema>;
