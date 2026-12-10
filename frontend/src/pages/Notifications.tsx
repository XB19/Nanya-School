import { CheckCheck, Megaphone, Send, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { AppNotification, Level } from '../api/types';
import { useUser } from '../auth/AuthContext';
import { notificationIcon } from '../components/Announcements';
import { refreshNotificationBadge } from '../components/Layout';
import { Badge, Card, Empty, ErrorBox, Field, Loader, Modal, PageHeader } from '../components/ui';
import { notificationLabel, timeAgo } from '../utils/format';
import { useFetch } from '../utils/useFetch';

export default function Notifications() {
  const user = useUser();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [broadcast, setBroadcast] = useState(false);
  const { data, loading, error, reload, setData } = useFetch(
    () => api.get<AppNotification[]>(`/api/notifications?unreadOnly=${unreadOnly}`), [unreadOnly]);

  const read = async (n: AppNotification) => {
    if (n.read) return;
    await api.patch(`/api/notifications/${n.id}/read`);
    setData(data?.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    refreshNotificationBadge();
  };
  const remove = async (id: number) => {
    await api.del(`/api/notifications/${id}`);
    setData(data?.filter((x) => x.id !== id));
    refreshNotificationBadge();
  };
  const readAll = async () => {
    await api.patch('/api/notifications/read-all');
    reload();
    refreshNotificationBadge();
  };

  return (
    <>
      <PageHeader title="Notifications" subtitle="Nouveaux cours, évaluations, notes et bulletins."
        actions={<>
          <div className="tabs">
            <button className={`tab ${!unreadOnly ? 'active' : ''}`} onClick={() => setUnreadOnly(false)}>Toutes</button>
            <button className={`tab ${unreadOnly ? 'active' : ''}`} onClick={() => setUnreadOnly(true)}>Non lues</button>
          </div>
          <button className="btn btn-outline" onClick={readAll}><CheckCheck /> Tout marquer comme lu</button>
          {(user.role === 'TEACHER' || user.role === 'ADMIN') && (
            <button className="btn btn-primary" onClick={() => setBroadcast(true)}><Megaphone /> Envoyer une annonce</button>
          )}
        </>} />

      <Card>
        {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : !data?.length ? (
          <Empty title="Aucune notification" />
        ) : data.map((n) => (
          <div key={n.id} className="list-item" onClick={() => read(n)} style={{ cursor: n.read ? 'default' : 'pointer' }}>
            <div className={`list-icon ${n.read ? '' : 'cyan'}`}>{notificationIcon(n.type)}</div>
            <div style={{ flex: 1 }}>
              <div className="row wrap">
                <span className={`list-title ${n.read ? '' : 'blue'}`}>{n.title}</span>
                <Badge tone="neutral">{notificationLabel[n.type]}</Badge>
                {!n.read && <Badge tone="cyan">Nouveau</Badge>}
              </div>
              <div className="list-sub">{n.message}</div>
              <div className="tiny muted mt-1">{timeAgo(n.createdAt)}
                {n.link && <> · <Link to={n.link} className="link">Ouvrir</Link></>}</div>
            </div>
            <button className="icon-btn" aria-label="Supprimer" onClick={(e) => { e.stopPropagation(); remove(n.id); }}><Trash2 size={17} /></button>
          </div>
        ))}
      </Card>
      {broadcast && <BroadcastModal onClose={() => setBroadcast(false)} />}
    </>
  );
}

function BroadcastModal({ onClose }: { onClose: () => void }) {
  const levels = useFetch(() => api.get<Level[]>('/api/levels'));
  const [form, setForm] = useState({ target: 'ALL', levelId: '', title: '', message: '' });
  const [result, setResult] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const send = async () => {
    setBusy(true);
    try {
      const body = {
        title: form.title, message: form.message, type: 'INFO',
        role: ['STUDENT', 'PARENT', 'TEACHER'].includes(form.target) ? form.target : undefined,
        levelId: form.target === 'LEVEL' ? Number(form.levelId) : undefined,
      };
      const r = await api.post<{ sent: number }>('/api/notifications/broadcast', body);
      setResult(`Annonce envoyée à ${r.sent} personne(s).`);
    } catch (e) {
      setResult(e instanceof Error ? e.message : 'Erreur');
    } finally { setBusy(false); }
  };

  return (
    <Modal title="Envoyer une annonce" onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Fermer</button>
        <button className="btn btn-primary" disabled={busy || !form.title} onClick={send}><Send /> Envoyer</button></>}>
      <div className="stack">
        <Field label="Destinataires">
          <select className="select" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })}>
            <option value="ALL">Tout le monde</option>
            <option value="STUDENT">Tous les élèves</option>
            <option value="PARENT">Tous les parents</option>
            <option value="TEACHER">Tous les enseignants</option>
            <option value="LEVEL">Les élèves d'un niveau</option>
          </select>
        </Field>
        {form.target === 'LEVEL' && (
          <Field label="Niveau">
            <select className="select" value={form.levelId} onChange={(e) => setForm({ ...form, levelId: e.target.value })}>
              <option value="">Choisir…</option>
              {levels.data?.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </Field>
        )}
        <Field label="Titre"><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
        <Field label="Message"><textarea className="textarea" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></Field>
        {result && <div className="alert info">{result}</div>}
      </div>
    </Modal>
  );
}
