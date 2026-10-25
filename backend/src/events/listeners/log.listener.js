import { eventBus, EVENTS } from '../eventBus.js';

export function registerLogListener() {
  for (const name of Object.values(EVENTS)) {
    eventBus.on(name, (data) => console.log(`[event] ${name}`, JSON.stringify(data)));
  }
}
