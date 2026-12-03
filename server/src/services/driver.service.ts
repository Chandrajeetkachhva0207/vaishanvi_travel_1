import crypto from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { execute, query } from "../db/pool.js";
import type { AuthUser } from "../middleware/auth.js";
import { ApiError } from "../middleware/errorHandler.js";
import type { DriverInput } from "../validators/directory.validator.js";

export interface DriverRecord {
  id: string;
  name: string;
  mobile: string;
  email: string;
  license: string;
  active: boolean;
}

interface DriverRow extends RowDataPacket {
  id: string;
  full_name: string;
  mobile: string;
  email: string | null;
  license_number: string;
  is_active: number | boolean;
}

interface CountRow extends RowDataPacket {
  cnt: number;
}

function mapDriver(row: DriverRow): DriverRecord {
  return {
    id: row.id,
    name: row.full_name,
    mobile: row.mobile,
    email: row.email ?? "",
    license: row.license_number,
    active: Boolean(row.is_active),
  };
}

export async function listDrivers(user: AuthUser): Promise<DriverRecord[]> {
  if (user.role === "driver") {
    if (!user.driverId) return [];
    const rows = await query<DriverRow[]>(
      `SELECT id, full_name, mobile, email, license_number, is_active
       FROM drivers
       WHERE id = ?`,
      [user.driverId],
    );
    return rows.map(mapDriver);
  }

  const rows = await query<DriverRow[]>(
    `SELECT id, full_name, mobile, email, license_number, is_active
     FROM drivers
     ORDER BY created_at ASC, full_name ASC`,
  );
  return rows.map(mapDriver);
}

export async function createDriver(input: DriverInput): Promise<DriverRecord> {
  const id = crypto.randomUUID();
  await execute(
    `INSERT INTO drivers (id, full_name, mobile, email, license_number, is_active)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, input.name, input.mobile, input.email || null, input.license, input.active],
  );
  return {
    id,
    name: input.name,
    mobile: input.mobile,
    email: input.email,
    license: input.license,
    active: input.active,
  };
}

export async function updateDriver(id: string, input: DriverInput): Promise<DriverRecord> {
  const result = await execute(
    `UPDATE drivers
     SET full_name = ?, mobile = ?, email = ?, license_number = ?, is_active = ?
     WHERE id = ?`,
    [input.name, input.mobile, input.email || null, input.license, input.active, id],
  );
  if (result.affectedRows === 0) {
    throw new ApiError(404, "Driver not found.");
  }
  return {
    id,
    name: input.name,
    mobile: input.mobile,
    email: input.email,
    license: input.license,
    active: input.active,
  };
}

export async function deleteDriver(id: string): Promise<void> {
  const existing = await query<RowDataPacket[]>("SELECT id FROM drivers WHERE id = ? LIMIT 1", [
    id,
  ]);
  if (existing.length === 0) {
    throw new ApiError(404, "Driver not found.");
  }

  const counts = await query<CountRow[]>("SELECT COUNT(*) AS cnt FROM duties WHERE driver_id = ?", [
    id,
  ]);
  if ((counts[0]?.cnt ?? 0) > 0) {
    throw new ApiError(
      409,
      "This driver has duty records. Keep it to preserve the assignment history.",
    );
  }

  await execute("DELETE FROM drivers WHERE id = ?", [id]);
}
