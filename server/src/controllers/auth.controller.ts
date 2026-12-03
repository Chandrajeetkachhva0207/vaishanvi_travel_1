import type { Request, Response } from "express";
import * as authService from "../services/auth.service.js";
import { sendSuccess } from "../utils/response.js";
import type { LoginInput, RegisterInput } from "../validators/auth.validator.js";

export async function register(req: Request, res: Response) {
  const result = await authService.registerUser(req.body as RegisterInput);
  return sendSuccess(res, result, "Account created successfully.", 201);
}

export async function login(req: Request, res: Response) {
  const result = await authService.loginUser(req.body as LoginInput);
  return sendSuccess(res, result, "Signed in successfully.");
}

export async function me(req: Request, res: Response) {
  return sendSuccess(res, { user: req.user }, "Authenticated session.");
}

export async function logout(_req: Request, res: Response) {
  return sendSuccess(res, null, "Signed out successfully.");
}
