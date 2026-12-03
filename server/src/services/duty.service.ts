import crypto from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { execute, query, withTransaction } from "../db/pool.js";
import type { AuthUser } from "../middleware/auth.js";
import { ApiError } from "../middleware/errorHandler.js";
import { fromMySqlDateTime, toDateOnly } from "../utils/dates.js";
import type {
  DutyWriteInput,
  ExpenseInput,
  FuelInput,
  SignatureInput,
} from "../validators/duty.validator.js";

export type DutyStatus = "upcoming" | "ongoing" | "completed" | "cancelled";

export interface FuelRecord {
  id: string;
  litres: number;
  amount: number;
  date: string;
  receipt: string;
  station: string;
}

export interface ExpenseRecord {
  id: string;
  kind: "Parking" | "Toll" | "Other";
  amount: number;
  description: string;
  receipt: string;
}

export interface DutyRecord {
  id: string;
  customerId: string | null;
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
  status: DutyStatus;
  startKm: number | null;
  endKm: number | null;
  startedAt: string;
  endedAt: string;
  signature: string;
  signedAt: string;
  slipNumber: string;
  fuel: FuelRecord[];
  expenses: ExpenseRecord[];
}

interface DutyRow extends RowDataPacket {
  id: string;
  customer_id: string | null;
  company_name: string;
  passenger_name: string;
  passenger_mobile: string;
  driver_id: string | null;
  vehicle_id: string | null;
  reporting_date: string;
  reporting_time: string;
  start_date: string;
  end_date: string;
  pickup_location: string;
  destination: string;
  route_summary: string;
  special_instructions: string | null;
  status: DutyStatus;
  start_km: string | number | null;
  end_km: string | number | null;
  actual_start_at: string | null;
  actual_end_at: string | null;
  signature_data: string | null;
  signed_at: string | null;
  slip_number: string | null;
}

interface FuelRow extends RowDataPacket {
  id: string;
  duty_id: string;
  litres: string | number;
  amount: string | number;
  fueled_at: string;
  station_name: string | null;
  receipt_url: string | null;
}

interface ExpenseRow extends RowDataPacket {
  id: string;
  duty_id: string;
  kind: "Parking" | "Toll" | "Other";
  amount: string | number;
  description: string;
  receipt_url: string | null;
}

interface ActiveCheckRow extends RowDataPacket {
  id: string;
  is_active: number | boolean;
}

interface CustomerLookupRow extends RowDataPacket {
  id: string;
}

async function hydrateDuties(rows: DutyRow[]): Promise<DutyRecord[]> {
  if (rows.length === 0) return [];

  const dutyIds = rows.map((r) => r.id);
  const placeholders = dutyIds.map(() => "?").join(",");

  const [fuelRows, expenseRows] = await Promise.all([
    query<FuelRow[]>(
      `SELECT id, duty_id, litres, amount, fueled_at, station_name, receipt_url
       FROM fuel_transactions
       WHERE duty_id IN (${placeholders})
       ORDER BY created_at ASC`,
      dutyIds,
    ),
    query<ExpenseRow[]>(
      `SELECT id, duty_id, kind, amount, description, receipt_url
       FROM duty_expenses
       WHERE duty_id IN (${placeholders})
       ORDER BY created_at ASC`,
      dutyIds,
    ),
  ]);

  const fuelByDuty = new Map<string, FuelRecord[]>();
  for (const f of fuelRows) {
    const list = fuelByDuty.get(f.duty_id) ?? [];
    list.push({
      id: f.id,
      litres: Number(f.litres),
      amount: Number(f.amount),
      date: f.fueled_at,
      station: f.station_name ?? "",
      receipt: f.receipt_url ?? "",
    });
    fuelByDuty.set(f.duty_id, list);
  }

  const expensesByDuty = new Map<string, ExpenseRecord[]>();
  for (const e of expenseRows) {
    const list = expensesByDuty.get(e.duty_id) ?? [];
    list.push({
      id: e.id,
      kind: e.kind,
      amount: Number(e.amount),
      description: e.description,
      receipt: e.receipt_url ?? "",
    });
    expensesByDuty.set(e.duty_id, list);
  }

  return rows.map((r) => ({
    id: r.id,
    customerId: r.customer_id ?? null,
    company: r.company_name,
    passenger: r.passenger_name,
    mobile: r.passenger_mobile,
    driverId: r.driver_id ?? "",
    vehicleId: r.vehicle_id ?? "",
    reportingDate: toDateOnly(r.reporting_date),
    reportingTime: r.reporting_time,
    startDate: toDateOnly(r.start_date),
    endDate: toDateOnly(r.end_date),
    pickup: r.pickup_location,
    destination: r.destination,
    route: r.route_summary,
    instructions: r.special_instructions ?? "",
    status: r.status,
    startKm: r.start_km === null ? null : Number(r.start_km),
    endKm: r.end_km === null ? null : Number(r.end_km),
    startedAt: fromMySqlDateTime(r.actual_start_at),
    endedAt: fromMySqlDateTime(r.actual_end_at),
    signature: r.signature_data ?? "",
    signedAt: fromMySqlDateTime(r.signed_at),
    slipNumber: r.slip_number ?? "",
    fuel: fuelByDuty.get(r.id) ?? [],
    expenses: expensesByDuty.get(r.id) ?? [],
  }));
}

const DUTY_BASE_SELECT = `
  SELECT d.*,
         cs.image_data AS signature_data,
         cs.signed_at AS signed_at,
         ds.slip_number AS slip_number
  FROM duties d
  LEFT JOIN customer_signatures cs ON cs.duty_id = d.id
  LEFT JOIN duty_slips ds ON ds.duty_id = d.id
`;

export async function listDuties(user: AuthUser): Promise<DutyRecord[]> {
  if (user.role === "driver") {
    if (!user.driverId) return [];
    const rows = await query<DutyRow[]>(
      `${DUTY_BASE_SELECT}
       WHERE d.driver_id = ? AND d.status <> 'cancelled'
       ORDER BY d.start_date DESC, d.created_at DESC`,
      [user.driverId],
    );
    return hydrateDuties(rows);
  }

  const rows = await query<DutyRow[]>(
    `${DUTY_BASE_SELECT}
     ORDER BY d.start_date DESC, d.created_at DESC`,
  );
  return hydrateDuties(rows);
}

export async function getDutyById(id: string, user: AuthUser): Promise<DutyRecord> {
  const rows = await query<DutyRow[]>(
    `${DUTY_BASE_SELECT}
     WHERE d.id = ?
     LIMIT 1`,
    [id],
  );
  const row = rows[0];
  if (!row) {
    throw new ApiError(404, "Duty not found.");
  }
  if (user.role === "driver" && row.driver_id !== user.driverId) {
    throw new ApiError(403, "This duty is not assigned to your driver account.");
  }
  const [hydrated] = await hydrateDuties([row]);
  if (!hydrated) {
    throw new ApiError(404, "Duty not found.");
  }
  return hydrated;
}

export async function getNextDutyCode(): Promise<string> {
  const year = new Date().getFullYear();
  const rows = await query<RowDataPacket[]>("SELECT id FROM duties");
  const maxSeq = rows.reduce((max, r) => {
    const tail = String(r.id).split("-").at(-1);
    const num = Number(tail);
    return Number.isFinite(num) ? Math.max(max, num) : max;
  }, 111);
  return `VT-${year}-${String(maxSeq + 1).padStart(4, "0")}`;
}

async function assertActiveDriverAndVehicle(driverId: string, vehicleId: string) {
  const [drivers, vehicles] = await Promise.all([
    query<ActiveCheckRow[]>("SELECT id, is_active FROM drivers WHERE id = ? LIMIT 1", [driverId]),
    query<ActiveCheckRow[]>("SELECT id, is_active FROM vehicles WHERE id = ? LIMIT 1", [vehicleId]),
  ]);

  if (!drivers[0] || !drivers[0].is_active) {
    throw new ApiError(400, "Select an active driver.");
  }
  if (!vehicles[0] || !vehicles[0].is_active) {
    throw new ApiError(400, "Select an active vehicle.");
  }
}

async function resolveCustomerId(
  explicitId: string | null | undefined,
  companyName: string,
): Promise<string | null> {
  if (explicitId) {
    const rows = await query<CustomerLookupRow[]>("SELECT id FROM customers WHERE id = ? LIMIT 1", [
      explicitId,
    ]);
    if (rows[0]) return rows[0].id;
  }
  const byName = await query<CustomerLookupRow[]>(
    "SELECT id FROM customers WHERE LOWER(company_name) = LOWER(?) LIMIT 1",
    [companyName],
  );
  return byName[0]?.id ?? null;
}

export async function createDuty(input: DutyWriteInput, user: AuthUser): Promise<DutyRecord> {
  const existing = await query<RowDataPacket[]>("SELECT id FROM duties WHERE id = ? LIMIT 1", [
    input.id,
  ]);
  if (existing.length > 0) {
    throw new ApiError(409, "A duty with this ID already exists.");
  }

  await assertActiveDriverAndVehicle(input.driverId, input.vehicleId);
  const customerId = await resolveCustomerId(input.customerId, input.company);
  const routeSummary = input.route.trim() || `${input.pickup} → ${input.destination}`;

  await execute(
    `INSERT INTO duties (
      id, customer_id, company_name, passenger_name, passenger_mobile,
      driver_id, vehicle_id, reporting_date, reporting_time, start_date, end_date,
      pickup_location, destination, route_summary, special_instructions, status, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'upcoming', ?)`,
    [
      input.id,
      customerId,
      input.company,
      input.passenger,
      input.mobile,
      input.driverId,
      input.vehicleId,
      input.reportingDate,
      input.reportingTime,
      input.startDate,
      input.endDate,
      input.pickup,
      input.destination,
      routeSummary,
      input.instructions || null,
      user.id,
    ],
  );

  return getDutyById(input.id, user);
}

export async function updateDuty(
  id: string,
  input: DutyWriteInput,
  user: AuthUser,
): Promise<DutyRecord> {
  const rows = await query<DutyRow[]>("SELECT status FROM duties WHERE id = ? LIMIT 1", [id]);
  if (!rows[0]) {
    throw new ApiError(404, "Duty not found.");
  }
  if (rows[0].status !== "upcoming") {
    throw new ApiError(400, "Only upcoming duties can be edited.");
  }

  await assertActiveDriverAndVehicle(input.driverId, input.vehicleId);
  const customerId = await resolveCustomerId(input.customerId, input.company);
  const routeSummary = input.route.trim() || `${input.pickup} → ${input.destination}`;

  await execute(
    `UPDATE duties
     SET customer_id = ?, company_name = ?, passenger_name = ?, passenger_mobile = ?,
         driver_id = ?, vehicle_id = ?, reporting_date = ?, reporting_time = ?,
         start_date = ?, end_date = ?, pickup_location = ?, destination = ?,
         route_summary = ?, special_instructions = ?
     WHERE id = ?`,
    [
      customerId,
      input.company,
      input.passenger,
      input.mobile,
      input.driverId,
      input.vehicleId,
      input.reportingDate,
      input.reportingTime,
      input.startDate,
      input.endDate,
      input.pickup,
      input.destination,
      routeSummary,
      input.instructions || null,
      id,
    ],
  );

  return getDutyById(id, user);
}

export async function cancelDuty(id: string, user: AuthUser): Promise<DutyRecord> {
  const rows = await query<DutyRow[]>("SELECT status FROM duties WHERE id = ? LIMIT 1", [id]);
  if (!rows[0]) {
    throw new ApiError(404, "Duty not found.");
  }
  if (rows[0].status !== "upcoming") {
    throw new ApiError(400, "Only upcoming duties can be cancelled.");
  }
  await execute("UPDATE duties SET status = 'cancelled' WHERE id = ?", [id]);
  return getDutyById(id, user);
}

export async function deleteDuty(id: string): Promise<void> {
  const rows = await query<DutyRow[]>("SELECT status FROM duties WHERE id = ? LIMIT 1", [id]);
  if (!rows[0]) {
    throw new ApiError(404, "Duty not found.");
  }
  if (rows[0].status !== "upcoming" && rows[0].status !== "cancelled") {
    throw new ApiError(400, "Only upcoming or cancelled duties can be deleted.");
  }
  await execute("DELETE FROM duties WHERE id = ?", [id]);
}

function assertDutyOwnership(row: DutyRow, user: AuthUser) {
  if (user.role === "driver" && row.driver_id !== user.driverId) {
    throw new ApiError(403, "This duty is not assigned to your driver account.");
  }
}

export async function startDutyWorkflow(
  id: string,
  km: number,
  user: AuthUser,
): Promise<DutyRecord> {
  await withTransaction(async (conn) => {
    const [rows] = await conn.query<DutyRow[]>("SELECT * FROM duties WHERE id = ? FOR UPDATE", [
      id,
    ]);
    const duty = rows[0];
    if (!duty) throw new ApiError(404, "Duty not found.");
    assertDutyOwnership(duty, user);

    if (duty.status !== "upcoming") {
      throw new ApiError(400, "Only upcoming duties can be started.");
    }
    if (!Number.isFinite(km) || km < 0) {
      throw new ApiError(400, "Enter a valid starting odometer reading.");
    }

    await conn.execute(
      "UPDATE duties SET status = 'ongoing', start_km = ?, actual_start_at = UTC_TIMESTAMP() WHERE id = ?",
      [km, id],
    );
  });

  return getDutyById(id, user);
}

export async function stopDutyWorkflow(
  id: string,
  km: number,
  user: AuthUser,
): Promise<DutyRecord> {
  await withTransaction(async (conn) => {
    const [rows] = await conn.query<DutyRow[]>("SELECT * FROM duties WHERE id = ? FOR UPDATE", [
      id,
    ]);
    const duty = rows[0];
    if (!duty) throw new ApiError(404, "Duty not found.");
    assertDutyOwnership(duty, user);

    if (duty.status !== "ongoing" || duty.actual_end_at !== null) {
      throw new ApiError(400, "Only an active ongoing duty can be stopped.");
    }

    const startKm = duty.start_km === null ? null : Number(duty.start_km);
    if (!Number.isFinite(km) || startKm === null || km < startKm) {
      throw new ApiError(400, "Ending odometer must be at least the starting reading.");
    }

    await conn.execute(
      "UPDATE duties SET end_km = ?, actual_end_at = UTC_TIMESTAMP() WHERE id = ?",
      [km, id],
    );
  });

  return getDutyById(id, user);
}

export async function addFuelTransaction(
  dutyId: string,
  input: FuelInput,
  user: AuthUser,
): Promise<DutyRecord> {
  const rows = await query<DutyRow[]>("SELECT * FROM duties WHERE id = ? LIMIT 1", [dutyId]);
  const duty = rows[0];
  if (!duty) throw new ApiError(404, "Duty not found.");
  assertDutyOwnership(duty, user);
  if (duty.status !== "ongoing") {
    throw new ApiError(400, "Fuel transactions can only be added to ongoing duties.");
  }

  const id = crypto.randomUUID();
  await execute(
    `INSERT INTO fuel_transactions (id, duty_id, vehicle_id, litres, amount, fueled_at, station_name, receipt_url, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      dutyId,
      duty.vehicle_id,
      input.litres,
      input.amount,
      input.date,
      input.station || null,
      input.receipt || null,
      user.id,
    ],
  );

  return getDutyById(dutyId, user);
}

export async function deleteFuelTransaction(
  dutyId: string,
  fuelId: string,
  user: AuthUser,
): Promise<DutyRecord> {
  const rows = await query<DutyRow[]>("SELECT * FROM duties WHERE id = ? LIMIT 1", [dutyId]);
  const duty = rows[0];
  if (!duty) throw new ApiError(404, "Duty not found.");
  assertDutyOwnership(duty, user);
  if (duty.status !== "ongoing") {
    throw new ApiError(400, "Only ongoing duty transactions can be deleted.");
  }

  const result = await execute("DELETE FROM fuel_transactions WHERE id = ? AND duty_id = ?", [
    fuelId,
    dutyId,
  ]);
  if (result.affectedRows === 0) {
    throw new ApiError(404, "Fuel transaction not found.");
  }

  return getDutyById(dutyId, user);
}

export async function addDutyExpense(
  dutyId: string,
  input: ExpenseInput,
  user: AuthUser,
): Promise<DutyRecord> {
  const rows = await query<DutyRow[]>("SELECT * FROM duties WHERE id = ? LIMIT 1", [dutyId]);
  const duty = rows[0];
  if (!duty) throw new ApiError(404, "Duty not found.");
  assertDutyOwnership(duty, user);
  if (duty.status !== "ongoing") {
    throw new ApiError(400, "Expenses can only be added to ongoing duties.");
  }

  const id = crypto.randomUUID();
  await execute(
    `INSERT INTO duty_expenses (id, duty_id, kind, amount, description, receipt_url, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, dutyId, input.kind, input.amount, input.description, input.receipt || null, user.id],
  );

  return getDutyById(dutyId, user);
}

export async function deleteDutyExpense(
  dutyId: string,
  expenseId: string,
  user: AuthUser,
): Promise<DutyRecord> {
  const rows = await query<DutyRow[]>("SELECT * FROM duties WHERE id = ? LIMIT 1", [dutyId]);
  const duty = rows[0];
  if (!duty) throw new ApiError(404, "Duty not found.");
  assertDutyOwnership(duty, user);
  if (duty.status !== "ongoing") {
    throw new ApiError(400, "Only ongoing duty expenses can be deleted.");
  }

  const result = await execute("DELETE FROM duty_expenses WHERE id = ? AND duty_id = ?", [
    expenseId,
    dutyId,
  ]);
  if (result.affectedRows === 0) {
    throw new ApiError(404, "Expense not found.");
  }

  return getDutyById(dutyId, user);
}

export async function saveCustomerSignature(
  dutyId: string,
  input: SignatureInput,
  user: AuthUser,
): Promise<DutyRecord> {
  const rows = await query<DutyRow[]>("SELECT * FROM duties WHERE id = ? LIMIT 1", [dutyId]);
  const duty = rows[0];
  if (!duty) throw new ApiError(404, "Duty not found.");
  assertDutyOwnership(duty, user);
  if (duty.status !== "ongoing") {
    throw new ApiError(400, "Signature can only be captured on an ongoing duty.");
  }

  const signerName = input.signerName?.trim() || duty.passenger_name;
  const id = crypto.randomUUID();

  await execute(
    `INSERT INTO customer_signatures (id, duty_id, image_data, signer_name, signed_at, created_by)
     VALUES (?, ?, ?, ?, UTC_TIMESTAMP(), ?)
     ON DUPLICATE KEY UPDATE
       image_data = VALUES(image_data),
       signer_name = VALUES(signer_name),
       signed_at = UTC_TIMESTAMP(),
       created_by = VALUES(created_by)`,
    [id, dutyId, input.image, signerName, user.id],
  );

  return getDutyById(dutyId, user);
}

export async function completeDutyWorkflow(dutyId: string, user: AuthUser): Promise<DutyRecord> {
  await withTransaction(async (conn) => {
    const [rows] = await conn.query<DutyRow[]>("SELECT * FROM duties WHERE id = ? FOR UPDATE", [
      dutyId,
    ]);
    const duty = rows[0];
    if (!duty) throw new ApiError(404, "Duty not found.");
    assertDutyOwnership(duty, user);

    if (duty.status !== "ongoing" || duty.actual_end_at === null) {
      throw new ApiError(
        400,
        "Stop the duty and save the customer signature before completing it.",
      );
    }

    const [sigRows] = await conn.query<RowDataPacket[]>(
      "SELECT id FROM customer_signatures WHERE duty_id = ? LIMIT 1",
      [dutyId],
    );
    if (sigRows.length === 0) {
      throw new ApiError(
        400,
        "Stop the duty and save the customer signature before completing it.",
      );
    }

    await conn.execute("UPDATE duties SET status = 'completed' WHERE id = ?", [dutyId]);

    const [existingSlips] = await conn.query<RowDataPacket[]>(
      "SELECT id FROM duty_slips WHERE duty_id = ? LIMIT 1",
      [dutyId],
    );
    if (existingSlips.length === 0) {
      const [slipCountRows] = await conn.query<RowDataPacket[]>(
        "SELECT COUNT(*) AS cnt FROM duty_slips FOR UPDATE",
      );
      const nextNum = Number(slipCountRows[0]?.cnt ?? 0) + 1;
      const year = new Date().getFullYear();
      const slipNumber = `VS-${year}-${String(nextNum).padStart(4, "0")}`;
      await conn.execute(
        `INSERT INTO duty_slips (id, duty_id, slip_number, generated_by)
         VALUES (?, ?, ?, ?)`,
        [crypto.randomUUID(), dutyId, slipNumber, user.id],
      );
    }
  });

  return getDutyById(dutyId, user);
}
