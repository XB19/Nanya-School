import { Bell, CheckCheck, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { AppNotification } from '../api/types';
import { timeAgo } from '../utils/format';
import { applyRead, refreshNotificationBadge, useNotificationChange, useOpenNotification } from '../utils/useNotifications';
import { notificationIcon } from './Announcements';

const MAX = 6;

/** Cloche : la boîte s'ouvre au survol de la souris, ou au clic (écran tactile, clavier). */
export default function NotificationBell({ unread, onOpen }: { unread: number; onOpen?: () => void }) {
  const [list, setList] = useState<AppNotification[] | null>(null);
  const [failed, setFailed] = useState(false);
  // 'hover' se referme quand la souris s'en va ; 'click' reste ouvert.
  const [open, setOpen] = useState<false | 'hover' | 'click'>(false);
  const box = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const { item, modal } = useOpenNotification(() => setOpen(false));

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useNotificationChange((readId) => setList((l) => l && applyRead(l, readId)));

  const isOpen = !!open;
  useEffect(() => {
    if (!isOpen) return;
    setFailed(false);
    api.get<AppNotification[]>('/api/notifications').then((l) => setList(l.slice(0, MAX))).catch(() => setFailed(true));
    const outside = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('mousedown', outside);
    window.addEventListener('keydown', escape);
    return () => { window.removeEventListener('mousedown', outside); window.removeEventListener('keydown', escape); };
  }, [isOpen]);

  const show = (how: 'hover' | 'click') => { setOpen(how); onOpen?.(); };
  // Petits délais : pas d'ouverture au simple passage, et le temps d'aller de la cloche à la boîte.
  const enter = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    window.clearTimeout(timer.current);
    if (!open) timer.current = window.setTimeout(() => show('hover'), 120);
  };
  const leave = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen((o) => (o === 'hover' ? false : o)), 300);
  };
  const click = () => {
    window.clearTimeout(timer.current);
    if (open === 'click') setOpen(false); else show('click');
  };

  const markAll = async () => {
    await api.patch('/api/notifications/read-all');
    refreshNotificationBadge('all');
  };

  return (
    <div className="dropdown-wrap notif-wrap" ref={box} onPointerEnter={enter} onPointerLeave={leave}>
      <button className="icon-btn" aria-label={unread ? `Notifications, ${unread} non lues` : 'Notifications'} aria-expanded={isOpen} onClick={click}>
        <Bell size={20} />
        {unread > 0 && <span className="dot">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {isOpen && (
        <div className="dropdown wide">
          <div className="dropdown-head">
            <strong>Notifications</strong>
            {unread > 0 && <button className="link small row" onClick={markAll}><CheckCheck size={15} /> Tout lire</button>}
          </div>
          <div className="notif-list">
            {!list?.length && (
              <p className="muted small">{failed ? 'Notifications indisponibles pour le moment.' : list ? 'Aucune notification.' : 'Chargement…'}</p>
            )}
            {list?.map((n) => (
              <div key={n.id}>
                {item(n, `announce clickable ${n.read ? '' : 'unread'}`, <>
                  {notificationIcon(n.type)}
                  <span className="body">
                    <span className="t">{n.title}</span>
                    <span className="d">{n.message}</span>
                    <span className="tiny muted">{timeAgo(n.createdAt)}</span>
                  </span>
                  <ChevronRight className="go" />
                </>)}
              </div>
            ))}
          </div>
          <div className="notif-foot">
            <Link className="btn btn-ghost btn-block btn-sm" to="/notifications" onClick={() => setOpen(false)}>Voir toutes les notifications</Link>
          </div>
        </div>
      )}
      {modal}
    </div>
  );
}
