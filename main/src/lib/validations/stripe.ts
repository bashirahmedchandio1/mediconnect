import { z } from "zod";

export const CreateCheckoutSessionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("subscription"),
    priceId: z.string().min(1, "Price ID required"),
  }),
  z.object({
    type: z.literal("consultation"),
    appointmentId: z.string().min(1, "Appointment ID required"),
  }),
]);

export const CreatePortalSessionSchema = z.object({
  // No body required — doctor identity comes from session
}).optional();

export const RefundRequestSchema = z.object({
  reason: z.enum(["doctor_cancelled", "patient_cancelled", "admin_override"]),
});

export type CreateCheckoutSessionInput = z.infer<typeof CreateCheckoutSessionSchema>;
export type RefundRequestInput = z.infer<typeof RefundRequestSchema>;
