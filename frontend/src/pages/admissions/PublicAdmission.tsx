import { CheckCircle2, FileCheck2, FileText, Search, Send } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, HttpError, qs } from '../../api/client';
import type { AdmissionTracking, Level, RequiredDocument } from '../../api/types';
import SchoolSelect from '../../components/SchoolSelect';
import { Badge, ErrorBox, Field } from '../../components/ui';
import { admissionLabel, admissionTone, currentAcademicYear, fmtDate } from '../../utils/format';
import AuthHero from '../AuthHero';

/**
 * Pré-inscription en ligne (sans compte) : la famille choisit l'établissement, dépose la demande puis apporte
 * les pièces. Chaque école peut diffuser son lien direct : /inscription/<code de l'école>.
 */
export default function PublicAdmission() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [school, setSchool] = useState(code ?? '');
  const [levels, setLevels] = useState<Level[]>([]);
  const [docs, setDocs] = useState<RequiredDocument[]>([]);
  const [form, setForm] = useState({
    levelId: '', studentFirstName: '', studentLastName: '', birthDate: '', gender: '', previousSchool: '',
    guardianFirstName: '', guardianLastName: '', guardianEmail: '', guardianPhone: '', guardianRelation: 'Mère',
  });
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<AdmissionTracking | null>(null);

  useEffect(() => {
    api.get<Level[]>('/api/levels').then(setLevels).catch(() => {});
  }, []);
  useEffect(() => {
    setDocs([]);
    if (school) api.get<RequiredDocument[]>(`/api/admissions/required-documents${qs({ school })}`).then(setDocs).catch(() => {});
  }, [school]);
  const chooseSchool = (c: string) => {
    setSchool(c);
    if (code) navigate(c ? `/inscription/${c}` : '/inscription', { replace: true });
  };
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null); setFieldErrors({});
    try {
      setDone(await api.post<AdmissionTracking>(`/api/admissions${qs({ school })}`, {
        ...form, levelId: Number(form.levelId), birthDate: form.birthDate || undefined, gender: form.gender || undefined,
        previousSchool: form.previousSchool || undefined,
      }));
    } catch (err) {
      if (err instanceof HttpError && err.fieldErrors) setFieldErrors(err.fieldErrors);
      setError(err instanceof Error ? err.message : 'Envoi impossible');
    } finally { setBusy(false); }
  };

  return (
    <div className="auth">
      <AuthHero />
      <div className="auth-card" style={{ justifyContent: 'flex-start' }}>
        {done ? (
          <div className="stack">
            <div className="alert success"><CheckCircle2 /><div><span className="strong">Demande envoyée.</span> Conservez votre numéro de dossier.</div></div>
            <div className="card flat" style={{ textAlign: 'center' }}>
              <div className="eyebrow">Numéro de dossier</div>
              <div className="big-number" style={{ fontSize: 36 }}>{done.reference}</div>
              <div className="muted mt-1">{done.studentName} · {done.levelName} · {done.academicYear}</div>
            </div>
            <div>
              <div className="strong mb-2">Pièces à déposer au secrétariat pour compléter le dossier :</div>
              <ul className="doc-list">{done.missingDocuments.map((d) => <li key={d}><FileText size={15} /> {d}</li>)}</ul>
            </div>
            <p className="small muted">Les comptes élève et parent sont créés dès que le dossier est validé. Suivez son avancement avec votre numéro et votre email.</p>
            <Link className="btn btn-primary" to={`/inscription/suivi${qs({ school, reference: done.reference, email: form.guardianEmail })}`}><Search /> Suivre mon dossier</Link>
          </div>
        ) : (
          <>
            <h1 className="page-title" style={{ fontSize: 28 }}>Inscription en ligne</h1>
            <p className="page-sub mb-3">Année scolaire {currentAcademicYear()} · déposez la demande, puis apportez les pièces au secrétariat.</p>
            <form onSubmit={submit} className="stack">
              {error && <ErrorBox message={error} />}
              <Field label="Établissement">
                <SchoolSelect value={school} onChange={chooseSchool} />
              </Field>
              <div className="eyebrow">L'élève</div>
              <div className="form-grid">
                <Field label="Prénom" error={fieldErrors.studentFirstName}><input className="input" required value={form.studentFirstName} onChange={set('studentFirstName')} /></Field>
                <Field label="Nom" error={fieldErrors.studentLastName}><input className="input" required value={form.studentLastName} onChange={set('studentLastName')} /></Field>
                <Field label="Date de naissance" error={fieldErrors.birthDate}><input className="input" type="date" value={form.birthDate} onChange={set('birthDate')} /></Field>
                <Field label="Sexe">
                  <select className="select" value={form.gender} onChange={set('gender')}><option value="">—</option><option value="F">Fille</option><option value="M">Garçon</option></select>
                </Field>
                <Field label="Classe demandée" error={fieldErrors.levelId}>
                  <select className="select" required value={form.levelId} onChange={set('levelId')}>
                    <option value="">Choisir…</option>{levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                </Field>
                <Field label="Établissement précédent"><input className="input" value={form.previousSchool} onChange={set('previousSchool')} /></Field>
              </div>
              <div className="eyebrow mt-1">Le responsable (parent ou tuteur)</div>
              <div className="form-grid">
                <Field label="Prénom" error={fieldErrors.guardianFirstName}><input className="input" required value={form.guardianFirstName} onChange={set('guardianFirstName')} /></Field>
                <Field label="Nom" error={fieldErrors.guardianLastName}><input className="input" required value={form.guardianLastName} onChange={set('guardianLastName')} /></Field>
                <Field label="Email" error={fieldErrors.guardianEmail}><input className="input" type="email" required value={form.guardianEmail} onChange={set('guardianEmail')} /></Field>
                <Field label="Téléphone" error={fieldErrors.guardianPhone}><input className="input" required value={form.guardianPhone} onChange={set('guardianPhone')} /></Field>
                <Field label="Lien avec l'élève">
                  <select className="select" value={form.guardianRelation} onChange={set('guardianRelation')}>
                    {['Mère', 'Père', 'Tuteur / tutrice', 'Autre'].map((r) => <option key={r}>{r}</option>)}
                  </select>
                </Field>
              </div>
              {docs.length > 0 && (
                <div className="card flat">
                  <div className="row strong mb-2"><FileCheck2 size={17} /> Pièces à fournir</div>
                  <ul className="doc-list">{docs.map((d) => <li key={d.id}><FileText size={15} /> {d.label}{!d.mandatory && <span className="muted"> (facultatif)</span>}</li>)}</ul>
                </div>
              )}
              <button className="btn btn-primary btn-block" disabled={busy}><Send /> {busy ? 'Envoi…' : 'Envoyer la demande'}</button>
            </form>
          </>
        )}
        <p className="small muted mt-3"><Link className="link" to={`/inscription/suivi${qs({ school: school || undefined })}`}>Suivre un dossier</Link> · <Link className="link" to="/login">Se connecter</Link></p>
      </div>
    </div>
  );
}

/** Suivi public d'un dossier : numéro + email du responsable. */
export function AdmissionTrack() {
  const [params] = useSearchParams();
  const [school, setSchool] = useState(params.get('school') ?? '');
  const [reference, setReference] = useState(params.get('reference') ?? '');
  const [email, setEmail] = useState(params.get('email') ?? '');
  const [data, setData] = useState<AdmissionTracking | null>(null);
  const [error, setError] = useState<string | null>(null);

  const search = async (e?: FormEvent) => {
    e?.preventDefault();
    setError(null); setData(null);
    try { setData(await api.get<AdmissionTracking>(`/api/admissions/track${qs({ school, reference, email })}`)); } catch (err) { setError(err instanceof Error ? err.message : 'Erreur'); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (school && reference && email) search(); }, []);

  return (
    <div className="auth">
      <AuthHero />
      <div className="auth-card">
        <h1 className="page-title" style={{ fontSize: 28 }}>Suivre un dossier</h1>
        <p className="page-sub mb-3">Saisissez le numéro reçu lors du dépôt et l'email du responsable.</p>
        <form onSubmit={search} className="stack">
          <Field label="Établissement"><SchoolSelect value={school} onChange={setSchool} /></Field>
          <Field label="Numéro de dossier"><input className="input" required placeholder="INS-2026-0001" value={reference} onChange={(e) => setReference(e.target.value)} /></Field>
          <Field label="Email du responsable"><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <button className="btn btn-primary btn-block"><Search /> Rechercher</button>
        </form>
        {error && <div className="mt-3"><ErrorBox message={error} /></div>}
        {data && (
          <div className="card flat mt-3 stack">
            <div className="row between"><span className="strong">{data.studentName}</span><Badge tone={admissionTone[data.status]}>{admissionLabel[data.status]}</Badge></div>
            <div className="small muted">{data.reference} · {data.levelName} · déposé le {fmtDate(data.createdAt)}</div>
            {data.status === 'ADMIS' && <div className="alert success"><CheckCircle2 /> Inscription validée : les identifiants de connexion vous sont remis par l'établissement.</div>}
            {data.status === 'REFUSE' && <div className="alert error">Demande non retenue{data.rejectionReason ? ` : ${data.rejectionReason}` : ''}.</div>}
            {data.missingDocuments.length > 0 && data.status !== 'REFUSE' && (
              <div><div className="small strong mb-1">Pièces encore attendues :</div><ul className="doc-list">{data.missingDocuments.map((d) => <li key={d}><FileText size={15} /> {d}</li>)}</ul></div>
            )}
            {data.status === 'COMPLET' && <div className="alert info">Dossier complet : en attente de validation par l'établissement.</div>}
          </div>
        )}
        <p className="small muted mt-3"><Link className="link" to={school ? `/inscription/${school}` : '/inscription'}>Nouvelle inscription</Link> · <Link className="link" to="/login">Se connecter</Link></p>
      </div>
    </div>
  );
}
