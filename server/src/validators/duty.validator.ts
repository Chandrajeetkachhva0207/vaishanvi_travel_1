import { z } from "zod";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^\d{2}:\d{2}$/;

const mobileSchema = z
  .string()
  .trim()
  .refine(
    (val) => /^\+?[\d\s-]{10,15}$/.test(val) && val.replace(/\D/g, "").length >= 10,
    "Enter a valid passenger mobile number (10–15 digits).",
  );

export const dutyWriteSchema = z
  .object({
    id: z.string().trim().min(3, "Duty ID is required.").max(40),
    customerId: z.string().trim().max(40).nullable().optional(),
    company: z.string().trim().min(1, "Company name is required.").max(180),
    passenger: z.string().trim().min(1, "Passenger name is required.").max(120),
    mobile: mobileSchema,
    driverId: z.string().trim().min(1, "Driver is required.").max(40),
    vehicleId: z.string().trim().min(1, "Vehicle is required.").max(40),
    reportingDate: z.string().regex(dateRegex, "Invalid reporting date (YYYY-MM-DD)."),
    reportingTime: z.string().regex(timeRegex, "Invalid reporting time (HH:MM)."),
    startDate: z.string().regex(dateRegex, "Invalid start date (YYYY-MM-DD)."),
    endDate: z.string().regex(dateRegex, "Invalid end date (YYYY-MM-DD)."),
    pickup: z.string().trim().min(1, "Pickup location is required.").max(255),
    destination: z.string().trim().min(1, "Destination is required.").max(255),
    route: z.string().trim().max(500).optional().default(""),
    instructions: z.string().trim().max(2000).optional().default(""),
  })
  .refine((d) => d.endDate >= d.startDate, {
    message: "End date cannot be before start date.",
    path: ["endDate"],
  })
  .refine((d) => d.reportingDate <= d.endDate, {
    message: "Reporting date cannot be after the end date.",
    path: ["reportingDate"],
  });

export const odometerSchema = z.object({
  km: z.coerce.number().finite().min(0, "Enter a valid non-negative odometer reading."),
});

export const fuelSchema = z.object({
  litres: z.coerce.number().finite().positive("Fuel quantity must be greater than 0."),
  amount: z.coerce.number().finite().positive("Fuel amount must be greater than 0."),
  date: z.string().trim().min(1, "Fuel date and time is required.").max(30),
  station: z.string().trim().max(160).optional().default(""),
  receipt: z.string().trim().max(1000).optional().default(""),
});

export const expenseSchema = z.object({
  kind: z.enum(["Parking", "Toll", "Other"]),
  amount: z.coerce.number().finite().positive("Expense amount must be greater than 0."),
  description: z.string().trim().min(1, "Description is required.").max(255),
  receipt: z.string().trim().max(1000).optional().default(""),
});

export const signatureSchema = z.object({
  image: z
    .string()
    .trim()
    .refine(
      (val) => val.startsWith("data:image/png;base64,") && val.length <= 700_000,
      "Valid PNG signature image data is required.",
    ),
  signerName: z.string().trim().max(120).optional(),
});

export type DutyWriteInput = z.infer<typeof dutyWriteSchema>;
export type FuelInput = z.infer<typeof fuelSchema>;
export type ExpenseInput = z.infer<typeof expenseSchema>;
export type SignatureInput = z.infer<typeof signatureSchema>;
