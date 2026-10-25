// Server-side event bus. Services emit events; listeners react.
// The score service never calls the badge code directly (event-driven, low coupling).
import { EventEmitter } from 'node:events';

export const eventBus = new EventEmitter();

export const EVENTS = {
  USER_REGISTERED: 'user.registered',
  DIVE_SUBMITTED: 'dive.submitted',
  BADGE_EARNED: 'badge.earned'
};
