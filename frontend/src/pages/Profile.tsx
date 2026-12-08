import { Save } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api } from '../api/client';
import type { User } from '../api/types';
import { useAuth, useUser } from '../auth/AuthContext';
import { Avatar, Badge, Card, Field, PageHeader } from '../components/ui';
import { roleLabel } from '../utils/format';

export default function Profile() {
  const user = useUser();
  const { refresh } = useAuth();
  const [form, setForm] = useState({
    firstName: user.firstName, lastName: user.lastName, phone: user.phone ?? '', birthDate: user.birthDate ?? '',
  });
  const [msg, setMsg] = useState<string | null>(null);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    await api.put<User>('/api/users/me', { ...form, phone: form.phone || undefined, birthDate: form.birthDate || undefined });
    await refresh();
    setMsg('Profil mis à jour.');
  };

  return (
    <>
      <PageHeader title="Mon profil" />
      <div className="grid grid-main-r">
        <Card title="Informations personnelles">
          <form onSubmit={save} className="stack">
            <div className="form-grid">
              <Field label="Prénom"><input className="input" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></Field>
              <Field label="Nom"><input className="input" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></Field>
              <Field label="Téléphone"><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
              <Field label="Date de naissance"><input className="input" type="date" value={form.birthDate} onChange={(e) => setForm({ ...form, birthDate: e.target.value })} /></Field>
            </div>
            {msg && <div className="alert success">{msg}</div>}
            <div><button className="btn btn-primary"><Save /> Enregistrer</button></div>
          </form>
        </Card>
        <Card>
          <div className="stack" style={{ alignItems: 'center', textAlign: 'center' }}>
            <Avatar first={user.firstName} last={user.lastName} size="lg" />
            <div className="section-title">{user.firstName} {user.lastName}</div>
            <div className="muted small">{user.email}</div>
            <div className="row"><Badge tone="info">{roleLabel[user.role]}</Badge>{user.levelName && <Badge tone="cyan">{user.levelName}</Badge>}</div>
          </div>
        </Card>
      </div>
    </>
  );
}
