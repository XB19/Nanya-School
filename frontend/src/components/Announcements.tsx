import {
  Award, Bell, BellRing, BookOpen, CalendarX, ClipboardList, FileCheck2, FileSignature, GraduationCap, Megaphone,
  TriangleAlert, Wallet,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { AppNotification, NotificationType } from '../api/types';
import { useFetch } from '../utils/useFetch';
import { timeAgo } from '../utils/format';
import { applyRead, useNotificationChange, useOpenNotification } from '../utils/useNotifications';
import { Card, Empty, Loader } from './ui';

const ICONS: Record<NotificationType, ReactNode> = {
  INFO: <Megaphone />, NEW_CONTENT: <BookOpen />, ASSESSMENT_AVAILABLE: <ClipboardList />,
  ASSESSMENT_GRADED: <FileCheck2 />, GRADE_ADDED: <Award />, REPORT_CARD_PUBLISHED: <GraduationCap />,
  PROGRESS_ALERT: <TriangleAlert />, REMINDER: <Bell />, ABSENCE: <CalendarX />, PAYMENT: <Wallet />,
  PAYMENT_REMINDER: <BellRing />, ADMISSION: <FileSignature />,
};

export const notificationIcon = (t: NotificationType) => ICONS[t];

/** Bloc « Annonces » de la maquette, alimenté par les notifications. */
export default function Announcements({ limit = 4 }: { limit?: number }) {
  const { data, loading, setData } = useFetch(() => api.get<AppNotification[]>('/api/notifications'));
  const { item, modal } = useOpenNotification();
  useNotificationChange((readId) => setData((l) => l && applyRead(l, readId)));
  return (
    <Card title="Annonces" blue action={<Link to="/notifications" className="link small">Tout voir</Link>}>
      {loading ? <Loader /> : !data?.length ? (
        <Empty title="Aucune annonce">Les nouveautés de vos cours apparaîtront ici.</Empty>
      ) : (
        <div>
          {data.slice(0, limit).map((n) => (
            <div key={n.id}>
              {item(n, `announce clickable ${n.read ? '' : 'unread'}`, <>
                {ICONS[n.type]}
                <span className="body">
                  <span className="t">{n.title}</span>
                  <span className="d">{n.message} · {timeAgo(n.createdAt)}</span>
                </span>
              </>)}
            </div>
          ))}
        </div>
      )}
      {modal}
    </Card>
  );
}
