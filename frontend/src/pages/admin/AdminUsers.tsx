import { Link2, PlusCircle, UserCheck, UserX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, HttpError, qs } from '../../api/client';
import type { Level, Role, User } from '../../api/types';
import { FilterSelect, SearchBox } from '../../components/Filters';
import { Avatar, Badge, Card, Empty, ErrorBox, Field, Loader, Modal, PageHeader } from '../../components/ui';
import { roleLabel } from '../../utils/format';
import { options } from '../../utils/filters';
import { matches } from '../../utils/search';
import { seriesOf } from '../../utils/series';
import { useFetch } from '../../utils/useFetch';

export default function AdminUsers() {
  const [role, setRole] = useState<Role | ''>('');
  const [q, setQ] = useState('');
  const [level, setLevelFilter] = useState('');
  const [creating, setCreating] = useState(false);
  const [linking, setLinking] = useState(false);
  const [levels, setLevels] = useState<Level[]>([]);
  const { data, loading, error, reload, setData } = useFetch(() => api.get<User[]>(`/api/users${qs({ role })}`), [role]);

  useEffect(() => { api.get<Level[]>('/api/levels').then(setLevels).catch(() => {}); }, []);

  const levelOf = (u: User) => u.levelName ?? '';
  const rank = (u: User) => levels.find((l) => l.id === u.levelId)?.position ?? 0;
  const students = role === 'STUDENT';
  const found = (data ?? []).filter((u) => matches(`${u.firstName} ${u.lastName} ${u.email} ${u.phone ?? ''} ${u.schoolClassName ?? ''}`, q));
  const list = found.filter((u) => !students || !level || levelOf(u) === level)
    .sort((a, b) => `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`, 'fr'));
  const pickRole = (r: Role | '') => { setRole(r); setLevelFilter(''); };

  const toggle = async (u: User) => {
    const updated = await api.patch<User>(`/api/users/${u.id}/enabled?value=${!u.enabled}`);
    setData(data?.map((x) => (x.id === u.id ? updated : x)));
  };
  const setLevel = async (u: User, levelId: string, series = '') => {
    const updated = await api.patch<User>(`/api/users/${u.id}/level/${levelId}${qs({ series })}`);
    setData(data?.map((x) => (x.id === u.id ? updated : x)));
  };

  return (
    <>
      <PageHeader title="Utilisateurs" subtitle="Comptes élèves, parents, enseignants et administrateurs."
        actions={<>
          <button className="btn btn-outline" onClick={() => setLinking(true)}><Link2 /> Rattacher un enfant</button>
          <button className="btn btn-primary" onClick={() => setCreating(true)}><PlusCircle /> Nouveau compte</button>
        </>} />
      <div className="filter-bar mb-3">
      <div className="tabs wrap">
        {(['', 'STUDENT', 'PARENT', 'TEACHER', 'ACCOUNTANT', 'ADMIN'] as const).map((r) => (
          <button key={r} className={`tab ${role === r ? 'active' : ''}`} onClick={() => pickRole(r)}>{r ? roleLabel[r] : 'Tous'}</button>
        ))}
      </div>
      <div className="filters">
        <SearchBox value={q} onChange={setQ} placeholder="Nom, email, téléphone, classe…" />
        {students && <FilterSelect label="Tous les niveaux" value={level} onChange={setLevelFilter}
          options={options((data ?? []).filter(levelOf), found.filter(levelOf), levelOf, rank)} />}
        {data && <span className="small muted">{list.length} compte{list.length > 1 ? 's' : ''}</span>}
      </div>
      </div>
      <Card>
        {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : !list.length ? <Empty title={q ? 'Aucun compte ne correspond' : 'Aucun utilisateur'} /> : (
          <div style={{ overflowX: 'auto' }}><table className="table">
            <thead><tr><th>Utilisateur</th><th>Rôle</th><th>Niveau · classe</th><th>Statut</th><th /></tr></thead>
            <tbody>
              {list.map((u) => (
                <tr key={u.id}>
                  <td><div className="row"><Avatar first={u.firstName} last={u.lastName} size="sm" /><div><div className="strong">{u.firstName} {u.lastName}</div><div className="tiny muted">{u.email}</div></div></div></td>
                  <td><Badge tone="info">{roleLabel[u.role]}</Badge></td>
                  <td>
                    {u.role === 'STUDENT' ? (
                      <div className="row" style={{ gap: 6 }}>
                        <select className="select" aria-label="Niveau" style={{ width: 140, padding: '6px 10px' }} value={u.levelId ?? ''} onChange={(e) => setLevel(u, e.target.value)}>
                          <option value="" disabled>—</option>{levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                        </select>
                        {seriesOf(levels, u.levelId).length > 0 && (
                          <select className="select" aria-label="Série" style={{ width: 96, padding: '6px 10px' }} value={u.series ?? ''} onChange={(e) => setLevel(u, String(u.levelId), e.target.value)}>
                            <option value="">Série…</option>{seriesOf(levels, u.levelId).map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        )}
                      </div>
                    ) : <span className="muted">—</span>}
                    {u.schoolClassName && <div className="tiny muted mt-1">{u.schoolClassName}</div>}
                  </td>
                  <td>{u.enabled ? <Badge tone="success">Actif</Badge> : <Badge tone="danger">Désactivé</Badge>}</td>
                  <td className="num"><button className="btn btn-ghost btn-sm" onClick={() => toggle(u)}>{u.enabled ? <><UserX /> Désactiver</> : <><UserCheck /> Activer</>}</button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </Card>
      {creating && <CreateUserModal levels={levels} onClose={() => setCreating(false)} onCreated={() => { setCreating(false); reload(); }} />}
      {linking && <LinkModal onClose={() => setLinking(false)} />}
    </>
  );
}

function CreateUserModal({ levels, onClose, onCreated }: { levels: Level[]; onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', phone: '', role: 'STUDENT' as Role, levelId: '', series: '' });
  const series = form.role === 'STUDENT' ? seriesOf(levels, form.levelId) : [];
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const save = async () => {
    setError(null);
    try {
      await api.post('/api/users', { ...form, phone: form.phone || undefined, levelId: form.role === 'STUDENT' && form.levelId ? Number(form.levelId) : undefined, series: (series.length && form.series) || undefined });
      onCreated();
    } catch (e) {
      if (e instanceof HttpError && e.fieldErrors) setFieldErrors(e.fieldErrors);
      setError(e instanceof Error ? e.message : 'Erreur');
    }
  };
  return (
    <Modal title="Nouveau compte" onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Annuler</button><button className="btn btn-primary" onClick={save}>Créer</button></>}>
      {error && <div className="mb-2"><ErrorBox message={error} /></div>}
      <div className="form-grid">
        <Field label="Prénom" error={fieldErrors.firstName}><input className="input" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></Field>
        <Field label="Nom" error={fieldErrors.lastName}><input className="input" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></Field>
        <Field label="Email" error={fieldErrors.email}><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <Field label="Mot de passe" error={fieldErrors.password}><input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
        <Field label="Rôle">
          <select className="select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
            {(Object.keys(roleLabel) as Role[]).filter((r) => r !== 'SUPER_ADMIN').map((r) => <option key={r} value={r}>{roleLabel[r]}</option>)}
          </select>
        </Field>
        {form.role === 'STUDENT' ? (
          <Field label="Niveau">
            <select className="select" value={form.levelId} onChange={(e) => setForm({ ...form, levelId: e.target.value, series: '' })}>
              <option value="">Choisir…</option>{levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </Field>
        ) : <Field label="Téléphone"><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>}
        {series.length > 0 && (
          <Field label="Série">
            <select className="select" value={form.series} onChange={(e) => setForm({ ...form, series: e.target.value })}>
              <option value="">Choisir…</option>{series.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
        )}
      </div>
    </Modal>
  );
}

function LinkModal({ onClose }: { onClose: () => void }) {
  const parents = useFetch(() => api.get<User[]>('/api/users?role=PARENT'));
  const students = useFetch(() => api.get<User[]>('/api/users?role=STUDENT'));
  const [parentId, setParentId] = useState('');
  const [childId, setChildId] = useState('');
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const link = async () => {
    try {
      await api.post(`/api/users/${parentId}/children/${childId}`);
      setMsg({ tone: 'success', text: 'Enfant rattaché au parent.' });
    } catch (e) { setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'Erreur' }); }
  };
  return (
    <Modal title="Rattacher un enfant à un parent" onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Fermer</button><button className="btn btn-primary" disabled={!parentId || !childId} onClick={link}><Link2 /> Rattacher</button></>}>
      <div className="stack">
        <Field label="Parent">
          <select className="select" value={parentId} onChange={(e) => setParentId(e.target.value)}>
            <option value="">Choisir…</option>{parents.data?.map((p) => <option key={p.id} value={p.id}>{p.lastName} {p.firstName} · {p.email}</option>)}
          </select>
        </Field>
        <Field label="Élève">
          <select className="select" value={childId} onChange={(e) => setChildId(e.target.value)}>
            <option value="">Choisir…</option>{students.data?.map((s) => <option key={s.id} value={s.id}>{s.lastName} {s.firstName} · {s.levelName ?? ''}</option>)}
          </select>
        </Field>
        {msg && <div className={`alert ${msg.tone}`}>{msg.text}</div>}
      </div>
    </Modal>
  );
}
