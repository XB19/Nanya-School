import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { AppNotification } from '../api/types';
import { Modal } from '../components/ui';
import { timeAgo } from './format';

const CHANGED = 'nanya:notifications';

/** Prévient la cloche et les listes affichées. `readId` : la notification lue, ou 'all' pour toutes. */
export const refreshNotificationBadge = (readId?: number | 'all') =>
  window.dispatchEvent(new CustomEvent(CHANGED, { detail: readId }));

export function useNotificationChange(onChange: (readId?: number | 'all') => void) {
  const latest = useRef(onChange);
  latest.current = onChange;
  useEffect(() => {
    const listen = (e: Event) => latest.current((e as CustomEvent<number | 'all' | undefined>).detail);
    window.addEventListener(CHANGED, listen);
    return () => window.removeEventListener(CHANGED, listen);
  }, []);
}

export const applyRead = (list: AppNotification[], readId?: number | 'all') =>
  list.map((n) => (readId === 'all' || n.id === readId ? { ...n, read: true } : n));

const target = (n: AppNotification) => (n.link && /^\/(?!\/)/.test(n.link) ? n.link : undefined);

/** Ouverture d'une notification : elle est marquée lue, puis mène à sa page, ou s'affiche en entier si elle n'en a pas. */
export function useOpenNotification(onOpened?: () => void) {
  const [shown, setShown] = useState<AppNotification | null>(null);

  const open = (n: AppNotification) => {
    if (!n.read) api.patch(`/api/notifications/${n.id}/read`).then(() => refreshNotificationBadge(n.id)).catch(() => {});
    if (!target(n)) setShown(n);
    onOpened?.();
  };

  const item = (n: AppNotification, className: string, children: ReactNode) => {
    const to = target(n);
    return to
      ? <Link to={to} className={className} onClick={() => open(n)}>{children}</Link>
      : <button type="button" className={className} onClick={() => open(n)}>{children}</button>;
  };

  const modal = shown && createPortal(
    <Modal title={shown.title} onClose={() => setShown(null)}
      footer={<button className="btn btn-primary" onClick={() => setShown(null)}>Fermer</button>}>
      <p style={{ whiteSpace: 'pre-wrap' }}>{shown.message || 'Aucun détail.'}</p>
      <p className="tiny muted mt-2">{timeAgo(shown.createdAt)}</p>
    </Modal>, document.body);

  return { item, modal };
}
