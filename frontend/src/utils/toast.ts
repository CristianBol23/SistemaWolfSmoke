type ToastType = 'success' | 'error' | 'warning' | 'info';

export type ToastMessage = {
  id: number;
  message: string;
  type: ToastType;
};

type Listener = (toast: ToastMessage) => void;

let listeners: Listener[] = [];
let nextId = 0;

export const toast = {
  success: (msg: string) => add(msg, 'success'),
  error: (msg: string) => add(msg, 'error'),
  warning: (msg: string) => add(msg, 'warning'),
  info: (msg: string) => add(msg, 'info'),
  listen: (fn: Listener) => { listeners.push(fn); },
  unlisten: (fn: Listener) => { listeners = listeners.filter(l => l !== fn); }
};

function add(message: string, type: ToastType) {
  const t = { id: nextId++, message, type };
  listeners.forEach(l => l(t));
}
