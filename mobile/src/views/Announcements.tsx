import { useRouter, type Href } from 'expo-router';
import {
  Award, Bell, BellRing, BookOpen, CalendarX, ClipboardList, FileCheck, FilePen, GraduationCap, Megaphone, TriangleAlert, Wallet, type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { api } from '../lib/api';
import { useUser } from '../lib/auth';
import { useApi } from '../lib/cache';
import { timeAgo } from '../lib/format';
import { screenFor, useUnread } from '../lib/notifications';
import type { AppNotification, NotificationType } from '../lib/types';
import { Card, Empty, IconTile, Item, Link, Loader, Sheet, T } from '../components/ui';
import type { Tone } from '../theme';

const ICONS: Record<NotificationType, [LucideIcon, Tone]> = {
  INFO: [Megaphone, 'info'], NEW_CONTENT: [BookOpen, 'info'], ASSESSMENT_AVAILABLE: [ClipboardList, 'cyan'],
  ASSESSMENT_GRADED: [FileCheck, 'success'], GRADE_ADDED: [Award, 'success'], REPORT_CARD_PUBLISHED: [GraduationCap, 'success'],
  PROGRESS_ALERT: [TriangleAlert, 'warning'], REMINDER: [Bell, 'cyan'], ABSENCE: [CalendarX, 'danger'], PAYMENT: [Wallet, 'success'],
  PAYMENT_REMINDER: [BellRing, 'warning'], ADMISSION: [FilePen, 'info'],
};

/** Liste de notifications : toucher une ligne la marque lue et ouvre l'écran concerné. */
export function NotificationList({ list, onRead }: { list: AppNotification[]; onRead: (id: number) => void }) {
  const router = useRouter();
  const user = useUser();
  const { refresh } = useUnread();
  const [shown, setShown] = useState<AppNotification | null>(null);
  const open = (n: AppNotification) => {
    if (!n.read) api.patch(`/api/notifications/${n.id}/read`).then(() => { onRead(n.id); refresh(); }).catch(() => {});
    const to = screenFor(n.link, user);
    if (to) router.push(to as Href); else setShown(n);
  };
  return (
    <>
      {list.map((n, i) => (
        <Item key={n.id} first={i === 0} left={<IconTile icon={ICONS[n.type]?.[0] ?? Bell} tone={ICONS[n.type]?.[1]} />}
          title={n.read ? n.title : `● ${n.title}`} sub={[n.message, timeAgo(n.createdAt)].filter(Boolean).join(' · ')} onPress={() => open(n)} />
      ))}
      <Sheet title={shown?.title ?? ''} open={!!shown} onClose={() => setShown(null)}>
        <T>{shown?.message || 'Aucun détail.'}</T>
        {shown && <T v="tiny">{timeAgo(shown.createdAt)}</T>}
      </Sheet>
    </>
  );
}

export const markRead = (list: AppNotification[], id?: number) => list.map((n) => (id === undefined || n.id === id ? { ...n, read: true } : n));

export function Announcements() {
  const router = useRouter();
  const { data, loading, setData } = useApi<AppNotification[]>('/api/notifications');
  return (
    <Card title="Annonces" blue action={<Link label="Tout voir" onPress={() => router.push('/notifications' as Href)} />}>
      {loading ? <Loader /> : !data?.length ? <Empty title="Aucune annonce">Les nouveautés apparaîtront ici.</Empty>
        : <NotificationList list={data.slice(0, 4)} onRead={(id) => setData(markRead(data, id))} />}
    </Card>
  );
}
