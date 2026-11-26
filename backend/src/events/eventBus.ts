import { EventType, Role } from '@prisma/client';

export interface AppEvent {
  type: EventType;
  ticketId: string;
  ticketTitle: string;
  ticketOwnerId: string;
  assignedToId: string | null;
  actorId: string;
  actorRole: Role;
  metadata: Record<string, unknown>;
}

type Handler = (event: AppEvent) => Promise<void>;

/**
 * Minimal in-process event bus.
 *
 * Why handlers are AWAITED: on Vercel (serverless) the function is frozen as soon
 * as the response is sent, so fire-and-forget work may never finish. Awaiting with
 * allSettled keeps delivery reliable, and a failing listener is logged but can
 * never fail the request that triggered it.
 *
 * In a long-running production system this would be a queue (BullMQ / SQS / Kafka).
 */
class EventBus {
  private handlers = new Map<EventType, Handler[]>();

  on(type: EventType, handler: Handler) {
    this.handlers.set(type, [...(this.handlers.get(type) ?? []), handler]);
  }

  async emit(event: AppEvent) {
    const handlers = this.handlers.get(event.type) ?? [];
    const results = await Promise.allSettled(handlers.map((h) => h(event)));
    results.forEach((r) => {
      if (r.status === 'rejected') console.error(`[events] listener failed for ${event.type}:`, r.reason);
    });
  }
}

export const eventBus = new EventBus();
