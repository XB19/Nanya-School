import { ArrowLeft, PlusCircle, Save, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import type { AssessmentDetail, AssessmentType, CourseSummary, QuestionType, Term } from '../../api/types';
import { useUser } from '../../auth/AuthContext';
import { Card, ErrorBox, Field, PageHeader } from '../../components/ui';
import { assessmentTypeLabel, termLabel } from '../../utils/format';

interface QChoice { text: string; correct: boolean }
interface QDraft { text: string; type: QuestionType; points: string; expectedAnswer: string; explanation: string; choices: QChoice[] }

const Q_LABEL: Record<QuestionType, string> = {
  SINGLE_CHOICE: 'Choix unique', MULTIPLE_CHOICE: 'Choix multiple', TRUE_FALSE: 'Vrai / Faux',
  SHORT_ANSWER: 'Réponse courte', OPEN: 'Question ouverte',
};

const newQuestion = (type: QuestionType = 'SINGLE_CHOICE'): QDraft => ({
  text: '', type, points: '1', expectedAnswer: '', explanation: '',
  choices: type === 'TRUE_FALSE' ? [{ text: 'Vrai', correct: true }, { text: 'Faux', correct: false }]
    : type === 'SINGLE_CHOICE' || type === 'MULTIPLE_CHOICE' ? [{ text: '', correct: true }, { text: '', correct: false }] : [],
});

export default function AssessmentEditor() {
  const user = useUser();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    courseId: params.get('courseId') ?? '', title: '', instructions: '', type: 'QUIZ' as AssessmentType,
    durationMinutes: '', maxAttempts: '', dueAt: '', countsInGrades: false, coefficient: '1', term: 'TRIMESTRE_1' as Term, published: true,
  });
  const [questions, setQuestions] = useState<QDraft[]>([newQuestion()]);

  useEffect(() => {
    api.get<CourseSummary[]>('/api/courses').then((l) => setCourses(l.filter((c) => user.role === 'ADMIN' || c.teacherId === user.id))).catch(() => {});
  }, [user]);

  const setQ = (i: number, q: Partial<QDraft>) => setQuestions(questions.map((x, j) => (j === i ? { ...x, ...q } : x)));
  const setChoice = (i: number, k: number, c: Partial<QChoice>) => {
    const q = questions[i];
    let choices = q.choices.map((x, j) => (j === k ? { ...x, ...c } : x));
    if (c.correct && q.type !== 'MULTIPLE_CHOICE') choices = choices.map((x, j) => ({ ...x, correct: j === k }));
    setQ(i, { choices });
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const a = await api.post<AssessmentDetail>('/api/assessments', {
        courseId: Number(form.courseId), title: form.title, instructions: form.instructions || undefined, type: form.type,
        durationMinutes: form.durationMinutes ? Number(form.durationMinutes) : undefined,
        maxAttempts: form.maxAttempts ? Number(form.maxAttempts) : undefined,
        dueAt: form.dueAt ? new Date(form.dueAt).toISOString() : undefined,
        countsInGrades: form.countsInGrades, coefficient: Number(form.coefficient) || 1,
        term: form.countsInGrades ? form.term : undefined, published: form.published,
        questions: questions.map((q) => ({
          text: q.text, type: q.type, points: Number(q.points) || 1,
          expectedAnswer: q.expectedAnswer || undefined, explanation: q.explanation || undefined,
          choices: q.choices.filter((c) => c.text.trim()),
        })),
      });
      navigate(`/assessments/${a.summary.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally { setBusy(false); }
  };

  return (
    <>
      <Link to="/assessments" className="link row mb-2"><ArrowLeft size={16} /> Évaluations</Link>
      <PageHeader title="Nouvelle évaluation" subtitle="Les QCM et réponses courtes sont corrigés automatiquement."
        actions={<button className="btn btn-primary" disabled={busy || !form.courseId || !form.title} onClick={save}><Save /> Enregistrer</button>} />
      {error && <div className="mb-3"><ErrorBox message={error} /></div>}

      <div className="grid grid-main-r">
        <div className="stack" style={{ gap: 14 }}>
          {questions.map((q, i) => (
            <div key={i} className="question">
              <div className="row between wrap">
                <strong>Question {i + 1}</strong>
                <div className="row">
                  <select className="select" style={{ width: 170 }} value={q.type} onChange={(e) => setQ(i, { ...newQuestion(e.target.value as QuestionType), text: q.text, points: q.points, explanation: q.explanation })}>
                    {(Object.keys(Q_LABEL) as QuestionType[]).map((t) => <option key={t} value={t}>{Q_LABEL[t]}</option>)}
                  </select>
                  <input className="input" style={{ width: 80 }} value={q.points} onChange={(e) => setQ(i, { points: e.target.value })} title="Points" />
                  <button className="btn btn-ghost btn-sm" disabled={questions.length === 1} onClick={() => setQuestions(questions.filter((_, j) => j !== i))}><Trash2 /></button>
                </div>
              </div>
              <textarea className="textarea mt-2" style={{ minHeight: 60 }} placeholder="Énoncé de la question" value={q.text} onChange={(e) => setQ(i, { text: e.target.value })} />
              {q.choices.length > 0 && (
                <div className="stack mt-2" style={{ gap: 8 }}>
                  {q.choices.map((c, k) => (
                    <div key={k} className="row">
                      <input type={q.type === 'MULTIPLE_CHOICE' ? 'checkbox' : 'radio'} name={`correct-${i}`} checked={c.correct}
                        onChange={(e) => setChoice(i, k, { correct: q.type === 'MULTIPLE_CHOICE' ? e.target.checked : true })} title="Bonne réponse" />
                      <input className="input" placeholder={`Choix ${k + 1}`} value={c.text} disabled={q.type === 'TRUE_FALSE'} onChange={(e) => setChoice(i, k, { text: e.target.value })} />
                      {q.type !== 'TRUE_FALSE' && q.choices.length > 2 && (
                        <button className="btn btn-ghost btn-sm" onClick={() => setQ(i, { choices: q.choices.filter((_, j) => j !== k) })}><Trash2 /></button>
                      )}
                    </div>
                  ))}
                  {q.type !== 'TRUE_FALSE' && <button className="link small" style={{ alignSelf: 'flex-start' }} onClick={() => setQ(i, { choices: [...q.choices, { text: '', correct: false }] })}>+ Ajouter un choix</button>}
                </div>
              )}
              {q.type === 'SHORT_ANSWER' && (
                <input className="input mt-2" placeholder="Réponse attendue (plusieurs variantes séparées par |)" value={q.expectedAnswer} onChange={(e) => setQ(i, { expectedAnswer: e.target.value })} />
              )}
              <input className="input mt-2" placeholder="Explication affichée après correction (facultatif)" value={q.explanation} onChange={(e) => setQ(i, { explanation: e.target.value })} />
            </div>
          ))}
          <button className="btn btn-outline" onClick={() => setQuestions([...questions, newQuestion()])}><PlusCircle /> Ajouter une question</button>
        </div>

        <Card title="Paramètres">
          <div className="stack">
            <Field label="Cours">
              <select className="select" value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
                <option value="">Choisir…</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.title} ({c.level.name})</option>)}
              </select>
            </Field>
            <Field label="Titre"><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Type">
              <select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as AssessmentType })}>
                {(Object.keys(assessmentTypeLabel) as AssessmentType[]).map((t) => <option key={t} value={t}>{assessmentTypeLabel[t]}</option>)}
              </select>
            </Field>
            <Field label="Consignes"><textarea className="textarea" value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} /></Field>
            <div className="form-grid">
              <Field label="Durée (min)"><input className="input" type="number" min={1} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} /></Field>
              <Field label="Tentatives max"><input className="input" type="number" min={1} value={form.maxAttempts} onChange={(e) => setForm({ ...form, maxAttempts: e.target.value })} /></Field>
            </div>
            <Field label="Date limite"><input className="input" type="datetime-local" value={form.dueAt} onChange={(e) => setForm({ ...form, dueAt: e.target.value })} /></Field>
            <label className="checkbox"><input type="checkbox" checked={form.countsInGrades} onChange={(e) => setForm({ ...form, countsInGrades: e.target.checked })} /> Compte dans la moyenne</label>
            {form.countsInGrades && (
              <div className="form-grid">
                <Field label="Trimestre">
                  <select className="select" value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value as Term })}>
                    {(Object.keys(termLabel) as Term[]).map((t) => <option key={t} value={t}>{termLabel[t]}</option>)}
                  </select>
                </Field>
                <Field label="Coefficient"><input className="input" value={form.coefficient} onChange={(e) => setForm({ ...form, coefficient: e.target.value })} /></Field>
              </div>
            )}
            <label className="checkbox"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} /> Publier immédiatement</label>
          </div>
        </Card>
      </div>
    </>
  );
}
