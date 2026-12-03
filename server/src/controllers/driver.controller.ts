import type { Request, Response } from "express";
import * as driverService from "../services/driver.service.js";
import { sendSuccess } from "../utils/response.js";
import type { DriverInput } from "../validators/directory.validator.js";

export async function list(req: Request, res: Response) {
  const data = await driverService.listDrivers(req.user!);
  return sendSuccess(res, data);
}

export async function create(req: Request, res: Response) {
  const data = await driverService.createDriver(req.body as DriverInput);
  return sendSuccess(res, data, "Driver added.", 201);
}

export async function update(req: Request, res: Response) {
  const data = await driverService.updateDriver(String(req.params.id), req.body as DriverInput);
  return sendSuccess(res, data, "Driver updated.");
}

export async function remove(req: Request, res: Response) {
  await driverService.deleteDriver(String(req.params.id));
  return sendSuccess(res, null, "Driver removed.");
}
