import type { RowDataPacket } from "mysql2/promise";
import { query } from "../db/pool.js";
import { ApiError } from "../middleware/errorHandler.js";
import { toDateOnly } from "../utils/dates.js";

interface ReportDutyRow extends RowDataPacket {
  id: string;
  company_name: string;
  driver_name: string | null;
  start_date: string;
  status: string;
  start_km: string | number | null;
  end_km: string | number | null;
  fuel_total: string | number;
  parking_total: string | number;
  toll_total: string | number;
  other_total: string | number;
}

export interface ExpenseReportRow {
  id: string;
  company: string;
  driverName: string;
  startDate: string;
  status: string;
  distanceKm: number | null;
  fuel: number;
  parking: number;
  toll: number;
  other: number;
  total: number;
}

export interface ExpenseReportResult {
  rows: ExpenseReportRow[];
  summary: {
    dutyCount: number;
    completedCount: number;
    fuelTotal: number;
    grandTotal: number;
  };
}

export async function getExpenseReport(from?: string, to?: string): Promise<ExpenseReportResult> {
  if (from && to && from > to) {
    throw new ApiError(400, "End date must be on or after the start date.");
  }

  const conditions: string[] = [];
  const params: unknown[] = [];
  if (from) {
    conditions.push("d.start_date >= ?");
    params.push(from);
  }
  if (to) {
    conditions.push("d.start_date <= ?");
    params.push(to);
  }
  const whereSql = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const dbRows = await query<ReportDutyRow[]>(
    `SELECT
       d.id,
       d.company_name,
       dr.full_name AS driver_name,
       d.start_date,
       d.status,
       d.start_km,
       d.end_km,
       COALESCE(f.fuel_total, 0) AS fuel_total,
       COALESCE(e.parking_total, 0) AS parking_total,
       COALESCE(e.toll_total, 0) AS toll_total,
       COALESCE(e.other_total, 0) AS other_total
     FROM duties d
     LEFT JOIN drivers dr ON dr.id = d.driver_id
     LEFT JOIN (
       SELECT duty_id, SUM(amount) AS fuel_total
       FROM fuel_transactions
       GROUP BY duty_id
     ) f ON f.duty_id = d.id
     LEFT JOIN (
       SELECT duty_id,
              SUM(CASE WHEN kind = 'Parking' THEN amount ELSE 0 END) AS parking_total,
              SUM(CASE WHEN kind = 'Toll' THEN amount ELSE 0 END) AS toll_total,
              SUM(CASE WHEN kind = 'Other' THEN amount ELSE 0 END) AS other_total
       FROM duty_expenses
       GROUP BY duty_id
     ) e ON e.duty_id = d.id
     ${whereSql}
     ORDER BY d.start_date DESC, d.created_at DESC`,
    params,
  );

  const rows: ExpenseReportRow[] = dbRows.map((r) => {
    const startKm = r.start_km === null ? null : Number(r.start_km);
    const endKm = r.end_km === null ? null : Number(r.end_km);
    const fuel = Number(r.fuel_total);
    const parking = Number(r.parking_total);
    const toll = Number(r.toll_total);
    const other = Number(r.other_total);
    return {
      id: r.id,
      company: r.company_name,
      driverName: r.driver_name ?? "",
      startDate: toDateOnly(r.start_date),
      status: r.status,
      distanceKm: startKm !== null && endKm !== null ? endKm - startKm : null,
      fuel,
      parking,
      toll,
      other,
      total: fuel + parking + toll + other,
    };
  });

  return {
    rows,
    summary: {
      dutyCount: rows.length,
      completedCount: rows.filter((r) => r.status === "completed").length,
      fuelTotal: rows.reduce((sum, r) => sum + r.fuel, 0),
      grandTotal: rows.reduce((sum, r) => sum + r.total, 0),
    },
  };
}
