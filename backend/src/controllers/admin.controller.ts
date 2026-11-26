import { asyncHandler } from '../utils/asyncHandler';
import { currentUser } from '../middleware/auth';
import * as tickets from '../services/ticket.service';

export const listAll = asyncHandler(async (_req, res) => {
  const result = await tickets.listTickets(currentUser(res), res.locals.query);
  res.json({ success: true, ...result });
});

export const updateTicket = asyncHandler(async (req, res) => {
  const data = await tickets.adminUpdateTicket(currentUser(res), req.params.id, req.body);
  res.json({ success: true, data });
});

export const stats = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: await tickets.getStats() });
});
