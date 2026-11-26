import { asyncHandler } from '../utils/asyncHandler';
import { currentUser } from '../middleware/auth';
import * as tickets from '../services/ticket.service';
import * as comments from '../services/comment.service';

export const create = asyncHandler(async (req, res) => {
  const data = await tickets.createTicket(currentUser(res), req.body);
  res.status(201).json({ success: true, data });
});

export const list = asyncHandler(async (_req, res) => {
  const result = await tickets.listTickets(currentUser(res), res.locals.query);
  res.json({ success: true, ...result });
});

export const getOne = asyncHandler(async (req, res) => {
  const data = await tickets.getTicketOrThrow(currentUser(res), req.params.id);
  res.json({ success: true, data });
});

export const update = asyncHandler(async (req, res) => {
  const data = await tickets.updateOwnTicket(currentUser(res), req.params.id, req.body);
  res.json({ success: true, data });
});

export const remove = asyncHandler(async (req, res) => {
  await tickets.deleteTicket(currentUser(res), req.params.id);
  res.status(204).send();
});

export const activity = asyncHandler(async (req, res) => {
  const data = await tickets.getTicketActivity(currentUser(res), req.params.id);
  res.json({ success: true, data });
});

export const addComment = asyncHandler(async (req, res) => {
  const data = await comments.addComment(currentUser(res), req.params.id, req.body.message);
  res.status(201).json({ success: true, data });
});

export const listComments = asyncHandler(async (req, res) => {
  const result = await comments.listComments(currentUser(res), req.params.id, res.locals.query);
  res.json({ success: true, ...result });
});
