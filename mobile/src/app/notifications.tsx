import { Bell, CheckCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Button, Card, Chips, Empty, ErrorBox, Loader, Screen } from '../components/ui';
import { api, messageOf } from '../lib/api';
import { useApi } from '../lib/cache';
import { useUnread } from '../lib/notifications';
import type { AppNotification } from '../lib/types';
import { markRead, NotificationList } from '../views/Announcements';

export default function Notifications() {
  const { data, loading, error, reload, refreshing, setData } = useApi<AppNotification[]>('/api/notifications');
  const { refresh } = useUnread();
  const [only, setOnly] = useState('');
  const [failed, setFailed] = useState<string | null>(null);
  const unread = (data ?? []).filter((n) => !n.read);
  const list = only ? unread : data ?? [];
  const all = async () => {
    setFailed(null);
    try { await api.patch('/api/notifications/read-all'); setData(markRead(data ?? [])); refresh(); } catch (e) { setFailed(messageOf(e)); }
  };
  return (
    <Screen title="Notifications" onRefresh={() => { reload(); refresh(); }} refreshing={refreshing}>
      <Chips value={only} onChange={setOnly} options={[{ value: '', label: 'Toutes', count: data?.length }, { value: 'unread', label: 'Non lues', count: unread.length }]} />
      {unread.length > 0 && <Button label="Tout marquer comme lu" kind="ghost" small icon={CheckCheck} onPress={all} />}
      {failed && <ErrorBox message={failed} />}
      {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : (
        <Card>{list.length ? <NotificationList list={list} onRead={(id) => setData(markRead(data ?? [], id))} /> : <Empty title="Aucune notification" icon={Bell} />}</Card>
      )}
    </Screen>
  );
}
