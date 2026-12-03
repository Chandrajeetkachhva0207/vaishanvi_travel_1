import type { Request, Response } from "express";
import * as reportService from "../services/report.service.js";
import { sendSuccess } from "../utils/response.js";

export async function expenses(req: Request, res: Response) {
  const from = typeof req.query.from === "string" ? req.query.from.trim() : undefined;
  const to = typeof req.query.to === "string" ? req.query.to.trim() : undefined;
  const data = await reportService.getExpenseReport(from || undefined, to || undefined);
  return sendSuccess(res, data);
}
