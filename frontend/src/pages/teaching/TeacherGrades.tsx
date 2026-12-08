import { FileText, PlusCircle, Send, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, qs } from '../../api/client';
import type { Grade, Level, ReportCard, Subject, Term, User } from '../../api/types';
import { Badge, Card, Empty, ErrorBox, Field, Loader, Modal, PageHeader } from '../../components/ui';
import { fmtDate, fmtScore, mention, termLabel } from '../../utils/format';

export default function TeacherGrades() {
  const [tab, setTab] = useState<'grades' | 'reports'>('grades');
  const [levels, setLevels] = useState<Level[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<User[]>([]);

  useEffect(() => {
    api.get<Level[]>('/api/levels').then(setLevels).catch(() => {});
    api.get<Subject[]>('/api/subjects').then(setSubjects).catch(() => {});
    api.get<User[]>('/api/users?role=STUDENT').then(setStudents).catch(() => {});
  }, []);

  return (
    <>
      <PageHeader title="Notes & bulletins" subtitle="Saisissez les notes et générez les bulletins trimestriels."
        actions={<div className="tabs">
          <button className={`tab ${tab === 'grades' ? 'active' : ''}`} onClick={() => setTab('grades')}>Saisie des notes</button>
          <button className={`tab ${tab === 'reports' ? 'active' : ''}`} onClick={() => setTab('reports')}>Bulletins</button>
        </div>} />
      {tab === 'grades' ? <GradeEntry levels={levels} subjects={subjects} students={students} /> : <ReportCards levels={levels} />}
    </>
  );
}

function GradeEntry({ levels, subjects, students }: { levels: Level[]; subjects: Subject[]; students: User[] }) {
  const [levelId, setLevelId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [grades, setGrades] = useState<Grade[] | null>(null);
  const [form, setForm] = useState({ subjectId: '', label: '', value: '', coefficient: '1', term: 'TRIMESTRE_1' as Term, comment: '' });
  const [error, setError] = useState<string | null>(null);

  const filtered = students.filter((s) => !levelId || String(s.levelId) === levelId);
  const loadGrades = (id: string) => {
    setGrades(null);
    if (id) api.get<Grade[]>(`/api/students/${id}/grades`).then(setGrades).catch(() => setGrades([]));
  };
  useEffect(() => loadGrades(studentId), [studentId]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/api/grades', {
        studentId: Number(studentId), subjectId: Number(form.subjectId), label: form.label,
        value: Number(form.value.replace(',', '.')), coefficient: Number(form.coefficient) || 1, term: form.term,
        comment: form.comment || undefined,
      });
      setForm({ ...form, label: '', value: '', comment: '' });
      loadGrades(studentId);
    } catch (err) { setError(err instanceof Error ? err.message : 'Erreur'); }
  };

  return (
    <div className="grid grid-main-r">
      <Card title="Notes de l'élève" action={
        <div className="filters">
          <select className="select" value={levelId} onChange={(e) => { setLevelId(e.target.value); setStudentId(''); }}>
            <option value="">Tous les niveaux</option>{levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <select className="select" value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            <option value="">Choisir un élève…</option>
            {filtered.map((s) => <option key={s.id} value={s.id}>{s.lastName} {s.firstName}</option>)}
          </select>
        </div>
      }>
        {!studentId ? <Empty title="Sélectionnez un élève" /> : grades === null ? <Loader /> : grades.length === 0 ? <Empty title="Aucune note cette année" /> : (
          <table className="table">
            <thead><tr><th>Date</th><th>Matière</th><th>Intitulé</th><th>Trimestre</th><th className="num">Coef.</th><th className="num">Note</th><th /></tr></thead>
            <tbody>
              {grades.map((g) => (
                <tr key={g.id}>
                  <td className="small muted">{fmtDate(g.date)}</td>
                  <td className="strong">{g.subjectName}</td>
                  <td>{g.label}</td>
                  <td className="small">{termLabel[g.term]}</td>
                  <td className="num">{g.coefficient}</td>
                  <td className="num"><Badge tone={mention(g.value).tone}>{fmtScore(g.value)}</Badge></td>
                  <td className="num">
                    {!g.submissionId && <button className="btn btn-ghost btn-sm" onClick={async () => { await api.del(`/api/grades/${g.id}`); loadGrades(studentId); }}><Trash2 /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Card title="Nouvelle note">
        <form className="stack" onSubmit={submit}>
          {error && <ErrorBox message={error} />}
          <Field label="Matière">
            <select className="select" required value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>
              <option value="">Choisir…</option>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Intitulé"><input className="input" required placeholder="Ex : Devoir n°1" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} /></Field>
          <div className="form-grid">
            <Field label="Note /20"><input className="input" required inputMode="decimal" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></Field>
            <Field label="Coefficient"><input className="input" value={form.coefficient} onChange={(e) => setForm({ ...form, coefficient: e.target.value })} /></Field>
          </div>
          <Field label="Trimestre">
            <select className="select" value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value as Term })}>
              {(Object.keys(termLabel) as Term[]).map((t) => <option key={t} value={t}>{termLabel[t]}</option>)}
            </select>
          </Field>
          <Field label="Commentaire"><input className="input" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} /></Field>
          <button className="btn btn-primary" disabled={!studentId}><PlusCircle /> Enregistrer la note</button>
          {!studentId && <span className="tiny muted">Choisissez d'abord un élève.</span>}
        </form>
      </Card>
    </div>
  );
}

function ReportCards({ levels }: { levels: Level[] }) {
  const [levelId, setLevelId] = useState('');
  const [term, setTerm] = useState<Term>('TRIMESTRE_1');
  const [cards, setCards] = useState<ReportCard[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<ReportCard | null>(null);

  const generate = async () => {
    setBusy(true);
    setError(null);
    try {
      const list = await api.post<ReportCard[]>('/api/report-cards/generate', { levelId: Number(levelId), term });
      setCards([...list].sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999)));
    } catch (e) { setError(e instanceof Error ? e.message : 'Erreur'); } finally { setBusy(false); }
  };
  const publish = async (c: ReportCard) => {
    const updated = await api.post<ReportCard>(`/api/report-cards/${c.id}/publish`);
    setCards(cards?.map((x) => (x.id === c.id ? updated : x)) ?? null);
  };
  const publishAll = async () => {
    for (const c of cards?.filter((x) => !x.published) ?? []) await publish(c);
    generate();
  };

  return (
    <Card title="Bulletins trimestriels" action={
      <div className="filters">
        <select className="select" value={levelId} onChange={(e) => { setLevelId(e.target.value); setCards(null); }}>
          <option value="">Choisir un niveau…</option>{levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        <select className="select" value={term} onChange={(e) => { setTerm(e.target.value as Term); setCards(null); }}>
          {(Object.keys(termLabel) as Term[]).map((t) => <option key={t} value={t}>{termLabel[t]}</option>)}
        </select>
        <button className="btn btn-primary" disabled={!levelId || busy} onClick={generate}><Sparkles /> {busy ? 'Calcul…' : 'Générer / recalculer'}</button>
      </div>
    }>
      {error && <ErrorBox message={error} />}
      {cards === null ? <Empty title="Choisissez un niveau et un trimestre" icon={<FileText />}>
        Les moyennes, rangs et min/max sont calculés à partir des notes saisies.
      </Empty> : cards.length === 0 ? <Empty title="Aucun élève dans ce niveau" /> : (
        <>
          <div className="row between mb-2">
            <span className="small muted">{cards.length} bulletin(s) · {cards.filter((c) => c.published).length} publié(s)</span>
            <button className="btn btn-success btn-sm" onClick={publishAll} disabled={cards.every((c) => c.published)}><Send /> Tout publier</button>
          </div>
          <table className="table">
            <thead><tr><th>Rang</th><th>Élève</th><th className="num">Moyenne</th><th className="num">Matières</th><th>Statut</th><th /></tr></thead>
            <tbody>
              {cards.map((c) => (
                <tr key={c.id}>
                  <td className="strong">{c.rank ?? '—'}</td>
                  <td className="strong">{c.studentName}</td>
                  <td className="num"><Badge tone={mention(c.generalAverage).tone}>{fmtScore(c.generalAverage)}</Badge></td>
                  <td className="num small muted">{c.entries.length}</td>
                  <td>{c.published ? <Badge tone="success">Publié</Badge> : <Badge tone="neutral">Brouillon</Badge>}</td>
                  <td className="num">
                    <div className="row" style={{ justifyContent: 'flex-end' }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => setEditing(c)}>Appréciations</button>
                      <Link to={`/report-cards/${c.id}`} className="btn btn-outline btn-sm">Voir</Link>
                      {!c.published && <button className="btn btn-primary btn-sm" onClick={() => publish(c)}>Publier</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      {editing && <AppreciationModal card={editing} onClose={() => setEditing(null)}
        onSaved={(u) => { setCards(cards?.map((x) => (x.id === u.id ? u : x)) ?? null); setEditing(null); }} />}
    </Card>
  );
}

function AppreciationModal({ card, onClose, onSaved }: { card: ReportCard; onClose: () => void; onSaved: (c: ReportCard) => void }) {
  const [general, setGeneral] = useState(card.generalAppreciation ?? '');
  const [bySubject, setBySubject] = useState<Record<number, string>>(
    Object.fromEntries(card.entries.map((e) => [e.subjectId, e.appreciation ?? ''])));
  const save = async () => {
    onSaved(await api.patch<ReportCard>(`/api/report-cards/${card.id}/appreciations${qs({})}`, {
      generalAppreciation: general, subjectAppreciations: bySubject,
    }));
  };
  return (
    <Modal title={`Appréciations · ${card.studentName}`} onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Annuler</button><button className="btn btn-primary" onClick={save}>Enregistrer</button></>}>
      <div className="stack">
        {card.entries.map((e) => (
          <Field key={e.subjectId} label={`${e.subjectName} (${fmtScore(e.average)}/20)`}>
            <input className="input" value={bySubject[e.subjectId] ?? ''} onChange={(ev) => setBySubject({ ...bySubject, [e.subjectId]: ev.target.value })} />
          </Field>
        ))}
        <Field label="Appréciation générale"><textarea className="textarea" value={general} onChange={(e) => setGeneral(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}
