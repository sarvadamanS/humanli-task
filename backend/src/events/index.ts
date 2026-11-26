import { EventType } from '@prisma/client';
import { eventBus } from './eventBus';
import { activityListener } from './listeners/activity.listener';
import { notificationListener } from './listeners/notification.listener';

let registered = false;

/** Wire listeners to events. Safe to call more than once. */
export function registerEventListeners() {
  if (registered) return;
  registered = true;

  Object.values(EventType).forEach((type) => {
    eventBus.on(type, activityListener);
    eventBus.on(type, notificationListener);
  });
}
