import { prisma } from '../config/prisma';
import { ApiError } from '../utils/ApiError';

export const listNotifications = (userId: string, unreadOnly: boolean) =>
  prisma.notification.findMany({
    where: { recipientId: userId, ...(unreadOnly && { read: false }) },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

export async function markRead(userId: string, id: string) {
  // updateMany with recipientId scoping = ownership check in one query
  const { count } = await prisma.notification.updateMany({
    where: { id, recipientId: userId },
    data: { read: true },
  });
  if (count === 0) throw ApiError.notFound('Notification not found');
}

export const markAllRead = (userId: string) =>
  prisma.notification.updateMany({ where: { recipientId: userId, read: false }, data: { read: true } });
