import { asyncHandler } from '../utils/asyncHandler';
import { currentUser } from '../middleware/auth';
import * as notifications from '../services/notification.service';

export const list = asyncHandler(async (req, res) => {
  const data = await notifications.listNotifications(currentUser(res).id, req.query.unread === 'true');
  res.json({ success: true, data });
});

export const markRead = asyncHandler(async (req, res) => {
  await notifications.markRead(currentUser(res).id, req.params.id);
  res.json({ success: true });
});

export const markAllRead = asyncHandler(async (_req, res) => {
  await notifications.markAllRead(currentUser(res).id);
  res.json({ success: true });
});
