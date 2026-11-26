import { asyncHandler } from '../utils/asyncHandler';
import { currentUser } from '../middleware/auth';
import * as authService from '../services/auth.service';

export const register = asyncHandler(async (req, res) => {
  const data = await authService.register(req.body);
  res.status(201).json({ success: true, data });
});

export const login = asyncHandler(async (req, res) => {
  const data = await authService.login(req.body);
  res.json({ success: true, data });
});

export const me = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: currentUser(res) });
});
