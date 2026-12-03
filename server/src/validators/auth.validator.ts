import { z } from "zod";

const mobileSchema = z
  .string()
  .trim()
  .refine(
    (val) => /^\+?[\d\s-]{10,15}$/.test(val) && val.replace(/\D/g, "").length >= 10,
    "Enter a valid 10–15 digit mobile number.",
  );

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(120),
  email: z.string().trim().email("Enter a valid email address.").max(191).toLowerCase(),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters.")
    .max(100, "Password is too long."),
  mobile: mobileSchema,
  license: z.string().trim().min(4, "Driving licence number is required.").max(64),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
  password: z.string().min(1, "Password is required."),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
