import type { Request, Response } from "express";
import * as vehicleService from "../services/vehicle.service.js";
import { sendSuccess } from "../utils/response.js";
import type { VehicleInput } from "../validators/directory.validator.js";

export async function list(_req: Request, res: Response) {
  const data = await vehicleService.listVehicles();
  return sendSuccess(res, data);
}

export async function create(req: Request, res: Response) {
  const data = await vehicleService.createVehicle(req.body as VehicleInput);
  return sendSuccess(res, data, "Vehicle added.", 201);
}

export async function update(req: Request, res: Response) {
  const data = await vehicleService.updateVehicle(String(req.params.id), req.body as VehicleInput);
  return sendSuccess(res, data, "Vehicle updated.");
}

export async function remove(req: Request, res: Response) {
  await vehicleService.deleteVehicle(String(req.params.id));
  return sendSuccess(res, null, "Vehicle removed.");
}
