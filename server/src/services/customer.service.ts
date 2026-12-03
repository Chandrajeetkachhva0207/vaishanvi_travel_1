import crypto from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { execute, query } from "../db/pool.js";
import { ApiError } from "../middleware/errorHandler.js";
import type { CustomerInput } from "../validators/directory.validator.js";

export interface CustomerRecord {
  id: string;
  name: string;
  contact: string;
  mobile: string;
  email: string;
  address: string;
}

interface CustomerRow extends RowDataPacket {
  id: string;
  company_name: string;
  contact_person: string;
  contact_number: string;
  email: string | null;
  address: string | null;
}

interface CountRow extends RowDataPacket {
  cnt: number;
}

function mapCustomer(row: CustomerRow): CustomerRecord {
  return {
    id: row.id,
    name: row.company_name,
    contact: row.contact_person,
    mobile: row.contact_number,
    email: row.email ?? "",
    address: row.address ?? "",
  };
}

export async function listCustomers(): Promise<CustomerRecord[]> {
  const rows = await query<CustomerRow[]>(
    `SELECT id, company_name, contact_person, contact_number, email, address
     FROM customers
     ORDER BY created_at ASC, company_name ASC`,
  );
  return rows.map(mapCustomer);
}

export async function createCustomer(input: CustomerInput): Promise<CustomerRecord> {
  const id = crypto.randomUUID();
  await execute(
    `INSERT INTO customers (id, company_name, contact_person, contact_number, email, address)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, input.name, input.contact, input.mobile, input.email || null, input.address || null],
  );
  return {
    id,
    name: input.name,
    contact: input.contact,
    mobile: input.mobile,
    email: input.email,
    address: input.address,
  };
}

export async function updateCustomer(id: string, input: CustomerInput): Promise<CustomerRecord> {
  const result = await execute(
    `UPDATE customers
     SET company_name = ?, contact_person = ?, contact_number = ?, email = ?, address = ?
     WHERE id = ?`,
    [input.name, input.contact, input.mobile, input.email || null, input.address || null, id],
  );
  if (result.affectedRows === 0) {
    throw new ApiError(404, "Customer not found.");
  }
  return {
    id,
    name: input.name,
    contact: input.contact,
    mobile: input.mobile,
    email: input.email,
    address: input.address,
  };
}

export async function deleteCustomer(id: string): Promise<void> {
  const existing = await query<CustomerRow[]>(
    "SELECT id, company_name FROM customers WHERE id = ? LIMIT 1",
    [id],
  );
  if (!existing[0]) {
    throw new ApiError(404, "Customer not found.");
  }

  const counts = await query<CountRow[]>(
    "SELECT COUNT(*) AS cnt FROM duties WHERE customer_id = ? OR company_name = ?",
    [id, existing[0].company_name],
  );
  if ((counts[0]?.cnt ?? 0) > 0) {
    throw new ApiError(
      409,
      "This customer has duty records. Keep it to preserve the assignment history.",
    );
  }

  await execute("DELETE FROM customers WHERE id = ?", [id]);
}
