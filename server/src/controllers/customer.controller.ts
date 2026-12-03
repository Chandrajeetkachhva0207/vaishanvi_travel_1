import type { Request, Response } from "express";
import * as customerService from "../services/customer.service.js";
import { sendSuccess } from "../utils/response.js";
import type { CustomerInput } from "../validators/directory.validator.js";

export async function list(_req: Request, res: Response) {
  const data = await customerService.listCustomers();
  return sendSuccess(res, data);
}

export async function create(req: Request, res: Response) {
  const data = await customerService.createCustomer(req.body as CustomerInput);
  return sendSuccess(res, data, "Customer added.", 201);
}

export async function update(req: Request, res: Response) {
  const data = await customerService.updateCustomer(
    String(req.params.id),
    req.body as CustomerInput,
  );
  return sendSuccess(res, data, "Customer updated.");
}

export async function remove(req: Request, res: Response) {
  await customerService.deleteCustomer(String(req.params.id));
  return sendSuccess(res, null, "Customer removed.");
}
