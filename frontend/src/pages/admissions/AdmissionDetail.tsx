import { ArrowLeft, CheckCircle2, Copy, FileCheck2, Save, UserCheck, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api/client';
import type { Admission, AdmitResult, SchoolClass } from '../../api/types';
import { Badge, Card, ErrorBox, Field, Loader, Modal, PageHeader } from '../../components/ui';
import { admissionLabel, admissionTone, fmtDate, fmtDateTime } from '../../utils/format';
import { useFetch } from '../../utils/useFetch';

/** Dossier d'inscription : pièces reçues, notes internes, admission (création des comptes) ou refus. */
export default function AdmissionDetail() {
  const { id } = useParams();
  const { data: a, loading, error, reload, setData } = useFetch(() => api.get<Admission>(`/api/admissions/${id}`), [id]);
  const [provided, setProvided] = useState<Set<number>>(new Set());
  const [notes, setNotes] = useState('');
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [admitting, setAdmitting] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [result, setResult] = useState<AdmitResult | null>(null);

  useEffect(() => {
    if (!a) return;
    setProvided(new Set(a.documents.filter((d) => d.provided).map((d) => d.documentId)));
    setNotes(a.notes ?? '');
  }, [a]);

  if (loading) return <Loader />;
  if (error || !a) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;
  const closed = a.status === 'ADMIS' || a.status === 'REFUSE';
  const run = async (fn: () => Promise<Admission>, text: string) => {
    setMsg(null);
    try { setData(await fn()); setMsg({ tone: 'success', text }); } catch (e) { setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'Erreur' }); }
  };
  const toggle = (docId: number) => {
    const s = new Set(provided);
    if (s.has(docId)) s.delete(docId); else s.add(docId);
    setProvided(s);
  };

  return (
    <>
      <Link to="/admissions" className="link row mb-2"><ArrowLeft size={16} /> Inscriptions</Link>
      <PageHeader title={`${a.studentFirstName} ${a.studentLastName}`} subtitle={`Dossier ${a.reference} · ${a.levelName} · ${a.academicYear} · déposé le ${fmtDate(a.createdAt)} (${a.channel === 'EN_LIGNE' ? 'en ligne' : 'guichet'})`}
        actions={<>
          <Badge tone={admissionTone[a.status]} className="pill-lg">{admissionLabel[a.status]}</Badge>
          {!closed && <button className="btn btn-outline" onClick={() => setRejecting(true)}><XCircle /> Refuser</button>}
          {!closed && <button className="btn btn-success" disabled={a.status !== 'COMPLET'} title={a.status !== 'COMPLET' ? 'Toutes les pièces obligatoires doivent être vérifiées' : ''} onClick={() => setAdmitting(true)}><UserCheck /> Admettre</button>}
        </>} />
      {msg && <div className={`alert ${msg.tone} mb-3`}>{msg.text}</div>}
      {result && <CredentialsCard r={result} />}

      <div className="grid grid-main">
        <Card title="Pièces du dossier" action={!closed && <button className="btn btn-primary btn-sm" onClick={() => run(() => api.patch<Admission>(`/api/admissions/${a.id}/documents`, { providedDocumentIds: [...provided] }), 'Pièces enregistrées.')}><Save /> Enregistrer</button>}>
          <div className="stack" style={{ gap: 8 }}>
            {a.documents.map((d) => (
              <label key={d.documentId} className={`doc-check ${provided.has(d.documentId) ? 'ok' : ''}`}>
                <input type="checkbox" disabled={closed} checked={provided.has(d.documentId)} onChange={() => toggle(d.documentId)} />
                <span style={{ flex: 1 }}>{d.label}</span>
                {d.mandatory ? <Badge tone="neutral">Obligatoire</Badge> : <Badge tone="neutral">Facultatif</Badge>}
                {provided.has(d.documentId) && <FileCheck2 size={17} className="ok-icon" />}
              </label>
            ))}
          </div>
          {a.status === 'REFUSE' && <div className="alert error mt-3">Refusé : {a.rejectionReason}</div>}
          {a.status === 'ADMIS' && <div className="alert success mt-3"><CheckCircle2 /> Admis le {fmtDateTime(a.processedAt)} par {a.processedByName}.</div>}
        </Card>
        <div className="stack">
          <Card title="Responsable">
            <div className="stack small" style={{ gap: 6 }}>
              <div className="strong">{a.guardianFirstName} {a.guardianLastName} <span className="muted">({a.guardianRelation ?? 'responsable'})</span></div>
              <div>{a.guardianEmail}</div>
              <div>{a.guardianPhone}</div>
            </div>
          </Card>
          <Card title="Élève">
            <div className="stack small" style={{ gap: 6 }}>
              <div>Né(e) le : <span className="strong">{a.birthDate ? fmtDate(a.birthDate) : '—'}</span></div>
              <div>Sexe : <span className="strong">{a.gender === 'F' ? 'Fille' : a.gender === 'M' ? 'Garçon' : '—'}</span></div>
              <div>Établissement précédent : <span className="strong">{a.previousSchool ?? '—'}</span></div>
            </div>
          </Card>
          <Card title="Notes internes">
            <textarea className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Visibles uniquement par l'administration" />
            <button className="btn btn-outline btn-sm mt-2" onClick={() => run(() => api.patch<Admission>(`/api/admissions/${a.id}/notes`, { notes }), 'Notes enregistrées.')}><Save /> Enregistrer</button>
          </Card>
        </div>
      </div>
      {admitting && <AdmitModal a={a} onClose={() => setAdmitting(false)} onDone={(r) => { setAdmitting(false); setResult(r); setData(r.application); }} />}
      {rejecting && <RejectModal onClose={() => setRejecting(false)} onConfirm={async (reason) => { setRejecting(false); await run(() => api.post<Admission>(`/api/admissions/${a.id}/reject`, { reason }), 'Dossier refusé.'); }} />}
    </>
  );
}

function AdmitModal({ a, onClose, onDone }: { a: Admission; onClose: () => void; onDone: (r: AdmitResult) => void }) {
  const classes = useFetch(() => api.get<SchoolClass[]>(`/api/classes?academicYear=${a.academicYear}`));
  const [classId, setClassId] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const options = (classes.data ?? []).filter((c) => c.levelId === a.levelId);
  const admit = async () => {
    setError(null);
    try { onDone(await api.post<AdmitResult>(`/api/admissions/${a.id}/admit`, { schoolClassId: classId ? Number(classId) : undefined, studentEmail: studentEmail || undefined })); } catch (e) { setError(e instanceof Error ? e.message : 'Erreur'); }
  };
  return (
    <Modal title={`Admettre ${a.studentFirstName} ${a.studentLastName}`} onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Annuler</button><button className="btn btn-success" onClick={admit}><UserCheck /> Confirmer l'admission</button></>}>
      {error && <div className="mb-2"><ErrorBox message={error} /></div>}
      <div className="stack">
        <Field label={`Classe (${a.levelName})`}>
          <select className="select" value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">Affecter plus tard</option>
            {options.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.studentCount}{c.capacity ? `/${c.capacity}` : ''} élèves</option>)}
          </select>
        </Field>
        <Field label="Email de l'élève (facultatif)"><input className="input" type="email" placeholder="Généré automatiquement si vide" value={studentEmail} onChange={(e) => setStudentEmail(e.target.value)} /></Field>
        <div className="alert info small">Un compte élève est créé. Le compte parent ({a.guardianEmail}) est créé, ou rattaché s'il existe déjà. Les mots de passe provisoires s'affichent une seule fois.</div>
      </div>
    </Modal>
  );
}

function RejectModal({ onClose, onConfirm }: { onClose: () => void; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState('');
  return (
    <Modal title="Refuser le dossier" onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Annuler</button><button className="btn btn-danger" disabled={!reason.trim()} onClick={() => onConfirm(reason)}><XCircle /> Refuser</button></>}>
      <Field label="Motif (communiqué à la famille)"><textarea className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex. effectif complet en 6e" /></Field>
    </Modal>
  );
}

function CredentialsCard({ r }: { r: AdmitResult }) {
  const text = `Élève : ${r.studentEmail} / ${r.studentPassword}` + (r.parentPassword ? `\nParent : ${r.parentEmail} / ${r.parentPassword}` : `\nParent : ${r.parentEmail} (compte existant)`);
  return (
    <div className="alert success mb-3" style={{ display: 'block' }}>
      <div className="row between"><span className="strong"><CheckCircle2 size={16} /> Inscription validée : identifiants à remettre à la famille</span>
        <button className="btn btn-outline btn-sm" onClick={() => navigator.clipboard?.writeText(text)}><Copy /> Copier</button></div>
      <div className="credentials mt-2">
        <div><span className="muted">Élève</span><code>{r.studentEmail}</code><code>{r.studentPassword}</code></div>
        <div><span className="muted">Parent</span><code>{r.parentEmail}</code>{r.parentPassword ? <code>{r.parentPassword}</code> : <span className="small">compte existant, enfant rattaché</span>}</div>
      </div>
      <div className="tiny mt-2">Ces mots de passe ne seront plus affichés. Ils pourront être changés depuis le profil.</div>
    </div>
  );
}
