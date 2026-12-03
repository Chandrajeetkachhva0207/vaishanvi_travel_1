export type Status = "upcoming" | "ongoing" | "completed" | "cancelled";
export type Driver = {
  id: string;
  name: string;
  mobile: string;
  email: string;
  license: string;
  active: boolean;
};
export type Vehicle = {
  id: string;
  name: string;
  registration: string;
  category: string;
  fuel: string;
  seats: number;
  active: boolean;
};
export type Customer = {
  id: string;
  name: string;
  contact: string;
  mobile: string;
  email: string;
  address: string;
};
export type Fuel = {
  id: string;
  litres: number;
  amount: number;
  date: string;
  receipt: string;
  station: string;
};
export type Expense = {
  id: string;
  kind: "Parking" | "Toll" | "Other";
  amount: number;
  description: string;
  receipt: string;
};
export type Duty = {
  id: string;
  customerId?: string | null;
  company: string;
  passenger: string;
  mobile: string;
  driverId: string;
  vehicleId: string;
  reportingDate: string;
  reportingTime: string;
  startDate: string;
  endDate: string;
  pickup: string;
  destination: string;
  route: string;
  instructions: string;
  status: Status;
  startKm: number | null;
  endKm: number | null;
  startedAt: string;
  endedAt: string;
  signature: string;
  signedAt: string;
  slipNumber?: string;
  fuel: Fuel[];
  expenses: Expense[];
};
export const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
export const shortDate = (value: string) =>
  value
    ? new Date(value + (value.length === 10 ? "T12:00:00" : "")).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      })
    : "—";
export const reportingDate = (value: string) =>
  value
    ? new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";
export const assignedDuties = (duties: Duty[], driverId: string) =>
  duties.filter((d) => d.driverId === driverId && d.status !== "cancelled");
export const expenseTotals = (duty: Duty) => {
  const fuel = duty.fuel.reduce((n, f) => n + f.amount, 0);
  const parking = duty.expenses
    .filter((e) => e.kind === "Parking")
    .reduce((n, e) => n + e.amount, 0);
  const toll = duty.expenses.filter((e) => e.kind === "Toll").reduce((n, e) => n + e.amount, 0);
  const other = duty.expenses.filter((e) => e.kind === "Other").reduce((n, e) => n + e.amount, 0);
  return { fuel, parking, toll, other, total: fuel + parking + toll + other };
};
export const distance = (duty: Duty) =>
  duty.startKm === null || duty.endKm === null ? null : duty.endKm - duty.startKm;
export function validateDuty(
  d: Pick<
    Duty,
    | "id"
    | "company"
    | "passenger"
    | "mobile"
    | "driverId"
    | "vehicleId"
    | "reportingDate"
    | "reportingTime"
    | "startDate"
    | "endDate"
    | "pickup"
    | "destination"
  >,
): string {
  if (
    [
      d.id,
      d.company,
      d.passenger,
      d.driverId,
      d.vehicleId,
      d.reportingDate,
      d.reportingTime,
      d.startDate,
      d.endDate,
      d.pickup,
      d.destination,
    ].some((v) => !v.trim())
  )
    return "Please complete all required fields.";
  if (!/^\+?[\d\s-]{10,15}$/.test(d.mobile) || d.mobile.replace(/\D/g, "").length < 10)
    return "Enter a valid passenger mobile number (10–15 digits).";
  if (d.endDate < d.startDate) return "End date cannot be before start date.";
  if (d.reportingDate > d.endDate) return "Reporting date cannot be after the end date.";
  return "";
}
export function startDuty(d: Duty, km: number, now = new Date().toISOString()): Duty {
  if (d.status !== "upcoming") throw new Error("Only upcoming duties can be started.");
  if (!Number.isFinite(km) || km < 0) throw new Error("Enter a valid starting odometer reading.");
  return { ...d, status: "ongoing", startKm: km, startedAt: now };
}
export function stopDuty(d: Duty, km: number, now = new Date().toISOString()): Duty {
  if (d.status !== "ongoing" || d.endedAt)
    throw new Error("Only an active ongoing duty can be stopped.");
  if (!Number.isFinite(km) || d.startKm === null || km < d.startKm)
    throw new Error("Ending odometer must be at least the starting reading.");
  return { ...d, endKm: km, endedAt: now };
}
export function completeDuty(d: Duty): Duty {
  if (d.status !== "ongoing" || !d.endedAt || !d.signature)
    throw new Error("Stop the duty and save the customer signature before completing it.");
  return { ...d, status: "completed" };
}
export function duration(d: Duty, now: number) {
  if (!d.startedAt) return "Not started";
  const minutes = Math.max(
    0,
    Math.floor(
      ((d.endedAt ? new Date(d.endedAt).getTime() : now) - new Date(d.startedAt).getTime()) / 60000,
    ),
  );
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
export const appHead = (title: string, description: string) => ({
  meta: [
    { title: `${title} | Vaishnavi Travels` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} | Vaishnavi Travels` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
