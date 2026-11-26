import { EventType, Prisma, Role, Status } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AuthUser } from '../middleware/auth';
import { eventBus } from '../events/eventBus';
import { ApiError } from '../utils/ApiError';
import { ListTicketsQuery } from '../validators/ticket.validator';

/** Allowed status transitions (state machine). CLOSED is terminal. */
const TRANSITIONS: Record<Status, Status[]> = {
  OPEN: [Status.IN_PROGRESS, Status.RESOLVED, Status.CLOSED],
  IN_PROGRESS: [Status.OPEN, Status.RESOLVED, Status.CLOSED],
  RESOLVED: [Status.IN_PROGRESS, Status.CLOSED],
  CLOSED: [],
};

const ticketInclude = {
  createdBy: { select: { id: true, name: true, email: true } },
  assignedTo: { select: { id: true, name: true, email: true } },
  _count: { select: { comments: true } },
} satisfies Prisma.TicketInclude;

/** Single place that enforces visibility. Non-owners get 404 (not 403) so ticket existence isn't leaked. */
export async function getTicketOrThrow(user: AuthUser, id: string) {
  const ticket = await prisma.ticket.findUnique({ where: { id }, include: ticketInclude });
  if (!ticket || (user.role !== Role.ADMIN && ticket.createdById !== user.id)) {
    throw ApiError.notFound('Ticket not found');
  }
  return ticket;
}

const baseEvent = (
  type: EventType,
  ticket: { id: string; title: string; createdById: string; assignedToId: string | null },
  actor: AuthUser,
  metadata: Record<string, unknown> = {},
) => ({
  type,
  ticketId: ticket.id,
  ticketTitle: ticket.title,
  ticketOwnerId: ticket.createdById,
  assignedToId: ticket.assignedToId,
  actorId: actor.id,
  actorRole: actor.role,
  metadata,
});

export async function createTicket(
  user: AuthUser,
  input: { title: string; description: string; category: any; priority: any },
) {
  const ticket = await prisma.ticket.create({
    data: { ...input, createdById: user.id },
    include: ticketInclude,
  });
  await eventBus.emit(
    baseEvent(EventType.TICKET_CREATED, ticket, user, {
      title: ticket.title,
      category: ticket.category,
      priority: ticket.priority,
    }),
  );
  return ticket;
}

/** Users see only their tickets; admins see all. Shared by both list endpoints. */
export async function listTickets(user: AuthUser, q: ListTicketsQuery) {
  const where: Prisma.TicketWhereInput = {
    ...(user.role !== Role.ADMIN && { createdById: user.id }),
    ...(q.status && { status: q.status }),
    ...(q.priority && { priority: q.priority }),
    ...(q.category && { category: q.category }),
    ...(q.search && {
      OR: [
        { title: { contains: q.search, mode: 'insensitive' } },
        { description: { contains: q.search, mode: 'insensitive' } },
      ],
    }),
  };

  const [total, data] = await prisma.$transaction([
    prisma.ticket.count({ where }),
    prisma.ticket.findMany({
      where,
      include: ticketInclude,
      orderBy: { [q.sort]: q.order },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    }),
  ]);

  return {
    data,
    meta: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) },
  };
}

/** Owner edit: only while the ticket is still OPEN. */
export async function updateOwnTicket(
  user: AuthUser,
  id: string,
  input: Partial<{ title: string; description: string; category: any; priority: any }>,
) {
  const ticket = await getTicketOrThrow(user, id);
  if (ticket.createdById !== user.id) throw ApiError.notFound('Ticket not found');
  if (ticket.status !== Status.OPEN) {
    throw ApiError.conflict('Only tickets with status OPEN can be edited');
  }

  const changes: Record<string, { from: unknown; to: unknown }> = {};
  (Object.keys(input) as (keyof typeof input)[]).forEach((k) => {
    if (input[k] !== undefined && input[k] !== (ticket as any)[k]) {
      changes[k] = { from: (ticket as any)[k], to: input[k] };
    }
  });
  if (Object.keys(changes).length === 0) return ticket;

  const updated = await prisma.ticket.update({ where: { id }, data: input, include: ticketInclude });
  await eventBus.emit(baseEvent(EventType.TICKET_UPDATED, updated, user, { changes }));
  return updated;
}

/** Owner can delete while OPEN; admins can delete any ticket. */
export async function deleteTicket(user: AuthUser, id: string) {
  const ticket = await getTicketOrThrow(user, id);
  if (user.role !== Role.ADMIN && ticket.status !== Status.OPEN) {
    throw ApiError.conflict('Only tickets with status OPEN can be deleted');
  }
  await prisma.ticket.delete({ where: { id } });
}

/** Admin: change status / priority / assignee. Emits one event per kind of change. */
export async function adminUpdateTicket(
  admin: AuthUser,
  id: string,
  input: { status?: Status; priority?: any; assignedToId?: string | null },
) {
  const ticket = await getTicketOrThrow(admin, id);
  const data: Prisma.TicketUncheckedUpdateInput = {};
  const otherChanges: Record<string, { from: unknown; to: unknown }> = {};

  const statusChanged = input.status !== undefined && input.status !== ticket.status;
  if (statusChanged) {
    if (!TRANSITIONS[ticket.status].includes(input.status!)) {
      throw ApiError.conflict(`Cannot move ticket from ${ticket.status} to ${input.status}`);
    }
    data.status = input.status;
    data.resolvedAt = input.status === Status.RESOLVED ? new Date() : null;
  }

  if (input.priority !== undefined && input.priority !== ticket.priority) {
    data.priority = input.priority;
    otherChanges.priority = { from: ticket.priority, to: input.priority };
  }

  if (input.assignedToId !== undefined && input.assignedToId !== ticket.assignedToId) {
    if (input.assignedToId) {
      const assignee = await prisma.user.findUnique({ where: { id: input.assignedToId } });
      if (!assignee || assignee.role !== Role.ADMIN) {
        throw ApiError.badRequest('assignedToId must be an existing admin');
      }
    }
    data.assignedToId = input.assignedToId;
    otherChanges.assignedToId = { from: ticket.assignedToId, to: input.assignedToId };
  }

  if (Object.keys(data).length === 0) return ticket; // nothing to do

  const updated = await prisma.ticket.update({ where: { id }, data, include: ticketInclude });

  if (statusChanged) {
    await eventBus.emit(
      baseEvent(EventType.STATUS_CHANGED, updated, admin, { from: ticket.status, to: updated.status }),
    );
    if (updated.status === Status.RESOLVED) {
      await eventBus.emit(baseEvent(EventType.TICKET_RESOLVED, updated, admin, { resolvedAt: updated.resolvedAt }));
    }
  }
  if (Object.keys(otherChanges).length > 0) {
    await eventBus.emit(baseEvent(EventType.TICKET_UPDATED, updated, admin, { changes: otherChanges }));
  }
  return updated;
}

export async function getTicketActivity(user: AuthUser, id: string) {
  await getTicketOrThrow(user, id); // authorization check
  return prisma.activityLog.findMany({
    where: { ticketId: id },
    orderBy: { createdAt: 'asc' },
    include: { actor: { select: { id: true, name: true, role: true } } },
  });
}

export async function getStats() {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [total, byStatus, byPriority, byCategory, createdLast7Days, unassigned] = await Promise.all([
    prisma.ticket.count(),
    prisma.ticket.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.ticket.groupBy({ by: ['priority'], _count: { _all: true } }),
    prisma.ticket.groupBy({ by: ['category'], _count: { _all: true } }),
    prisma.ticket.count({ where: { createdAt: { gte: since } } }),
    prisma.ticket.count({ where: { assignedToId: null, status: { in: [Status.OPEN, Status.IN_PROGRESS] } } }),
  ]);

  const toMap = <K extends string>(rows: ({ _count: { _all: number } } & Record<string, any>)[], key: K) =>
    Object.fromEntries(rows.map((r) => [r[key], r._count._all]));

  return {
    total,
    createdLast7Days,
    unassignedActive: unassigned,
    byStatus: toMap(byStatus, 'status'),
    byPriority: toMap(byPriority, 'priority'),
    byCategory: toMap(byCategory, 'category'),
  };
}
