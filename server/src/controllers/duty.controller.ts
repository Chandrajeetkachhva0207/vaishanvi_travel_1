import type { Request, Response } from "express";
import * as dutyService from "../services/duty.service.js";
import { sendSuccess } from "../utils/response.js";
import type {
  DutyWriteInput,
  ExpenseInput,
  FuelInput,
  SignatureInput,
} from "../validators/duty.validator.js";

export async function list(req: Request, res: Response) {
  const data = await dutyService.listDuties(req.user!);
  return sendSuccess(res, data);
}

export async function nextCode(_req: Request, res: Response) {
  const code = await dutyService.getNextDutyCode();
  return sendSuccess(res, { id: code });
}

export async function getOne(req: Request, res: Response) {
  const data = await dutyService.getDutyById(String(req.params.id), req.user!);
  return sendSuccess(res, data);
}

export async function create(req: Request, res: Response) {
  const data = await dutyService.createDuty(req.body as DutyWriteInput, req.user!);
  return sendSuccess(res, data, "Duty created.", 201);
}

export async function update(req: Request, res: Response) {
  const data = await dutyService.updateDuty(
    String(req.params.id),
    req.body as DutyWriteInput,
    req.user!,
  );
  return sendSuccess(res, data, "Duty updated.");
}

export async function cancel(req: Request, res: Response) {
  const data = await dutyService.cancelDuty(String(req.params.id), req.user!);
  return sendSuccess(res, data, "Duty cancelled.");
}

export async function remove(req: Request, res: Response) {
  await dutyService.deleteDuty(String(req.params.id));
  return sendSuccess(res, null, "Duty removed.");
}

export async function start(req: Request, res: Response) {
  const { km } = req.body as { km: number };
  const data = await dutyService.startDutyWorkflow(String(req.params.id), km, req.user!);
  return sendSuccess(res, data, "Duty started.");
}

export async function stop(req: Request, res: Response) {
  const { km } = req.body as { km: number };
  const data = await dutyService.stopDutyWorkflow(String(req.params.id), km, req.user!);
  return sendSuccess(res, data, "Duty stopped.");
}

export async function addFuel(req: Request, res: Response) {
  const data = await dutyService.addFuelTransaction(
    String(req.params.id),
    req.body as FuelInput,
    req.user!,
  );
  return sendSuccess(res, data, "Fuel transaction added.", 201);
}

export async function deleteFuel(req: Request, res: Response) {
  const data = await dutyService.deleteFuelTransaction(
    String(req.params.id),
    String(req.params.fuelId),
    req.user!,
  );
  return sendSuccess(res, data, "Fuel transaction removed.");
}

export async function addExpense(req: Request, res: Response) {
  const data = await dutyService.addDutyExpense(
    String(req.params.id),
    req.body as ExpenseInput,
    req.user!,
  );
  return sendSuccess(res, data, "Expense added.", 201);
}

export async function deleteExpense(req: Request, res: Response) {
  const data = await dutyService.deleteDutyExpense(
    String(req.params.id),
    String(req.params.expenseId),
    req.user!,
  );
  return sendSuccess(res, data, "Expense removed.");
}

export async function saveSignature(req: Request, res: Response) {
  const data = await dutyService.saveCustomerSignature(
    String(req.params.id),
    req.body as SignatureInput,
    req.user!,
  );
  return sendSuccess(res, data, "Customer signature saved.");
}

export async function complete(req: Request, res: Response) {
  const data = await dutyService.completeDutyWorkflow(String(req.params.id), req.user!);
  return sendSuccess(res, data, "Duty completed and duty slip generated.");
}
