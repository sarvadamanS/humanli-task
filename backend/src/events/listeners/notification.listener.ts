import { EventType, Role } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppEvent } from '../eventBus';

const messageFor = (e: AppEvent): string => {
  const t = `"${e.ticketTitle}"`;
  switch (e.type) {
    case EventType.TICKET_CREATED:
      return `New ticket ${t} was submitted`;
    case EventType.TICKET_UPDATED:
      return `Ticket ${t} was updated`;
    case EventType.STATUS_CHANGED:
      return `Ticket ${t} status changed to ${e.metadata.to}`;
    case EventType.COMMENT_ADDED:
      return `New comment on ticket ${t}`;
    case EventType.TICKET_RESOLVED:
      return `Ticket ${t} has been resolved`;
  }
};

/**
 * Action: create in-app notifications.
 *  - New ticket           -> all admins
 *  - Admin activity       -> ticket owner
 *  - User comment/update  -> assigned admin, or all admins if unassigned
 */
export async function notificationListener(event: AppEvent) {
  // A resolve fires STATUS_CHANGED and TICKET_RESOLVED; notify once (on RESOLVED).
  if (event.type === EventType.STATUS_CHANGED && event.metadata.to === 'RESOLVED') return;

  const recipients = new Set<string>();

  if (event.type === EventType.TICKET_CREATED || event.actorRole === Role.USER) {
    if (event.assignedToId) {
      recipients.add(event.assignedToId);
    } else {
      const admins = await prisma.user.findMany({ where: { role: Role.ADMIN }, select: { id: true } });
      admins.forEach((a) => recipients.add(a.id));
    }
  } else {
    recipients.add(event.ticketOwnerId);
  }

  recipients.delete(event.actorId); // never notify yourself
  if (recipients.size === 0) return;

  const message = messageFor(event);
  await prisma.notification.createMany({
    data: [...recipients].map((recipientId) => ({ recipientId, ticketId: event.ticketId, message })),
  });
}
