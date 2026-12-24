import { KeyRound, Save } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api } from '../api/client';
import type { User } from '../api/types';
import { useAuth, useUser } from '../auth/AuthContext';
import { Avatar, Badge, Card, ErrorBox, Field, PageHeader } from '../components/ui';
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
            <div className="row"><Badge tone="info">{roleLabel[user.role]}</Badge>{user.levelName && <Badge tone="cyan">{user.levelName}{user.series && ` · série ${user.series}`}</Badge>}</div>
          </div>
        </Card>
      </div>
      <PasswordCard />
    </>
  );
}

function PasswordCard() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null); setError(null);
    if (form.newPassword !== form.confirm) { setError('Les deux nouveaux mots de passe ne sont pas identiques'); return; }
    try {
      await api.patch('/api/users/me/password', { currentPassword: form.currentPassword, newPassword: form.newPassword });
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
      setMsg('Mot de passe modifié.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Erreur'); }
  };
  return (
    <Card title="Changer de mot de passe" className="mt-3">
      <form onSubmit={submit} className="stack">
        <div className="grid grid-3">
          <Field label="Mot de passe actuel"><input className="input" type="password" required autoComplete="current-password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} /></Field>
          <Field label="Nouveau mot de passe"><input className="input" type="password" required minLength={6} autoComplete="new-password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} /></Field>
          <Field label="Confirmer"><input className="input" type="password" required autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} /></Field>
        </div>
        {error && <ErrorBox message={error} />}
        {msg && <div className="alert success">{msg}</div>}
        <div><button className="btn btn-outline"><KeyRound /> Modifier le mot de passe</button></div>
      </form>
    </Card>
  );
}
