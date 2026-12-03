import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import type { RowDataPacket } from "mysql2/promise";
import { query, withTransaction } from "../db/pool.js";
import { signAuthToken, type AuthUser, type UserRole } from "../middleware/auth.js";
import { ApiError } from "../middleware/errorHandler.js";
import type { LoginInput, RegisterInput } from "../validators/auth.validator.js";

const BCRYPT_ROUNDS = 10;

interface UserAuthRow extends RowDataPacket {
  id: string;
  full_name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  is_active: number | boolean;
  driver_id: string | null;
}

interface ExistingDriverRow extends RowDataPacket {
  id: string;
  user_id: string | null;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export async function registerUser(input: RegisterInput): Promise<AuthResponse> {
  const existingUsers = await query<RowDataPacket[]>(
    "SELECT id FROM users WHERE email = ? LIMIT 1",
    [input.email],
  );
  if (existingUsers.length > 0) {
    throw new ApiError(409, "An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const userId = crypto.randomUUID();

  const driverId = await withTransaction(async (conn) => {
    await conn.execute(
      `INSERT INTO users (id, full_name, email, password_hash, role, is_active)
       VALUES (?, ?, ?, ?, 'driver', TRUE)`,
      [userId, input.fullName, input.email, passwordHash],
    );

    const [existingDrivers] = await conn.query<ExistingDriverRow[]>(
      "SELECT id, user_id FROM drivers WHERE email = ? AND user_id IS NULL LIMIT 1",
      [input.email],
    );

    if (existingDrivers[0]) {
      await conn.execute(
        `UPDATE drivers
         SET user_id = ?, full_name = ?, mobile = ?, license_number = ?, is_active = TRUE
         WHERE id = ?`,
        [userId, input.fullName, input.mobile, input.license, existingDrivers[0].id],
      );
      return existingDrivers[0].id;
    }

    const newDriverId = crypto.randomUUID();
    await conn.execute(
      `INSERT INTO drivers (id, user_id, full_name, mobile, email, license_number, is_active)
       VALUES (?, ?, ?, ?, ?, ?, TRUE)`,
      [newDriverId, userId, input.fullName, input.mobile, input.email, input.license],
    );
    return newDriverId;
  });

  const token = signAuthToken(userId, "driver");
  return {
    token,
    user: {
      id: userId,
      fullName: input.fullName,
      email: input.email,
      role: "driver",
      driverId,
    },
  };
}

export async function loginUser(input: LoginInput): Promise<AuthResponse> {
  const rows = await query<UserAuthRow[]>(
    `SELECT u.id, u.full_name, u.email, u.password_hash, u.role, u.is_active, d.id AS driver_id
     FROM users u
     LEFT JOIN drivers d ON d.user_id = u.id AND d.is_active = TRUE
     WHERE u.email = ?
     LIMIT 1`,
    [input.email],
  );

  const user = rows[0];
  if (!user) {
    throw new ApiError(401, "Invalid email or password.");
  }

  if (!user.is_active) {
    throw new ApiError(403, "This account has been deactivated.");
  }

  const valid = await bcrypt.compare(input.password, user.password_hash);
  if (!valid) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const token = signAuthToken(user.id, user.role);
  return {
    token,
    user: {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      role: user.role,
      driverId: user.driver_id,
    },
  };
}
