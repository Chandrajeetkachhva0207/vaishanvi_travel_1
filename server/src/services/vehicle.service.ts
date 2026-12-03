import crypto from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { execute, query } from "../db/pool.js";
import { ApiError } from "../middleware/errorHandler.js";
import type { VehicleInput } from "../validators/directory.validator.js";

export interface VehicleRecord {
  id: string;
  name: string;
  registration: string;
  category: string;
  fuel: string;
  seats: number;
  active: boolean;
}

interface VehicleRow extends RowDataPacket {
  id: string;
  model: string;
  registration_number: string;
  category: string;
  fuel_type: string;
  seating_capacity: number;
  is_active: number | boolean;
}

interface CountRow extends RowDataPacket {
  cnt: number;
}

function mapVehicle(row: VehicleRow): VehicleRecord {
  return {
    id: row.id,
    name: row.model,
    registration: row.registration_number,
    category: row.category,
    fuel: row.fuel_type,
    seats: Number(row.seating_capacity),
    active: Boolean(row.is_active),
  };
}

async function ensureUniqueRegistration(registration: string, excludeId?: string) {
  const normalized = registration.replace(/\s+/g, "").toUpperCase();
  const rows = await query<RowDataPacket[]>(
    `SELECT id FROM vehicles
     WHERE REPLACE(UPPER(registration_number), ' ', '') = ?
       ${excludeId ? "AND id <> ?" : ""}
     LIMIT 1`,
    excludeId ? [normalized, excludeId] : [normalized],
  );
  if (rows.length > 0) {
    throw new ApiError(409, "A vehicle with this registration number already exists.");
  }
}

export async function listVehicles(): Promise<VehicleRecord[]> {
  const rows = await query<VehicleRow[]>(
    `SELECT id, model, registration_number, category, fuel_type, seating_capacity, is_active
     FROM vehicles
     ORDER BY created_at ASC, model ASC`,
  );
  return rows.map(mapVehicle);
}

export async function createVehicle(input: VehicleInput): Promise<VehicleRecord> {
  await ensureUniqueRegistration(input.registration);
  const id = crypto.randomUUID();
  await execute(
    `INSERT INTO vehicles (id, model, registration_number, category, fuel_type, seating_capacity, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, input.name, input.registration, input.category, input.fuel, input.seats, input.active],
  );
  return {
    id,
    name: input.name,
    registration: input.registration,
    category: input.category,
    fuel: input.fuel,
    seats: input.seats,
    active: input.active,
  };
}

export async function updateVehicle(id: string, input: VehicleInput): Promise<VehicleRecord> {
  await ensureUniqueRegistration(input.registration, id);
  const result = await execute(
    `UPDATE vehicles
     SET model = ?, registration_number = ?, category = ?, fuel_type = ?, seating_capacity = ?, is_active = ?
     WHERE id = ?`,
    [input.name, input.registration, input.category, input.fuel, input.seats, input.active, id],
  );
  if (result.affectedRows === 0) {
    throw new ApiError(404, "Vehicle not found.");
  }
  return {
    id,
    name: input.name,
    registration: input.registration,
    category: input.category,
    fuel: input.fuel,
    seats: input.seats,
    active: input.active,
  };
}

export async function deleteVehicle(id: string): Promise<void> {
  const existing = await query<RowDataPacket[]>("SELECT id FROM vehicles WHERE id = ? LIMIT 1", [
    id,
  ]);
  if (existing.length === 0) {
    throw new ApiError(404, "Vehicle not found.");
  }

  const counts = await query<CountRow[]>(
    "SELECT COUNT(*) AS cnt FROM duties WHERE vehicle_id = ?",
    [id],
  );
  if ((counts[0]?.cnt ?? 0) > 0) {
    throw new ApiError(
      409,
      "This vehicle has duty records. Keep it to preserve the assignment history.",
    );
  }

  await execute("DELETE FROM vehicles WHERE id = ?", [id]);
}
