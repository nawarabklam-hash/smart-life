import { z } from "zod";

/** Cancelling an order (contract cancelMyOrder): the reason is required, 1 to 1000 characters. */
export const cancelSchema = z.object({
  reason: z.string().trim().min(1, "reasonRequired").max(1000, "reasonTooLong"),
});

export type CancelValues = z.infer<typeof cancelSchema>;
