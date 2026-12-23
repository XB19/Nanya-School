import { FileText, PlusCircle, Settings2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, HttpError } from '../../api/client';
import type { Admission, AdmissionStatus, Level, RequiredDocument } from '../../api/types';
import { FilterSelect, FilterTabs, SearchBox } from '../../components/Filters';
import { Badge, Card, Empty, ErrorBox, Field, Loader, Modal, PageHeader } from '../../components/ui';
import { admissionLabel, admissionTone, fmtDate } from '../../utils/format';
import { options } from '../../utils/filters';
import { matches } from '../../utils/search';
import { useFetch } from '../../utils/useFetch';

const STATUSES: AdmissionStatus[] = ['SOUMIS', 'INCOMPLET', 'COMPLET', 'ADMIS', 'REFUSE'];

/** Dossiers d'inscription de l'année : suivi des pièces et admission. */
export default function Admissions() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<AdmissionStatus | ''>('');
  const [q, setQ] = useState('');
  const [level, setLevel] = useState('');
  const [creating, setCreating] = useState(false);
  const [settings, setSettings] = useState(false);
  const { data, loading, error, reload } = useFetch(() => api.get<Admission[]>('/api/admissions'));
  const levelOf = (a: Admission) => a.levelName;
  const found = (data ?? []).filter((a) => matches(
    `${a.reference} ${a.studentLastName} ${a.studentFirstName} ${a.guardianFirstName} ${a.guardianLastName} ${a.guardianPhone ?? ''} ${a.guardianEmail}`, q));
  const inLevel = found.filter((a) => !level || a.levelName === level);
  const inStatus = found.filter((a) => !status || a.status === status);
  const list = inLevel.filter((a) => !status || a.status === status);

  return (
    <>
      <PageHeader title="Inscriptions" subtitle="Demandes en ligne et au guichet, vérification des pièces, admission."
        actions={<>
          <button className="btn btn-outline" onClick={() => setSettings(true)}><Settings2 /> Pièces demandées</button>
          <button className="btn btn-primary" onClick={() => setCreating(true)}><PlusCircle /> Dossier au guichet</button>
        </>} />
      <div className="filter-bar mb-3">
        <FilterTabs label="Statut" value={status} onChange={(v) => setStatus(v as AdmissionStatus | '')} options={[
          { value: '', label: 'Tous', count: inLevel.length },
          ...STATUSES.map((s) => ({ value: s, label: admissionLabel[s], count: inLevel.filter((a) => a.status === s).length })),
        ]} />
        <div className="filters">
          <SearchBox value={q} onChange={setQ} placeholder="Élève, responsable, téléphone, dossier…" />
          <FilterSelect label="Toutes les classes" value={level} onChange={setLevel} options={options(data ?? [], inStatus, levelOf, (a) => a.levelId)} />
        </div>
      </div>
      <Card>
        {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : !list.length ? <Empty title={data?.length ? 'Aucun dossier ne correspond' : 'Aucun dossier'} icon={<FileText />} /> : (
          <table className="table">
            <thead><tr><th>Dossier</th><th>Élève</th><th>Classe demandée</th><th>Responsable</th><th>Pièces</th><th>Statut</th></tr></thead>
            <tbody>
              {list.map((a) => (
                <tr key={a.id} className="clickable" onClick={() => navigate(`/admissions/${a.id}`)}>
                  <td><div className="strong">{a.reference}</div><div className="tiny muted">{fmtDate(a.createdAt)} · {a.channel === 'EN_LIGNE' ? 'en ligne' : 'guichet'}</div></td>
                  <td className="strong">{a.studentLastName} {a.studentFirstName}</td>
                  <td>{a.levelName}</td>
                  <td>{a.guardianFirstName} {a.guardianLastName}<div className="tiny muted">{a.guardianPhone}</div></td>
                  <td>{a.providedCount}/{a.documents.length}{a.mandatoryMissing > 0 && a.status !== 'ADMIS' && a.status !== 'REFUSE' && <div className="tiny muted">{a.mandatoryMissing} obligatoire(s) manquante(s)</div>}</td>
                  <td><Badge tone={admissionTone[a.status]}>{admissionLabel[a.status]}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      {creating && <DeskModal onClose={() => setCreating(false)} onCreated={(a) => navigate(`/admissions/${a.id}`)} />}
      {settings && <DocumentsModal onClose={() => setSettings(false)} />}
    </>
  );
}

function DeskModal({ onClose, onCreated }: { onClose: () => void; onCreated: (a: Admission) => void }) {
  const [levels, setLevels] = useState<Level[]>([]);
  const [form, setForm] = useState({ levelId: '', studentFirstName: '', studentLastName: '', birthDate: '', guardianFirstName: '', guardianLastName: '', guardianEmail: '', guardianPhone: '', guardianRelation: 'Mère' });
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  useEffect(() => { api.get<Level[]>('/api/levels').then(setLevels).catch(() => {}); }, []);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  const save = async () => {
    setError(null); setFieldErrors({});
    try { onCreated(await api.post<Admission>('/api/admissions/desk', { ...form, levelId: Number(form.levelId), birthDate: form.birthDate || undefined })); } catch (e) {
      if (e instanceof HttpError && e.fieldErrors) setFieldErrors(e.fieldErrors);
      setError(e instanceof Error ? e.message : 'Erreur');
    }
  };
  return (
    <Modal title="Nouveau dossier (guichet)" onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Annuler</button><button className="btn btn-primary" onClick={save}>Créer le dossier</button></>}>
      {error && <div className="mb-2"><ErrorBox message={error} /></div>}
      <div className="form-grid">
        <Field label="Prénom de l'élève" error={fieldErrors.studentFirstName}><input className="input" value={form.studentFirstName} onChange={set('studentFirstName')} /></Field>
        <Field label="Nom de l'élève" error={fieldErrors.studentLastName}><input className="input" value={form.studentLastName} onChange={set('studentLastName')} /></Field>
        <Field label="Date de naissance"><input className="input" type="date" value={form.birthDate} onChange={set('birthDate')} /></Field>
        <Field label="Classe demandée" error={fieldErrors.levelId}>
          <select className="select" value={form.levelId} onChange={set('levelId')}><option value="">Choisir…</option>{levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
        </Field>
        <Field label="Prénom du responsable" error={fieldErrors.guardianFirstName}><input className="input" value={form.guardianFirstName} onChange={set('guardianFirstName')} /></Field>
        <Field label="Nom du responsable" error={fieldErrors.guardianLastName}><input className="input" value={form.guardianLastName} onChange={set('guardianLastName')} /></Field>
        <Field label="Email du responsable" error={fieldErrors.guardianEmail}><input className="input" type="email" value={form.guardianEmail} onChange={set('guardianEmail')} /></Field>
        <Field label="Téléphone" error={fieldErrors.guardianPhone}><input className="input" value={form.guardianPhone} onChange={set('guardianPhone')} /></Field>
      </div>
    </Modal>
  );
}

function DocumentsModal({ onClose }: { onClose: () => void }) {
  const { data, setData } = useFetch(() => api.get<RequiredDocument[]>('/api/admissions/settings/documents'));
  const [label, setLabel] = useState('');
  const [mandatory, setMandatory] = useState(true);
  const add = async () => {
    const d = await api.post<RequiredDocument>('/api/admissions/settings/documents', { label, mandatory, active: true, position: (data?.length ?? 0) + 1 });
    setData([...(data ?? []), d]); setLabel('');
  };
  const update = async (d: RequiredDocument, patch: Partial<RequiredDocument>) => {
    const u = await api.put<RequiredDocument>(`/api/admissions/settings/documents/${d.id}`, { ...d, ...patch });
    setData(data?.map((x) => (x.id === d.id ? u : x)));
  };
  return (
    <Modal title="Pièces demandées pour l'inscription" onClose={onClose} footer={<button className="btn btn-primary" onClick={onClose}>Terminé</button>}>
      <p className="small muted mb-2">Les nouveaux dossiers reprennent la liste active au moment du dépôt.</p>
      <table className="table">
        <thead><tr><th>Pièce</th><th>Obligatoire</th><th>Active</th></tr></thead>
        <tbody>
          {data?.map((d) => (
            <tr key={d.id}>
              <td className={d.active ? 'strong' : 'muted'}>{d.label}</td>
              <td><input type="checkbox" checked={d.mandatory} onChange={(e) => update(d, { mandatory: e.target.checked })} /></td>
              <td><input type="checkbox" checked={d.active} onChange={(e) => update(d, { active: e.target.checked })} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="row mt-3">
        <input className="input" placeholder="Nouvelle pièce (ex. Certificat médical)" value={label} onChange={(e) => setLabel(e.target.value)} />
        <label className="checkbox small"><input type="checkbox" checked={mandatory} onChange={(e) => setMandatory(e.target.checked)} /> Obligatoire</label>
        <button className="btn btn-outline" disabled={!label.trim()} onClick={add}><PlusCircle /> Ajouter</button>
      </div>
    </Modal>
  );
}
