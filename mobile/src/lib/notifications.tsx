import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { api } from './api';
import { useAuth } from './auth';
import type { User } from './types';

const Ctx = createContext<{ count: number; refresh: () => void }>({ count: 0, refresh: () => {} });
export const useUnread = () => useContext(Ctx);

/** Nombre de notifications non lues, relu chaque minute comme sur le site. */
export function UnreadProvider({ children }: { children: ReactNode }) {
  const userId = useAuth().user?.id;
  const [count, setCount] = useState(0);
  const refresh = useCallback(() => {
    if (!userId) { setCount(0); return; }
    api.get<{ count: number }>('/api/notifications/unread-count').then((r) => setCount(r.count)).catch(() => {});
  }, [userId]);
  useEffect(() => {
    refresh();
    const t = setInterval(() => { if (AppState.currentState === 'active') refresh(); }, 60_000);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refresh(); });
    return () => { clearInterval(t); sub.remove(); };
  }, [refresh]);
  return <Ctx.Provider value={{ count, refresh }}>{children}</Ctx.Provider>;
}

/** Le serveur donne l'adresse d'une page du site : voici l'écran correspondant dans l'application. */
export function screenFor(link: string | undefined, user: User): string | null {
  if (!link) return null;
  const path = link.split('?')[0];
  const parent = user.role === 'PARENT';
  if (/^\/(courses|assessments|submissions|receipts|report-cards|lessons)\/\d+$/.test(path)) return path;
  if (/^\/children\/\d+$/.test(path)) return parent ? path : '/grades';
  if (path === '/') return '/';
  if (path === '/fees' || path === '/profile' || path === '/help') return path;
  if (['/school-life', '/grades', '/report-cards', '/progress'].includes(path)) return parent ? '/enfants' : path === '/report-cards' ? '/grades' : path;
  if (path === '/children') return parent ? '/enfants' : '/';
  if (path === '/courses') return '/cours';
  if (path === '/assessments') return parent ? '/enfants' : '/evaluations';
  if (path.startsWith('/tutor') && !parent) return '/tutor';
  return null;
}
