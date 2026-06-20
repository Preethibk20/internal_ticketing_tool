import { z } from "zod";
import * as service from "./tickets.service.js";

const createSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10),
  category: z.enum(["IT", "HR", "FINANCE", "ADMIN"]),
  urgency: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  aiSuggestedCategory: z.enum(["IT", "HR", "FINANCE", "ADMIN"]).optional(),
  aiCategoryConfidence: z.number().min(0).max(1).optional(),
});

const updateSchema = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]).optional(),
  assignedToId: z.string().nullable().optional(),
  category: z.enum(["IT", "HR", "FINANCE", "ADMIN"]).optional(),
});

export async function create(req, res, next) {
  try {
    const body = createSchema.parse(req.body);
    const ticket = await service.createTicket(body, req.user.id);
    res.status(201).json({ success: true, data: ticket });
  } catch (err) { next(err); }
}

export async function list(req, res, next) {
  try {
    const result = await service.getTickets(req.query, req.user);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
}

export async function getOne(req, res, next) {
  try {
    const ticket = await service.getTicketById(req.params.id, req.user);
    if (!ticket) return res.status(404).json({ success: false, error: "Ticket not found" });
    res.json({ success: true, data: ticket });
  } catch (err) { next(err); }
}

export async function update(req, res, next) {
  try {
    const body = updateSchema.parse(req.body);
    const ticket = await service.updateTicket(req.params.id, body, req.user);
    res.json({ success: true, data: ticket });
  } catch (err) { next(err); }
}

export async function remove(req, res, next) {
  try {
    await service.softDeleteTicket(req.params.id);
    res.json({ success: true, data: null });
  } catch (err) { next(err); }
}
