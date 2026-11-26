import { prisma } from '../../config/prisma';
import { AppEvent } from '../eventBus';
import { Prisma } from '@prisma/client';

/** Action: write an audit trail entry for every event. */
export async function activityListener(event: AppEvent) {
  await prisma.activityLog.create({
    data: {
      ticketId: event.ticketId,
      actorId: event.actorId,
      eventType: event.type,
      metadata: event.metadata as Prisma.InputJsonValue,
    },
  });
}
