import { z } from "zod";

const mobileSchema = z
  .string()
  .trim()
  .refine(
    (val) => /^\+?[\d\s-]{10,15}$/.test(val) && val.replace(/\D/g, "").length >= 10,
    "Enter a valid mobile number (10–15 digits).",
  );

const optionalEmailSchema = z
  .string()
  .trim()
  .max(191)
  .refine(
    (val) => val === "" || z.string().email().safeParse(val).success,
    "Enter a valid email address.",
  )
  .optional()
  .default("");

export const driverSchema = z.object({
  name: z.string().trim().min(2, "Driver name is required.").max(120),
  mobile: mobileSchema,
  email: optionalEmailSchema,
  license: z.string().trim().min(4, "Driving licence number is required.").max(64),
  active: z.boolean().default(true),
});

export const vehicleSchema = z.object({
  name: z.string().trim().min(2, "Vehicle model is required.").max(120),
  registration: z
    .string()
    .trim()
    .min(4, "Registration number is required.")
    .max(40)
    .transform((v) => v.toUpperCase()),
  category: z.string().trim().min(2, "Category is required.").max(40),
  fuel: z.string().trim().min(2, "Fuel type is required.").max(40),
  seats: z.coerce
    .number()
    .int("Seating capacity must be a whole number.")
    .min(1, "Seating capacity must be at least 1.")
    .max(100),
  active: z.boolean().default(true),
});

export const customerSchema = z.object({
  name: z.string().trim().min(2, "Company name is required.").max(180),
  contact: z.string().trim().min(2, "Contact person is required.").max(120),
  mobile: mobileSchema,
  email: optionalEmailSchema,
  address: z.string().trim().max(255).optional().default(""),
});

export type DriverInput = z.infer<typeof driverSchema>;
export type VehicleInput = z.infer<typeof vehicleSchema>;
export type CustomerInput = z.infer<typeof customerSchema>;
