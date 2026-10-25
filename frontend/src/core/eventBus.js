// Front-end event bus. Every module emits/listens here instead of calling each other.
const handlers = {};

export const bus = {
  on(name, fn) { (handlers[name] ||= []).push(fn); return () => this.off(name, fn); },
  off(name, fn) { handlers[name] = (handlers[name] || []).filter((f) => f !== fn); },
  emit(name, data = {}) {
    (handlers[name] || []).forEach((f) => f(data));
    (handlers['*'] || []).forEach((f) => f(name, data));
  }
};
