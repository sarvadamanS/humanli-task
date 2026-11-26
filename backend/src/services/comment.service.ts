import { EventType, Status } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AuthUser } from '../middleware/auth';
import { eventBus } from '../events/eventBus';
import { ApiError } from '../utils/ApiError';
import { PaginationQuery } from '../validators/ticket.validator';
import { getTicketOrThrow } from './ticket.service';

const authorSelect = { select: { id: true, name: true, role: true } };

export async function addComment(user: AuthUser, ticketId: string, message: string) {
  const ticket = await getTicketOrThrow(user, ticketId); // owner or admin only
  if (ticket.status === Status.CLOSED) throw ApiError.conflict('Cannot comment on a closed ticket');

  const comment = await prisma.comment.create({
    data: { ticketId, authorId: user.id, message },
    include: { author: authorSelect },
  });

  await eventBus.emit({
    type: EventType.COMMENT_ADDED,
    ticketId,
    ticketTitle: ticket.title,
    ticketOwnerId: ticket.createdById,
    assignedToId: ticket.assignedToId,
    actorId: user.id,
    actorRole: user.role,
    metadata: { commentId: comment.id },
  });
  return comment;
}

export async function listComments(user: AuthUser, ticketId: string, q: PaginationQuery) {
  await getTicketOrThrow(user, ticketId);
  const where = { ticketId };
  const [total, data] = await prisma.$transaction([
    prisma.comment.count({ where }),
    prisma.comment.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
      include: { author: authorSelect },
    }),
  ]);
  return { data, meta: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) } };
}
