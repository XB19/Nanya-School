import { Building2, Copy, GraduationCap, Pencil, Plus, Power, School as SchoolIcon, Server, Users } from 'lucide-react';
import { useState } from 'react';
import { api, HttpError } from '../../api/client';
import type { NewSyncNode, School, SchoolOverview, SyncNode } from '../../api/types';
import CurrencySelect from '../../components/CurrencySelect';
import { Badge, Card, Empty, ErrorBox, Field, Loader, Modal, PageHeader, StatCard } from '../../components/ui';
import { useFetch } from '../../utils/useFetch';
import { NodeTable } from '../admin/SyncStatusPage';

/** Accueil de l'équipe plateforme : toutes les écoles hébergées, leurs effectifs, création et désactivation. */
export default function PlatformSchools() {
  const { data, loading, error, reload } = useFetch(() => api.get<SchoolOverview[]>('/api/platform/schools'));
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<School | null>(null);
  const [nodesOf, setNodesOf] = useState<School | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  if (loading) return <Loader />;
  if (error || !data) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;

  const sum = (k: 'students' | 'teachers') => data.reduce((t, s) => t + s[k], 0);
  const publicLink = (code: string) => `${window.location.origin}/inscription/${code}`;

  const toggle = async (s: School) => {
    if (s.active && !window.confirm(`Désactiver « ${s.name} » ? Plus personne de cette école ne pourra se connecter.`)) return;
    setActionError(null);
    try {
      await api.patch(`/api/platform/schools/${s.id}/active?value=${!s.active}`);
      reload();
    } catch (e) { setActionError(e instanceof Error ? e.message : 'Erreur'); }
  };

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(publicLink(code));
      setCopied(code);
      window.setTimeout(() => setCopied(null), 2000);
    } catch { /* presse-papiers indisponible */ }
  };

  return (
    <>
      <PageHeader title="Écoles de la plateforme"
        subtitle="Chaque école a ses propres comptes, classes, cours, finances et inscriptions, invisibles des autres écoles."
        actions={<button className="btn btn-primary" onClick={() => setCreating(true)}><Plus /> Nouvelle école</button>} />

      <div className="grid grid-4 mb-3">
        <StatCard icon={<Building2 />} value={data.length} label="Écoles" />
        <StatCard icon={<Power />} value={data.filter((s) => s.school.active).length} label="Écoles actives" tone="green" />
        <StatCard icon={<GraduationCap />} value={sum('students')} label="Élèves" tone="cyan" />
        <StatCard icon={<Users />} value={sum('teachers')} label="Enseignants" tone="warning" />
      </div>

      {actionError && <div className="mb-2"><ErrorBox message={actionError} /></div>}

      <Card title="Établissements">
        {data.length === 0 ? (
          <Empty title="Aucune école" icon={<SchoolIcon />}>Créez la première école de la plateforme.</Empty>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr><th>École</th><th>Code</th><th>Effectifs</th><th>Statut</th><th /></tr>
              </thead>
              <tbody>
                {data.map(({ school: s, students, teachers, parents, staff }) => (
                  <tr key={s.id}>
                    <td>
                      <div className="strong">{s.name}</div>
                      <div className="tiny muted">{[s.city, s.email].filter(Boolean).join(' · ') || '—'}</div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}><code>{s.code}</code></td>
                    <td className="small">
                      <div><span className="strong">{students}</span> élève{students > 1 ? 's' : ''} · <span className="strong">{teachers}</span> enseignant{teachers > 1 ? 's' : ''}</div>
                      <div className="muted">{parents} parent{parents > 1 ? 's' : ''} · {staff} administration</div>
                    </td>
                    <td><Badge tone={s.active ? 'success' : 'danger'}>{s.active ? 'Active' : 'Désactivée'}</Badge></td>
                    <td>
                      <div className="row" style={{ justifyContent: 'flex-end', gap: 6, flexWrap: 'nowrap', whiteSpace: 'nowrap' }}>
                        <button className="btn btn-ghost btn-sm" title={`Copier le lien d'inscription : ${publicLink(s.code)}`} onClick={() => copy(s.code)}>
                          <Copy size={15} /> {copied === s.code ? 'Copié !' : 'Lien'}
                        </button>
                        <button className="btn btn-ghost btn-sm" title="Serveurs installés dans l'établissement (fonctionnement sans Internet)" onClick={() => setNodesOf(s)}><Server size={15} /> Serveurs</button>
                        <button className="btn btn-ghost btn-sm" title="Modifier" onClick={() => setEditing(s)}><Pencil size={15} /> Modifier</button>
                        <button className={`btn btn-sm ${s.active ? 'btn-outline' : 'btn-primary'}`} onClick={() => toggle(s)}>
                          <Power size={15} /> {s.active ? 'Désactiver' : 'Activer'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {creating && <CreateSchoolModal onClose={() => setCreating(false)} onCreated={() => { setCreating(false); reload(); }} />}
      {nodesOf && <NodesModal school={nodesOf} onClose={() => setNodesOf(null)} />}
      {editing && <EditSchoolModal school={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </>
  );
}

function CreateSchoolModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({
    name: '', code: '', city: '', address: '', phone: '', email: '', currency: 'FCFA', studentEmailDomain: '',
    adminFirstName: '', adminLastName: '', adminEmail: '', adminPassword: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  // Code proposé à partir du nom : « Lycée L'Espoir » → « lycee-l-espoir »
  const suggestCode = (name: string) => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 31);

  const save = async () => {
    setBusy(true); setError(null); setFieldErrors({});
    try {
      await api.post('/api/platform/schools', {
        ...form,
        city: form.city || undefined, address: form.address || undefined, phone: form.phone || undefined,
        email: form.email || undefined, studentEmailDomain: form.studentEmailDomain || undefined,
      });
      onCreated();
    } catch (e) {
      if (e instanceof HttpError && e.fieldErrors) setFieldErrors(e.fieldErrors);
      setError(e instanceof Error ? e.message : 'Erreur');
    } finally { setBusy(false); }
  };

  return (
    <Modal title="Nouvelle école" onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Annuler</button><button className="btn btn-primary" disabled={busy} onClick={save}><Plus /> {busy ? 'Création…' : "Créer l'école"}</button></>}>
      {error && <div className="mb-2"><ErrorBox message={error} /></div>}
      <div className="eyebrow mb-1">L'établissement</div>
      <div className="form-grid">
        <Field label="Nom" error={fieldErrors.name}>
          <input className="input" value={form.name} onChange={(e) => setForm({
            ...form, name: e.target.value, code: form.code && form.code !== suggestCode(form.name) ? form.code : suggestCode(e.target.value),
          })} />
        </Field>
        <Field label="Code (lien d'inscription)" error={fieldErrors.code}>
          <input className="input" value={form.code} onChange={set('code')} placeholder="ex. espoir" />
        </Field>
        <Field label="Ville"><input className="input" value={form.city} onChange={set('city')} /></Field>
        <Field label="Téléphone"><input className="input" value={form.phone} onChange={set('phone')} /></Field>
        <Field label="Email de contact" error={fieldErrors.email}><input className="input" type="email" value={form.email} onChange={set('email')} /></Field>
        <Field label="Adresse"><input className="input" value={form.address} onChange={set('address')} /></Field>
        <Field label="Monnaie des frais" error={fieldErrors.currency}>
          <CurrencySelect value={form.currency} onChange={(currency) => setForm({ ...form, currency })} />
        </Field>
        <Field label="Domaine des emails élèves" error={fieldErrors.studentEmailDomain}>
          <input className="input" value={form.studentEmailDomain} onChange={set('studentEmailDomain')}
            placeholder={form.code ? `eleve.${form.code}.school` : 'eleve.monecole.school'} />
        </Field>
      </div>
      {form.code && <p className="tiny muted mt-1">Lien d'inscription en ligne : {window.location.origin}/inscription/{form.code}</p>}
      <div className="eyebrow mb-1 mt-3">Premier administrateur de l'école</div>
      <div className="form-grid">
        <Field label="Prénom" error={fieldErrors.adminFirstName}><input className="input" value={form.adminFirstName} onChange={set('adminFirstName')} /></Field>
        <Field label="Nom" error={fieldErrors.adminLastName}><input className="input" value={form.adminLastName} onChange={set('adminLastName')} /></Field>
        <Field label="Email (identifiant)" error={fieldErrors.adminEmail}><input className="input" type="email" value={form.adminEmail} onChange={set('adminEmail')} /></Field>
        <Field label="Mot de passe provisoire" error={fieldErrors.adminPassword}><input className="input" type="text" value={form.adminPassword} onChange={set('adminPassword')} /></Field>
      </div>
      <p className="tiny muted mt-2">L'administrateur crée ensuite les comptes, les classes, les barèmes et les cours de son école.</p>
    </Modal>
  );
}

/** Serveurs locaux d'une école : création (clé affichée une seule fois), activation, dernier contact. */
function NodesModal({ school, onClose }: { school: School; onClose: () => void }) {
  const { data, loading, error, reload } = useFetch(() => api.get<SyncNode[]>(`/api/platform/schools/${school.id}/nodes`), [school.id]);
  const [name, setName] = useState('');
  const [created, setCreated] = useState<NewSyncNode | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const create = async () => {
    setBusy(true); setActionError(null);
    try {
      setCreated(await api.post<NewSyncNode>(`/api/platform/schools/${school.id}/nodes`, { name: name || undefined, platformUrl: window.location.origin }));
      setName('');
      reload();
    } catch (e) { setActionError(e instanceof Error ? e.message : 'Erreur'); } finally { setBusy(false); }
  };

  const toggle = async (n: SyncNode) => {
    if (n.active && !window.confirm(`Désactiver « ${n.name} » ? Il ne pourra plus se synchroniser (ses données restent sur place).`)) return;
    setActionError(null);
    try { await api.patch(`/api/platform/schools/nodes/${n.nodeNumber}/active?value=${!n.active}`); reload(); }
    catch (e) { setActionError(e instanceof Error ? e.message : 'Erreur'); }
  };

  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { /* indisponible */ }
  };

  return (
    <Modal title={`Serveurs locaux · ${school.name}`} onClose={onClose}
      footer={<button className="btn btn-outline" onClick={onClose}>Fermer</button>}>
      <p className="small muted mb-2">
        Un serveur local est un ordinateur installé dans l'établissement : l'école l'utilise même sans Internet,
        et il échange automatiquement ses données avec la plateforme dès que la connexion revient.
      </p>
      {actionError && <div className="mb-2"><ErrorBox message={actionError} /></div>}

      {created && (
        <div className="alert success mb-2" style={{ display: 'block' }}>
          <strong>Serveur n° {created.node.nodeNumber} créé.</strong> Copiez cette configuration sur le serveur de l'école
          (fichier d'environnement ou variables système) : <strong>la clé ne sera plus affichée</strong>.
          <pre className="sync-config mt-1">{created.configuration}</pre>
          <button className="btn btn-outline btn-sm mt-1" onClick={() => copy(created.configuration)}><Copy size={15} /> {copied ? 'Copié !' : 'Copier la configuration'}</button>
        </div>
      )}

      {loading ? <Loader /> : error || !data ? <ErrorBox message={error ?? 'Erreur'} onRetry={reload} /> : data.length === 0 ? (
        <Empty title="Aucun serveur local" icon={<Server />}>Cette école utilise uniquement la plateforme en ligne.</Empty>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <NodeTable nodes={data} actions={(n) => (
            <button className={`btn btn-sm ${n.active ? 'btn-outline' : 'btn-primary'}`} onClick={() => toggle(n)}>
              <Power size={15} /> {n.active ? 'Désactiver' : 'Activer'}
            </button>
          )} />
        </div>
      )}

      <div className="row mt-3" style={{ gap: 8, alignItems: 'flex-end' }}>
        <div style={{ flex: 1 }}>
          <Field label="Nouveau serveur">
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="ex. Serveur de la salle informatique" />
          </Field>
        </div>
        <button className="btn btn-primary" disabled={busy} onClick={create}><Plus /> {busy ? 'Création…' : 'Créer'}</button>
      </div>
    </Modal>
  );
}

function EditSchoolModal({ school, onClose, onSaved }: { school: School; onClose: () => void; onSaved: () => void }) {
  return (
    <Modal title={`Modifier · ${school.name}`} onClose={onClose}>
      <SchoolForm school={school} url={`/api/platform/schools/${school.id}`} onSaved={() => onSaved()} />
    </Modal>
  );
}

/** Formulaire des informations d'une école (utilisé par la plateforme et par l'administrateur de l'école). */
export function SchoolForm({ school, url, onSaved }: { school: School; url: string; onSaved: (s: School) => void }) {
  const [form, setForm] = useState({
    name: school.name, city: school.city ?? '', address: school.address ?? '', phone: school.phone ?? '',
    email: school.email ?? '', currency: school.currency, studentEmailDomain: school.studentEmailDomain,
  });
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => { setSaved(false); setForm({ ...form, [k]: e.target.value }); };

  const save = async () => {
    setBusy(true); setError(null); setFieldErrors({});
    try {
      const s = await api.put<School>(url, form);
      setSaved(true);
      onSaved(s);
    } catch (e) {
      if (e instanceof HttpError && e.fieldErrors) setFieldErrors(e.fieldErrors);
      setError(e instanceof Error ? e.message : 'Erreur');
    } finally { setBusy(false); }
  };

  return (
    <div className="stack">
      {error && <ErrorBox message={error} />}
      {saved && <div className="alert success">Informations enregistrées.</div>}
      <div className="form-grid">
        <Field label="Nom de l'établissement" error={fieldErrors.name}><input className="input" value={form.name} onChange={set('name')} /></Field>
        <Field label="Ville"><input className="input" value={form.city} onChange={set('city')} /></Field>
        <Field label="Adresse"><input className="input" value={form.address} onChange={set('address')} /></Field>
        <Field label="Téléphone"><input className="input" value={form.phone} onChange={set('phone')} /></Field>
        <Field label="Email de contact"><input className="input" type="email" value={form.email} onChange={set('email')} /></Field>
        <Field label="Monnaie des frais" error={fieldErrors.currency}>
          <CurrencySelect value={form.currency} onChange={(currency) => { setSaved(false); setForm({ ...form, currency }); }} />
        </Field>
        <Field label="Domaine des emails élèves" error={fieldErrors.studentEmailDomain} full>
          <input className="input" value={form.studentEmailDomain} onChange={set('studentEmailDomain')} />
        </Field>
      </div>
      {form.currency !== school.currency && (
        <div className={`alert ${school.hasFinancialData ? 'warning' : 'info'}`}>
          {school.hasFinancialData
            ? `Cette école a déjà des barèmes ou des paiements en ${school.currency}. Les montants ne seront pas convertis : ils s'afficheront simplement en ${form.currency} (300 000 ${school.currency} deviendra 300 000 ${form.currency}).`
            : `Les montants des frais s'afficheront désormais en ${form.currency}.`}
        </div>
      )}
      <div><button className="btn btn-primary" disabled={busy} onClick={save}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button></div>
    </div>
  );
}
