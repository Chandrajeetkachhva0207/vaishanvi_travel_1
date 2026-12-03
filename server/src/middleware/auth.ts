import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { RowDataPacket } from "mysql2/promise";
import { env } from "../config/env.js";
import { query } from "../db/pool.js";
import { ApiError } from "./errorHandler.js";

export type UserRole = "admin" | "driver";

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  driverId: string | null;
}

declare module "express-serve-static-core" {
  interface Request {
    user?: AuthUser;
  }
}

interface JwtPayload {
  sub: string;
  role: UserRole;
}

interface UserRow extends RowDataPacket {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  is_active: number | boolean;
  driver_id: string | null;
}

export function signAuthToken(userId: string, role: UserRole): string {
  return jwt.sign({ sub: userId, role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw new ApiError(401, "Authentication required. Please sign in.");
  }

  const token = header.slice(7).trim();
  if (!token) {
    throw new ApiError(401, "Invalid authentication token.");
  }

  let payload: JwtPayload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
  } catch {
    throw new ApiError(401, "Your session has expired or is invalid. Please sign in again.");
  }

  const rows = await query<UserRow[]>(
    `SELECT u.id, u.full_name, u.email, u.role, u.is_active, d.id AS driver_id
     FROM users u
     LEFT JOIN drivers d ON d.user_id = u.id AND d.is_active = TRUE
     WHERE u.id = ?
     LIMIT 1`,
    [payload.sub],
  );

  const user = rows[0];
  if (!user || !user.is_active) {
    throw new ApiError(401, "Account is inactive or no longer exists.");
  }

  req.user = {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    role: user.role,
    driverId: user.driver_id,
  };

  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required.");
    }
    if (!roles.includes(req.user.role)) {
      throw new ApiError(403, "You do not have permission to perform this action.");
    }
    next();
  };
}
